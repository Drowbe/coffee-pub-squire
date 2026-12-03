import { MODULE } from './const.js';
import { showSquireToast, getBlacksmith } from './helpers.js';
import { ammoApproved, ammoDenied, ammoFailed, name, sentence } from './manager-cards.js';
import { askGMToApprove, itemSummary, APPROVAL_TIMEOUT_MS } from './manager-gm-approval.js';

/** The restock op. Module-prefixed, as `gmRequest` requires. */
const OP_AMMO = `${MODULE.ID}.ammo-request`;

/** Why a restock came back without ammunition, in words a player can act on. */
const AMMO_REASONS = {
    NO_ACTIVE_GM: 'No GM is online to approve it.',
    NOT_YOURS: 'That character is not yours.',
    NO_ACTOR: 'The character could not be found.',
    NO_WEAPON: 'The weapon could not be found.',
    NOT_NEEDED: 'It no longer needs restocking.',
    ADD_FAILED: 'The ammunition could not be added.',
    EXPIRED: 'The GM did not answer in time.',
    TIMEOUT: 'The GM did not answer in time.',
    UNKNOWN_OP: 'The GM is running an older version of Squire.',
    IDENTITY_UNVERIFIED: 'Squire could not prove who was asking, so it did not ask.'
};

/**
 * Statblock usability checks and repairs.
 *
 * NPCs are routinely imported or hand-built with a bow and no arrows, a crossbow
 * and no bolts, or a slot-casting spell list and no spell slots. Each of those
 * makes the item unusable at the moment someone clicks it, which is the worst
 * possible time to discover it. These checks find them up front and can repair
 * them in one click.
 *
 * Everything here derives from the dnd5e system's own configuration rather than
 * hardcoded pairings — `system.ammunitionOptions` already knows arrows go with
 * bows and bolts with crossbows, `CONFIG.DND5E.spellcasting` already knows which
 * casting methods consume slots, and `CONFIG.DND5E.ammoIds` already knows where
 * the standard ammunition items live.
 *
 * GM-facing only: these are authoring problems, and "this monster has no arrows"
 * is not information a player should be handed.
 */

// Weapons whose ammunition subtype isn't explicitly set still imply one. dnd5e
// only records `system.ammunition.type` when the author bothered; without it any
// ammo item satisfies the weapon, so we have to infer what to *create*.
const BASE_ITEM_AMMO_TYPE = {
    blowgun: 'blowgunNeedle',
    handcrossbow: 'crossbowBolt',
    heavycrossbow: 'crossbowBolt',
    lightcrossbow: 'crossbowBolt',
    longbow: 'arrow',
    shortbow: 'arrow',
    sling: 'slingBullet'
};

export const STATBLOCK_ISSUES = {
    AMMO_MISSING: 'ammo-missing',
    AMMO_EMPTY: 'ammo-empty',
    SPELL_SLOTS_MISSING: 'spell-slots-missing'
};

/** The repairs a restock request can ask for. Spell slots are a GM fix, never a request. */
const AMMO_ISSUES = [STATBLOCK_ISSUES.AMMO_MISSING, STATBLOCK_ISSUES.AMMO_EMPTY];

export class StatblockUtility {

    /**
     * The three questions this utility answers are NOT the same question, and
     * conflating them is how a GM authoring aid turns into something that writes
     * to a player's sheet.
     *
     *   canWarnFor    may this user SEE problems on this actor
     *   canRepairFor  may this user FIX them
     *   canAutoFixFor may they be fixed without anyone asking
     *
     * For an NPC all three collapse to "GM, warnings on" — the GM owns the
     * statblock and repairing it is authoring. For a player character they come
     * apart completely: the owner sees their own empty quiver, only the GM can
     * act on it, and nothing is ever automatic.
     */
    static _isRepairable(actor) {
        // A compendium actor can't be repaired and isn't in play.
        if (!actor) return false;
        return !(actor.pack || (actor.collection && actor.collection.locked));
    }

    static _setting(key) {
        try {
            return game.settings.get(MODULE.ID, key);
        } catch (error) {
            return false;
        }
    }

