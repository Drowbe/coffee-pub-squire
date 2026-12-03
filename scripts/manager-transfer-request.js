// ============================================================================
// GM-MEDIATED ITEM TRANSFER
// ============================================================================
//
// Moving an item between two characters when the player cannot write to both.
//
// Two ops, because there are two kinds of handing over:
//
//   GIVE       into somewhere nobody has to agree to — the party's shared
//              stash. The asker must OWN THE SOURCE, and that is the whole
//              check: you may give away what is yours.
//
//   HAND OVER  to another character, whose player has to say yes. Same rule
//              for the asker; then the GM's client runs the whole exchange:
//
//                1. the GM's Approve/Deny dialog, if the world wants one
//                2. the receiver's Accept/Decline dialog, on THEIR screen,
//                   through Blacksmith's `gmRequest.askUser`
//                3. the move, then ONE record card
//
//              When nobody who could accept is online — before the question
//              or by leaving in the middle of it — the GM gets one Accept /
//              Decline dialog instead, and answers on the receiver's behalf.
//
// Every question is a dialog and every card is a record. That is the point of
// the design: the receiver's Accept used to be a button on a whispered card,
// and in a busy log players simply did not see it.
//
// WHY THE RECEIVER NEEDS NO PROOF ANY MORE. When the receiver answered from a
// card, they were a player asking a GM to move an item off someone else's
// character, so the offer had to be recorded on the source actor first to prove
// it was ever made. Here the receiver never asks for anything: the GM asks
// THEM, inside a handler whose caller Foundry verified as the item's owner, and
// Blacksmith refuses an `askUser` from anyone but a GM. There is no step left
// that a receiver could forge.
//
// `gmRequest` hands a handler two things:
//
//     payload   what the client claims. Untrusted. Ids only.
//     user      who Foundry says asked. The only trustworthy thing here.
//
// See `manager-gm-approval.js` for the dialogs, and Blacksmith's
// `documentation/api/api-gm-request.md`.
// ============================================================================

import { MODULE } from './const.js';
import { getBlacksmith, getTransferBlocker, showSquireToast, moveItem, getActorDisplayName } from './helpers.js';
import {
    transferFailed, transferComplete, transferRejected, transferExpired, name, sentence
} from './manager-cards.js';
import { askGMToApprove, decide, itemSummary, decisionNote } from './manager-gm-approval.js';

/** Op names. Module-prefixed, as `gmRequest` requires. */
const OP_GIVE = `${MODULE.ID}.transferGive`;
const OP_HANDOVER = `${MODULE.ID}.transferHandOver`;

/** The question put to the receiver, on the receiver's client. */
const USER_OP_RECEIVE = `${MODULE.ID}.transferReceive`;

/**
 * Everyone who should hear how a transfer turned out.
 *
 * The online owners of both characters, whoever asked, and the GMs. Derived
 * from the documents and the verified caller rather than read out of the
 * payload, so a caller cannot choose its own audience.
 */
function interestedUsers(sourceActor, targetActor, user) {
    const owners = actor => game.users.filter(candidate =>
        candidate.active && !candidate.isGM && actor?.testUserPermission(candidate, 'OWNER'));

    return [...new Set([
        ...owners(sourceActor).map(candidate => candidate.id),
        ...owners(targetActor).map(candidate => candidate.id),
        user?.id,
        ...game.users.filter(candidate => candidate.isGM).map(candidate => candidate.id)
    ])].filter(Boolean);
}

/** How long each person in the exchange gets to answer, from the world setting. */
function transferTimeoutMs() {
    try {
        return (Number(game.settings.get(MODULE.ID, 'transferTimeout')) || 300) * 1000;
    } catch (error) {
        return 300000;
    }
}

