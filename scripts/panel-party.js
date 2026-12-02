import { MODULE, TEMPLATES, SQUIRE } from './const.js';
import { PanelManager } from './manager-panel.js';
import { ItemAcquisition } from './utility-item-acquisition.js';
import { TransferUtils } from './transfer-utils.js';
import { trackModuleTimeout, clearTrackedTimeout } from './timer-utils.js';
import { getHealthbarStatusClass, getNativeElement, getTransferBlocker, renderTemplate, resolveDroppedItem, showSquireToast, openHealthWindow, getTokenDisposition } from './helpers.js';

// Helper function to safely get Blacksmith API
function getBlacksmith() {
  return game.modules.get('coffee-pub-blacksmith')?.api;
}

export class PartyPanel {
    constructor() {
        this.element = null;
        this._onTokenUpdate = this._onTokenUpdate.bind(this);
        this._onActorUpdate = this._onActorUpdate.bind(this);
        this._onControlToken = this._onControlToken.bind(this);
        // The name filter's text. Held on the panel, not read off the input,
        // because every re-render throws the input away and rebuilds it -- a
        // token moving or taking damage would otherwise silently clear the
        // filter out from under whoever was typing.
        this._searchTerm = '';

        // Note: Hooks are now managed centrally by HookManager
        // No need to register hooks here anymore
    }

    async render(element) {
        // If no element is provided, exit early
        if (!element) return;
        
        // v13: Convert jQuery to native DOM if needed
        this.element = getNativeElement(element);
        const partyContainer = this.element?.querySelector('[data-panel="party"]');
        const headerContainer = this.element?.querySelector('[data-panel="party-header"]');
        if (!partyContainer) return;

        // Get all player-owned tokens on the canvas
        const tokens = this._sortTokens(canvas.tokens.placeables.filter(token => token.actor?.hasPlayerOwner));

        // Get non-player tokens (for GM only)
        const nonPlayerTokens = game.user.isGM ?
            this._sortTokens(canvas.tokens.placeables.filter(token => token.actor && !token.actor.hasPlayerOwner)) :
            [];

        // Both lists get the same decoration. It used to be written out twice,
        // identically, which is how a field added to one of them ends up missing
        // from the other half of the panel.
        [...tokens, ...nonPlayerTokens].forEach(token => this._decorateToken(token));
        
        // Get currently controlled tokens' token IDs (UUIDs)
        const controlledTokenIds = canvas.tokens.controlled
            .filter(token => token.actor)
            .map(token => token.id);

        // Calculate party health totals
        const partyRemainingHP = tokens.reduce((total, token) => {
            const hp = token.actor?.system?.attributes?.hp;
            return total + (hp?.value || 0);
        }, 0);
        
        const partyTotalHP = tokens.reduce((total, token) => {
            const hp = token.actor?.system?.attributes?.hp;
            return total + (hp?.max || 0);
        }, 0);

        const partyHealthbarStatus = getHealthbarStatusClass({
            value: partyRemainingHP,
            max: partyTotalHP
        });

        // Prepare other party members data for the handle
        const currentActor = game.actors.get(controlledTokenIds[0]);
        const otherPartyMembers = tokens
            .filter(token => token.actor && token.actor.id !== currentActor?.id)
            .map(token => ({
                id: token.actor.id,
                name: token.actor.name,
                img: token.actor.img,
                system: token.actor.system,
                isOwner: token.actor.isOwner
            }));

        const reputation = await this._getReputationData();

        const templateData = {
            tokens,
            reputation,
            nonPlayerTokens,
            controlledTokenIds,
            isGM: game.user.isGM,
            actor: currentActor,
            otherPartyMembers,
            partyRemainingHP,
            partyTotalHP,
            partyHealthbarStatus,
            showHandleHealthBar: game.settings.get(MODULE.ID, 'showHandleHealthBar')
        };

        // Two targets: the pinned controls up top and the scrolling roster below.
        // Both render from here rather than splitting into two panel classes,
        // because they are one panel's worth of data -- the health totals in the
        // header are a sum over the very cards underneath it.
        // The panel re-renders on token updates, actor updates and selection
        // changes — all of which fire while someone is mid-word in the search
        // box. The text survives on this._searchTerm, but the caret does not,
        // so it is carried across the innerHTML swap by hand.
        const oldInput = headerContainer?.querySelector('.party-search-input');
        const searchWasFocused = !!oldInput && document.activeElement === oldInput;
        const caret = searchWasFocused ? oldInput.selectionStart : null;

        if (headerContainer) {
            headerContainer.innerHTML = await renderTemplate(TEMPLATES.PANEL_PARTY_HEADER, templateData);
        }
        // v13: Use native DOM innerHTML instead of jQuery html()
        partyContainer.innerHTML = await renderTemplate(TEMPLATES.PANEL_PARTY, templateData);

        if (headerContainer) this.activateListeners(headerContainer);
        this.activateListeners(partyContainer);

        // Re-apply whatever was typed before this render replaced the input.
        this._activateSearchListeners(headerContainer, partyContainer);
        this._applySearchFilter(partyContainer);

        if (searchWasFocused) {
            const newInput = headerContainer?.querySelector('.party-search-input');
            if (newInput) {
                newInput.focus();
                if (caret !== null) newInput.setSelectionRange(caret, caret);
            }
        }
    }

