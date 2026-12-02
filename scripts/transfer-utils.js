import { MODULE } from './const.js';
import { getTransferBlocker, showSquireToast, getActorDisplayName, isGroupActor, moveItem } from './helpers.js';
import { transferComplete } from './manager-cards.js';
import { requestItemTransfer, handOverItem } from './manager-transfer-request.js';
import { postGmCard } from './manager-gm-cards.js';

export class TransferUtils {
    /**
     * Move an item from one actor to another, by whichever route the caller is
     * entitled to. The one entry point every panel and menu uses.
     *
     *   owns both          moved here, at once
     *   into a party       given through the GM — nobody has to accept
     *   anyone else        handed over: the GM approves if the world wants it,
     *                      the receiver accepts in a dialog on their screen
     *
     * A hand-over is NOT awaited. It can take as long as two people's answers,
     * and a window that started it should be free to close; its toasts report
     * how it went.
     *
     * @param {Object} params
     * @param {Actor} params.sourceActor
     * @param {Actor} params.targetActor
     * @param {Item} params.item
     * @param {number} [params.quantity=1]
     * @param {boolean} [params.hasQuantity=false] - Whether the item has a quantity to split
     * @returns {Promise<boolean>} false when it was refused before anything started
     */
    static async executeTransfer({ sourceActor, targetActor, item, quantity = 1, hasQuantity = false }) {
        // A packed container can't be handed over — see getTransferBlocker. This
        // is the programmatic entry point, so the panels' own guards don't cover
        // callers that arrive here directly.
        const containerBlocker = getTransferBlocker(item, sourceActor);
        if (containerBlocker) {
            showSquireToast('Unpack it first', {
                subtitle: containerBlocker.message,
                icon: 'fa-solid fa-box-open',
                color: '#e0a53c'
            });
            return false;
        }

        // A PARTY HAS NOBODY TO ACCEPT. A group actor is either owned by every
        // player, so any of them could answer for it, or by none, so nobody
        // could. Putting something in the shared stash is a give, not an
        // offer: direct if you can write to both, otherwise the GM does it.
        if ((sourceActor.isOwner && targetActor.isOwner) || isGroupActor(targetActor)) {
            return this.executeTransferWithPermissions(sourceActor, targetActor, item, quantity, hasQuantity);
        }

        handOverItem({ sourceActor, targetActor, item, quantity: hasQuantity ? quantity : 1 })
            .catch(error => console.error('Coffee Pub Squire | Hand-over failed:', error));
        return true;
    }

    /**
     * Execute transfer with permission checking (for direct transfers)
     * @param {Actor} sourceActor - Source actor
     * @param {Actor} targetActor - Target actor
     * @param {Item} item - Item to transfer
     * @param {number} quantity - Quantity to transfer
     * @param {boolean} hasQuantity - Whether item has quantity
     */
    static async executeTransferWithPermissions(sourceActor, targetActor, item, quantity, hasQuantity) {
        const hasSourcePermission = sourceActor.isOwner;
        const hasTargetPermission = targetActor.isOwner;
        
        if (hasSourcePermission && hasTargetPermission) {
            // Direct transfer - user has permissions on both actors
            return this._completeItemTransfer(sourceActor, targetActor, item, quantity, hasQuantity);
        }

        // Through a GM, who checks that we are entitled to give this away
        // before doing it. See manager-transfer-request.js. The GM moves it and
        // says nothing, so the card saying it happened is sent from here.
        const given = await requestItemTransfer({ sourceActor, targetActor, item, quantity, hasQuantity });
        if (given) await this._sendTransferCompletionMessages(sourceActor, targetActor, item, quantity, hasQuantity);
        return given;
    }

    /**
     * Complete the actual item transfer (direct transfer)
     * @param {Actor} sourceActor - Source actor
     * @param {Actor} targetActor - Target actor
     * @param {Item} item - Item to transfer
     * @param {number} quantity - Quantity to transfer
     * @param {boolean} hasQuantity - Whether item has quantity
     */
    static async _completeItemTransfer(sourceActor, targetActor, item, quantity, hasQuantity) {
        // Container guard at the mutation, not only at the drop handlers.
        // Entry-point checks are for giving a good message early; this is the
        // one that cannot be routed around, whichever path got here.
        const packed = getTransferBlocker(item, sourceActor);
        if (packed) {
            showSquireToast('Unpack it first', {
                subtitle: packed.message,
                icon: 'fa-solid fa-box-open',
                color: '#e0a53c'
            });
            return false;
        }

        // Blacksmith re-checks the quantity against the live item inside its
        // lock — the number came from a dialog and the stack may have been
        // spent since — and merges into a matching stack on the target.
        const result = await moveItem({
            sourceActor, targetActor,
            itemId: item.id,
            // Undefined moves the whole row, which is what a caller that says
            // the item has no quantity to split has always meant.
            quantity: hasQuantity ? quantity : undefined
        });

        if (!result?.ok) {
            const short = result?.code === 'INSUFFICIENT_QUANTITY';
            showSquireToast(short ? 'Not enough left' : 'Could not move it', {
                subtitle: short
                    ? `${getActorDisplayName(sourceActor)} no longer has ${quantity} ${item.name}.`
                    : `${item.name} could not be moved (${result?.code ?? 'unknown error'}).`,
                icon: 'fa-solid fa-triangle-exclamation',
                color: '#e05c3c'
            });
            return false;
        }

        // Mark as newly added
        const panels = game.modules.get(MODULE.ID)?.api?.PanelManager;
        if (panels && result.targetItemId) panels.newlyAddedItems.set(result.targetItemId, Date.now());

        await this._sendTransferCompletionMessages(sourceActor, targetActor, item, quantity, hasQuantity);
        return true;
    }

    /**
     * One card, whispered to everyone involved.
     *
     * This used to send a "You sent…" card to the source's owners and a
     * separate "You received…" card to the target's, plus a GM copy — up to
     * three messages describing one event, and every GM saw all of them. The
     * third-person wording reads correctly for all three audiences, so one
     * message says the same thing once.
     */
    static async _sendTransferCompletionMessages(sourceActor, targetActor, item, quantity, hasQuantity) {
        const activeOwners = actor => game.users.filter(user =>
            actor.ownership?.[user.id] >= CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER && user.active && !user.isGM);

        const receiverIds = [...new Set([
            ...activeOwners(sourceActor).map(u => u.id),
            ...activeOwners(targetActor).map(u => u.id),
            ...game.users.filter(u => u.isGM).map(u => u.id)
        ])];
        if (!receiverIds.length) return;

        const payload = {
            sourceActorId: sourceActor.id,
            sourceActorName: getActorDisplayName(sourceActor),
            targetActorId: targetActor.id,
            targetActorName: getActorDisplayName(targetActor),
            itemId: item.id,
            itemName: item.name,
            quantity,
            hasQuantity,
            isPlural: quantity > 1,
            receiverIds
        };

        try {
            // A player cannot whisper on someone else's behalf, so a GM posts
            // it. If no GM can answer, post what we can from here — it reaches
            // only whoever is looking, which is better than silence.
            if (!await postGmCard('transferComplete', payload)) {
                await transferComplete({
                    ...payload,
                    speaker: ChatMessage.getSpeaker({ actor: sourceActor }),
                    whisper: receiverIds
                });
            }
        } catch (error) {
            console.error('Coffee Pub Squire | Error creating transfer complete chat message:', error);
        }
    }
}
