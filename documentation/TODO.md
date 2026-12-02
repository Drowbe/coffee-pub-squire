# Squire Tray TODO List

## Tracking

| Item | Priority | LOE | Status |
|------|----------|-----|--------|
| Migrate remaining legacy V1 `Application` windows to the Blacksmith window framework | **Critical** | M | Done (13.3.19) |
| v14/v15 readiness: migrate remaining V1 Dialog call sites to Blacksmith `api.dialog` | High | M | Done (13.3.19) |
| Migrate item mutation to Blacksmith `api.inventory`. **Transfers done (unreleased)**: every move goes through `moveItem` in `helpers.js` → `transferItem`, and the two panel copies of `_completeItemTransfer` are deleted. **Still open**: `ItemAcquisition._performAdd` creates by hand and should become `grantItem` | High | S | Partial |
| Pressure-test the transfer flow end to end after the chat card migration (player → GM approval → receiver accept). Now also: the `transferItem` migration (a stack merging on arrival), **Send to → party** as a player who does NOT own the party actor (GM give op) and as a GM (direct), and the Transfer Complete card on the give path, which never posted before | **Critical** | S | Open |
| GM-mediated item transfers moved off the unauthenticated socketlib op onto `blacksmith.gmRequest`, which hands the handler a caller identity Foundry supplied and the client could not choose. Four ops in `manager-transfer-request.js` -- give, offer, accept, withdraw -- and every uuid re-resolved against the verified user. **Two authorization rules, not one**, because two different people start a transfer: GIVING requires owning the source, and ACCEPTING cannot, since the receiver owns the target and not the source. So an offer is RECORDED on the source actor when the request is made -- the one place in this exchange a receiver cannot write -- and the accept handler validates against it and takes the quantity FROM it rather than from the payload, so accepting an offer of one arrow cannot move the quiver. The chat message and a target-actor flag were both weighed as records and rejected: players may create chat messages with arbitrary flags, and the receiver owns the target. Deleted with it: `handleTransferRequest`, `processTransferResponse` and `setTransferRequestFlag`, all dead, and with them the module's only player-directed socket call | **Critical** | M | Done (unreleased) |
| The remaining TEN socketlib ops moved to `gmRequest`, and **socketlib is no longer a dependency** -- gone from `module.json`, from the README and from the setup guide. Six card writers collapsed into ONE op with a whitelisted dispatch (`manager-gm-cards.js`), because they were the same op differing only in which builder they called; `retireCard` and `deleteWaitingCard` keep their own, since they take a message rather than a card. The cleanup approval was RESTRUCTURED rather than ported: `cleanupRequestResolved` pushed GM-to-player and `gmRequest` has no player-directed form by design, but it only existed because the request was fire-and-forget -- `request()` returns the handler's value, so the approval window now resolves a promise the asker is already awaiting and the push is gone. Deleted with it: the whole `socketlib.ready` block, `socket.close()`, and eight now-unused imports in `squire.js` | High | M | Done (unreleased) |
| Migrate chat cards to the Blacksmith Chat Cards API | High | L | Done (13.11.0) |
| `tools/check.mjs` catches CALLED-BUT-NEVER-IMPORTED. A free identifier is valid syntax, so `node --check` passes it and it only fails when the line RUNS -- which for a chat-card button means in front of a player. It shipped twice in one day (`socket is not defined`, then `deleteWaitingCard is not defined`), both times a call site rewritten to use another module's helper with no import added. Not scope analysis, which would want a parser: it asks one narrow question -- if a file calls a bare `name(...)` that another module in `scripts/` exports, does this file import or define it? Comments and string literals are stripped first, and method and accessor definitions counted as declarations; without both, the first run reported six false positives beside the one real bug. **Still not a linter**: it sees nothing about a name no module exports, and nothing about scope WITHIN a file -- the kind that put a `const socket` in a sibling block | Medium | S | Done (unreleased) |
| One `...` menu on every list row, replacing the icon cluster. Weapons, Spells, Inventory, Features and Favourites show the same entries in the same order from `manager-item-menu.js`; the item's NAME opens the sheet, which is what the feather did. The test for what stays on the row is **how often** a thing is done rather than how important it is — a toggle you flip every fight is worth a click, an action you take twice an evening is not — so favourite, equip and prepared kept their glyphs and the feather and send-to went into the menu. `buildItemMenu` is split from `showItemMenu` so a panel can APPEND to the shared set rather than replace it, which is how Favourites adds reorder and tile size without the row meaning something different there | Medium | M | Done (unreleased) |
| The tray's tile layout is one implementation, not two. `utility-tile-spans.js` owns the four footprints, their icons and the Tile Size menu; `styles/tray-tiles.css` owns the grid under a single `squire-tile-grid` class. Both were duplicated between the Favourites and Builds panels — the CSS as eighteen rules in `panel-favorites.css` each carrying a second `.builds-panel.layout-tiles` selector, so one panel's tile layout was defined inside another panel's stylesheet. A panel that wants tiles now adds the class; a panel that wants to differ overrides from its own file | Medium | S | Done (unreleased) |
| Confirm the cleanup preview against the next tagged Blacksmith. Audited: the only resolver call is `resolveMany` in `utility-cleanup.js`, reached from `CleanupWindow`, which a player can open on their own sheet. Once Blacksmith filters pack visibility inside the API a player's preview will offer fewer link candidates than a GM's — acceptable, because the write is never the player's: `openCleanupApproval` re-scans on the GM's client and `_narrowToRequest` filters that authoritative scan to the requested ids. Nothing to change unless the narrowed preview reads as broken in play | Medium | S | Open |
| Delete `CompendiumSearchUtility._isVisibleToUser()` once running a Blacksmith that filters visibility upstream | Medium | S | Done (13.11.0) -- moot: the whole file went with the tray's compendium search |
| Applying a build asks the GM first, when the table wants it. Two world-scoped settings (**GM Approves Build Changes**, on; **GM Approves Costume Changes**, off), a Blacksmith `dialog.wait()` on the GM's screen with Approve/Deny as peers, toasts for the player. Built on `blacksmith.gmRequest`, which supplies a caller identity the requester could not forge -- the handler re-resolves the actor and checks that the VERIFIED user owns it. Dismissing the dialog denies; a Blacksmith too old to have `gmRequest` refuses rather than allows. Not a permission system and labelled as such in the code: a player can still equip from their own sheet, and what this stops is one-click re-kitting mid-combat. **This is the pilot for the rule the whole module now follows: a dialog decides, a toast informs, a chat card records** | High | L | Done (13.11.0) |
| Learn from import corrections. Every dropdown a player changes in the import window is evidence that the automatic answer was wrong, and it is currently thrown away. Two uses, not one: an immediate per-world override keyed on `_stats.compendiumSource` (falling back to a normalised name for homebrew), and an aggregate handed to Blacksmith as the input for a better GENERAL rule. Only learn from an explicit change -- accepting a default is not evidence, the player may not have looked -- because the failure mode of learning is confidently wrong and sticky, where one misclick becomes permanent policy. **Split along the existing boundary**: LOCATION (back, neck, waist) is classification and belongs to Blacksmith's `equipLocations`, so corrections go to them rather than into a private table here, or Squire rebuilds the thing it deliberately gave away; SLOT within a location (sheath vs off-hand, ring1 vs ring2) is occupancy and is ours. That means the half Squire can build alone is the smaller half, so the location half needs raising with Blacksmith first. Tension to hold onto: a per-item learned table is a specific-items table, which is what "general rules, not specific items" ruled out -- the defensible difference is that written rules are guesses and a correction is ground truth, which only holds if the corrections feed a better rule rather than replacing one | Medium | L | Open |
| A FULL-BODY image is a third character image, alongside portrait and token: a plain path in the `fullbody` module flag on the actor, readable from outside Squire. Written by Update Prototype Token, read by a build's unset `main`, and pulled into a costume by its import button (falling back to the portrait). **Still open, and the reason this row survives**: nothing outside Squire reads it yet, and it is a Squire-namespaced flag rather than a suite-wide convention. If a party roster or a chat card should show it, the flag path wants raising with Blacksmith so every coffee-pub module agrees on where it lives -- the same reasoning that put classification there | Medium | S | Partial |
| **Raise with Blacksmith**: durable gear location stamped onto the item as a flag, with a "update world/compendium items" tool, as an alternative or supplement to a lookup table. Assessment before raising it: as the PRIMARY mechanism a stamp is worse than a derived table, because classification rules improve and stamped data goes stale invisibly — the item keeps last year's answer and nothing can tell that from a deliberate one — and it means bulk-mutating the user's world, which Squire's own read-only principle only allows as explicit GM-invoked repair. Items dragged fresh from a compendium also arrive unstamped, so the table is still needed underneath. Where a flag IS right is the manual override: "the GM has decided THIS item goes here, whatever the engine says", which a rule change must never silently undo. So: derived table as the answer, per-item flag as the exception, and the bulk tool only as a way to apply corrections people have already made | Low | M | Open |
| Move the EXISTING transfer and compendium-request approvals off chat cards onto Blacksmith's dialog API. Both currently whisper a card with Approve/Deny buttons, which works and is easy to miss in a busy chat log -- and a GM who misses one leaves a player blocked with no signal that anything is waiting. The card is not wasted: keep it as the RECORD of what was decided, which is what chat is good at, and move the DECISION to a dialog. **The rule this settles, across the module: a dialog decides, a toast informs, a chat card records.** Each surface does one thing and nothing is asked to be two of them. **The pattern is proven** -- see the build-approval row above, tested with a real player client. Follow `manager-build-approval.js`. Use `dialog.wait()`, which takes arbitrary buttons -- `{ action, label, icon, default, destructive, disabled, callback }` -- rather than `confirm()`, since Approve/Deny is two peers and not a yes-with-a-way-out. Read the pressed button off `value`, NOT `action`: the result's `action` is only ever `submit`/`cancel`/`close`. Two properties of the API that decide the design: every helper RESOLVES on dismissal and none rejects, so a GM who closes the dialog resolves `closeValue` (default `false`) -- which for an approval is the correct fail-safe, an unanswered request is a denied one, and the requester has to be told that rather than left waiting; and `destructive: true` brings modality with it, which is what stops an approval being clicked past. Open question before this is relied on at a busy table: the API documents no queueing or stacking behaviour, so check what happens when a second request arrives while the first dialog is up | Medium | M | Open |
| Let the handle filter which statuses it shows (`showHandleConditions` is all-or-nothing) | Low | M | Open |
| Unified tray filter bar | High | L | Done (13.11.0) -- superseded by section tabs; 14 chips are now 5 tabs, 5 action chips and 2 toggles, with favourites in a view of its own |
| Watch: AC/movement re-render branch went live in 13.3.14 (was dead) — real cost in combat | High | S | Open |
| `PanelManager`: static-vs-instance state is unresolved; it's what let `element` go unassigned | Medium | M | Open |
| Code cleanup: remove legacy fix code | Low | M | Open |
| Modularize `manager-panel.js` | Low | L | Open |
| Party transfer refactor follow-up (`panel-party.js` vs `TransferUtils`). The panel's own `_executeTransferWithPermissions` and `_completeItemTransfer` are gone; what remains is its drop handler building the offer flow inline instead of calling `TransferUtils.executeTransfer` | Low | M | Partial |
| Break `HandleManager` ↔ `PanelManager` circular import | Low | M | Open |
| Remove jQuery detection where DOM is native-only | Low | S | Open |
| Investigate expand animation (slide vs fade regression) | Medium | S | Open |
| Init order tests / load-condition panel behavior | Medium | L | Open |
| Integration tests with other Coffee Pub modules | Medium | M | Open |
| Maintain the pasteable GM integration harness (`testing/test-harness-macro.js`) as workflows evolve | Medium | S | Implemented (13.3.19) |
| Monitor init timing / event efficiency during load | Medium | M | Open |
| Add disposition to the character card | Medium | S | Open |
| Pinned tray on load no longer shifts the Foundry UI | **Critical** | S | Open |
| Walk both user guides in a running world; screenshots corrected five claims, the rest are unchecked | High | S | Open |
| Decide what happens to `product/`, now that `documentation/assets/` carries the real screens | Low | S | Open |

