// ============================================================================
// CARDS A PLAYER CANNOT POST FOR THEMSELVES
// ============================================================================
//
// A player cannot whisper on somebody else's behalf, so a completion notice
// that has to reach the sender, the receiver and the GMs at once is posted by a
// GM. That is the one card left that needs this: a transfer the player made
// directly, between two characters they own. Everything that goes through the
// GM — a give, a hand-over — is already running on the GM's client and posts
// its own record.
//
// It was ten socketlib ops, then three; it is one. The request cards and the
// ops that retired and deleted them went when every question in a transfer
// became a dialog (see `manager-gm-approval.js`).
//
// WHAT THIS DOES NOT PRETEND TO BE. `gmRequest` hands the handler a verified
// caller, and these handlers barely use it: the worst a crafted call achieves
// is a chat card describing something that did not happen, which is graffiti
// rather than theft. The ONE place identity does real work is the item move,
// in `manager-transfer-request.js`, and that is where the checks are. The value
// here is dropping socketlib, not authorisation — and saying so plainly is
// better than checks that imply a guarantee they do not give.
//
// The card whitelist matters for a smaller reason: it is what stops the op
// being a general "call any function on the GM's client with my arguments",
// which is what a dispatch table without one would be.
// ============================================================================

import { MODULE } from './const.js';
import { getBlacksmith } from './helpers.js';
import { transferComplete } from './manager-cards.js';

const OP_POST = `${MODULE.ID}.postCard`;

/**
 * Whichever list the caller supplied.
 *
 * An earlier version keyed off `isTransferSender`, so a caller that sent
 * `receiverId` without that flag produced `undefined` — and an undefined
 * whisper posts the card to the WHOLE TABLE, which is what a player rejecting
 * a transfer was doing.
 */
const audience = data => data.receiverIds ?? (data.receiverId ? [data.receiverId] : undefined);

/** The shared shape of every transfer outcome card. */
const outcome = data => ({
    sourceActorName: data.sourceActorName,
    targetActorName: data.targetActorName,
    itemName: data.itemName,
    quantity: data.quantity,
    hasQuantity: data.hasQuantity,
    isPlural: data.isPlural,
    whisper: audience(data),
    speaker: ChatMessage.getSpeaker({ user: game.user })
});

/**
 * THE WHITELIST. A name a caller may ask for, and what it does.
 *
 * Nothing else is reachable. Adding an entry here is the deliberate act of
 * saying "any client may ask a GM to post this".
 */
const CARDS = {
    transferComplete: async (data) => transferComplete(outcome(data))
};

/**
 * Register the ops. On EVERY client, not only a GM's: any client can become the
 * answering GM, and one that registered nothing answers UNKNOWN_OP.
 */
export function registerGmCards() {
    const blacksmith = getBlacksmith();
    if (!blacksmith?.gmRequest?.registerOp) return false;

    blacksmith.gmRequest.registerOp({
        op: OP_POST,
        module: MODULE.ID,
        handler: async (payload) => {
            const write = CARDS[payload?.card];
            if (!write) return { ok: false, code: 'UNKNOWN_CARD' };

            await write(payload);
            return { ok: true };
        }
    });

    return true;
}

/**
 * Ask a GM to post one of the whitelisted cards.
 *
 * Silent on failure by design. Every caller is already telling the user what
 * happened through the thing the card is ABOUT — a toast, a moved item — and a second "the notice about it did not post" would be
 * noise about the wrong subject. Failures go to the console.
 */
export async function postGmCard(card, data = {}) {
    const blacksmith = getBlacksmith();
    if (!blacksmith?.gmRequest?.request) return false;

    const result = await blacksmith.gmRequest.request(OP_POST, { ...data, card }, { timeout: 30000 });
    if (!result?.ok) console.warn(`Coffee Pub Squire | The ${card} card was not posted:`, result);
    return !!result?.ok;
}
