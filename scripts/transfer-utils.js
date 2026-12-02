import { MODULE, SQUIRE } from './const.js';
import { getTransferBlocker, showSquireToast, getActorDisplayName, isGroupActor, moveItem } from './helpers.js';
import {
    transferRequestGMApproval, transferRequestReceiver, transferRequestSender, transferComplete
} from './manager-cards.js';
import { requestItemTransfer, offerItemTransfer } from './manager-transfer-request.js';
import { postGmCard } from './manager-gm-cards.js';

export class TransferUtils {
    /**
     * Execute a complete item transfer flow
     * @param {Object} params - Transfer parameters
     * @param {Actor} params.sourceActor - Source actor
     * @param {Actor} params.targetActor - Target actor  
     * @param {Item} params.item - Item to transfer
     * @param {number} [params.quantity=1] - Quantity to transfer
     * @param {boolean} [params.hasQuantity=false] - Whether item has quantity
     * @param {Object} [params.context] - Additional context for the transfer
     */
    static async executeTransfer({ sourceActor, targetActor, item, quantity = 1, hasQuantity = false, context = {} }) {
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

        // A PARTY HAS NOBODY TO ACCEPT. The offer below waits for the target's
        // owner to say yes, but a group actor is either owned by every player
        // — so every one of them gets the card and the first click wins — or by
        // none, so no card goes out and the offer quietly expires. Putting
        // something in the shared stash is a give, not an offer: direct if you
        // can write to both, otherwise the GM does it for you.
        if (isGroupActor(targetActor)) {
            return this.executeTransferWithPermissions(sourceActor, targetActor, item, quantity, hasQuantity);
        }

        // Create transfer data structure
        const transferId = `transfer_${Date.now()}`;
        const transferData = this._createTransferData(transferId, sourceActor, targetActor, item, quantity, hasQuantity);
        
        // Check permissions (same logic as working drag-and-drop code)
        const hasSourcePermission = sourceActor.isOwner;
        const hasTargetPermission = targetActor.isOwner;
        
        // Use same logic as drag-and-drop: if no permission to source OR target, use approval flow
        if (!hasSourcePermission || !hasTargetPermission) {
            const gmApprovalRequired = game.settings.get(MODULE.ID, 'transfersGMApproves');

            // RECORD THE OFFER FIRST, on the source actor, before anyone is
            // invited to accept it. This is what lets the receiver's acceptance
            // be proved rather than trusted: they own the target and can forge
            // anything that lives there or on the request card, but they cannot
            // write to the sender's actor. If it does not stick, nobody is
            // asked — an offer that cannot be verified must not be offered.
            const offered = await offerItemTransfer({
                transferId, sourceActor, targetActor, item, quantity
            });
            if (!offered) return false;

            // Send waiting message to sender
            await this._sendTransferSenderMessage(sourceActor, targetActor, item, quantity, hasQuantity, transferId, transferData, gmApprovalRequired);
            
            if (gmApprovalRequired) {
                // Send to GM for approval first
                await this._sendGMTransferNotification(sourceActor, targetActor, item, quantity, hasQuantity, transferId, transferData);
            } else {
                // Send directly to receiver
                await this._sendTransferReceiverMessage(sourceActor, targetActor, item, quantity, hasQuantity, transferId, transferData);
            }
            return true;
        } else {
            // User has permission to both actors - use direct transfer (same as drag-and-drop)
            return this.executeTransferWithPermissions(sourceActor, targetActor, item, quantity, hasQuantity);
        }
    }

    /**
     * Check if the target player is online
     */
    static _isTargetPlayerOnline(targetActor) {
        // Get all users who own this actor
        const ownerUsers = targetActor.ownership ? Object.entries(targetActor.ownership)
            .filter(([userId, permission]) => permission >= 3) // 3 = OWNER permission level
            .map(([userId]) => game.users.get(userId))
            .filter(user => user && !user.isGM) : [];
        
        // Check if any owner is online
        return ownerUsers.some(user => user.active);
    }

    /**
     * Create transfer data structure
     */
    static _createTransferData(transferId, sourceActor, targetActor, item, quantity, hasQuantity) {
        // EXACT COPY of working drag-and-drop _createTransferData
        return {
            id: transferId,
            sourceActorId: sourceActor.id,
            targetActorId: targetActor.id,
            itemId: item.id,
            itemName: item.name,
            quantity: quantity,
            hasQuantity: hasQuantity,
            isPlural: quantity > 1,
            sourceActorName: getActorDisplayName(sourceActor),
            targetActorName: getActorDisplayName(targetActor),
            status: 'pending',
            timestamp: Date.now(),
            sourceUserId: game.user.id
        };
    }