    /** Whether this user should see warnings on this actor at all. */
    static canWarnFor(actor) {
        if (!this._isRepairable(actor)) return false;

        if (actor.type === 'character') {
            // Their own characters only. The tray follows canvas selection, so
            // without this a player who can select another PC's token would get
            // a badge about someone else's ammunition.
            if (!actor.isOwner) return false;
            return this._setting('inventoryWarnings');
        }

        // NPC statblock warnings stay a GM authoring aid.
        if (!game.user.isGM) return false;
        return this._setting('statblockShowWarnings');
    }

    /**
     * Whether this user may carry out a repair.
     *
     * GM only, for characters as well as NPCs, and deliberately not "whoever has
     * permission". A player owns their character and Foundry would happily let
     * them create the arrows themselves — but restocking is a table decision,
     * not a permissions one. The GM may want them to have searched the area, or
     * to have stocked up before the fight.
     */
    static canRepairFor(actor) {
        return game.user.isGM && this._isRepairable(actor);
    }

    /**
     * Whether repairs may be applied unattended.
     *
     * NPCs only. Auto-fix exists to save the GM doing at the table what they
     * would have done anyway while building the statblock; on a player character
     * the same write invents equipment nobody acquired, and it would happen the
     * moment their tray opened.
     */
    static canAutoFixFor(actor) {
        return this.canRepairFor(actor)
            && actor.type !== 'character'
            && this._setting('statblockAutoFix');
    }


    static getAmmoQuantity() {
        try {
            return Math.max(1, Number(game.settings.get(MODULE.ID, 'statblockAmmoQuantity')) || 20);
        } catch (error) {
            return 20;
        }
    }

    /* ---------------------------------------------------------------- */
    /*  Detection                                                        */
    /* ---------------------------------------------------------------- */

    /**
     * Which ammunition subtype a weapon needs, or null if it needs none.
     * Prefers the weapon's explicit declaration and falls back to its base item.
     */
    static getRequiredAmmoType(weapon) {
        if (weapon?.type !== 'weapon') return null;
        if (!weapon.system?.properties?.has?.('amm')) return null;
        return weapon.system.ammunition?.type
            || BASE_ITEM_AMMO_TYPE[weapon.system.type?.baseItem]
            || 'arrow';
    }

    /**
     * Ammunition issues for a single weapon.
     *
     * `system.ammunitionOptions` is dnd5e's own resolver: it returns [] unless the
     * weapon carries the `amm` property, filters the actor's consumables down to
     * ammo matching the weapon's declared subtype, and flags entries with no
     * quantity as `disabled`. Using it means subtype matching stays correct
     * without us maintaining a weapon→ammo table.
     */
    /**
     * How to refer to the actor in a warning.
     *
     * The same sentence is read by a GM auditing a monster and by a player
     * looking at their own character, so "this creature has none" is wrong half
     * the time.
     */
    static _subjectFor(actor) {
        if (actor?.type !== 'character') return { subject: 'this creature', verb: 'has' };
        // The owner reading about their own character.
        if (actor.isOwner && !game.user.isGM) return { subject: 'you', verb: 'have' };
        return { subject: actor.name, verb: 'has' };
    }

    /** A readable name for an ammunition subtype ("Arrows", "Bolts", ...). */
    static getAmmoLabel(ammoType) {
        const typeLabel = CONFIG.DND5E?.consumableTypes?.ammo?.subtypes?.[ammoType];
        return typeLabel ? game.i18n.localize(typeLabel) : 'ammunition';
    }

