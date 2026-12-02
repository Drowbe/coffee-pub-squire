// ==================================================================
// ===== SQUIRE CHAT CARDS ==========================================
// ==================================================================

/**
 * Every chat card Squire posts, composed as Blacksmith card parts.
 *
 * Squire does not write card HTML. Blacksmith owns the parts, the theme and the
 * card wrapper; this module owns only which parts a Squire card is made of and
 * what goes in them. It replaces `templates/chat-cards.hbs`, which was a fork of
 * Blacksmith's own `cards-common.hbs` that had drifted 231 lines away from it
 * while carrying a whole public half — planning, timers, loot, movement, leader
 * — that nothing in Squire had set for a long time.
 *
 * WHY WORLD NAMES GO THROUGH `literal`. Item and actor names are renamed by
 * users, so they are untrusted text. Interpolated raw into a card, an item
 * called `Ring of *Power*` italicises the rest of the sentence, and one holding
 * `@UUID[...]` or `[[/r 99d6]]` is obeyed by the enricher. A literal is escaped
 * and never read as marks or enricher syntax. It can still be bolded — `mark`
 * names a treatment rather than supplying markup, and Blacksmith puts the tags
 * around text it has already escaped — so the sentences read exactly as they
 * did when they were `<strong>{{itemName}}</strong>`.
 */

import { MODULE } from './const.js';
import { getBlacksmith } from './helpers.js';

// ==================================================================
// ===== PLUMBING ===================================================
// ==================================================================

/** Blacksmith's chat cards API, or null when Blacksmith is absent. */
function chatCards() {
    return getBlacksmith()?.chatCards ?? null;
}

/**
 * Post a card, or say why it could not be posted.
 *
 * Squire's cards report something that has already happened, so a missing
 * Blacksmith must not throw back into the transfer that is reporting itself —
 * the item has moved either way.
 */
async function post({ type, theme, parts, whisper, speaker, flags }) {
    const api = chatCards();
    if (!api) {
        console.error(`${MODULE.ID}: Blacksmith chat cards API unavailable — card "${type}" was not posted.`);
        return null;
    }
    return api.post({
        moduleId: MODULE.ID,
        type,
        ...(theme ? { theme } : {}),
        parts,
        ...(whisper ? { whisper } : {}),
        ...(speaker ? { speaker } : {}),
        ...(flags ? { flags } : {})
    });
}

// ==================================================================
// ===== TEXT =======================================================
// ==================================================================

/**
 * An untrusted world name, bolded the way the old template bolded it.
 *
 * Exported because failure reasons are assembled at their call sites, where the
 * documents are in hand, rather than reaching here as pre-built strings.
 */
export function name(text) {
    return { literal: String(text ?? ''), mark: 'strong' };
}

/**
 * The item as the sentences name it: "3 Arrows", or "Longsword".
 *
 * The plural `s` sits inside the literal so the bold covers it, exactly as
 * `<strong>{{itemName}}{{#if isPlural}}s{{/if}}</strong>` used to.
 */
function item({ itemName, quantity, hasQuantity, isPlural }) {
    const label = `${itemName ?? 'Unknown Item'}${isPlural ? 's' : ''}`;
    return hasQuantity ? [`${quantity} `, name(label)] : [name(label)];
}

/** Flatten segments into one text field, dropping the empty ones. */
export function sentence(...segments) {
    return segments.flat(Infinity).filter((segment) => segment !== '' && segment != null);
}

// ==================================================================
// ===== PART SHORTHANDS ============================================
// ==================================================================

const header = (icon, title) => ({ part: 'header', icon, title });

const prose = (...paragraphs) => ({
    part: 'prose',
    blocks: paragraphs.filter(Boolean).map((text) => ({ type: 'paragraph', text }))
});

/**
 * The trailing aside the cards used to render as an italic paragraph.
 * Returned as an array so a card can spread it and get nothing at all when
 * there is no aside to show.
 */
function note(text, icon = 'fa-solid fa-circle-info') {
    if (!text || (Array.isArray(text) && !text.length)) return [];
    return [{ part: 'notes', items: [{ icon, text }] }];
}

// ==================================================================
// ===== TRANSFERS ==================================================
// ==================================================================

/**
 * The transfer cards are RECORDS. Every question in a transfer is a dialog now
 * (see `manager-gm-approval.js`); what reaches chat is one card saying how it
 * ended, whispered to everyone involved at once. So each carries one
 * third-person sentence that reads correctly for the sender, the receiver and
 * the GMs alike, and none needs per-reader gating.
 */
export function transferComplete({ sourceActorName, targetActorName, itemName,
                                   quantity, hasQuantity, isPlural, whisper, speaker, flags }) {
    const what = item({ itemName, quantity, hasQuantity, isPlural });
    const body = sentence(
        name(sourceActorName), ' gave ', what, ' to ', name(targetActorName), '.'
    );

    return post({
        type: 'transfer-complete',
        whisper,
        speaker,
        flags,
        parts: [header('fa-solid fa-backpack', 'Transfer Complete'), prose(body)]
    });
}