**Priority:** urgency scale from **Critical** down to **Low** (matches section intent below).

**LOE (level of effort):** `S` small (about a couple of hours), `M` medium (about half a day to a day), `L` large (multi-day), `XL` epic / many days.

---

## HIGH PRIORITY

### CHAT CARDS — MIGRATED, NOT YET PROVEN IN PLAY
- [ ] **Pressure-test transfers end to end.** Nothing here has run in a live world; verification was static only. The path that most needs exercising is player → GM approval → receiver accept, because **the GM-approval leg never worked before this change** (it called `this._sendTransferReceiverMessage`, which lives on `TransferUtils`, so it threw every time). That leg is new behaviour, not a regression risk. Also worth exercising: rejection, denial, expiry, and both the ammunition and compendium request flows.

- [x] **`executeItemTransfer` is an unauthenticated socket.** DONE (unreleased). Replaced by four `gmRequest` ops in `manager-transfer-request.js`, which get a verified caller identity from the envelope and re-resolve every uuid against it. The answer to "what should authorization look like" turned out to be two rules, not one: **giving** needs ownership of the source, and **accepting** cannot, because the receiver owns the target and not the source. So an offer is recorded on the SOURCE actor when the request is made — the one place in the exchange a receiver cannot write — and the accept handler validates against it and takes the quantity from it. The chat message and a target-actor flag were both considered and rejected as records: players can create chat messages with arbitrary flags, and the receiver owns the target.