    static getWeaponIssues(actor, weapon) {
        if (!actor || weapon?.type !== 'weapon') return [];
        if (!weapon.system?.properties?.has?.('amm')) return [];

        const { subject, verb } = this._subjectFor(actor);
        const options = weapon.system.ammunitionOptions ?? [];
        const ammoType = this.getRequiredAmmoType(weapon);
        const ammoLabel = this.getAmmoLabel(ammoType);

        if (options.length === 0) {
            return [{
                type: STATBLOCK_ISSUES.AMMO_MISSING,
                itemId: weapon.id,
                itemName: weapon.name,
                ammoType,
                message: `${weapon.name} requires ${ammoLabel} but ${subject} ${verb} none.`,
                fixLabel: `Add ${ammoLabel}`
            }];
        }

        if (options.every(option => option.disabled)) {
            return [{
                type: STATBLOCK_ISSUES.AMMO_EMPTY,
                itemId: weapon.id,
                itemName: weapon.name,
                ammoType,
                ammoItemId: options[0]?.item?.id ?? options[0]?.value,
                message: `${weapon.name} is out of ${ammoLabel}.`,
                fixLabel: `Restock ${ammoLabel}`
            }];
        }

        return [];
    }

    /**
     * Whether a casting method draws on spell slots, and which pool it uses.
     * Read from CONFIG so at-will/innate/ritual stay silent — they need no slots
     * and make up most modern statblocks — and so homebrew methods registered by
     * other modules are handled without a code change here.
     */
    static getSlotModel(method) {
        const model = CONFIG.DND5E?.spellcasting?.[method];
        if (!model) return null;
        // `slots` is a getter on instantiated method models. Slotless methods
        // (at-will, innate, ritual) are plain config entries with neither it nor
        // a slot table, so fall back to the table when the getter is absent.
        const providesSlots = model.slots ?? !!model.table;
        return providesSlots ? model : null;
    }

    /**
     * The lowest caster level that grants a slot of the given spell level.
     * Inverts dnd5e's own slot table rather than assuming the 5e progression.
     */
    static getRequiredCasterLevel(spellLevel) {
        const table = CONFIG.DND5E?.SPELL_SLOT_TABLE ?? [];
        for (let i = 0; i < table.length; i++) {
            if ((table[i]?.length ?? 0) >= spellLevel) return i + 1;
        }
        return table.length || 20;
    }

    /**
     * Spell-slot issues for an actor, reported against the highest-level spell
     * that can't be cast. One issue rather than one per spell: the repair is a
     * single caster-level field, so nine separate warnings would all be the
     * same fix.
     */
    static getSpellIssues(actor) {
        if (!actor?.system?.spells) return [];

        const spells = actor.items.filter(item => item.type === 'spell');
        if (!spells.length) return [];

        const unusable = [];
        for (const spell of spells) {
            const level = Number(spell.system?.level) || 0;
            // Cantrips never consume a slot.
            if (level < 1) continue;

            const model = this.getSlotModel(spell.system?.method);
            if (!model) continue;

            const key = model.getSpellSlotKey?.(level) ?? `spell${level}`;
            const pool = actor.system.spells[key];
            if ((Number(pool?.max) || 0) === 0) {
                unusable.push({ spell, level, key, method: spell.system.method });
            }
        }

        if (!unusable.length) return [];

        const highest = unusable.reduce((a, b) => (b.level > a.level ? b : a));
        const names = unusable.map(u => u.spell.name);
        const requiredLevel = this.getRequiredCasterLevel(highest.level);

        // The repair sets the NPC caster level, which dnd5e only feeds into the
        // standard multi-level `spell` progression. A pact-magic NPC with no
        // slots is still worth reporting, but we can't correctly repair it from
        // one field — flag it and let the GM set pact slots on the sheet.
        const canFix = unusable.every(u => u.method === 'spell');

        return [{
            type: STATBLOCK_ISSUES.SPELL_SLOTS_MISSING,
            itemIds: unusable.map(u => u.spell.id),
            itemId: highest.spell.id,
            itemName: highest.spell.name,
            spellLevel: highest.level,
            requiredLevel,
            canFix,
            message: `${names.length === 1 ? names[0] : `${names.length} spells`} cannot be cast — this creature has no level ${highest.level} spell slots.`,
            fixLabel: canFix
                ? `Grant spell slots (caster level ${requiredLevel})`
                : 'Set pact slots on the sheet — Squire cannot infer them'
        }];
    }