/** `reason` is a string or `sentence()` segments; names in it must be `name()`d. */
export function transferRejected({ title = 'Transfer Rejected', sourceActorName,
                                   targetActorName, itemName, quantity, hasQuantity, isPlural,
                                   reason, whisper, speaker, flags }) {
    const what = item({ itemName, quantity, hasQuantity, isPlural });
    const body = sentence(
        name(sourceActorName), ' did not give ', what, ' to ', name(targetActorName), '.'
    );

    return post({
        type: 'transfer-rejected',
        whisper,
        speaker,
        flags,
        parts: [
            header('fa-solid fa-times-circle', title),
            prose(body),
            ...note(reason, 'fa-solid fa-circle-xmark')
        ]
    });
}

/**
 * `reason` is segments rather than a string: every one of these sentences names
 * an item or an actor, and those are the names that must not reach the enricher.
 */
export function transferFailed({ reason, whisper, speaker }) {
    return post({
        type: 'transfer-failed',
        theme: 'red',
        whisper,
        speaker,
        parts: [
            header('fa-solid fa-exclamation-triangle', 'Transfer Failed'),
            prose(reason)
        ]
    });
}

export function transferExpired({ sourceActorName, targetActorName, itemName,
                                  quantity, hasQuantity, isPlural, whisper, speaker, flags }) {
    const what = item({ itemName, quantity, hasQuantity, isPlural });
    const body = sentence(
        'Nobody answered in time, so ', name(sourceActorName), ' did not give ', what,
        ' to ', name(targetActorName), '.'
    );

    return post({
        type: 'transfer-expired',
        theme: 'orange',
        whisper,
        speaker,
        flags,
        parts: [header('fa-solid fa-clock', 'Transfer Request Expired'), prose(body)]
    });
}

/**
 * Content entered a sheet from outside a character — a compendium document, a
 * world item, an Item Directory entry.
 *
 * One card for every acquisition path. There used to be two, `itemReceived` for
 * a tray drop and `transferByGM` for a party-card drop, and they disagreed:
 * the party one said "The GM added" whoever had actually done it. Naming the
 * acquiring user is the point — a card that records an arrival without saying
 * who caused it is the half of the record that matters missing.
 *
 * Posted for player acquisitions only; see ItemAcquisition._performAdd().
 */
export function itemAcquired({ icon, title, actorName, itemName, userName, speaker }) {
    return post({
        type: 'item-acquired',
        speaker,
        parts: [
            header(icon, title),
            prose(sentence(
                name(userName ?? 'Someone'), ' added ', name(itemName),
                ' to ', name(actorName ?? 'the actor'), '.'
            ))
        ]
    });
}

// ==================================================================
// ===== AMMUNITION REQUESTS ========================================
// ==================================================================

export function ammoApproved({ actorName, quantity, ammoLabel, whisper, speaker }) {
    return post({
        type: 'ammo-approved',
        whisper,
        speaker,
        parts: [
            header('fa-solid fa-circle-check', 'Request Approved'),
            prose(sentence(name(actorName), ' restocked ', String(quantity), ' ', name(ammoLabel), '.'))
        ]
    });
}

export function ammoDenied({ ammoLabel, whisper, speaker }) {
    return post({
        type: 'ammo-denied',
        whisper,
        speaker,
        parts: [
            header('fa-solid fa-circle-xmark', 'Request Denied'),
            prose(sentence('The GM declined the request for ', name(ammoLabel), '.'))
        ]
    });
}

export function ammoFailed({ reason, whisper, speaker }) {
    return post({
        type: 'ammo-failed',
        whisper,
        speaker,
        parts: [header('fa-solid fa-triangle-exclamation', 'Request Failed'), prose(reason)]
    });
}

// ==================================================================
// ===== COMPENDIUM REQUESTS ========================================
// ==================================================================

export function compendiumApproved({ itemName, actorName, whisper, speaker }) {
    return post({
        type: 'compendium-approved',
        whisper,
        speaker,
        parts: [
            header('fa-solid fa-circle-check', 'Request Approved'),
            prose(sentence(name(itemName), ' was added to ', name(actorName), '.'))
        ]
    });
}

export function compendiumDenied({ itemName, actorName, whisper, speaker }) {
    return post({
        type: 'compendium-denied',
        theme: 'orange',
        whisper,
        speaker,
        parts: [
            header('fa-solid fa-circle-xmark', 'Request Denied'),
            prose(sentence('The GM declined to add ', name(itemName), ' to ', name(actorName), '.'))
        ]
    });
}

export function compendiumFailed({ reason, whisper, speaker }) {
    return post({
        type: 'compendium-failed',
        theme: 'red',
        whisper,
        speaker,
        parts: [header('fa-solid fa-exclamation-triangle', 'Request Failed'), prose(reason)]
    });
}
