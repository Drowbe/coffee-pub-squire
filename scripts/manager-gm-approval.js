// ============================================================================
// DECISIONS — THE DIALOG HALF
// ============================================================================
//
// Every yes-or-no Squire needs from a person, asked the same way: a GM
// approving a build change, an item request, an ammunition restock or a
// transfer, and a player accepting an item somebody is handing them.
//
// The rule these follow: a DIALOG decides, a TOAST informs, a CHAT CARD
// records. Approve/Deny and Accept/Reject used to sit on whispered chat cards,
// and a busy log swallowed them — a request nobody saw is a player blocked with
// no signal that anything is waiting. A Blacksmith dialog cannot scroll away.
//
// Concurrent questions stack: each `dialog.wait()` is its own window, so a
// second one opens over the first and answering the top one uncovers the next.
// Each is nudged down and right of the last so a pile of three does not look
// like one.
// ============================================================================

import { getBlacksmith, showSquireToast } from './helpers.js';
import { trackModuleTimeout, clearTrackedTimeout } from './timer-utils.js';

/**
 * How long a player waits for the GM's answer to a request.
 *
 * Shared by the asking side (as the request timeout) and the answering side
 * (as the point the dialog closes itself), so the two can never disagree about
 * whether a request is still open. Transfers use their own world setting.
 */
export const APPROVAL_TIMEOUT_MS = 120000;

/**
 * Close a dialog this long before its asker stops waiting, so the answer it
 * gives — "no answer" — arrives while somebody is still listening for it.
 */
const CLOSE_MARGIN_MS = 2000;

/** How far each stacked dialog sits from the one beneath it. */
const CASCADE_PX = 32;

/** Dialogs from this module currently open on this client. Drives the cascade. */
let openCount = 0;

/**
 * Ask one person a two-way question in a Blacksmith dialog.
 *
 * @param {object} options
 * @param {string} options.title
 * @param {string} options.content - HTML. Escape every name in it.
 * @param {{action: string, label: string, icon?: string}} options.yes
 * @param {{action: string, label: string, icon?: string}} options.no
 * @param {number} options.timeoutMs - the dialog closes itself just before this
 * @returns {Promise<'yes'|'no'|'expired'>}
 *   `no` includes closing the dialog: an unanswered question is never a yes.
 */
export async function decide({ title, content, yes, no, timeoutMs }) {
    const cascade = openCount++;
    let timer = null;
    let timedOut = false;

    try {
        const answer = await getBlacksmith().dialog.wait({
            title,
            content,
            // `wait`, not `confirm`: the two answers are peers, and a confirm's
            // Cancel would read as "not now" rather than "no".
            buttons: [
                { ...no, destructive: true },
                { ...yes, default: true }
            ],
            onRender: (_element, dialog) => {
                if (timer !== null) return; // onRender runs on every render
                if (cascade) {
                    const { top, left } = dialog.position ?? {};
                    if (Number.isFinite(top) && Number.isFinite(left)) {
                        dialog.setPosition({ top: top + cascade * CASCADE_PX, left: left + cascade * CASCADE_PX });
                    }
                }
                timer = trackModuleTimeout(() => {
                    timedOut = true;
                    dialog.close();
                }, Math.max(1000, timeoutMs - CLOSE_MARGIN_MS));
            }
        });

        if (timedOut) return 'expired';

        // The pressed button is on `value`. `action` is only ever one of
        // submit / cancel / close, so reading the decision off it would make
        // every answer look the same.
        return answer?.value === yes.action ? 'yes' : 'no';
    } finally {
        clearTrackedTimeout(timer);
        openCount--;
    }
}

/**
 * Put Approve / Deny in front of the GM and report the answer.
 *
 * Runs on the GM's client, inside a `gmRequest` handler. `user` is the verified
 * caller the handler was given; it is named in the dialog so the GM knows who
 * is asking.
 *
 * @returns {Promise<'approved'|'denied'|'expired'>}
 *   `expired` means nobody answered in time. The dialog has closed itself and
 *   the asker is told it timed out; the GM is told too, so a dialog that
 *   vanished from under them is not a mystery.
 */
export async function askGMToApprove({ title, content, user, timeoutMs = APPROVAL_TIMEOUT_MS }) {
    const decision = await decide({
        title,
        content: content
            + `<p><em>${foundry.utils.escapeHTML(user?.name ?? 'A player')} is asking.</em></p>`,
        yes: { action: 'approve', label: 'Approve', icon: 'fa-solid fa-circle-check' },
        no: { action: 'deny', label: 'Deny', icon: 'fa-solid fa-circle-xmark' },
        timeoutMs
    });

    if (decision === 'expired') {
        showSquireToast(title, {
            subtitle: `Nobody answered in time; ${user?.name ?? 'the player'} can ask again.`,
            icon: 'fa-solid fa-clock',
            color: '#e0a53c'
        });
        return 'expired';
    }
    return decision === 'yes' ? 'approved' : 'denied';
}