    /** Every issue on an actor. */
    static getIssues(actor) {
        if (!this.canWarnFor(actor)) return [];
        try {
            const weaponIssues = actor.items
                .filter(item => item.type === 'weapon')
                .flatMap(weapon => this.getWeaponIssues(actor, weapon));

            // Ammunition only for player characters. The spell-slot check asks
            // "can every known spell be cast right now", which for a statblock
            // means it is broken and for a character is routine: a wizard scribes
            // spells above their casting level, a multiclass or a feat grants one
            // with no matching slots. It would fire constantly and correctly
            // teach people to ignore the badge.
            if (actor.type === 'character') return weaponIssues;

            return [...weaponIssues, ...this.getSpellIssues(actor)];
        } catch (error) {
            console.error(`${MODULE.ID}: Error checking statblock:`, error);
            return [];
        }
    }

    /**
     * Issues indexed by the item id a badge should hang off, so a panel can look
     * up its row in O(1) instead of re-running detection per item. Spell-slot
     * issues are attached to every affected spell, since the GM may only have
     * one of them favorited.
     */
    static getIssueMap(actor) {
        const map = new Map();
        for (const issue of this.getIssues(actor)) {
            for (const id of issue.itemIds ?? [issue.itemId]) {
                if (!map.has(id)) map.set(id, []);
                map.get(id).push(issue);
            }
        }
        return map;
    }