/**
 * The player who decides whether a character takes something.
 *
 * The player that character is assigned to, if they are online; otherwise the
 * first online owner. A character with no player owner at all is the GM's, and
 * the GM's own approval answers for it. A character whose players are all
 * offline is answered by the GM too, on their behalf.
 *
 * Pure reads of who owns what and who is online, so the sender's client can
 * call it as well, to word its "Waiting…" toast.
 *
 * @returns {{user: User}|{offline: true}|{gm: true}}
 */
function pickReceiver(targetActor) {
    const players = game.users.filter(user =>
        !user.isGM && targetActor.testUserPermission(user, 'OWNER'));
    if (!players.length) return { gm: true };

    const online = players.filter(user => user.active);
    const assigned = online.find(user => user.character?.uuid === targetActor.uuid);
    const chosen = assigned ?? online[0];
    return chosen ? { user: chosen } : { offline: true };
}

/**
 * The offer, as both dialogs show it: the item at the top, then who is giving
 * it to whom. Every name is escaped here.
 */
function offerContent({ img, itemName, quantity, stackable, sourceName, targetName }) {
    const escape = foundry.utils.escapeHTML;
    return itemSummary({
        img,
        name: itemName ?? 'An item',
        detail: stackable ? `Quantity: ${quantity}` : null
    })
        + `<p><strong>${escape(sourceName ?? 'Someone')}</strong> wants to give this to `
        + `<strong>${escape(targetName ?? 'you')}</strong>.</p>`;
}

/**
 * The move itself, once somebody has been found entitled to ask for it.
 *
 * Everything here is checked against the LIVE documents. A caller that reports
 * an item as non-stackable, or asks for more than there is, is answered by what
 * the item actually says rather than by what the payload claims about it.
 */
async function performTransfer({ sourceActor, targetActor, itemId, quantity, itemName, user }) {
    const sourceItem = sourceActor.items.get(itemId);
    if (!sourceItem) {
        await transferFailed({
            reason: sentence(name(itemName || 'Unknown Item'),
                             ' no longer exists and cannot be transferred.'),
            speaker: { alias: 'System' },
            whisper: interestedUsers(sourceActor, targetActor, user)
        });
        return { ok: false, code: 'NO_ITEM' };
    }

    // A packed container cannot be handed over: dnd5e keeps containment on the
    // child as `system.container`, so the copy made below lands with an id its
    // contents never point at and they stay orphaned on the source. The panels
    // refuse this before the quantity dialog; this is the backstop for anything
    // that reaches the op.
    const blocker = getTransferBlocker(sourceItem, sourceActor);
    if (blocker) {
        // Rebuilt from the blocker's parts rather than using its ready-made
        // `message`: that string has the item's name baked into it, and a name
        // reaching a card has to arrive as a literal rather than as prose.
        const packed = blocker.contentCount;
        await transferFailed({
            reason: sentence(name(sourceItem.name), ' still holds ',
                             `${packed} item${packed === 1 ? '' : 's'}`,
                             '. Unpack it before handing it over.'),
            speaker: { alias: 'System' },
            whisper: interestedUsers(sourceActor, targetActor, user)
        });
        return { ok: false, code: 'PACKED_CONTAINER' };
    }

    const stackable = sourceItem.system?.quantity != null;
    const available = stackable ? sourceItem.system.quantity : 1;
    const wanted = Math.floor(Number(quantity) || 0);

    if (wanted < 1 || wanted > available) {
        await transferFailed({
            reason: sentence('Insufficient quantity. Only ', `${available} `,
                             name(`${sourceItem.name}${available !== 1 ? 's' : ''}`),
                             ` available, but ${wanted} requested.`),
            speaker: { alias: 'System' },
            whisper: interestedUsers(sourceActor, targetActor, user)
        });
        return { ok: false, code: 'NOT_ENOUGH', available };
    }

    // The checks above give the card its wording; Blacksmith repeats the ones
    // that matter inside its lock, so a stack spent between here and the write
    // is still refused rather than duplicated.
    const moved = await moveItem({ sourceActor, targetActor, itemId: sourceItem.id, quantity: wanted });
    if (!moved?.ok) {
        await transferFailed({
            reason: sentence(name(sourceItem.name),
                             ` could not be moved (${moved?.code ?? 'unknown error'}).`),
            speaker: { alias: 'System' },
            whisper: interestedUsers(sourceActor, targetActor, user)
        });
        return { ok: false, code: 'MOVE_FAILED' };
    }

    // So the receiving tray can mark it new.
    const panels = game.modules.get(MODULE.ID)?.api?.PanelManager;
    if (panels && moved.targetItemId) panels.newlyAddedItems.set(moved.targetItemId, Date.now());

    return { ok: true, itemId: moved.targetItemId };
}