### V14/V15 READINESS (audited July 13, 2026 — world moves to v14 within weeks)

- [ ] **VERIFY** First v14 session: watch the console for deprecation warnings from Squire paths and log any not already covered by the two items above.

## MEDIUM PRIORITY

### DOCUMENTATION

- [ ] **Retire `product/`.** `documentation/assets/` now carries eleven current screens, so the seven
  in `product/` are superseded and nothing references them. Three of them document Quests, the Codex
  and Notes, which are Librarian's and Blacksmith's now, so they may be worth handing over rather than
  deleting outright. The other four show a five-tab strip against the two tabs the tray has, and are
  only misleading.

- [ ] **Finish walking the user guides in a running world.** The screenshots corrected five claims that
  reading the source could never have caught: the panel header reads Summary rather than Character
  Summary, the Party tab has a Party Health panel that was not documented at all, the compendium mode
  replaces the filter bar as well as the panel stack, the tickbox sits under the search box rather than
  under the results, and Cleanup's undo covers the merge alone -- the window says in as many words that
  there is no undo for the run.
  - Still unchecked, because no screenshot covers them: the order and grouping of the settings page's
    headings, whether shift-click solos a filter chip within its group the way the tooltips imply,
    whether the character switcher chips appear when and how they are described, and every claim in the
    who-can-do-what table from the player's side.
  - The settings guide has no screenshots at all and is entirely source-derived.

