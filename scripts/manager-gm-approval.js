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
//
// Every question has a deadline, and the dialog shows it counting down. When
// it runs out the question closes itself and a "Request Timed Out" notice takes
// its place, at the same spot, with only a Close button — so a person who
// looks up late sees what happened instead of a dialog that silently vanished.
// ============================================================================

import { MODULE } from './const.js';
import { getBlacksmith } from './helpers.js';
import {
    trackModuleTimeout, clearTrackedTimeout, trackModuleInterval, clearTrackedInterval
} from './timer-utils.js';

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

/** Below this, the countdown is styled as urgent. */
const URGENT_MS = 30000;

/**
 * Every decision dialog's width. Fixed, so a sentence wraps: left to size
 * itself, the frame grows to fit the whole sentence on one line.
 */
const DIALOG_WIDTH = 400;

/** Dialogs from this module currently open on this client. Drives the cascade. */
let openCount = 0;

/** "4:05", from milliseconds. Never negative. */
function formatRemaining(ms) {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * The thing a dialog is asking about: its picture, its name, and a detail
 * line such as a quantity. Put it at the top of `content`.
 */
export function itemSummary({ img, name, detail }) {
    const escape = foundry.utils.escapeHTML;
    return '<div class="squire-decision-item">'
        + (img ? `<img src="${escape(img)}" alt="">` : '')
        + '<div class="squire-decision-item-text">'
        + `<span class="squire-decision-item-name">${escape(name ?? '')}</span>`
        + (detail ? `<span class="squire-decision-item-detail">${escape(detail)}</span>` : '')
        + '</div></div>';
}

/** A muted footnote, in Blacksmith's hint style. `html` must already be escaped. */
export function decisionNote(html) {
    return `<p class="blacksmith-tool-hint">${html}</p>`;
}

/**
 * The notice that replaces a question nobody answered.
 *
 * Not awaited: the answer — "expired" — has already gone back, and nothing
 * waits on this being closed.
 */
function showTimedOut({ title, content, position }) {
    const escape = foundry.utils.escapeHTML;
    getBlacksmith()?.dialog?.wait({
        title: 'Request Timed Out',
        content: `<p><strong>${escape(title)}</strong>: nobody answered in time, so it counts as no. `
            + 'Nothing was changed.</p>'
            + (content ?? ''),
        classes: ['squire-decision'],
        // Where the question was, so the notice reads as the same window changing.
        position: { ...(position ?? {}), width: DIALOG_WIDTH },
        buttons: [{ action: 'close', label: 'Close', icon: 'fa-solid fa-xmark', default: true }]
    })?.catch?.(error => console.error(`${MODULE.ID}: could not show the timed-out notice:`, error));
}

/**
 * Ask one person a two-way question in a Blacksmith dialog.
 *
 * @param {object} options
 * @param {string} options.title
 * @param {string} options.content - HTML. Escape every name in it.
 * @param {{action: string, label: string, icon?: string}} options.yes
 * @param {{action: string, label: string, icon?: string}} options.no
 * @param {number} options.timeoutMs - the dialog closes itself just before this
 * @param {string} [options.expiredContent] - HTML added to the timed-out notice
 * @returns {Promise<'yes'|'no'|'expired'>}
 *   `no` includes closing the dialog: an unanswered question is never a yes.
 */
export async function decide({ title, content, yes, no, timeoutMs, expiredContent }) {
    const cascade = openCount++;
    // The countdown shows when the dialog actually closes, not when the asker
    // stops waiting: a clock reading 0:02 over a dialog already gone would lie.
    const lifetime = Math.max(1000, timeoutMs - CLOSE_MARGIN_MS);
    const closesAt = Date.now() + lifetime;
    let timer = null;
    let ticker = null;
    let timedOut = false;
    let position = null;

    try {
        const answer = await getBlacksmith().dialog.wait({
            title,
            content: content
                + '<div class="squire-decision-timer blacksmith-tool-hint">'
                + '<div class="squire-decision-timer-track"><div class="squire-decision-timer-fill"></div></div>'
                + '<span class="squire-decision-timer-label"></span>'
                + '</div>',
            classes: ['squire-decision'],
            position: { width: DIALOG_WIDTH },
            // `wait`, not `confirm`: the two answers are peers, and a confirm's
            // Cancel would read as "not now" rather than "no".
            buttons: [
                { ...no, destructive: true },
                { ...yes, default: true }
            ],
            onRender: (element, dialog) => {
                if (timer !== null) return; // onRender runs on every render
                if (cascade) {
                    const { top, left } = dialog.position ?? {};
                    if (Number.isFinite(top) && Number.isFinite(left)) {
                        dialog.setPosition({ top: top + cascade * CASCADE_PX, left: left + cascade * CASCADE_PX });
                    }
                }

                const clock = element?.querySelector('.squire-decision-timer');
                const fill = clock?.querySelector('.squire-decision-timer-fill');
                const label = clock?.querySelector('.squire-decision-timer-label');
                const tick = () => {
                    if (!clock) return;
                    const remaining = Math.max(0, closesAt - Date.now());
                    if (fill) fill.style.width = `${(remaining / lifetime) * 100}%`;
                    if (label) label.textContent = `${formatRemaining(remaining)} left`;
                    clock.classList.toggle('is-urgent', remaining <= URGENT_MS);
                };
                tick();
                ticker = trackModuleInterval(tick, 1000);

                timer = trackModuleTimeout(() => {
                    timedOut = true;
                    // Read before closing: a closed window has no position.
                    const { top, left } = dialog.position ?? {};
                    if (Number.isFinite(top) && Number.isFinite(left)) position = { top, left };
                    dialog.close();
                }, Math.max(0, closesAt - Date.now()));
            }
        });

        if (timedOut) {
            showTimedOut({ title, content: expiredContent, position });
            return 'expired';
        }

        // The pressed button is on `value`. `action` is only ever one of
        // submit / cancel / close, so reading the decision off it would make
        // every answer look the same.
        return answer?.value === yes.action ? 'yes' : 'no';
    } finally {
        clearTrackedTimeout(timer);
        clearTrackedInterval(ticker);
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
 * `yes` and `no` relabel the buttons, for a GM answering on someone's behalf
 * (Accept / Decline) rather than approving a request.
 *
 * @returns {Promise<'approved'|'denied'|'expired'>}
 *   `expired` means nobody answered in time. The dialog has turned into a
 *   timed-out notice and the asker is told; neither side is left guessing.
 */
export async function askGMToApprove({ title, content, user, timeoutMs = APPROVAL_TIMEOUT_MS, yes, no }) {
    const asker = foundry.utils.escapeHTML(user?.name ?? 'A player');
    const decision = await decide({
        title,
        content: content + decisionNote(`${asker} is asking.`),
        yes: yes ?? { action: 'approve', label: 'Approve', icon: 'fa-solid fa-circle-check' },
        no: no ?? { action: 'deny', label: 'Deny', icon: 'fa-solid fa-circle-xmark' },
        timeoutMs,
        expiredContent: decisionNote(`${asker} has been told and can ask again.`)
    });

    if (decision === 'expired') return 'expired';
    return decision === 'yes' ? 'approved' : 'denied';
}
