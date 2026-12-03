import { MODULE } from './const.js';
import { getBlacksmith, showSquireToast } from './helpers.js';
import { ItemAcquisition } from './utility-item-acquisition.js';
import {
    compendiumApproved, compendiumDenied, compendiumFailed, name, sentence
} from './manager-cards.js';
import { askGMToApprove, itemSummary, APPROVAL_TIMEOUT_MS } from './manager-gm-approval.js';

/** The op name. Module-prefixed, as `gmRequest` requires. */
const OP = `${MODULE.ID}.item-request`;

/** Why a request came back without the item, in words a player can act on. */
const REASONS = {
    NO_ACTIVE_GM: 'No GM is online to approve it.',
    NOT_YOURS: 'That character is not yours.',
    NO_ACTOR: 'The character could not be found.',
    NO_ITEM: 'The item could not be found.',
    ADD_FAILED: 'It could not be added. Its compendium may be unavailable.',
    EXPIRED: 'The GM did not answer in time.',
    TIMEOUT: 'The GM did not answer in time.',
    UNKNOWN_OP: 'The GM is running an older version of Squire.',
    IDENTITY_UNVERIFIED: 'Squire could not prove who was asking, so it did not ask.'
};

/**
 * The ask-the-GM rung of acquisition access.
 *
 * Reached for any content entering a sheet from outside a character, not only
 * compendium documents: a world item or an Item Directory entry dropped on the
 * tray by a player on the `request` rung arrives here too.
 *
 * A player on the `request` level clicks add and nothing happens to their sheet:
 * the GM is asked in a Blacksmith dialog, and the GM's client performs the add.
 * The player never writes to the actor, so this works on tables where players
 * hold Observer on their own sheet as easily as on tables where they hold Owner.
 *
 * A dialog decides, a toast informs, a chat card records — see
 * `manager-gm-approval.js`. The card that used to carry Approve/Deny is gone;
 * the Approved / Denied / Failed cards remain as the record.
 *
 * Modelled on the transfer flow rather than sharing code with it. Transfers
 * move an existing document between two actors and have to validate quantity
 * against a live stack, while this copies a document onto one actor and has
 * nothing to reserve or roll back.
 */
export class CompendiumRequestUtils {

    /**
     * Ask the GM to add a document to the actor, and say what came back.
     *
     * Sends uuids only: the GM's client re-resolves both, and the item's name,
     * type and source are read from the document rather than from the payload.
     *
     * @returns {Promise<boolean>} whether the item was added
     */
    static async sendRequest(actor, entry) {
        if (!actor || !entry?.uuid) return false;

        const stackKey = `squire-request-${entry.uuid}`;
        const blacksmith = getBlacksmith();
        if (!blacksmith?.gmRequest?.request) {
            showSquireToast('Cannot ask the GM', {
                subtitle: 'Approval needs a newer Coffee Pub Blacksmith.',
                icon: 'fa-solid fa-triangle-exclamation',
                color: '#e05c3c'
            });
            return false;
        }

        showSquireToast(`Requested ${entry.name}`, {
            subtitle: 'Waiting for the GM…',
            icon: 'fa-solid fa-hourglass-half',
            image: entry.img,
            stackKey
        });

        const result = await blacksmith.gmRequest.request(OP, {
            actorUuid: actor.uuid,
            itemUuid: entry.uuid
            // No user id. The envelope carries a verified one; putting a second,
            // claimed one in the payload is exactly the step that makes it forgeable.
        }, { timeout: APPROVAL_TIMEOUT_MS });

        if (result?.ok && result.approved) {
            showSquireToast(`Added ${entry.name}`, {
                subtitle: 'The GM approved it.',
                icon: 'fa-solid fa-circle-check',
                image: entry.img,
                stackKey
            });
            return true;
        }

        showSquireToast(entry.name, {
            subtitle: result?.ok ? 'The GM did not approve this request.' : (REASONS[result?.code] ?? 'The request failed.'),
            icon: 'fa-solid fa-ban',
            color: '#e05c3c',
            image: entry.img,
            stackKey
        });
        return false;
    }