    /** Escape text destined for an HTML attribute (item names are user data). */
    static _escapeAttr(text) {
        return String(text ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    /**
     * Badge view-model for one item row, or null when the item is fine.
     * Shared by the Favorites, Weapons, and Spells panels so all three describe
     * the same problem identically.
     */
    static getBadge(issues, actor = null) {
        if (!issues?.length) return null;

        const body = issues.map(issue => this._escapeAttr(issue.message)).join('<br>');

        // A player is being told what is wrong and offered a way to ask; a GM is
        // being offered the repair itself. Promising "click to fix" to someone
        // whose click opens a request would be a lie about what happens next.
        const canRepair = actor ? this.canRepairFor(actor) : true;
        const isCharacter = actor?.type === 'character';
        const title = isCharacter ? 'Inventory Problem' : 'Statblock Problem';

        if (!canRepair) {
            return {
                // `canFix` drives the `no-fix` class, and the click handler
                // returns early on it — a request is still an action, so this
                // stays clickable.
                canFix: true,
                tooltip: `<strong>${title}</strong><br>${body}<br><em>Click to ask the GM</em>`
            };
        }

        const canFix = issues.every(issue => issue.canFix !== false);
        const action = canFix
            ? `Click to fix: ${this._escapeAttr(issues[0].fixLabel)}`
            : this._escapeAttr(issues[0].fixLabel);
        return {
            canFix,
            tooltip: `<strong>${title}</strong><br>${body}<br><em>${action}</em>`
        };
    }

    /**
     * Attach a delegated click handler that repairs the clicked row's item and
     * refreshes the open panels. Shared by every panel that renders a badge.
     *
     * `signal` is optional because the panels don't agree on teardown: Favorites
     * uses an AbortController, Weapons and Spells push onto a handler array. The
     * handler is returned so the latter can register it for their own cleanup.
     *
     * @returns {Function|undefined} the attached listener
     */
    static activateBadgeListener(panel, actor, signal) {
        if (!panel || !actor) return;
        const handler = async (event) => {
            const badge = event.target.closest('.statblock-warning');
            if (!badge) return;
            event.preventDefault();
            event.stopPropagation();
            if (badge.classList.contains('no-fix')) return;

            const row = badge.closest('.panel-item');
            const itemId = row?.dataset.itemId;
            if (!itemId) return;

            // Guard against a double click firing two creates before the first
            // repair has re-rendered the row away.
            if (badge.dataset.processing === 'true') return;
            badge.dataset.processing = 'true';

            try {
                const issues = this.getIssueMap(actor).get(itemId) ?? [];

                // A player clicking their own empty quiver is asking, not
                // fixing. Restocking is a table decision — the GM may want them
                // to have searched the area, or to have stocked up before the
                // fight — so the click sends a request and the GM decides.
                if (!this.canRepairFor(actor)) {
                    for (const issue of issues) await this.requestRepair(actor, issue);
                    return;
                }

                let applied = 0;
                for (const issue of issues) {
                    if (await this.fixIssue(actor, issue)) applied++;
                }
                if (applied > 0) {
                    showSquireToast(`Repaired ${applied} statblock ${applied === 1 ? 'issue' : 'issues'} on ${actor.name}.`, {
                        icon: 'fa-solid fa-wrench'
                    });
                    await this.refreshPanels();
                }
            } finally {
                badge.dataset.processing = 'false';
            }
        };

        panel.addEventListener('click', handler, signal ? { signal } : undefined);
        return handler;
    }

    /**
     * Refresh the badge-bearing panels when a change to ONE item could clear a
     * warning on ANOTHER.
     *
     * The panel hooks refresh by asking "where does the changed item appear",
     * which is right for the item's own row and wrong for these warnings: an
     * ammunition warning hangs off the WEAPON, so restocking arrows changes a
     * consumable while the stale badge sits on a bow. Neither the weapons panel
     * (the arrows aren't a weapon) nor favourites (the arrows aren't favourited)
     * would re-render, and the badge survived until the tray was rebuilt.
     *
     * @param {Item} item  the item that changed
     */
    static async refreshIfWarningsAffected(item) {
        const actor = item?.parent;
        if (!(actor instanceof Actor)) return;

        // Ammunition is the only cross-item warning today. Narrow on purpose:
        // this runs on every item write, and a blanket refresh would re-render
        // four panels whenever anything at all changed.
        if (item.type !== 'consumable') return;
        if (!this.canWarnFor(actor)) return;

        // Only the actor the tray is showing owns these panels.
        const { PanelManager } = await import('./manager-panel.js');
        if (PanelManager.currentActor?.id !== actor.id) return;

        await this.refreshPanels();
    }

    /** Re-render the panels a repair can change. */
    static async refreshPanels() {
        const { PanelManager } = await import('./manager-panel.js');
        const instance = PanelManager.instance;
        if (!instance) return;
        for (const panel of [instance.favoritesPanel, instance.weaponsPanel, instance.spellsPanel, instance.inventoryPanel]) {
            if (panel?.element) await panel.render(panel.element);
        }
    }

    /* ---------------------------------------------------------------- */
    /*  Repair                                                           */
    /* ---------------------------------------------------------------- */

    /**
     * Apply a single repair.
     *
     * These write to actor content, which Squire otherwise leaves strictly alone.
     * That's deliberate and narrow: a repair only ever runs from an explicit GM
     * click or the opt-in auto-fix setting, only adds what the statblock already
     * says it needs, and never removes or rebalances anything.
     *
     * @returns {Promise<boolean>} whether the repair was applied
     */
    static async fixIssue(actor, issue) {
        if (!actor || !issue) return false;
        if (!game.user.isGM) return false;
        if (actor.pack || (actor.collection && actor.collection.locked)) return false;

        if (issue.canFix === false) return false;

        try {
            switch (issue.type) {
                case STATBLOCK_ISSUES.AMMO_MISSING:
                    return await this._fixMissingAmmo(actor, issue);
                case STATBLOCK_ISSUES.AMMO_EMPTY:
                    return await this._fixEmptyAmmo(actor, issue);
                case STATBLOCK_ISSUES.SPELL_SLOTS_MISSING:
                    return await this._fixMissingSpellSlots(actor, issue);
                default:
                    return false;
            }
        } catch (error) {
            console.error(`${MODULE.ID}: Error repairing statblock issue:`, error);
            ui.notifications.error(`Squire: could not repair ${issue.itemName ?? 'statblock'} — see console.`);
            return false;
        }
    }

    /**
     * Ask the GM to restock, and say what came back. Mirrors the item request,
     * because it is the same decision wearing different clothes: whether this
     * character may have this equipment now.
     *
     * Sends the actor's uuid and the weapon's id only. The GM's client
     * re-detects what the weapon needs rather than trusting this client's
     * description of it.
     *
     * @returns {Promise<boolean>} whether the ammunition was added
     */
    static async requestRepair(actor, issue) {
        if (!AMMO_ISSUES.includes(issue?.type)) return false;

        const ammoLabel = this.getAmmoLabel(issue.ammoType);
        const stackKey = `squire-ammo-request-${issue.itemId}`;
        const blacksmith = getBlacksmith();
        if (!blacksmith?.gmRequest?.request) {
            showSquireToast('Cannot ask the GM', {
                subtitle: 'Approval needs a newer Coffee Pub Blacksmith.',
                icon: 'fa-solid fa-triangle-exclamation',
                color: '#e05c3c'
            });
            return false;
        }

        showSquireToast(`Requested ${ammoLabel}`, {
            subtitle: 'Waiting for the GM…',
            icon: 'fa-solid fa-hourglass-half',
            stackKey
        });

        const result = await blacksmith.gmRequest.request(OP_AMMO, {
            actorUuid: actor.uuid,
            weaponId: issue.itemId
        }, { timeout: APPROVAL_TIMEOUT_MS });

        if (result?.ok && result.approved) {
            showSquireToast(`Restocked ${ammoLabel}`, {
                subtitle: 'The GM approved it.',
                icon: 'fa-solid fa-circle-check',
                stackKey
            });
            return true;
        }

        showSquireToast(ammoLabel, {
            subtitle: result?.ok ? 'The GM did not approve this request.' : (AMMO_REASONS[result?.code] ?? 'The request failed.'),
            icon: 'fa-solid fa-ban',
            color: '#e05c3c',
            stackKey
        });
        return false;
    }

    /**
     * The GM's side of a restock. Registered on EVERY client, not only a GM's:
     * any client can become the answering GM, and one that registered nothing
     * answers UNKNOWN_OP.
     */
    static registerRequestOp() {
        const blacksmith = getBlacksmith();
        if (!blacksmith?.gmRequest?.registerOp) return false;

        blacksmith.gmRequest.registerOp({
            op: OP_AMMO,
            module: MODULE.ID,
            handler: (payload, user) => this._answerRestock(payload, user)
        });
        return true;
    }

    /**
     * Ask, then carry out the GM's decision and record it.
     *
     * `payload` is untrusted; `user` is not. The actor is re-resolved and the
     * weapon's needs re-detected here, both before asking and after.
     */
    static async _answerRestock(payload, user) {
        const actor = await fromUuid(payload?.actorUuid);
        if (!actor) return { ok: false, code: 'NO_ACTOR' };
        if (!actor.testUserPermission(user, 'OWNER')) return { ok: false, code: 'NOT_YOURS' };

        const weapon = actor.items.get(payload?.weaponId);
        if (!weapon) return { ok: false, code: 'NO_WEAPON' };

        const needs = () => this.getWeaponIssues(actor, weapon)
            .filter(issue => AMMO_ISSUES.includes(issue.type));
        const [first] = needs();
        if (!first) return { ok: false, code: 'NOT_NEEDED' };

        const escape = foundry.utils.escapeHTML;
        const ammoLabel = this.getAmmoLabel(first.ammoType);
        const quantity = this.getAmmoQuantity();

        const decision = await askGMToApprove({
            title: 'Ammunition Request',
            content: itemSummary({ img: weapon.img, name: weapon.name, detail: `Out of ${ammoLabel}` })
                + `<p><strong>${escape(actor.name)}</strong> is out of ammunition for this. `
                + `Approving adds ${quantity} ${escape(ammoLabel)}.</p>`,
            user
        });
        if (decision === 'expired') return { ok: false, code: 'EXPIRED' };

        const whisper = [user.id, ...game.users.filter(u => u.isGM).map(u => u.id)];
        const speaker = { alias: 'System' };
        const failed = async (reason, code) => {
            await ammoFailed({ reason, whisper, speaker });
            return { ok: false, code };
        };

        if (decision !== 'approved') {
            await ammoDenied({ ammoLabel, whisper, speaker });
            return { ok: true, approved: false };
        }

        try {
            // The dialog may have sat open while the character was reassigned,
            // or while the player bought arrows.
            if (!actor.testUserPermission(user, 'OWNER')) {
                return failed(sentence(name(user.name), ' no longer owns ', name(actor.name),
                                       ', so no ', name(ammoLabel), ' was added.'), 'NOT_YOURS');
            }

            const issues = needs();
            if (!issues.length) {
                return failed(sentence(name(actor.name), ' no longer needs ', name(ammoLabel), '.'), 'NOT_NEEDED');
            }

            let applied = 0;
            for (const issue of issues) {
                if (await this.fixIssue(actor, issue)) applied++;
            }
            if (!applied) {
                return failed(sentence(name(ammoLabel), ' could not be added to ', name(actor.name), '.'), 'ADD_FAILED');
            }

            await ammoApproved({ actorName: actor.name, quantity, ammoLabel, whisper, speaker });
            await this.refreshPanels();
            return { ok: true, approved: true };
        } catch (error) {
            console.error(`${MODULE.ID}: Failed to resolve ammo request:`, error);
            return failed(sentence('Something went wrong adding ', name(ammoLabel),
                                   ' to ', name(actor.name), '.'), 'ADD_FAILED');
        }
    }

    static async _fixMissingAmmo(actor, issue) {
        const uuid = CONFIG.DND5E?.ammoIds?.[issue.ammoType];
        if (!uuid) {
            ui.notifications.warn(`Squire: no standard item is configured for ${issue.ammoType}; add it manually.`);
            return false;
        }

        const source = await fromUuid(uuid);
        if (!source) {
            ui.notifications.warn('Squire: the dnd5e equipment compendium is unavailable, so ammunition could not be added.');
            return false;
        }

        const data = source.toObject();
        data.system.quantity = this.getAmmoQuantity();
        delete data._id;
        await actor.createEmbeddedDocuments('Item', [data]);
        return true;
    }

    static async _fixEmptyAmmo(actor, issue) {
        const ammo = actor.items.get(issue.ammoItemId);
        if (!ammo) return false;
        await ammo.update({ 'system.quantity': this.getAmmoQuantity() });
        return true;
    }

    static async _fixMissingSpellSlots(actor, issue) {
        // For an NPC with no spellcasting class, dnd5e derives the entire slot
        // table from this one field (Actor5e#_prepareSpellcasting), so setting it
        // is the correct repair — writing per-level overrides would fight the
        // system's own derivation.
        const current = Number(actor.system?.attributes?.spell?.level) || 0;
        if (current >= issue.requiredLevel) return false;
        await actor.update({ 'system.attributes.spell.level': issue.requiredLevel });
        return true;
    }

    /**
     * Repair every issue on an actor, re-detecting between passes so that one
     * fix resolving several problems doesn't cause redundant writes.
     * @returns {Promise<number>} how many repairs were applied
     */
    static async fixAll(actor) {
        let applied = 0;
        // Bounded: each pass must fix at least one issue or we stop, so a repair
        // that doesn't clear its own detection can't spin.
        for (let pass = 0; pass < 10; pass++) {
            const issues = this.getIssues(actor);
            if (!issues.length) break;
            const before = applied;
            for (const issue of issues) {
                if (await this.fixIssue(actor, issue)) applied++;
            }
            if (applied === before) break;
        }
        return applied;
    }

    /**
     * Auto-repair on actor selection when the GM has opted in.
     */
    static async autoFixIfEnabled(actor) {
        if (!this.canAutoFixFor(actor)) return 0;

        const applied = await this.fixAll(actor);
        if (applied > 0) {
            showSquireToast(`Repaired ${applied} statblock ${applied === 1 ? 'issue' : 'issues'} on ${actor.name}.`, {
                icon: 'fa-solid fa-wrench'
            });
        }
        return applied;
    }
}