### FALLOUT FROM THE `instance.element` FIX (13.3.14)

`PanelManager.instance.element` was permanently `null` — the field was declared in the constructor to match the convention every panel class follows (`this.element = html` in `render()`) and then never assigned, because `createTray`/`updateTray` only ever wrote the **static** `PanelManager.element`. Ten call sites read it. All failed silently: passing `null` to a `render()` is a no-op, and `&& instance.element` is just false. Nothing ever threw. 13.3.14 makes `element` a getter onto the static, which **revives ten code paths that have never executed in production**. Two need eyes:

- [ ] **WATCH (High, S)** `squire.js:727-731` — the global `updateActor` hook's AC/movement branch now re-renders the character and stats panels. Its own comment says AC and movement *"recompute constantly (active effects, conditions, mounts)"*, which is what the 13.3.6 perf pass was built around — but those two renders were dead, so that optimisation was never actually load-bearing. **This is new work in combat.** If the tray feels heavier, start here. (`updateHandle()` in the same branch was NOT gated and has always run.) Measure before assuming it's wrong — it may just be the intended behaviour finally working.

- [ ] **VERIFY (Medium, S)** `panel-party.js:506` — item transfer re-renders the inventory panel. Should simply be correct now, but it has never run.
- Already handled in the same change: a redundant `updateTray()` immediately after `initialize()` in `initializeSquireAfterSettings` (comment: "force a complete tray refresh") was a no-op while the field was null. Reviving the field would have made it rebuild the entire tray a second time on every startup. Removed.
- **Lesson for the base-panel work**: a declared-but-never-assigned field fails *silently* here, because both things that consume it (`render(el)` and `if (el)`) no-op on `null`. Worth an assert or a guard when panel lifecycle gets refactored — this bug was invisible for as long as it existed.

- [ ] **REFACTOR (Medium, M)** `PanelManager` keeps its state static (`element`, `currentActor`, `instance`, `viewMode`) while also being instantiated and carrying instance fields. That unresolved "singleton or object?" ambiguity is exactly what let `element` be declared on the instance and only ever assigned on the class. The getter bridges the two spellings; it does not settle the question. Settle it as part of **Modularize `manager-panel.js`** — pick one home for tray state and delete the other.

### CHARACTER SHEET CLEANUP