    /**
     * The GM's side. Runs on exactly one GM, with a caller identity Foundry supplied.
     *
     * Registered on EVERY client, not only a GM's: any client can become the
     * answering GM, and one that registered nothing answers UNKNOWN_OP.
     */
    static registerRequestOp() {
        const blacksmith = getBlacksmith();
        if (!blacksmith?.gmRequest?.registerOp) return false;

        blacksmith.gmRequest.registerOp({
            op: OP,
            module: MODULE.ID,
            handler: (payload, user) => this._answer(payload, user)
        });
        return true;
    }

    /**
     * Ask, then carry out the GM's decision and record it.
     *
     * `payload` is untrusted; `user` is not. Every uuid is re-resolved here.
     */
    static async _answer(payload, user) {
        const actor = await fromUuid(payload?.actorUuid);
        if (!actor) return { ok: false, code: 'NO_ACTOR' };

        // The asker must own the character. Without this, one player could put
        // an item up for approval on another's sheet.
        if (!actor.testUserPermission(user, 'OWNER')) return { ok: false, code: 'NOT_YOURS' };

        const doc = await fromUuid(payload?.itemUuid);
        if (!doc) return { ok: false, code: 'NO_ITEM' };

        const decision = await askGMToApprove({ title: 'Item Request', content: this._describe(actor, doc), user });
        if (decision === 'expired') return { ok: false, code: 'EXPIRED' };

        const whisper = [user.id, ...game.users.filter(u => u.isGM).map(u => u.id)];
        const speaker = { alias: 'System' };
        const itemName = doc.name;
        const actorName = actor.name;

        if (decision !== 'approved') {
            await compendiumDenied({ itemName, actorName, whisper, speaker });
            return { ok: true, approved: false };
        }

        try {
            // The dialog may have sat open while the character was reassigned.
            // The GM approved "give this to that player's character", not
            // "write to whatever that actor is now".
            if (!actor.testUserPermission(user, 'OWNER')) {
                await compendiumFailed({
                    reason: sentence(name(user.name), ' no longer owns ', name(actorName),
                                     ', so ', name(itemName), ' was not added.'),
                    whisper, speaker
                });
                return { ok: false, code: 'NOT_YOURS' };
            }

            const created = await ItemAcquisition.addToActor(actor, doc.uuid, 1);
            if (!created) {
                await compendiumFailed({
                    reason: sentence(name(itemName), ' could not be added to ',
                                     name(actorName), '. Its compendium may be unavailable.'),
                    whisper, speaker
                });
                return { ok: false, code: 'ADD_FAILED' };
            }

            await compendiumApproved({ itemName, actorName, whisper, speaker });
            return { ok: true, approved: true };
        } catch (error) {
            // A throw that said nothing would leave the player with a toast
            // about a failed request and no record of why.
            console.error(`${MODULE.ID}: Failed to resolve item request:`, error);
            await compendiumFailed({
                reason: sentence('Something went wrong adding ', name(itemName),
                                 ' to ', name(actorName), '.'),
                whisper, speaker
            });
            return { ok: false, code: 'ADD_FAILED' };
        }
    }

    /** What the GM is being asked to allow, read off the live documents. */
    static _describe(actor, doc) {
        const escape = foundry.utils.escapeHTML;
        const source = doc.pack ? game.packs.get(doc.pack)?.title : null;
        const type = doc.type ? (game.i18n.localize(CONFIG.Item?.typeLabels?.[doc.type] ?? '') || doc.type) : '';

        return itemSummary({
            img: doc.img,
            name: doc.name,
            detail: [type, source].filter(Boolean).join(' · ') || null
        })
            + `<p>Add this to <strong>${escape(actor.name)}</strong>?</p>`;
    }
}
