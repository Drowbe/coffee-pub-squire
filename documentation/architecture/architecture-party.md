# Party Tab Architecture

**Audience:** anyone changing Squire's Party tab.

How the Party tab is built: what it lists, the toolbar, and the drag-and-drop transfer flow with its
request and approval path. The tray as a whole is in
[architecture-squire.md](architecture-squire.md).

## Overview

The Party tab shows all player-owned tokens on the current scene (and, for GMs, non-player tokens). It provides a party health summary, per-character cards with HP and quick actions, token selection, drag-and-drop item transfers between characters, and (optionally) an MVP leaderboard from Blacksmith stats. Item transfers use a request/approval flow when the user lacks permission on source or target actor.

## Placement in the Tray

- **View**: Party tab (`viewMode === 'party'`).
- **Visibility**: Controlled by `showTabParty` (user setting); tab can be hidden.
- **Order**: Party toolbar (Select Party / Award) → `[data-panel="party-header"]` → `.party-view-scroll` holding `[data-panel="party"]` (PartyPanel) and `[data-panel="party-stats"]` (PartyStatsPanel, if `showPartyStatsPanel`).
- **Two zones, one panel.** `PartyPanel.render()` fills both containers: reputation, party health and the name filter go to the header, the roster to the scrolling half. The tab itself scrolls nothing — the header is `flex: 0 0 auto` and the scroll wrapper takes the rest, so filtering a long roster never scrolls away the box being typed into.
- **Container**: `templates/tray.hbs` includes party-view content; `PanelManager` injects party and party-stats HTML into their containers.

## Project Files

| File | Purpose |
|------|---------|
| `scripts/panel-party.js` | `PartyPanel` – party list, health, transfers, listeners |
| `scripts/panel-party-stats.js` | `PartyStatsPanel` – MVP leaderboard (Blacksmith stats) |
| `scripts/transfer-utils.js` | `TransferUtils` – the one transfer entry point; picks direct, give or hand-over |
| `scripts/manager-transfer-request.js` | GM-side transfer ops (give, hand over) and the receiver's dialog |
| `scripts/manager-gm-approval.js` | The shared yes/no Blacksmith dialog every approval and acceptance uses |
| `templates/panel-party.hbs` | Party panel markup (health card, party cards, GM NPC section) |
| `templates/panel-party-stats.hbs` | Party stats / MVP table markup |
| `templates/handle-party.hbs` | Handle content for party view (party name, portraits, health, macros) |
| `scripts/window-transfer-tool.js` | Shared ephemeral Transfer Tool and Blacksmith entity/quantity controllers |
| `templates/window-transfer-tool.hbs` | Transfer details, optional quantity, and recipient |
| `scripts/manager-cards.js` | Transfer record cards: complete, rejected, expired, failed |
| `styles/panel-party.css` | Party panel styles |
| `styles/panel-party-stats.css` | Party stats styles |

## PartyPanel (`panel-party.js`)

### Constructor

- **`constructor()`**  
  Sets `element = null` and binds: `_onTokenUpdate`, `_onActorUpdate`, `_onControlToken`, `_handleTransferButtons`. Hooks are registered centrally (Blacksmith HookManager), not in the panel.

### Data and Render

- **`async render(element)`**  
  - Resolves native DOM; finds `[data-panel="party"]`; exits if missing.  
  - **Tokens**: `tokens = canvas.tokens.placeables.filter(t => t.actor?.hasPlayerOwner)`.  
  - **Non-player (GM only)**: `nonPlayerTokens = canvas.tokens.placeables.filter(t => t.actor && !t.actor.hasPlayerOwner)`.  
  - **Decoration**: Both lists go through one `_decorateToken(token)`, which stamps `healthbarStatus` (`_calculateHealthbarStatus(hp)`, using settings `healthThresholdCritical`, `healthThresholdBloodied`, `healthThresholdInjured`), `speedDisplay`, and `disposition` (`getTokenDisposition()`, read from the token document).  
  - **Controlled**: `controlledTokenIds` from `canvas.tokens.controlled`.  
  - **Party HP**: `partyRemainingHP`, `partyTotalHP`, `partyHealthbarStatus` (same thresholds).  
  - **Current actor**: First controlled token’s actor; `otherPartyMembers` = tokens whose actor is not current.  
  - Renders `TEMPLATES.PANEL_PARTY` with: `tokens`, `nonPlayerTokens`, `controlledTokenIds`, `isGM`, `actor`, `otherPartyMembers`, party HP fields, `showHandleHealthBar`.  
  - Sets `partyContainer.innerHTML` and calls `activateListeners(partyContainer)`.

### Template Data (panel-party.hbs)

- **Party health card**: Clickable; shows `partyRemainingHP` / `partyTotalHP` and bar with `partyHealthbarStatus`.
- **Party cards**: One per `tokens` entry – portrait (health overlay, death skull), name, class/level or CR, alignment, **disposition badge**, resistances/immunities (non-character), HP bar, open-sheet button (if owner). Cards are clickable for owners; selected state from `controlledTokenIds`.
  - The badge is drawn on every NPC card, and on a player card only when the disposition is not friendly — labelling every ally FRIENDLY labels the default. `.squire-disposition` in `common.css` is shared with the character panel.