- [ ] **PHASE 2 FOLLOW-UPS**, deliberately not built yet — wait for the blocked list on real sheets:
  - **`system.identified` and `system.container` still split a group.** Equipped was relaxed on the
    reasoning that a stack can be equipped and the merged state can be resolved safely. The same
    argument may hold for those two and was deliberately not extended to them in the same pass —
    wait for real sheets to say whether it matters.
  - **Partial groups are not reported.** If three copies split into a mergeable pair and one loner,
    the pair merges and the loner is silently not mentioned. Correct, but possibly confusing.
  - **Only one level of undo.** The snapshot flag holds the last merge; a second merge overwrites it.
    Enough for the "oh no" case, not a history.
  - **The snapshot is never garbage-collected.** It holds full item data on the actor flag until the
    next merge replaces it. Worth an expiry, or clearing it once the GM has moved on.
  - **"Prefer the compendium version" is still a separate, more dangerous feature.** Merging
    quantities is arithmetic; swapping the survivor for a compendium copy is a re-import that
    discards every GM customisation. Opt-in, separately, possibly never. Phase 1's source links are
    what would make it possible.

### CROSS-MODULE WORK

- [ ] **Migrate item mutation to Blacksmith `api.inventory`.** Unblocked since 2026-08-08: the API
  shipped with `transferItem`, `transferItems`, `grantItem`, `grantItems`, currency, `stack: 'merge'`
  by default, `ignoreFlags`, and a `flags` parameter so arrival flags ride the create.
  - **Transfers: done (unreleased).** `moveItem()` in `helpers.js` is the only mutation, called by
    `TransferUtils._completeItemTransfer` and the GM-side `performTransfer`. The panel copies are gone.
  - **Still open:** `ItemAcquisition._performAdd` becomes `grantItem`. Arrivals are still marked through
    the `newlyAddedItems` map, not an `isNew` flag on the create, the same as before the migration.
  - Pass `ignoreFlags: ['coffee-pub-squire.isNew']` on every call (`moveItem` does). `isNew` is the only per-ITEM flag
    Squire writes, so it is the only one that can affect merge identity — handle membership lives
    in the actor flag `favoriteHandle`, which items know nothing about.
  - The container guard in `getTransferBlocker()` **stays**: it puts the refusal in front of the
    quantity dialog rather than after it, and Blacksmith refuses the same case with
    `CONTAINER_HAS_CONTENTS`.
  - Worth doing sooner than later. One session found four separate bugs across those hand-rolled
    copies — unlinked-token classification, guard placement, prototype names, duplicate chat cards —
    every one of which the API handles centrally.

### TRAY ROW BEHAVIOUR

- [ ] **Follow-up worth considering:** the overlay is still a d20 on a container row, which now
  promises a roll and delivers an open. A sack glyph for containers would make the icon say what
  the click does. Small, and only worth doing if the mismatch actually reads as wrong in play.

## LOW PRIORITY

- [ ] **Drag-and-drop reorder in the Favorites panel.** The handle got this on 2026-08-21
  (`HandleManager._insertHandleFavorite`, drop-above semantics, insertion line); the Favorites panel
  is still in whatever order `favoritePanel` happens to hold. Same interaction, different list.
  - Reuse the handle's rules rather than reinventing them: drop on a row inserts ABOVE it, drop past
    the end appends, dropping on itself is a no-op, and the item is removed before re-insertion so
    one code path serves both a reorder and an add.
  - Panel rows are already `draggable="true"` and the tray already owns a delegated `dragstart` that
    emits `item.toDragData()` for them — which is the payload that means "transfer this item", so a
    reorder must be told apart from it the way the handle does, with its own flag and its own
    Squire-only payload. Otherwise dragging a favorite onto the canvas duplicates the item.

- [ ] **Manage which statuses the handle shows.** The handle renders every active effect on the actor
  (`manager-handle.js`, the `effects:` map). Add a way to filter which ones appear — conditions only
  vs all effects, hide passive item effects, or a per-condition toggle. `showHandleConditions` is
  all-or-nothing and does not cover this.

## Architecture & Code Quality

### CSS

- [ ] **OPEN — needs the running app, not source.** Six `!important` on `.squire-tool-row-img`
  (`window-tool-shared.css`, base and the `max-width: 430px` variant) look unearned: at (0,1,0) they
  already beat every rule that can reach them, and dnd5e's `img` sizing is all scoped to
  `.dnd5e2.sheet.*`, which the tool windows are not. Left in place because they sit inside a Foundry
  application window where other modules' CSS lands. Remove both sets together — the second exists
  only to beat the first — and check the Transfer and Cleanup windows at both widths.

- [ ] **OPEN — cosmetic.** Eight `border: 0px solid <colour>` declarations that draw nothing but read
  as though they do. Verified harmless: nothing anywhere sets `border-width` alone on those elements,
  so no stashed colour is ever revealed. Left alone rather than churn a diff for legibility.