/**
 * UUIDS, not ids. An unlinked token's actor shares the base actor's id and only
 * its uuid is unique, so `game.actors.get(id)` on a token actor silently
 * returns the prototype rather than the one on the canvas.
 */
async function resolvePair(payload) {
    const sourceActor = await fromUuid(payload?.sourceActorUuid);
    const targetActor = await fromUuid(payload?.targetActorUuid);
    return { sourceActor, targetActor };
}

/**
 * HAND OVER, on the GM's client. Asks, then moves, then records.
 *
 * The result goes back to the sender for a toast. Everything that has to
 * happen — the move, the record card — happens here, so a sender who reloads
 * while waiting loses only the toast.
 */
async function answerHandOver(payload, user) {
    const { sourceActor, targetActor } = await resolvePair(payload);
    if (!sourceActor || !targetActor) return { ok: false, code: 'NO_ACTOR' };

    // You may give away what is yours.
    if (!sourceActor.testUserPermission(user, 'OWNER')) return { ok: false, code: 'NOT_YOURS' };

    const item = sourceActor.items.get(payload?.sourceItemId);
    if (!item) return { ok: false, code: 'NO_ITEM' };

    const stackable = item.system?.quantity != null;
    const available = stackable ? item.system.quantity : 1;
    const quantity = stackable ? Math.floor(Number(payload?.quantity) || 1) : 1;
    if (quantity < 1 || quantity > available) return { ok: false, code: 'SHORT', available };

    const receiver = pickReceiver(targetActor);
    const targetName = getActorDisplayName(targetActor);
    const sourceName = getActorDisplayName(sourceActor);

    const blacksmith = getBlacksmith();
    if (receiver.user && typeof blacksmith?.gmRequest?.askUser !== 'function') {
        return { ok: false, code: 'NEEDS_BLACKSMITH' };
    }

    const timeoutMs = transferTimeoutMs();
    const record = {
        sourceActorName: sourceName,
        targetActorName: targetName,
        itemName: item.name,
        quantity,
        hasQuantity: stackable,
        isPlural: quantity > 1,
        whisper: interestedUsers(sourceActor, targetActor, user),
        speaker: { alias: 'System' }
    };

    const escape = foundry.utils.escapeHTML;
    const offer = offerContent({
        img: item.img, itemName: item.name, quantity, stackable, sourceName, targetName
    });

    // The GM answering FOR the receiver: no player owns the target, or none of
    // its players is online, or the one asked left mid-question. One dialog,
    // which is the approval too — asking a GM to approve and then to accept
    // the same thing would be the same question twice.
    const answerForReceiver = async (why) => {
        const decision = await askGMToApprove({
            title: 'Item Transfer',
            content: offer + (why ? `<p>${why} Accept it on their behalf?</p>` : ''),
            user,
            timeoutMs,
            ...(why ? {
                yes: { action: 'accept', label: 'Accept', icon: 'fa-solid fa-circle-check' },
                no: { action: 'decline', label: 'Decline', icon: 'fa-solid fa-circle-xmark' }
            } : {})
        });
        if (decision === 'expired') {
            await transferExpired(record);
            return { ok: false, code: 'NO_ANSWER' };
        }
        if (decision !== 'approved') {
            await transferRejected({
                ...record,
                title: why ? 'Transfer Declined' : 'Transfer Denied',
                reason: why
                    ? sentence('The GM declined it for ', name(targetName), ', whose player was offline.')
                    : 'The GM denied it.'
            });
            return { ok: true, outcome: why ? 'declined' : 'denied', byGM: true };
        }
        return null;
    };

    const finish = async (extra = {}) => {
        // The move, against the live item. Failures post their own card.
        const moved = await performTransfer({
            sourceActor, targetActor, itemId: item.id, quantity, itemName: item.name, user
        });
        if (!moved.ok) return moved;

        await transferComplete(record);
        return { ok: true, outcome: 'completed', ...extra };
    };

    // No player owns the target: the GM is the receiver, and this is their answer.
    if (receiver.gm) return (await answerForReceiver(null)) ?? finish();

    // Nobody who could accept is online: the GM decides for them.
    const offlineWhy = `<strong>${escape(targetName)}</strong>'s player isn't online.`;
    if (receiver.offline) return (await answerForReceiver(offlineWhy)) ?? finish({ byGM: true });

    // 1. The GM, when the world wants approval first.
    if (game.settings.get(MODULE.ID, 'transfersGMApproves')) {
        const decision = await askGMToApprove({ title: 'Item Transfer', content: offer, user, timeoutMs });
        if (decision === 'expired') {
            await transferExpired(record);
            return { ok: false, code: 'NO_ANSWER' };
        }
        if (decision !== 'approved') {
            await transferRejected({ ...record, title: 'Transfer Denied', reason: 'The GM denied it.' });
            return { ok: true, outcome: 'denied' };
        }
    }

    // 2. The receiver, on their own screen.
    const answer = await blacksmith.gmRequest.askUser(receiver.user, USER_OP_RECEIVE, {
        sourceName,
        targetName,
        itemName: item.name,
        itemImg: item.img,
        quantity,
        stackable,
        timeoutMs
    }, { timeout: timeoutMs });

    // They went offline while being asked. Still a hand-over somebody wants
    // answered, so it goes to the GM like any other offline receiver.
    if (answer?.code === 'USER_NOT_ACTIVE' || answer?.code === 'USER_NOT_FOUND') {
        const leftWhy = `<strong>${escape(receiver.user.name)}</strong> went offline before answering.`;
        return (await answerForReceiver(leftWhy)) ?? finish({ byGM: true });
    }

    if (!answer?.ok || answer.expired) {
        const unanswered = answer?.expired || answer?.code === 'TIMEOUT';
        if (unanswered) await transferExpired(record);
        else await transferRejected({
            ...record,
            title: 'Transfer Cancelled',
            reason: sentence(name(receiver.user.name), ' could not be asked.')
        });
        return { ok: false, code: unanswered ? 'NO_ANSWER' : 'RECEIVER_FAILED', receiverName: receiver.user.name };
    }

    if (!answer.accepted) {
        await transferRejected({ ...record, title: 'Transfer Declined',
                                 reason: sentence(name(receiver.user.name), ' declined it.') });
        return { ok: true, outcome: 'declined', receiverName: receiver.user.name };
    }

    return finish();
}