- **GM section**: “MONSTERS & NPCs” with `nonPlayerTokens` in same card layout.

### Listeners (`activateListeners(html)`)

- **`.open-sheet`** – Clone, then click → `PanelManager._suppressSheetRender = true`, `token.actor.sheet.render(true)`.
- **`.party-card-image.party-card-clickable`** – Clone, click → `ImagePopout` for portrait.
- **`.party-card.party-card-clickable`** – Clone, click (ignore if target is open-sheet or portrait) → if `token.actor.isOwner`, `token.control({ releaseOthers: !event.shiftKey })`.
- **`.party-health-card`** – Clone, click → select all party tokens, `healthPanel.updateTokens(partyTokens)`, then `healthPanel._onPopOut()` if not already popped.
- **`.party-card`** – Drag/drop: `dragenter`/`dragleave`/`dragover` (drop target styling, sound); `drop` parses `text/plain` JSON and handles:
  - **Item (from actor)**: UUID/actorId+itemId → fixed-recipient Transfer Tool → `TransferUtils.executeTransfer` or `executeTransferWithPermissions` (or direct create + chat card for world item).
  - **ItemDirectory**: Create item on target actor, chat card, `newlyAddedItems` flag.
  - **Actor**: Same transfer flow as Item from actor.
  After drop: `this.render(this.element)`; if current tray actor is involved, refresh inventory panel.
- **`.party-card .party-hp-bar`** – Clone, click → `healthPanel.updateTokens([token])`, `healthPanel._onPopOut()`.

Buttons/cards are cloned before attaching listeners to avoid duplicates on re-render.

### Hook Handlers

- **`_onTokenUpdate(token, changes)`** – If `x`, `y`, or `hidden` changed, `this.render(this.element)`.
- **`_onActorUpdate(actor, changes)`** – If `system.attributes.hp` changed, `this.render(this.element)`.
- **`_onControlToken(token, isControlled)`** – Re-render to update selection highlight.

### Transfer Flow (Panel + TransferUtils)

Every drop and every **Send to** goes through `TransferUtils.executeTransfer`, which picks one of three
routes. The panels only resolve the dropped item, refuse a packed container, and ask for a quantity.

- **Owns both actors** → `_completeItemTransfer`, on this client.
- **Into a group actor** (the party's stash) → `requestItemTransfer`, the GIVE op. Nobody has to accept.
- **Anyone else's character** → `handOverItem`, the HAND OVER op. Not awaited: it can take two people's
  answers, and the window that started it should be free to close. Its toasts report the outcome.

Wherever it runs, the move itself is `moveItem()` in `helpers.js`, which is Blacksmith's
`inventory.transferItem`: locked, re-checked against the live stack, merged into a matching row.

**A dialog decides, a toast informs, a chat card records.** No transfer puts a button in chat. The sender
gets a "Waiting…" toast and then the answer; the GM and the receiver get Blacksmith dialogs
(`manager-gm-approval.js`); one record card goes to everyone involved when it ends.

### Authorising a transfer (`manager-transfer-request.js`)

Two `gmRequest` ops and one `askUser` op. Blacksmith supplies a verified caller identity and nothing
else; permission checks and domain rules are the calling module's, so they all live here.

    payload   what the client claims. Untrusted. Ids only.
    user      who Foundry says asked. The only trustworthy thing in the handler.

- **GIVE** — the asker must own the source. That is the whole check: you may give away what is yours.
- **HAND OVER** — same rule for the asker. Then the GM's client runs the exchange inside the handler:
  1. the GM's Approve / Deny dialog, when `transfersGMApproves` is on — and always when no player owns
     the target, since then the GM *is* the receiver;
  2. the receiver's Accept / Decline dialog, on their own screen, via `gmRequest.askUser` (Blacksmith
     14.8.0). The receiver is the player assigned to the character, else its first online owner; if it
     has player owners and none are online — or the one asked disconnects (`USER_NOT_ACTIVE`) — the GM
     gets one Accept / Decline dialog and answers on their behalf, in place of steps 1 and 2;
  3. `performTransfer`, then one record card.

  Each dialog gets `transferTimeout`, shows it counting down, and when it runs out closes itself and
  opens a "Request Timed Out" notice in its place; an unanswered dialog counts as no.

**Why the receiver needs no proof.** When the receiver answered from a chat card, they were a player
asking a GM to move an item off somebody else's character, so the offer had to be recorded on the
source actor first to prove it was made. Here the receiver never asks for anything: the GM asks *them*,
inside a handler whose caller Foundry verified as the source's owner, and Blacksmith refuses `askUser`
from anyone but a GM. The offer flag and the offer / accept / withdraw ops went with the cards.