- [ ] **OPEN — a look decision, not a cleanup.** `--squire-rep-hostile` / `-neutral` / `-friendly`
  (`panel-party.css`) are consumed with fallbacks but never defined, so the fallback always wins.
  Either define them as real theme hooks or inline the colours.

### HANDLE REDESIGN (2026-08-21)

- [ ] **NEEDS EYES IN A LIVE WORLD.** The redesign has been iterated on in a running world; these
  are the parts that still have not been judged in play:
  - Conditions at 20px: legible, or too small to recognise? The grid is one variable
    (`--squire-handle-condition-size`) if it needs to go up — but the column is 44 wide, so 2-up
    tops out at 20 with the 4px gap. Bigger than that means 1-up, or a wider handle.
  - **The favorites trim.** `_trimHandleFavorites()` measures after every render and every
    resize and hides what does not fit. Worth watching that it does not flicker on rapid
    resizes, and that the cut always lands on a whole icon. It reads every rect before writing
    any class to avoid layout thrash; if it ever feels slow with a large list, that is the first
    thing to check has not been undone.
  - **What the trim does NOT catch**: anything that changes the strip's height without a window
    resize. Pinning and the Blacksmith menubar offset are the candidates. If favorites go stale
    after one of those, the fix is another call site, not a different algorithm.
  - A large party in party view: members are 36px + a 14px chip + 8px gap, so roughly 58px
    each. Past six or seven the column will overflow and the bottom fade takes over.
  - `#ui-left` sits 18px further right than it did. If that crowds anything, the handle's
    closed width is the knob.

### HANDLE AS A DROP TARGET

- [ ] **PHASE 2 — real slots.** Phase 1 appends to a dense list, which means every add reshuffles
  nothing but every *removal* closes the gap, so position is not stable. Slots make it stable:
  index-addressed, gaps allowed, drop lands where you aimed. The data migrates for free — today's
  `[a, b, c]` already reads as slots 0/1/2 and nulls give you gaps.
  - **DECIDED: slots from the top, index 0 at the top, trim from the bottom** — which is what
    phase 1 already does, so neither the trim direction nor the mental model changes. Bottom-
    anchoring gives strictly more positional stability but only works if index 0 sits at the
    bottom, and inverting reading order in a vertical list to fix a second-order problem is a bad
    trade. The drift gets fixed at its source instead: cap the conditions grid at two rows and let
    the count on the button report the rest, which bounds the movement to one step. If it still
    bites in play, bottom-anchoring is a CSS change plus reversing the trim direction.
  - [ ] Cap the conditions grid at two rows (the prerequisite for the above).
  - [ ] Placeholders during drag: show the empty slots so capacity is visible at the moment you
    need to know it. Capacity is not a stored number — it is `floor(available height / slot
    height)`, the same measurement `_trimHandleFavorites()` already makes.

- [ ] **Not in scope, decided:** dropping compendium-search results onto the handle. Rejected for
  free by the `_trayItemDragActive` gate; if it is ever wanted it means add-to-actor-then-slot.

- [ ] **NOT BUILT — favorites fan-out.** The other radical option from the design pass: hovering
  the handle pushes the favorite icons out horizontally into the canvas instead of stacking them
  vertically, so they stop paying vertical rent and the cap can rise above five. Deferred
  deliberately — the two-layout change is the one that had to land first, and this is a new
  interaction rather than a layout.

### Code Cleanup
- [ ] **OPEN — `resources/pin-icons.json` has no reader in this repo.** Left in place rather than
  deleted: it is fetched by URL, not imported, so a grep here cannot prove Librarian is not fetching
  it from Squire's path. Ask before removing.

- [ ] **PLANNED** Remove legacy code from our fixes

- [ ] **PLANNED** Modularize manager-panel.js (too large, not modular enough)

- [ ] **PLANNED** Revisit party transfer refactor goals (`panel-party.js`). Its private transfer methods are deleted; what's left is the inline offer flow in its drop handler, which duplicates `TransferUtils.executeTransfer`

- [ ] **PLANNED** Break the `HandleManager` ↔ `PanelManager` circular import by passing required data via constructors or shared context

- [ ] **PLANNED** Remove jQuery detection patterns where elements are guaranteed to be native DOM (technical debt cleanup)

### Performance Optimization
- (Disabled-tab skip, lazy tab rendering, and CharacterPanel biography optimization shipped in 13.3.8)