    /**
     * Send GM approval notification
     */
    static async _sendGMTransferNotification(sourceActor, targetActor, item, quantity, hasQuantity, transferId, transferData) {
        // EXACT COPY of working drag-and-drop _sendGMTransferNotification
        const gmUsers = game.users.filter(u => u.isGM);
        
        if (gmUsers.length > 0) {
            // A player cannot whisper on somebody else's behalf, so a GM posts
            // it for them.
            if (!game.user.isGM) {
                await postGmCard('transferRequest', {
                    sourceActorId: sourceActor.id,
                    sourceActorName: `${getActorDisplayName(sourceActor)} (${game.user.name})`,
                    targetActorId: targetActor.id,
                    targetActorName: getActorDisplayName(targetActor),
                    itemId: item.id,
                    itemName: item.name,
                    quantity: quantity,
                    hasQuantity: hasQuantity,
                    isPlural: quantity > 1,
                    isGMApproval: true,
                    transferId,
                    receiverIds: gmUsers.map(u => u.id),
                    transferData
                });
            } else {
                await transferRequestGMApproval({
                    sourceActorName: `${getActorDisplayName(sourceActor)} (${game.user.name})`,
                    targetActorName: getActorDisplayName(targetActor),
                    itemName: item.name,
                    quantity: quantity,
                    hasQuantity: hasQuantity,
                    isPlural: quantity > 1,
                    transferId,
                    speaker: { alias: "System Transfer" },
                    whisper: gmUsers.map(u => u.id),
                    flags: {
                        transferId,
                        type: 'transferRequest',
                        isGMApproval: true,
                        data: transferData
                    }
                });
            }
        }
    }

    /**
     * Send transfer request to receiver
     */
    static async _sendTransferReceiverMessage(sourceActor, targetActor, item, quantity, hasQuantity, transferId, transferData) {
        // EXACT COPY of working drag-and-drop _sendTransferReceiverMessage
        const targetUsers = game.users.filter(u => !u.isGM && targetActor.ownership[u.id] >= CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER);
        
        if (targetUsers.length > 0) {
            // As above: the sender cannot whisper to the receiver, so a GM does.
            if (!game.user.isGM) {
                await postGmCard('transferRequest', {
                    sourceActorId: sourceActor.id,
                    sourceActorName: getActorDisplayName(sourceActor),
                    targetActorId: targetActor.id,
                    targetActorName: getActorDisplayName(targetActor),
                    itemId: item.id,
                    itemName: item.name,
                    quantity: quantity,
                    hasQuantity: hasQuantity,
                    isPlural: quantity > 1,
                    isTransferReceiver: true,
                    transferId,
                    receiverIds: targetUsers.map(u => u.id),
                    transferData
                });
            } else {
                await transferRequestReceiver({
                    sourceActorName: getActorDisplayName(sourceActor),
                    targetActorName: getActorDisplayName(targetActor),
                    itemName: item.name,
                    quantity: quantity,
                    hasQuantity: hasQuantity,
                    isPlural: quantity > 1,
                    transferId,
                    speaker: { alias: "System" },
                    whisper: targetUsers.map(u => u.id),
                    flags: {
                        transferId,
                        type: 'transferRequest',
                        isTransferReceiver: true,
                        isTransferSender: false,
                        isGMApproval: false,
                        data: transferData,
                        targetUsers: targetUsers.map(u => u.id)
                    }
                });
            }
        }
    }

    /**
     * Send waiting message to sender
     */
    static async _sendTransferSenderMessage(sourceActor, targetActor, item, quantity, hasQuantity, transferId, transferData, gmApprovalRequired) {
        // EXACT COPY of working drag-and-drop _sendTransferSenderMessage
        await transferRequestSender({
            targetActorName: getActorDisplayName(targetActor),
            itemName: item.name,
            quantity: quantity,
            hasQuantity: hasQuantity,
            isPlural: quantity > 1,
            waitingOn: gmApprovalRequired ? "Waiting for GM approval." : "Waiting for receiver to accept.",
            speaker: { alias: "System" },
            whisper: [game.users.get(transferData.sourceUserId).id],
            flags: {
                transferId,
                type: 'transferRequest',
                isTransferSender: true,
                data: transferData
            }
        });
    }

    /**
     * Handle item drop transfer (for drag-and-drop scenarios)
     * @param {Actor} sourceActor - Source actor
     * @param {Actor} targetActor - Target actor
     * @param {string} itemId - Item ID to transfer
     * @param {number} [quantity=1] - Quantity to transfer
     */
    static async handleItemDropTransfer(sourceActor, targetActor, itemId, quantity = 1) {
        const item = sourceActor.items.get(itemId);
        if (!item) {
            ui.notifications.error(`Item with ID ${itemId} not found on ${getActorDisplayName(sourceActor)}`);
            return;
        }

        const hasQuantity = item.system.quantity !== undefined && item.system.quantity > 1;
        
        await this.executeTransfer({
            sourceActor,
            targetActor,
            item,
            quantity,
            hasQuantity
        });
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
            isGMNotification: true,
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

    /**
     * Handle character selection transfer (for inventory send scenarios)
     * @param {Actor} sourceActor - Source actor
     * @param {Actor} targetActor - Target actor
     * @param {Item} item - Item to transfer
     * @param {number} [quantity=1] - Quantity to transfer
     * @param {boolean} [hasQuantity=false] - Whether item has quantity
     */
    static async handleCharacterSelectionTransfer(sourceActor, targetActor, item, quantity = 1, hasQuantity = false) {
        await this.executeTransfer({
            sourceActor,
            targetActor,
            item,
            quantity,
            hasQuantity
        });
    }
}