Everything is re-checked against the live documents — the item, its quantity, ownership — and the
quantity comes from the payload only as far as the item actually has it.

Actors resolve by **uuid**, never id: an unlinked token's actor shares the base actor's id, so
`game.actors.get(id)` would act on the prototype rather than the token on the canvas.

### Helpers and Cleanup

- **`_calculateHealthbarStatus(hp)`** – Returns CSS class: `squire-tray-healthbar-dead` | `-critical` | `-bloodied` | `-injured` | `-healthy` from settings thresholds.
- **`_showTransferQuantityTool(...)`** – Opens the shared fixed-recipient Transfer Tool and resolves its verified `api.quantitySplit` value (0 if cancelled).
- **`destroy()`** – clears the pending debounced render, `element = null`.

## PartyStatsPanel (`panel-party-stats.js`)

- **Role**: Optional panel below Party; shows “Lifetime MVP Leaderboard” from Blacksmith stats.
- **Data**: `getData()` uses `blacksmith?.stats?.player?.getStats(actor.id)` for each player character (`actor.type === 'character' && actor.hasPlayerOwner && !actor.isToken`). Builds `leaderboard` from `lifetime.mvp` (totalScore, combats, averageScore, highScore); sorts by totalScore, assigns rank.
- **Render**: `render(element)` → `_updateDisplay()` → `getData()` → `renderTemplate(PANEL_PARTY_STATS, data)` → inject into `[data-panel="party-stats"]`.
- **Hooks**: `updateCombat`, `updateActor`, `createChatMessage` route to `_boundUpdateHandler` (`_onStatsUpdate`) to refresh display when combat/actor/chat changes.

## TransferUtils (`transfer-utils.js`)

- **`executeTransfer({ sourceActor, targetActor, item, quantity, hasQuantity })`** — the one entry point;
  see *Transfer Flow* above for the three routes. Used by the party panel, the tray drop handler in
  `manager-panel.js`, and the row menu's **Send to**.
- **`executeTransferWithPermissions(...)`** — direct when the user owns both actors, otherwise the GIVE op.
- **`_completeItemTransfer(...)`** — the direct move through `moveItem()`, then the completion card.
- **`_sendTransferCompletionMessages(...)`** — one card to everyone involved, posted by a GM through
  `postGmCard` because a player cannot whisper on others' behalf.

## Hooks (squire.js)

- **Party panel**:  
  - `updateToken` → `partyPanel._onTokenUpdate(document, change)`.  
  - `updateActor` → `partyPanel._onActorUpdate(document, change)`.  
  - `controlToken` → `partyPanel._onControlToken(token, controlled)`.  
- **Party stats panel**:  
  - `updateCombat`, `updateActor`, `createChatMessage` → `partyStatsPanel._boundUpdateHandler(...)`.

## Handle Integration

- **Party view handle** (`handle-party.hbs`): The current actor's portrait (44px) and HP chip, then `otherPartyMembers` at a smaller portrait (36px) and shorter chip, clickable to switch — the size difference is what makes “which one am I playing” legible without reading a name. The party name label is gone. The full-height HP rail tracks the *current* actor only; members carry their own chip. Data (`actor`, `otherPartyMembers`, `showHandleHealthBar`, etc.) is supplied by HandleManager from the same party token list used by the panel.

## Tray Toolbar (Party View)

- **Select Party** (`.tray-tools-button[data-action="select-party"]`): GM – select all party tokens on scene; Players – select owned tokens. Implemented in `manager-panel.js`; filters `canvas.tokens.placeables` by `hasPlayerOwner` (and for players, `isOwner`).
- **Award** (GM only): Opens award experience dialog; if no tokens selected, uses all party tokens on canvas.

## Settings

| Setting | Key | Scope | Description |
|---------|-----|-------|-------------|
| Show Party Tab | `showTabParty` | user | Show/hide Party tab |
| Show Party Stats Panel | `showPartyStatsPanel` | user | Show MVP panel below party |
| Default Party Name | `defaultPartyName` | world | Label in party handle |
| Transfer Timeout | `transferTimeout` | world | Seconds the GM and the receiver each have to answer a transfer dialog |
| Transfers GM Approves | `transfersGMApproves` | world | GM approves a hand-over in a dialog before the receiver is asked |
| Health thresholds | `healthThresholdCritical`, etc. | world | Party/character health bar color bands |

## Technical Notes

- **v13**: Native DOM (`querySelector`, `addEventListener`, `innerHTML`); clone-before-listener pattern to avoid duplicates.
- **No socketlib**: everything the GM has to do goes through Blacksmith's `gmRequest` (player → GM) and `gmRequest.askUser` (GM → player).
- **Timeouts**: transfer dialogs count down (`trackModuleInterval`) and close themselves (`trackModuleTimeout`) in `manager-gm-approval.js`; nothing in the panel tracks a transfer.
- **Health overlay**: Same Handlebars helper `healthOverlayHeight` as character panel (registered in panel-character.js).