/**
 * The receiver's dialog, on the receiver's client.
 *
 * Only a GM can reach this — Blacksmith refuses an `askUser` from anyone else
 * before the handler runs — so the payload is the GM's own description of the
 * offer and needs escaping, not checking.
 */
async function answerReceive(payload, _gm, { timeout } = {}) {
    const escape = foundry.utils.escapeHTML;
    const decision = await decide({
        title: 'Item Offered',
        content: offerContent({
            img: payload?.itemImg,
            itemName: payload?.itemName,
            quantity: payload?.quantity,
            stackable: payload?.stackable,
            sourceName: payload?.sourceName,
            targetName: payload?.targetName
        }),
        yes: { action: 'accept', label: 'Accept', icon: 'fa-solid fa-circle-check' },
        no: { action: 'decline', label: 'Decline', icon: 'fa-solid fa-circle-xmark' },
        timeoutMs: timeout ?? payload?.timeoutMs ?? 60000,
        expiredContent: decisionNote(`${escape(payload?.sourceName ?? 'The sender')} keeps it, and can offer it again.`)
    });

    return { ok: true, accepted: decision === 'yes', expired: decision === 'expired' };
}

/**
 * Register the ops. On EVERY client, not only a GM's: any client can become the
 * answering GM, any player can be the receiver, and one that registered nothing
 * answers UNKNOWN_OP.
 */