    /**
     * Roster order: the living, then the dead, alphabetical within each.
     *
     * Canvas order is placement order, which is meaningless to read down -- it
     * is "whichever token got dropped first". The two tiers exist because the
     * two questions the panel answers carry different urgency: who can still
     * act is the live one, and a downed character sinking to the bottom is
     * itself the status change you want to notice.
     *
     * "Dead" is HP at or below zero, which is what the card's skull and drained
     * portrait already say -- this only agrees with them. A token with no HP
     * track at all (a vehicle, a prop) sorts as living rather than being buried
     * under the corpses.
     */
    _sortTokens(tokens) {
        const isDown = (token) => {
            const hp = token.actor?.system?.attributes?.hp;
            if (hp?.value === null || hp?.value === undefined) return false;
            return Number(hp.value) <= 0;
        };

        // Copied, not sorted in place: the array arrives from
        // canvas.tokens.placeables via filter() today, but reordering the
        // canvas's own list would be a very quiet bug if that ever changes.
        return [...tokens].sort((a, b) => {
            const downDelta = Number(isDown(a)) - Number(isDown(b));
            if (downDelta !== 0) return downDelta;
            return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
        });
    }

    /**
     * Wire the header's name filter to the roster below it.
     *
     * The input lives in one container and everything it hides lives in another,
     * so the roster is passed in rather than looked up from the input's subtree.
     */
    _activateSearchListeners(headerContainer, partyContainer) {
        const input = headerContainer?.querySelector('.party-search-input');
        if (!input) return;

        input.value = this._searchTerm;

        input.addEventListener('input', (event) => {
            this._searchTerm = event.currentTarget.value;
            this._applySearchFilter(partyContainer);
        });

        // Escape clears rather than merely blurring. With the box pinned to the
        // header it is always on screen, so "get out of this filter" needs a key
        // as well as a target to click.
        input.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            this._searchTerm = '';
            input.value = '';
            this._applySearchFilter(partyContainer);
        });

        headerContainer.querySelector('.party-search-clear')?.addEventListener('click', () => {
            this._searchTerm = '';
            input.value = '';
            input.focus();
            this._applySearchFilter(partyContainer);
        });
    }

    /**
     * Hide the cards that do not match the filter.
     *
     * Substring, case-insensitive, on the name only. The cards also carry class,
     * level, CR and disposition, but matching those would mean "orc" quietly
     * finding every character whose class contains the letters -- a name search
     * that does less is easier to predict than one that does more.
     *
     * The MONSTERS & NPCs divider and the empty-roster message follow the cards:
     * a heading over nothing, or "no party tokens" while you are filtering a
     * scene full of them, both read as bugs.
     */
    _applySearchFilter(partyContainer) {
        if (!partyContainer) return;

        const term = this._searchTerm.trim().toLowerCase();
        const cards = partyContainer.querySelectorAll('.party-card');
        let visiblePlayers = 0;
        let visibleNpcs = 0;

        cards.forEach(card => {
            const name = card.querySelector('.party-card-name')?.textContent?.trim().toLowerCase() ?? '';
            const match = !term || name.includes(term);
            card.hidden = !match;
            if (!match) return;
            if (card.classList.contains('party-npc-card')) visibleNpcs++;
            else visiblePlayers++;
        });

        const divider = partyContainer.querySelector('.section-divider');
        if (divider) divider.hidden = !!term && visibleNpcs === 0;

        const noParty = partyContainer.querySelector('.no-party-message');
        if (noParty) noParty.hidden = !!term;

        const noMatches = partyContainer.querySelector('.party-search-empty');
        if (noMatches) noMatches.hidden = !term || (visiblePlayers + visibleNpcs) > 0;
    }

    /**
     * Walking speed as a display string, or null when there isn't one.
     *
     * dnd5e stores movement values either as plain numbers or as `{value: n}`
     * depending on version, so this normalises rather than reading `.walk`
     * directly. Only walking speed: the card has one line to spend, and a
     * creature's fly or swim speed is a detail for the sheet, not the roster.
     */
    _getSpeedDisplay(actor) {
        const movement = actor?.system?.attributes?.movement;
        if (!movement) return null;

        let walk = movement.walk;
        if (walk && typeof walk === 'object' && 'value' in walk) walk = walk.value;

        const speed = Number(walk);
        if (!Number.isFinite(speed) || speed <= 0) return null;

        const units = movement.units || '';
        return units ? `${speed} ${units}` : `${speed}`;
    }

    /**
     * Party reputation for the CURRENT SCENE, from Blacksmith.
     *
     * Reputation is per-scene by design — `blacksmithPartyData.scenes[id].reputation` —
     * so the scene name is part of the reading, not decoration. Without it a GM
     * looking at a number has no way to know which place it describes, and would
     * reasonably assume it was the campaign's.
     *
     * Returns null when Blacksmith is absent or no scene is active, and the
     * template omits the whole block rather than showing a meaningless zero.
     */
    async _getReputationData() {
        const blacksmith = getBlacksmith();
        const scene = canvas?.scene;
        if (!scene?.id || typeof blacksmith?.getPartyReputation !== 'function') return null;

        try {
            const value = blacksmith.getPartyReputation(scene);
            const entry = typeof blacksmith.getReputationScaleEntry === 'function'
                ? await blacksmith.getReputationScaleEntry(value)
                : null;

            return {
                sceneName: scene.name,
                value,
                label: entry?.label ?? 'Unknown',
                description: entry?.description ?? '',
                // -100..100 mapped to 0..100 — the marker's position along the
                // spectrum, not a fill width. 0 sits at 50%.
                percent: Math.round(((value + 100) / 200) * 100),
                // setPartyReputation is GM-only in Blacksmith and returns false for
                // anyone else, so the controls are GM-only here too rather than
                // offering buttons that silently do nothing.
                canEdit: game.user.isGM
            };
        } catch (error) {
            console.error('Coffee Pub Squire | Error reading party reputation:', error);
            return null;
        }
    }

    /**
     * Nudge reputation by a delta. Blacksmith clamps to -100..100 and owns the write;
     * this re-renders so the band label and bar follow the new value.
     */
    async _adjustReputation(delta) {
        const blacksmith = getBlacksmith();
        const scene = canvas?.scene;
        if (!scene?.id || typeof blacksmith?.setPartyReputation !== 'function') return;

        const current = blacksmith.getPartyReputation(scene);
        const ok = await blacksmith.setPartyReputation(current + delta, scene);
        if (!ok) {
            showSquireToast('Only the GM can change party reputation.', 'warning');
            return;
        }
        if (this.element) await this.render(this.element);
    }

    activateListeners(html) {
        // v13: Detect and convert jQuery to native DOM if needed
        let nativeHtml = html;
        if (html && (html.jquery || typeof html.find === 'function')) {
            nativeHtml = html[0] || html.get?.(0) || html;
        }
        
        // Handle character card clicks for token selection (first, so card clone doesn't remove other listeners)
        const clickableCards = nativeHtml.querySelectorAll('.party-card.party-card-clickable');
        clickableCards.forEach(card => {
            // Clone to remove existing listeners
            const newCard = card.cloneNode(true);
            card.parentNode?.replaceChild(newCard, card);
            
            newCard.addEventListener('click', async (event) => {
                // Don't handle clicks if they originated from the open-sheet button or portrait
                // v13: Use native DOM methods
                const clickedElement = event.target.closest('.open-sheet, .party-card-image.party-card-clickable');
                if (clickedElement) return;

                const tokenId = event.currentTarget.dataset.tokenId;
                const token = canvas.tokens.placeables.find(t => t.id === tokenId);
                if (token) {
                    // Check ownership - only allow selection of tokens the user owns
                    if (!token.actor.isOwner) return;
                    
                    // Multi-select with shift+click, single select without shift
                    const releaseOthers = !event.shiftKey;
                    token.control({releaseOthers});
                }
            });
        });

        // Handle character sheet button clicks (after card replacement so listeners are not lost)
        const openSheetButtons = nativeHtml.querySelectorAll('.open-sheet');
        openSheetButtons.forEach(button => {
            // Clone to remove existing listeners
            const newButton = button.cloneNode(true);
            button.parentNode?.replaceChild(newButton, button);
            
            newButton.addEventListener('click', async (event) => {
                event.preventDefault();
                event.stopPropagation();
                // v13: Use native DOM methods
                const partyCard = event.target.closest('.party-card');
                const tokenId = partyCard?.dataset.tokenId;
                const token = canvas.tokens.placeables.find(t => t.id === tokenId);
                if (token?.actor) {
                    if (PanelManager.instance) {
                        PanelManager.instance._suppressSheetRender = true;
                    }
                    token.actor.sheet.render(true);
                }
            });
        });

        // Handle portrait clicks (after card replacement so listeners are not lost)
        const portraitButtons = nativeHtml.querySelectorAll('.party-card-image.party-card-clickable');
        portraitButtons.forEach(button => {
            // Clone to remove existing listeners
            const newButton = button.cloneNode(true);
            button.parentNode?.replaceChild(newButton, button);
            
            newButton.addEventListener('click', async (event) => {
                event.preventDefault();
                event.stopPropagation();
                // v13: Use native DOM methods
                const partyCard = event.currentTarget.closest('.party-card');
                const tokenId = partyCard?.dataset.tokenId;
                const token = canvas.tokens.placeables.find(t => t.id === tokenId);
                if (token?.actor) {
                    // v13 AppV2 signature: src and title live in options
                    const imagePopout = new foundry.applications.apps.ImagePopout({
                        src: token.actor.img,
                        uuid: token.actor.uuid,
                        shareable: true,
                        window: { title: token.actor.name }
                    });
                    imagePopout.render(true);
                }
            });
        });

        // Handle party overview health bar clicks
        // Reputation adjustment buttons (GM only; absent from the DOM otherwise)
        nativeHtml.querySelectorAll('.party-reputation-adjust').forEach(button => {
            button.addEventListener('click', async (event) => {
                event.preventDefault();
                event.stopPropagation();
                const delta = Number(event.currentTarget.dataset.delta);
                if (!Number.isFinite(delta)) return;
                await this._adjustReputation(delta);
            });
        });

        // Clicking the reputation readout posts the current standing to chat.
        const reputationCard = nativeHtml.querySelector('.party-reputation-card .party-reputation-readout');
        if (reputationCard) {
            reputationCard.addEventListener('click', async () => {
                const blacksmith = getBlacksmith();
                if (typeof blacksmith?.postCurrentReputationCard !== 'function') return;
                await blacksmith.postCurrentReputationCard(blacksmith);
            });
        }

        const partyHealthCard = nativeHtml.querySelector('.party-health-card');
        if (partyHealthCard) {
            // Clone to remove existing listeners
            const newCard = partyHealthCard.cloneNode(true);
            partyHealthCard.parentNode?.replaceChild(newCard, partyHealthCard);
            
            newCard.addEventListener('click', async (event) => {
            event.preventDefault();
            event.stopPropagation();
            
            // Get all player-owned tokens on the canvas
            const partyTokens = canvas.tokens.placeables.filter(token => token.actor?.hasPlayerOwner);
            
            if (partyTokens.length === 0) return;
            
            // Select all party tokens
            partyTokens.forEach(token => {
                token.control({releaseOthers: false});
            });
            
            await openHealthWindow(partyTokens);
        });
        }
        
        // Add drag and drop functionality to character cards
        // v13: Use nativeHtml instead of html
        const characterCards = nativeHtml.querySelectorAll('.party-card');
        
        // v13: Add new drag event listeners using native DOM
        characterCards.forEach(card => {
            card.addEventListener('dragenter', (event) => {
                event.preventDefault();
                
                try {
                    const data = JSON.parse(event.dataTransfer.getData('text/plain'));
                    const dropType = data.type;
                    
                    // Only handle item-related drops
                    if (['Item', 'ItemDirectory', 'Actor'].includes(dropType)) {
                        // Add drop hover styles
                        event.currentTarget.classList.add('drop-target');
                        
                        // Play hover sound
                        const blacksmith = getBlacksmith();
                        if (blacksmith) {
                            const sound = game.settings.get(MODULE.ID, 'dragEnterSound');
                            blacksmith.utils.playSound(sound, blacksmith.BLACKSMITH.SOUNDVOLUMESOFT, false, false);
                        }
                    }
                } catch (error) {
                    // If we can't parse data, still show hover state
                    event.currentTarget.classList.add('drop-target');
                }
            });

            card.addEventListener('dragleave', (event) => {
                event.preventDefault();
                // Remove the style if we're leaving the card or entering a child element
                const cardElement = event.currentTarget;
                const relatedTarget = event.relatedTarget;
                
                // Check if we're actually leaving the card
                if (!relatedTarget || !cardElement.contains(relatedTarget)) {
                    cardElement.classList.remove('drop-target');
                }
            });

            card.addEventListener('dragover', (event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = 'copy';
            });

            card.addEventListener('drop', async (event) => {
                event.preventDefault();
                
                // Get the character card and remove hover state
                const cardElement = event.currentTarget;
                cardElement.classList.remove('drop-target');
                
                try {
                    const dataTransfer = event.dataTransfer.getData('text/plain');
                    const data = JSON.parse(dataTransfer);
                    
                    // Play drop sound
                    const blacksmith = getBlacksmith();
                    if (blacksmith) {
                        const sound = game.settings.get(MODULE.ID, 'dropSound');
                        blacksmith.utils.playSound(sound, blacksmith.BLACKSMITH.SOUNDVOLUMESOFT, false, false);
                    }
                    
                    // Get the actor for this card
                    const targetTokenId = cardElement.dataset.tokenId;
                const targetToken = canvas.tokens.placeables.find(t => t.id === targetTokenId);
                const targetActor = targetToken?.actor;
                
                if (!targetActor) {
                    ui.notifications.warn("Could not find the character to add the item to.");
                    return;
                }
                
                // We no longer check for direct target permission here
                // This allows players to initiate transfer requests
                // to characters they don't own

                // Handle different drop types
                let item;
                switch (data.type) {
                    case 'Item':
                        // This could be either a world item OR a drag from character sheet
                        // Check for different indicators of a character sheet drag:
                        // 1. data.actorId + data.data.itemId (standard from older code)
                        // 2. data.actorId + data.embedId (common format for dnd5e character sheet)
                        // 3. data.fromInventory flag (indicates drag from inventory)
                        // 4. data.uuid in format "Actor.actorId.Item.itemId" (common format for dnd5e)
                        // Classify by what the uuid actually points at, not by
                        // its prefix. An item on an unlinked token is
                        // `Scene.x.Token.y.Actor.z.Item.i`, which does not START
                        // with "Actor." — so a startsWith test routes an NPC's
                        // item to the world-item branch below, where it is
                        // copied onto the target and left on the source with
                        // none of the transfer guards run.
                        if ((data.actorId && (data.data?.itemId || data.embedId)) ||
                            data.fromInventory ||
                            /Actor\.[^.]+\.Item\./.test(String(data.uuid || ''))) {
                            
                            // This is a drag from character sheet
                            // Get source actor ID based on different data formats
                            let sourceActorId;
                            let itemId;
                            
                            // Parse from UUID format if present (Actor.actorId.Item.itemId)
                            const uuidMatch = String(data.uuid || '').match(/Actor\.([^.]+)\.Item\.([^.]+)/);
                            if (uuidMatch) {
                                sourceActorId = uuidMatch[1];
                                itemId = uuidMatch[2];
                            } else {
                                sourceActorId = data.actorId;
                                itemId = data.data?.itemId || data.embedId || data.uuid?.split('.').pop();
                            }
                            
                            const { sourceActor, sourceItem } = await resolveDroppedItem(data, sourceActorId, itemId);
                            if (!sourceActor || !sourceItem) {
                                showSquireToast('Could not find that item on its owner.', {
                                    subtitle: 'Nothing was transferred.',
                                    icon: 'fa-solid fa-triangle-exclamation',
                                    color: '#e05c3c'
                                });
                                return;
                            }

                            // A packed container can't be handed over: dnd5e keeps
                            // containment on the child as `system.container`, so a
                            // copy on the target has an id its contents never point
                            // at. Refuse in front of the quantity dialog.
                            const containerBlocker = getTransferBlocker(sourceItem, sourceActor);
                            if (containerBlocker) {
                                showSquireToast('Unpack it first', {
                                    subtitle: containerBlocker.message,
                                    icon: 'fa-solid fa-box-open',
                                    color: '#e0a53c'
                                });
                                return;
                            }
                            
                            const hasQuantity = sourceItem.system.quantity != null;
                            const selectedQuantity = await this._showTransferQuantityTool(sourceItem, sourceActor, targetActor);
                            if (selectedQuantity <= 0) return; // User cancelled

                            // One entry point picks the route: direct, a give into the
                            // party, or a hand-over the receiver accepts in a dialog.
                            await TransferUtils.executeTransfer({
                                sourceActor, targetActor, item: sourceItem, quantity: selectedQuantity, hasQuantity
                            });
                            return;
                            
                        } else {
                            // A regular world item, or anything dragged in from
                            // outside a character. Resolved through
                            // `fromDropData` rather than the uuid alone because
                            // it accepts every drop shape core produces, then
                            // handed to the acquisition gate — this branch used
                            // to create the item outright, so the rung a GM set
                            // governed the tray's compendium search and not a
                            // drop onto a party card.
                            item = await Item.implementation.fromDropData(data);
                            if (!item) return;

                            const { outcome } = await ItemAcquisition.acquire(targetActor, item);
                            // A request or a refusal leaves the sheet untouched
                            // and has already said so in a toast.
                            if (outcome !== 'added') return;
                        }
                        break;

                    // Legacy drop shape: the v13 Items sidebar sends
                    // `{type: 'Item', uuid}` and lands in the case above. Kept
                    // for anything still emitting the old payload, and resolved
                    // by uuid — `game.items.get()` takes an id, so the uuid this
                    // arrives with never matched anything here.
                    case 'ItemDirectory': {
                        const { outcome } = await ItemAcquisition.acquire(targetActor, data.uuid);
                        if (outcome !== 'added') return;
                        break;
                    }

                    // Special case: Actor -> Actor item transfer
                    case 'Actor':
                        // Extract item data from drop event
                        const sourceActorId = data.id;
                        const itemId = data.data?.itemId || data.uuid?.split('.').pop();

                        const { sourceActor, sourceItem } = await resolveDroppedItem(data, sourceActorId, itemId);
                        if (!sourceActor || !sourceItem) {
                            showSquireToast('Could not find that item on its owner.', {
                                subtitle: 'Nothing was transferred.',
                                icon: 'fa-solid fa-triangle-exclamation',
                                color: '#e05c3c'
                            });
                            return;
                        }

                        // A packed container can't be handed over: dnd5e keeps
                        // containment on the child as `system.container`, so a
                        // copy on the target has an id its contents never point
                        // at. Refuse in front of the quantity dialog.
                        const containerBlocker = getTransferBlocker(sourceItem, sourceActor);
                        if (containerBlocker) {
                            showSquireToast('Unpack it first', {
                                subtitle: containerBlocker.message,
                                icon: 'fa-solid fa-box-open',
                                color: '#e0a53c'
                            });
                            return;
                        }
                        
                        const hasQuantity = sourceItem.system.quantity != null;
                        const selectedQuantity = await this._showTransferQuantityTool(sourceItem, sourceActor, targetActor);
                        if (selectedQuantity <= 0) return; // User cancelled

                        // One entry point picks the route: direct, a give into the
                        // party, or a hand-over the receiver accepts in a dialog.
                        await TransferUtils.executeTransfer({
                            sourceActor, targetActor, item: sourceItem, quantity: selectedQuantity, hasQuantity
                        });
                        return;
                        break;
                }
                
                // Re-render the party panel to reflect any changes
                this.render(this.element);
                
                // Also refresh the main tray if the active character was involved
                const panelManager = game.modules.get('coffee-pub-squire')?.api?.PanelManager;
                if (panelManager?.instance) {
                    const currentActorId = panelManager.currentActor?.id;
                    if (currentActorId === targetActor.id || 
                        (data.type === 'Actor' && data.id === currentActorId)) {
                        // Just update the inventory panel content, don't recreate the entire tray
                        if (panelManager.instance.inventoryPanel) {
                            await panelManager.instance.inventoryPanel.render(panelManager.instance.element);
                        }
                    }
                }
                
            } catch (error) {
                console.error('Error handling drop on character card:', error);
                ui.notifications.error("Failed to add item to character.");
            }
            });
        });

        // Handle individual character health bar clicks in the party tab
        // v13: Use nativeHtml instead of html
        nativeHtml.querySelectorAll('.party-card .party-hp-bar').forEach(hpBar => {
            const newHpBar = hpBar.cloneNode(true);
            hpBar.parentNode?.replaceChild(newHpBar, hpBar);
            newHpBar.addEventListener('click', async (event) => {
                event.preventDefault();
                event.stopPropagation();
                const partyCard = event.currentTarget.closest('.party-card');
                if (!partyCard) return;
                const tokenId = partyCard.dataset.tokenId;
                const token = canvas.tokens.placeables.find(t => t.id === tokenId);
                // Named rather than selected — a click on one member's health
                // bar shouldn't change what the user has selected on canvas.
                if (token?.actor) await openHealthWindow([token]);
            });
        });

        // Note: Handle party member icon clicks are handled by the handle manager, not the party panel

        // Note: Handle party member health bar clicks are handled by the handle manager, not the party panel
    }
    
    /**
     * Debounced re-render: multi-select bursts, token movement steps, and HP storms
     * each fire one hook per event — coalesce them into a single render pass.
     * @private
     */
    _scheduleRender() {
        if (!this.element) return;
        if (this._renderTimer) clearTrackedTimeout(this._renderTimer);
        this._renderTimer = trackModuleTimeout(() => {
            this._renderTimer = null;
            if (this.element) this.render(this.element);
        }, 100);
    }

    _onTokenUpdate(token, changes) {
        // Only re-render if the element exists
        if (this.element) {
            // Re-render if token position or visibility changes
            if (foundry.utils.hasProperty(changes, "x") || foundry.utils.hasProperty(changes, "y") || foundry.utils.hasProperty(changes, "hidden")) {
                this._scheduleRender();
            }
        }
    }

    _onActorUpdate(actor, changes) {
        // Only re-render if the element exists
        if (this.element) {
            // Re-render if HP changes
            if (foundry.utils.hasProperty(changes, "system.attributes.hp")) {
                this._scheduleRender();
            }
        }
    }

    _onControlToken(token, isControlled) {
        // Only re-render if the element exists
        if (this.element) {
            // Re-render to highlight the currently selected token
            this._scheduleRender();
        }
    }

    /**
     * Calculate healthbar status class based on HP values
     * @param {Object} hp - HP object with value and max properties
     * @returns {string} - CSS class name for healthbar status
     */
    /**
     * Everything the party card needs that is not already on the token.
     *
     * `disposition` is stamped for every token, including player characters:
     * disposition is a property of the TOKEN, so a PC placed hostile is a real
     * and worth-seeing state. Whether the badge is actually drawn is the
     * template's call — see the note there about not labelling the default.
     *
     * @private
     */
    _decorateToken(token) {
        if (token.actor?.system?.attributes?.hp) {
            token.healthbarStatus = this._calculateHealthbarStatus(token.actor.system.attributes.hp);
        }
        token.speedDisplay = this._getSpeedDisplay(token.actor);
        token.disposition = getTokenDisposition(token);
    }

    _calculateHealthbarStatus(hp) {
        return getHealthbarStatusClass(hp);
    }

    /**
     * Create standardized transfer data object
     * @param {string} transferId - Unique transfer identifier
     * @param {Actor} sourceActor - Source actor
     * @param {Actor} targetActor - Target actor
     * @param {Item} sourceItem - Item being transferred
     * @param {number} selectedQuantity - Quantity to transfer
     * @param {boolean} hasQuantity - Whether item has quantity property
     * @returns {Object} - Transfer data object
     */

    /**
     * Show the fixed-recipient Transfer Tool for an item transfer.
     * @param {Item} sourceItem - Item being transferred
     * @param {Actor} sourceActor - Source actor
     * @param {Actor} targetActor - Target actor
     * @returns {Promise<number>} - Selected quantity (0 if cancelled)
     */
    async _showTransferQuantityTool(sourceItem, sourceActor, targetActor) {
        const { selectTransferQuantityWithTool } = await import('./window-transfer-tool.js');
        return selectTransferQuantityWithTool({
            sourceActor,
            targetActor,
            item: sourceItem
        });
    }

    destroy() {
        // Clean up any pending debounced render
        if (this._renderTimer) {
            clearTrackedTimeout(this._renderTimer);
            this._renderTimer = null;
        }

        this.element = null;
    }

}