export function registerItemTransfer() {
    const blacksmith = getBlacksmith();
    if (!blacksmith?.gmRequest?.registerOp) return false;

    // GIVE — into the party's stash, where nobody has to agree.
    blacksmith.gmRequest.registerOp({
        op: OP_GIVE,
        module: MODULE.ID,
        handler: async (payload, user) => {
            const { sourceActor, targetActor } = await resolvePair(payload);
            if (!sourceActor || !targetActor) return { ok: false, code: 'NO_ACTOR' };

            if (!sourceActor.testUserPermission(user, 'OWNER')) {
                return { ok: false, code: 'NOT_YOURS' };
            }

            return performTransfer({
                sourceActor, targetActor,
                itemId: payload?.sourceItemId,
                quantity: payload?.quantity,
                itemName: payload?.itemName,
                user
            });
        }
    });

    // HAND OVER — to a character whose player has to say yes.
    blacksmith.gmRequest.registerOp({
        op: OP_HANDOVER,
        module: MODULE.ID,
        handler: answerHandOver
    });

    // Blacksmith 14.8.0 and later. Without it the hand-over refuses up front
    // with NEEDS_BLACKSMITH, so nothing here has to be optional beyond this.
    blacksmith.gmRequest.registerUserOp?.({
        op: USER_OP_RECEIVE,
        module: MODULE.ID,
        handler: answerReceive
    });

    return true;
}

/** Why a request came back without the item moving, in words a player can act on. */
const REASONS = {
    NOT_YOURS: 'That character is not yours.',
    NO_ACTOR: 'One of the characters could not be found.',
    NO_ITEM: 'That item no longer exists.',
    SHORT: 'There is not that much of it left.',
    PACKED_CONTAINER: 'Unpack the container before handing it over.',
    NOT_ENOUGH: 'There is not enough of it left.',
    MOVE_FAILED: 'It could not be moved; the chat card says why.',
    NO_ANSWER: 'Nobody answered in time.',
    NEEDS_BLACKSMITH: 'Handing items to other players needs Coffee Pub Blacksmith 14.8.0 or later.',
    NO_ACTIVE_GM: 'No GM is online to move it.',
    TIMEOUT: 'The GM did not answer in time.',
    UNKNOWN_OP: 'The GM is running an older version of Squire.',
    IDENTITY_UNVERIFIED: 'Foundry could not confirm who was asking.'
};

/** Failures the GM's client already recorded in a card do not also need a toast. */
const REPORTED_IN_CHAT = ['NO_ITEM', 'PACKED_CONTAINER', 'NOT_ENOUGH', 'MOVE_FAILED'];

/** Words for a refusal, naming the receiver where the code is about them. */
function reasonFor(result) {
    if (result?.code === 'RECEIVER_FAILED') return `${result.receiverName ?? 'Their player'} could not be asked.`;
    return REASONS[result?.code] ?? 'The transfer could not be completed.';
}

/** Hand something into the party's stash now. The caller must own the source. */
export async function requestItemTransfer({ sourceActor, targetActor, item, quantity, hasQuantity }) {
    const blacksmith = getBlacksmith();
    if (!blacksmith?.gmRequest?.request) {
        showSquireToast('Cannot hand that over', {
            subtitle: 'Blacksmith is too old to move items through the GM.',
            icon: 'fa-solid fa-triangle-exclamation',
            color: '#c04a3a'
        });
        return false;
    }

    const result = await blacksmith.gmRequest.request(OP_GIVE, {
        // No user id. The envelope carries a verified one; putting a second,
        // claimed one in the payload is exactly the step that makes it forgeable.
        sourceActorUuid: sourceActor?.uuid,
        targetActorUuid: targetActor?.uuid,
        sourceItemId: item?.id,
        itemName: item?.name,
        quantity: hasQuantity ? quantity : 1
    }, { timeout: 120000 });
    if (result?.ok) return true;

    if (!REPORTED_IN_CHAT.includes(result?.code)) {
        showSquireToast(item?.name || 'That item', {
            subtitle: reasonFor(result),
            icon: 'fa-solid fa-triangle-exclamation',
            color: '#c04a3a'
        });
    }
    return false;
}

/**
 * Offer something to another character, and report how it went.
 *
 * Waits for the whole exchange — the GM, then the receiver — and toasts each
 * outcome. Callers should not await it from inside a window: it can take as
 * long as two answers.
 *
 * @returns {Promise<boolean>} whether the item moved
 */
export async function handOverItem({ sourceActor, targetActor, item, quantity }) {
    const blacksmith = getBlacksmith();
    if (typeof blacksmith?.gmRequest?.askUser !== 'function') {
        showSquireToast('Cannot hand that over', {
            subtitle: REASONS.NEEDS_BLACKSMITH,
            icon: 'fa-solid fa-triangle-exclamation',
            color: '#c04a3a'
        });
        return false;
    }

    const targetName = getActorDisplayName(targetActor);
    const stackKey = `${MODULE.ID}-transfer-${item.id}`;
    const receiver = pickReceiver(targetActor);
    const waitingFor = receiver.offline
        ? `${targetName}'s player is offline; asking the GM…`
        : (receiver.gm || game.settings.get(MODULE.ID, 'transfersGMApproves'))
            ? 'Waiting for the GM to approve…'
            : `Waiting for ${targetName} to accept…`;
    showSquireToast(item.name, {
        subtitle: waitingFor,
        icon: 'fa-solid fa-hourglass-half',
        image: item.img,
        stackKey
    });

    // Two people may each take the whole timeout, plus the hops between them.
    const result = await blacksmith.gmRequest.request(OP_HANDOVER, {
        sourceActorUuid: sourceActor?.uuid,
        targetActorUuid: targetActor?.uuid,
        sourceItemId: item?.id,
        quantity
    }, { timeout: transferTimeoutMs() * 2 + 30000 });

    const toast = (subtitle, icon, color) => showSquireToast(item.name, { subtitle, icon, color, image: item.img, stackKey });

    if (result?.ok && result.outcome === 'completed') {
        toast(result.byGM ? `The GM accepted it for ${targetName}.` : `${targetName} accepted it.`,
              'fa-solid fa-circle-check');
        return true;
    }
    if (result?.ok && result.outcome === 'declined' && result.byGM) {
        toast(`The GM declined it for ${targetName}.`, 'fa-solid fa-circle-xmark', '#e05c3c');
    } else if (result?.ok && result.outcome === 'declined') {
        toast(`${result.receiverName ?? targetName} declined it.`, 'fa-solid fa-circle-xmark', '#e05c3c');
    } else if (result?.ok && result.outcome === 'denied') {
        toast('The GM denied the transfer.', 'fa-solid fa-ban', '#e05c3c');
    } else {
        // Every failure is toasted here, even the ones with a card: this toast
        // replaces the "Waiting…" one, which would otherwise stay up.
        toast(reasonFor(result), 'fa-solid fa-triangle-exclamation', '#c04a3a');
    }
    return false;
}
