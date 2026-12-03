# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).



## [Unreleased]

### Added

- **Items can be sent to the party's shared stash.** The row menu's **Send to** flyout gains an entry named for the party (e.g. **Elegant Eight**), next to "A character…" and "The chat". It opens the transfer window with the party already chosen, so all it asks is how many. The party is dnd5e's Primary Party, resolved through Blacksmith's `api.party.actor()`; with none set, the entry isn't shown.
  - **A party has nobody to accept a handover**, so a send to it skips the offer-and-accept exchange a character gets. If you can write to the party actor it moves at once; otherwise the GM moves it for you, checking only that the item is yours to give. Players usually don't own the party actor, so for most tables that is the GM route. `transfersGMApproves` does not apply to it.
  - The transfer window labels the party's row **Party** rather than calling it an NPC.

### Changed

- **Every item transfer now ends in Blacksmith's `inventory.transferItem`, and stacks merge.** Sending 10 arrows to someone who already has 18 leaves one row of 28 rather than two rows of Arrows. Blacksmith locks both actors, re-checks the quantity against the live item at the moment of writing, and rolls back if the source can't be reduced. Squire still owns everything around the move: who may ask, the windows, the cards.
  - The move used to exist three times, as `_completeItemTransfer` on the transfer utilities, the panel manager and the party panel, plus the GM-side copy. The two panel copies are gone. They now go through `TransferUtils.executeTransferWithPermissions`, and every move goes through one `moveItem` helper.

- **Item and ammunition requests ask the GM in a dialog, not a chat card.** A player on the "Ask the GM" compendium setting, or clicking their own empty quiver, used to whisper the GM a card with Approve and Deny on it. In a busy log those got missed, and the player was left waiting with no sign that anything was pending. The GM now gets a Blacksmith dialog with Approve and Deny. The player sees a "Waiting for the GM…" toast and then the answer.
  - The chat card is now only the record: Approved, Denied or Failed, whispered to the player and the GMs.
  - Closing the dialog counts as Deny. The dialog shows how long is left, two minutes the same as a build-change request, and turns red for the last 30 seconds. When it runs out it is replaced by a "Request Timed Out" notice with a Close button, which also counts as Deny; the player is told it timed out.
  - The GM's client re-reads everything from the documents: the item's name and source, and what the weapon actually needs. A player who restocked while the dialog was open gets "no longer needs" instead of a second quiver.
  - Several requests at once stack: each is its own dialog, and answering the top one shows the next.
  - Build-change approval uses the same dialog code, so all three ask the GM the same way.
  - **Request cards already in chat when you update stop working.** Their buttons do nothing now, so the player has to ask again.

- **Handing an item to another player is a dialog on their screen now, not a card in chat.** Players kept missing Accept/Reject cards among everything else in chat, so a transfer could sit unanswered with nobody aware of it. Now, when you send something to a character you don't own:
  1. If **GM Approves Transfers** is on, the GM gets an Approve / Deny dialog.
  2. The receiving player gets an Accept / Decline dialog on their own screen.
  3. The item moves, and **one** chat card records how it ended. Before, one transfer posted a waiting card, a GM card, a receiver card and a completion card.
  - You see a "Waiting…" toast while it's out, and a toast with the answer. The transfer window closes as soon as you press Transfer, so you never wait inside it.
  - **If the receiving player is offline, the GM answers for them.** The GM gets one Accept / Decline dialog saying the player isn't online, and it stands in for both the approval and the acceptance. The same happens if the receiver disconnects while their dialog is open. Your toast says the GM accepted or declined it on their behalf.
  - **Each dialog counts down Transfer Request Timeout**, turning red for the last 30 seconds. When it runs out the dialog is replaced by a "Request Timed Out" notice with a Close button, and it counts as no.
  - **A character no player owns** (an NPC) is answered by the GM's approval; nobody else is asked.
  - The receiver is the player that character is assigned to, or else its first online owner.
  - Several dialogs at once are nudged down and to the right of each other, so a pile of three doesn't look like one. Item, ammunition and build approvals get this too.
  - **Needs Coffee Pub Blacksmith 14.8.0**, for its new way of asking one specific player. On an older Blacksmith, handing to another player's character is refused with a toast. Transfers between characters you own, and sends into the party's stash, still work.
  - Removed with the cards: the offer / accept / withdraw requests, the offer flag on the giving character, the Approve/Deny and Accept/Reject card buttons, the sender's waiting card, and the transfer window's unused "approval" mode. Both drop handlers, on the party panel and the tray, now go through one entry point instead of each building the old request flow itself.
  - **Transfer request cards already in chat stop working.** Their buttons do nothing now; send the item again. Old offers left in the `pendingTransfers` flag on characters are no longer read and do nothing.

### Fixed

- **A give that went through the GM posted no card.** When a player dropped an item on someone they didn't own and the GM carried it out, the item moved and nobody was told. The Transfer Complete card now goes out on that path too.

## [14.0.2]

### Changed

- **The Gear Builds doll is one shape for every character now**, instead of swapping between a martial's and a caster's. Row 6's corners are two more Utility slots (four now, all four accepting anything — spells and features included, which they used to refuse). Below row 6, an always-present **ability row** (Primary/Secondary/Tertiary) and an always-present **weapon row** (Main Hand/Both Hands/Off Hand) replace the single "big three" that used to change meaning by class — a martial who picks up a scroll or a caster who draws a blade now has a slot waiting for it. The window is one row taller to fit. No migration needed: every reused slot key kept its name, so existing builds land in the new layout with nothing missing.
  - The tray handle now shows everything a worn build fills in those two rows (up to six icons), not a fixed three — `buildsUpdateHandle` is still the switch to turn the whole feature off.
  - Fixed a bug along the way: a build's AC/gear-count/attunement badge was double-counting seven slot keys that used to be listed twice across the old caster/martial layouts. Existing builds' numbers will drop slightly and correctly.
  - Utility never shows the amber **Not equipped** warning. Every other slot claims its item will be equipped or prepared; Utility just claims a player put something there, so it is not compared against either.

- **The Builds panel is "Gear Configurations" now, and sorts three ways.** A build and a costume are both configurations of what the character has on, so the heading covers both rather than naming one and burying the other in a detail line. It picks up the same Manual / Alphabetical / By Category sort Favourites already offers — Category groups the list into Builds and Costumes headings. Reordering from the row menu is manual-order only, same as Favourites: under a sort, Move Up/Down would rewrite positions the screen isn't showing, so those entries simply aren't offered.

## [14.0.1]

### Fixed

- **On Foundry v14, opening a character sheet no longer brought the tray up.** Squire listened for `renderActorSheet5e`, and dnd5e's sheets are ApplicationV2 now: the class is `CharacterActorSheet`, and the hooks that fire are `renderCharacterActorSheet`, `renderBaseActorSheet`, `renderPrimarySheet5e`, `renderActorSheetV2` and `renderDocumentSheetV2`. The old name is not among them. Registering a hook nobody calls succeeds without complaint, so the tray simply never initialised from a sheet and nothing said why.
  - It listens for **`renderActorSheetV2`** now — core's hook rather than the system's, so dnd5e renaming its own classes again cannot repeat this.
  - **Both names are registered**, because Squire still supports Foundry v13 and the measurements above were taken on v14. Dropping the old name on v14 evidence alone would have broken v13 exactly the way v14 was broken, and just as quietly. Whichever fires reaches the same guarded path, so a version where both fire costs one extra early return.
  - Measured rather than guessed: the Blacksmith session instrumented `Hooks.callAll` on a live v14 world (dnd5e 5.3.3, Foundry 14.367) and read off which hooks actually fired.

- **A deprecated flag was warning on every biography read.** `enrichHTML` has been asynchronous on its own since Foundry v12, so the `async: true` passed alongside it did nothing but add a deprecation warning to the console each time a character's biography was enriched.

### Changed

- **Squire now requires Coffee Pub Blacksmith 14.1.0 or later**, the v14-verified release. Squire leans on Blacksmith for its window framework, its hook manager and every GM-mediated request, so the two move together.

## [14.0.0]

### Changed

- **socketlib is no longer required.** Squire asked it to do one thing — run something on a GM's client — and Blacksmith now does that better, because it tells the answering GM who is really asking. Every one of the thirteen operations has moved across, and the dependency is gone from the manifest, the README and the setup guide. Leave socketlib installed for other modules if you use them; Squire will not touch it.
  - **Six of those operations were the same operation.** Each asked a GM to post one chat card, differing only in which card and which fields it forwarded — so they are one now, over a whitelist of card names. The whitelist is what keeps it from being a general "run this on the GM's client with my arguments"; retiring a card and deleting one keep operations of their own, because they take a message rather than a card.
  - **The cleanup approval was restructured rather than moved.** Its answer used to be pushed from the GM back to the player, which was the last thing standing in the way: Blacksmith elects a GM and has no way to push to a specific player, deliberately. But that push only existed because the question had been thrown over the wall with no way back. A request returns its answer now, so the approval window resolves the very call the player is already waiting on, and the push is gone rather than replaced.
  - A cleanup or restore request that goes unanswered says **"still waiting"** rather than "declined". It is not a refusal — the window is open on the GM's screen and they may yet approve it.
  - The manifest no longer declares `socket`. Squire opened no socket of its own even before this — that flag was there for socketlib — and what replaced it travels on Foundry's own query channel rather than on a socket at all.

- **Squire says it runs on Foundry v14**, in the readme badges, the requirements list and the architecture notes — matching what the manifest has claimed since 13.11.0. The v13 badge is amber and the v14 one green, the same pair the rest of the suite carries.

### Security

- **A crafted call could move any item off any character in the world.** The GM-mediated transfer ran on a socketlib op that received nothing but the payload the caller wrote — two actor ids, an item id, a quantity — and moved the item with GM authority. It checked that the item still existed and that there was enough of it, and never that the person asking was entitled to give it away. It now runs on Blacksmith's `gmRequest`, which hands the handler the user **Foundry** says made the request, and every id is re-resolved and re-checked against that.
  - **Two rules, because two different people start a transfer.** GIVING requires owning the source: you may give away what is yours. ACCEPTING cannot require it — the receiver owns the target and not the source, and is legitimately asking to move an item off somebody else's character.
  - **So an offer is recorded, and it is recorded on the SENDER's actor.** That placement is the whole point. The receiver can write to the target actor, and players can create chat messages carrying any flags they like, so neither of those can prove an offer was ever made. The sender's own actor is the one place in this exchange the receiver cannot write. The accept handler reads the offer from there, checks it names this receiver and this item, and **takes the quantity from the offer rather than from the request** — so accepting an offer of one arrow cannot move the whole quiver. It is cleared on the way out so it cannot be replayed, and cleared again on a rejection.
  - **Actors resolve by uuid now, not id.** An unlinked token's actor shares the base actor's id, so the old code could act on the prototype instead of the token on the canvas — a second bug living inside the first.
  - A failure notice used to be whispered to whoever the payload named, which let a caller choose its own audience. It now goes to the owners of the two characters and the verified asker.
  - Deleted with it: `handleTransferRequest`, `processTransferResponse` and `setTransferRequestFlag`, all of which were dead code, and with them the last socket call in the module that pushed to a specific player.

### Fixed

- **Clearing all favourites left the headings behind.** Clear All emptied the list of rows by reaching into the DOM rather than re-rendering, and it removed only the rows — not the category headings or the tile grids they sat in — so clearing while grouped or in tiles left a column of headings standing over nothing with "No favorites available" underneath. It now does the same repaint every other write to the favourites flag does, and the template's own empty state is what you see. That also removed **the last jQuery in the module**, which matters for Foundry v14.

## [13.11.1]

### Added

- **A Builds panel in the tray**, under the item favourites, listing the builds and costumes you have favourited. Click one to put it on; right-click to open the builder on it. A build was planned in a window and worn from one, which is fine for making them and wrong for using them — the thing you actually do at a table is put a kit on, and that was three clicks behind a window nobody has open.
  - **It is not there until you star something.** Most characters never make a build, and a permanent empty panel would be a standing question put to every one of them. The container is emptied rather than hidden, so it costs no space and leaves no gap.
  - **Not the same list as the builds on the tray handle.** The handle is a narrow strip with room for two or three and costs screen space whether the tray is open or not; this is a panel in a column that already scrolls. A build can be in both, one, or neither.
  - Applying from here goes through the same path the window uses, so the confirmation, the GM approval, the sound, the undo toast and the tray refresh all behave identically. A second way in must not mean a second set of rules.
  - A row rather than a tile: the builder's rail uses squares because it is a gallery you browse, and this sits in a column of item lists that are all rows. The one being worn is marked with a green left edge rather than a background tint, which would fight the artwork it is trying to mark.
  - It refreshes on **every** build change rather than only when gear moves — favouriting is a flag write that changes nothing else in the tray, and it is precisely what makes this panel appear or vanish.

- **Two Utility slots, in the corners of the doll's top row.** They take anything, and they are the only slots here named for what they are *for* rather than where they go — everything else is a place on a body, and these two admit that a character carries things a body has no place for: a spellbook, a lantern, an instrument, a bag of tricks.
  - A **pair at the edges**, which is the doll's rule throughout — Ring and Ring, Hip and Hip. One would have left a corner filled and its opposite empty, which reads as an accident rather than a decision.

- **Two new slots, and the doll's rows shift up to make room.** Face and Neck join the top row beside the portrait and token circles, so the side columns run the whole height; the Hips move to the edges beside the Rings, and Waist and Feet fill the middle they vacated. Five columns still, so the window does not change size.
  - **Consumable**, at the end of row five. A potion, a scroll, an elixir — ammunition excluded, since it has its own slot beside it. **One slot, not two**: a typed slot buys intent and spends capacity, and of the things a character carries with nowhere to put them — a potion, a holy symbol, a component pouch, thieves' tools, a wand — exactly one is a consumable. The two Hips beside it stay generic, which is what makes them worth having two of.
  - **Thrown**, in the middle of row six between the sheath and the ammunition — the company it keeps, three things carried rather than worn. **Strict**: only weapons with the Thrown property, because this is the slot that earns dnd5e's `thrown` attack mode and a weapon without it will never be offered that mode however it is planned.

- **The build tells dnd5e how each weapon is being held.** Equipping writes `dnd5e.last.<activity>.attackMode` per weapon to match its slot, which is what the roll dialog reads as its default — so **Attack Mode** opens on One-Handed, Two-Handed, Offhand or Thrown to match the build, from the tray, the sheet or a macro.
  - This is what the Thrown slot buys beyond tidiness: with it, every hand slot maps onto exactly one of the system's modes. Main Hand used to mean "one-handed, or thrown, or the only weapon I own" and nothing could tell which.
  - Written per **activity**, since that is where dnd5e keeps it, and merged per item so a weapon with two attack activities is one update rather than two racing writes.
  - Safe because it is self-correcting: dnd5e validates the remembered mode against the weapon's own `attackModes` and falls back to the first valid one, so a mode we get wrong is a default quietly ignored rather than a broken weapon. It is a deliberate exception to this module's usual rule of writing only its own flags, and it writes the identical value dnd5e writes when a player picks a mode by hand.

- **You have two hands, and the three hand slots now add up.** Both Hands excludes Main and Off; either of those excludes Both; Main and Off together are the ordinary way to fight.
  - **It evicts and says so first**, rather than refusing. The importer already worked this way and one window with two idioms for the same event would be worse than either — and a refusal is the less useful answer anyway: you dropped a greatsword on Both Hands, so putting down the sword and shield is what you meant.
  - The automatic placer **declines instead of evicting**, and tries the item's next candidate slot. Evicting is right for a deliberate drop and wrong for a guess.
  - Enforced in all three paths that place an item — the drop, the importer's placement, the import window's dropdowns — from **one exported map**. Those paths diverging once already produced a shield in a sheath.

- **Weapon eligibility comes from dnd5e's own `attackModes`.** A greatsword cannot go in one hand; a dagger cannot go in Both. That list is what the roll dialog offers, so the doll and the dice cannot disagree about what a weapon can do.
  - **The Light property is deliberately not enforced on the slot.** dnd5e gates the `offhand` *mode* on Light, and rightly — two-weapon fighting needs it. But the Off Hand *slot* means "what is in your other hand", and it takes a torch, a lantern, a holy symbol, a shield. You can hold a longsword in your left hand; you simply cannot two-weapon-fight with it. Light decides the mode, not the slot.
  - **A weapon with no hand modes is not restricted.** A dart is thrown-and-ranged, and dnd5e gives it `thrown` and `thrown-offhand` only — no `oneHanded` at all. Silence there means the system has not modelled the question, not that the answer is no.

- **The Builds panel can be reordered**, with the same Move to Top / Move Up / Move Down / Move to Bottom the favourites above it offer, in that order. It was the one list in the tray you could not arrange.
  - **It writes the one build order** — the same one the builder's rail shows — rather than keeping a panel order of its own. Favourites needs a separate list because a bag of items has no inherent order to write into; builds have exactly one, and a second would be a second thing to keep in step and a surprise the first time the two disagreed.
  - **It steps over builds that are not favourited.** The panel is a filtered view, so moving one place in the underlying list could swap a build with one that is not on screen and look like it had done nothing. A move here always changes what you are looking at.
  - An entry that cannot apply is not drawn — the top build has no Move Up rather than a dead one that looks clickable, which is what the rail's own menu does.

### Changed

- **The build's three pictures are drawn as one thing.** Portrait and token used to flank the head as two more cells of the doll, which made them look like slots — and a slot is a drop target, which these are not: they hold an image path and take a click. They now sit on the main picture itself, left and right, vertically centred, so the three read as what they are: three views of one character, edited together.
  - **Not in the corners.** Those carry the armour class, the attunement count and the weight, and they are the most readable places in this window. The middle of each edge is the quietest spot that is still obviously part of the same object.
  - **All three now carry a faint ring** the gear slots do not. Being round was the only thing marking them out before, and the ammunition slot is round too.
  - Sized as a share of the image rather than in pixels, so they hold their proportion at any window width, and small enough to leave the figure readable behind them.
  - Row one is `Utility · Face · Head · Neck · Utility`. Face and Neck grouped beside the head — leaving them at the far edges left a helmet marooned between two holes, where three together read as a head — and the corners they vacated took a new **Utility** pair.

- **Every list row has a `⋯` menu, and the rows got quieter.** A row used to carry a control per action — a feather to read the item, a share to send it, a heart, a shield, a sun, a lightbulb, a sack, a warning. Eight glyphs on a narrow row, most pressed once a session, with the two pressed constantly buried among them.
  - **The rare ones moved into the menu; the toggles stayed out.** The test is how *often* a thing is done rather than how important it is: a toggle you flip every fight is worth a click, an action you take twice an evening is not. Favourite, equip and prepared keep their glyphs; the feather and the send-to are gone from the row.
  - **The item's NAME now opens its sheet** — what the feather did. It underlines on hover rather than at rest, because a page of rows that all look like hyperlinks is worse than a page that says so when you ask.
  - **It says what you right-clicked, at the top** — the item's picture, its name, and what kind of thing it is, as an `information` block rather than a disabled row. The menu opens near the cursor but not on it, and nine entries is tall enough to drift a long way from the row that opened it; by the time you have read down to Delete, the heading is the answer to "delete *what*".
  - **Eight entries**: view details, copy UUID link, favourite, equip or prepare, add to handle, **Send to ▸** (a character, or the chat), move to container, delete. Sending to a person and sending to chat began as two rows at opposite ends of the menu, which made two halves of one sentence look like unrelated features; they are one idea with two destinations, which is what a flyout is for. Each is conditional on the item answering for it — a spell has no container and a feature cannot be sent, and an entry that does nothing is worse than one that is absent.
  - **Move to Container is new**, as a flyout of the containers this character carries plus *Not in a container*. A container is never offered itself as a destination: dnd5e will let you do it and the result is a bag that has vanished into its own mouth.
  - **Delete is new**, for owners, and asks first — naming the item, and warning when a container's contents will come out rather than go with it. It is the one entry here with no undo, in a list where everything else has one.
  - **Right-click the row opens the same menu.** The `⋯` is the discoverable route and right-click is the fast one; two ways in that offered different things would be worse than one.
  - **One builder for all five panels.** Weapons, Spells, Inventory, Features and Favourites show the same entries in the same order with the same words, from `manager-item-menu.js`. Five copies would be five things to keep in step, and this module has already paid for that lesson twice.
  - Favourites keeps its own reorder and tile-size entries — they now follow the shared seven rather than replacing them, so a row does not mean something different there than two panels up.
  - Deleted with the glyphs: the two send-to handlers and the two copies of `_openCharacterSelection` they called, plus a transfer guard left with nothing to guard.

- **The tile layout is one thing now, not two copies of one thing.** Favourites and Builds both offer tiles, both draw them from the list's own row markup, and both let a tile take more than one cell — and all of that was written twice.
  - **The footprints, the icons, the stored spans and the Tile Size menu** move to `scripts/utility-tile-spans.js`. The four values, the four glyphs, the read/write pair and the menu entry were duplicated between the two panels, differing only in which actor flag they stored under — which is now the one thing a caller passes in. Adding a fifth footprint or swapping an icon would have landed in one panel and not the other, and nothing linked them to say so.
  - **The grid, the tiles and the caption** move to `styles/tray-tiles.css`, under a single `squire-tile-grid` class that a panel puts on its grid. Eighteen rules lived in `panel-favorites.css` carrying a second `.builds-panel.layout-tiles` selector bolted on beside the favourites one, so the Builds tile layout was defined inside another panel's stylesheet and its own file said nothing about it. Renaming or splitting the favourites tile system would have taken Builds with it, silently.
  - Nothing looks different. The rules and the values are the ones that were already there; what changed is that there is one of each. A panel that wants to differ still overrides from its own file, where the override is findable.

### Fixed

- **A shield could be put in a sheath.** Blacksmith gives a shield the same `off` grip it gives a dagger, and that grip leads with the sheath for the dagger's sake — so the automatic placer sheathed shields. A shield is now recognised on its own (`equipment` with an armour type of `shield`), goes to the Off Hand first and the Main Hand second, and is refused by the sheath outright, which only ever wanted weapons.

- **A slot holding something the rules now refuse is marked, never moved.** A greatsword in one hand, a shield in a sheath, or a build written before any of this existed keeps exactly what its author put there and gets the same amber warning a drifted slot gets, saying why and that it will stay put. Nothing in this window rearranges a plan somebody made. It catches both kinds of fault: an item a slot would refuse, and two hand slots filled that exclude each other — the second of which a drop can no longer produce but a saved build can still contain.

- **The build rows in the tray were inert until something re-rendered them.** `activateListeners` ran *after* the panels had drawn and cloned the tray's stacked column to drop stale drag handlers — and `cloneNode` copies markup, not listeners, so every panel that had already bound was left talking to nodes no longer on screen. The five sheet panels usually survived by accident, their renders being fire-and-forget and finishing after the clone; the Builds panel was the one that was awaited, so it was the one guaranteed to bind and then die. The tray is bound once and then filled, and the column is no longer thrown away.

- **The Builds panel kept drawing the previous character** after a token switch, because it was the one panel missing from the list whose `actor` gets reassigned.

- Removed a dead `is-worn` class from the build rows. Worn is said by the kind glyph in the corner, which goes to full strength for the build the character has on; the green edge that class used to drive is gone, and nothing had styled or read it since.

## [13.11.0]

### Added

- **A quick-cast slot warns when the build does not prepare the spell in it.** Take a spell out of the prepared column while a doll slot still asks for it and the slot is marked straight away — equipping the build would leave that slot uncastable, the column being what does the preparing.
  - **It shows while you are building, not after you equip.** This asks nothing about the character: it compares a build's slots against a build's own prepared list, so it needs no actor and appears on any build you are looking at. The first version routed it through drift, which exists only for the build being *worn* — meaning the one moment you could not see a broken build was while you were building it, and the warning arrived after equipping, which is exactly too late.
  - **A different fault from drift, and it says so.** Drift means the character has moved away from the plan; this means the plan does not agree with itself. The tooltip reads *"Fireball is not in this build's prepared spells — equipping it would leave this slot uncastable"* rather than borrowing drift's wording.
  - Not counted in the "N differences" beside **Last worn**. That number answers how far the character has moved from the plan, and a fault in the plan itself would put a count there that no amount of equipping could clear.
  - Only when the build plans a prepared list at all. One that plans none is not failing to prepare anything.

- **An `Add to Handle` button in the builder's action bar**, beside Equip. Keeping an entry within reach of a shut tray previously meant dragging its tile onto the handle — which works, and which nobody discovers, because a drag target announces nothing.
  - **It toggles**, and the label says which it will do: `Remove from Handle` once the entry is there. A button reading "Add to Handle" on something already on it either lies or does nothing, and both are worse than a label that changes.
  - Secondary styling and placed to the LEFT of Equip: the rightmost button is the one the window is for, and a secondary sitting right of the primary outranks it by position while denying it by colour. New entries join the end of the handle's strip. No confirmation: it costs a strip of screen and undoes itself by being pressed again.
  - Still **not** the same as favouriting, though both mean "one I reach for". The handle is a narrow strip with room for a few; the Favorites tab is a filter on a list and costs nothing.

- **A full-body image on the character**, a third picture beside the portrait and the token. A portrait is a face and a token is a piece seen from above; neither is what a character looks like *standing there*, which is the picture a paper doll wants behind it — and a party roster or a chat card would want too. dnd5e has no field for it, so it lives in a documented module flag (`fullbody`) as a plain path, readable from outside Squire without asking Squire. That is the whole reason it is on the actor rather than staying the build-only picture it started as.
  - **Update Prototype Token writes it**, alongside the portrait and the token. A costume that set a standing figure is describing what this character looks like as much as its face is, and adopting two of the three would leave them half dressed in a way nothing on screen would explain.
  - It is **not** the same field as a build's `images.main`, though they hold the same kind of picture: `main` is what *this build* looks like and lives on the build; `fullbody` is what the *character* looks like and lives on the actor. A build with no `main` of its own now falls back through it.

- **The import button is on costumes too.** Same button, same glyph, same idea — fill this entry from the character as they are now; only what gets taken differs. A build takes the gear and asks where each piece goes; a costume takes the three pictures and the token's geometry, which needs no questions and so gets a plain confirmation instead of a mapping window.
  - **The geometry comes with it**, which the gear import has no equivalent of: a costume that recorded a face but not the size it was drawn at would put a large character back at 1×1 the moment it was worn.
  - **The full-body image falls back to the portrait**, and the toast says when it did. A character who has never had one set would otherwise get a costume with an empty middle, and a face is a true-if-incomplete answer to "what do they look like" where blank is no answer at all.

- **A sound plays when a build or costume goes on**, with a speaker button beside the import button to choose your own. Foundry's file picker, opened at whatever is already set so the common edit is a neighbour of the current choice rather than a walk from the root; right-click puts it back to the default. The glyph says which state it is in without a word — a full speaker for a sound this build chose, a low one for the default it falls back to.
  - **On both kinds**, unlike the import button beside it. A costume changes how somebody looks, which is arguably a better moment for a sound than a gear swap is.
  - **The default ships with the module** — `assets/sounds/build-changeoutfit.mp3` — rather than pointing at Foundry's or Blacksmith's libraries, so it is there on a fresh install and cannot be moved out from under a build by somebody tidying a shared folder. `assets/` is now in the release zip; without it the shipped default would install broken.
  - Played through Blacksmith's `utils.playSound` at **normal volume** (0.5) and **broadcast**, not local: everyone at the table hears a character change kit for the same reason everyone sees the token repaint. That is also why it lives in `applyBuild` rather than the window — applying from the tray handle with the builder shut is still the character changing. Normal rather than the soft 0.3 every other Squire sound uses: those are interface sounds acknowledging your own click and are quiet on purpose, where this announces a thing that happened in the scene, and at 0.3 across a table of clients with their own volume sliders it does not land.
  - Fired after the gear actually moves, so it reports something that happened rather than something about to; and failure is swallowed, because a wrong path in one build must not stop the gear being equipped.
  - A duplicate keeps the sound. It is part of what the build *is*, the way its name and pictures are, and a copy that fell silent would be a copy of something else.

- **The GM can be asked before a player changes what their character is wearing.** Two world-scoped settings in a new **Gear Builds** section: **GM Approves Build Changes** (on by default) and **GM Approves Costume Changes** (off). Equipping a build changes what a character can do in a fight and unequips everything the build does not name; a costume changes how they look. Different sizes of act, so different defaults.
  - **A dialog decides, a toast informs.** The GM gets Blacksmith's `dialog.wait()` with Approve and Deny as two peers, carrying the same breakdown the player just saw — two descriptions of one act, differing in wording, is how a GM ends up approving something other than what was asked. The player gets a toast while waiting and a toast with the answer. Nothing goes to chat: a busy log swallows an approval, and one nobody sees is a player blocked with no signal that anything is waiting.
  - **Built on Blacksmith's `gmRequest`**, which gives the handler a **caller identity the requester could not have forged** — the thing Foundry does not hand to query handlers and that every consumer had been faking by putting a claimed user id in its own payload. The handler re-resolves the actor from its uuid and checks that the *verified* caller owns it, so one player cannot put another's build up for approval.
  - Registered on **every** client, not only a GM's: any client can become the answering GM, and one that registered nothing answers `UNKNOWN_OP`.
  - **Dismissing the dialog is a denial.** Blacksmith's dialogs resolve on dismissal rather than rejecting, and for an approval that is the right fail-safe — an unanswered request must not become an approved one, and the player is told rather than left waiting on a dialog that is gone.
  - **A GM is never asked**, since they would be asking themselves. If Blacksmith is too old to have `gmRequest`, the change is refused rather than allowed: a gate that lapses silently the moment a dependency is a version behind is worse than one that is honestly unavailable.
  - **World-scoped, both of them.** A user-scoped setting here would be a checkbox the person being asked about gets to untick.
  - **It is not a permission system and does not pretend to be.** A player owns their actor and can equip anything from their own sheet without going near this window. What it stops is re-kitting through Squire in one click mid-combat, which is the thing that actually happens.

- **Favourite a build or costume from its right-click menu**, and it appears on the Favorites tab. An easy way back to the two or three you actually use once the rail is a sea of costumes and one-off kits — which is all it is: it does not equip anything, does not reach the tray handle, and changes nothing about the character. First in the menu, no confirmation, and undone by pressing it again.
  - **Not the same list as the builds pinned to the tray handle**, though both mean "one I reach for". The handle is a strip with room for a few and costs screen space; this is a filter on a list and costs nothing, so a dozen can be starred without consequence.
  - Stored as a field on the build rather than a list of ids in a second flag, so deleting a build takes its heart with it and the two can never disagree about what exists.
  - **A duplicate is not born a favourite.** You copied it to change it; whether the variant earns a heart is a decision to make after seeing it.
  - **The tray's own red heart**, not a star — a favourite is a favourite wherever it appears in this module, and a second glyph would have invented a rival mark for the idea the heart already carries on every item row, in the panel heading and on the mode toggle. It shows on the tile on every tab, not only where it is redundant: on Builds and Costumes it is the only way to see which entries are favourited without switching.

- **An action bar along the bottom of the builder.** The two things you do to the entry on the doll, in the window's own footer rather than only in a right-click menu nobody discovers and on a button the size of a fingernail in the rail. **Wear Costume** or **Equip Build** on the right, whichever applies, in the primary colour; **Delete** on the left in Blacksmith's `critical` colour, which exists for exactly this and stops a destructive act from looking like the cautious one.
  - Opposite ends because they are opposite kinds of act. A delete beside an equip is a delete that eventually gets pressed instead of it.
  - Both vanish rather than grey out when there is no entry selected. A disabled pair says "there is something here you cannot have"; an empty bar says the truth.

- **`Favorites | Costumes | Builds` tabs above the build selector.** Two different kinds of thing share one rail, and past a handful of each, finding the costume you wanted meant reading past every build to get to it. Styled as the tray's section tabs — flat, underlined, an equal share of the width each — because this is the same *kind* of choice the character sheet's All / Weapons / Spells strip makes, and the two are read minutes apart in the same session. Blacksmith's `blacksmith-tab` was tried first and is wrong for the job: it is a chip, and three chips read as three buttons rather than as one control with three positions.
  - **Switching a tab does not change what is on the doll.** Asking to see less of the list is not asking to look at a different build, and quietly moving the selection to whatever came first in the filtered set would be a far larger thing to do than what was asked. The selected entry stays on the doll even when the tab it belongs to is not the one showing.
  - **Each tab offers only the New button that makes something it can show.** All has both; Builds has New Build; Costumes has New Costume. On Builds, a Costume button would make a thing the list in front of you cannot hold — the filter would have to give way for it, and a button that silently moves you somewhere else is a worse offer than no button. The one that remains fills the strip on its own, since the two always shared it equally.
  - The pair on the empty page still offers both, because there is nothing to filter yet — and those two do switch the tab if they have to, so what they made is visible rather than created, selected, put on the doll and absent from an unchanged list.
  - Each tab's count is in its tooltip rather than on its face; the three labels only just fit across the rail as it is.
  - An empty tab says **No costumes yet** rather than showing a blank strip, which looks like a window that failed to load rather than a filter doing its job.
- **Update Prototype Token**, on a costume's right-click menu, writes its portrait and token art onto the character — without wearing it. Wearing a costume changes how they look *now* and repaints every token of theirs standing on the canvas; the prototype token is the stamp for tokens made *later*, so this decides what the next one dropped on a scene looks like and leaves the map alone. That is the difference between dressing a character for one scene and settling what they actually look like, and only the first should follow them into the next scene.
  - **Two images, and nothing else.** The costume's size, fit and scale are not written, even though they live on the prototype token and it would be tidy to carry them along. How big a token is drawn is a different decision from what it is a picture of, and this action asks about the second — an entry called "update prototype token" quietly resizing every future token is a surprise. Wearing the costume is where geometry gets set deliberately.
  - Costume only. A build has no artwork of its own to adopt, and its gear is not something a prototype token knows about.
  - It asks first and names the distinction, because the two actions are easy to confuse and only one of them is undoable from a toast.

- **Set As Default Artwork**, on any entry's right-click menu, makes its three pictures what a **new build or costume starts from**. Every image slot a build leaves unset resolves through the default, so this is the answer they all inherit — make a costume after pressing it and its portrait, token and centre picture are already these, rather than whatever the character happened to look like the first time the builder was opened.
  - **It is not Update Prototype Token, and it sits right beneath it.** That one is about the *character*: it writes artwork Foundry itself uses, on the sheet, in the sidebar and on the next token placed. This one is about *this tool* and touches nothing Foundry can see. Adopting a face for the next scene's token and deciding what your next costume starts from are unrelated intentions, so they are unrelated actions; each dialog says which of the two it is and names the other.
  - **Three pictures, where the prototype token takes two.** The build image at the centre of the doll has no actor field to live in, so the flag is the only place it can be remembered at all — and it is the one a new build most obviously starts from.
  - Stores what the entry *resolves* to, not what it literally sets. A slot it leaves unset stores the default already in force: "unset" means "no opinion", and an entry with no opinion about its token should not blank the default's.

- **A `Default` mark on the rail**, on whichever entry the current default artwork came from. Selected is what the window is showing, worn is what the character has on, and this is what the *builder* starts new entries from — a third kind of fact, so it gets its own line, quieter than the worn mark because it is true every time this window opens rather than only right now.
  - It can go stale and says so. The default is a snapshot taken when the entry was pressed, so editing that entry's pictures afterwards makes the two disagree; the mark then reads **Default (changed)** under the same amber warning triangle the worn mark uses for the same situation. Setting it again is the fix, and doing nothing is a perfectly good choice.

- **The character sheet and the prototype token open from the builder's title bar.** A build is a plan about a character and a plan about their token, and both of those are edited somewhere else — so those two are where you end up going from here. The title bar is where Blacksmith's tool windows put actions that *leave* the window rather than change it, which is the same rail the merchant's config window uses for the same reason.
  - The token opens through `CONFIG.Token.prototypeSheetClass` rather than Foundry's base class, because dnd5e replaces it — constructing the base directly would open a plainer window than the identical button on the character sheet does.
  - It is handed `{ prototype }`, not `{ document }`. A PrototypeToken is a DataModel rather than a Document, and the sheet reads the actor off it as `options.prototype.parent` while still assembling its own options — so the wrong key threw inside Foundry's constructor, before the window existed and with a stack naming nothing of ours.

- **Fill From Currently Equipped is a window, not a dialog.** Named for what it actually reads, since the two questions anybody has on opening it are "where does this come from" and "does it change my character".
  - Its rows are Blacksmith's **`blacksmith-list`** — thumbnail, title, meta, action — which is exactly this screen's row and already carries the hover, the ellipsis, the spacing, the dividers and an empty state. It had been a hand-rolled table with fixed layout, stated column widths, its own row height, hairline, scroller and ellipsis: eighteen rules where four survive, and every one of the deleted ones re-implemented something the API already did. Two of them actively fought it, and three separate bugs came out of that — two nested scrollbars, `display: flex` on a `td` emptying every column, and banding from opacity on a row.
  - A **window** rather than a dialog. It began as three tick boxes, which is dialog-shaped, and then grew a scrolling list, a live re-sort as rows move between slots, a control on every row, and a need to be resized — and `dialog.prompt` builds its DialogV2 with a title and nothing else, so resizable was simply unreachable from there. The deeper reason is the markup: a dialog takes an HTML string, so a hundred lines of table lived in a template literal where nothing checked it, which is exactly where a `display: flex` on a `<td>` hid and silently emptied every column. A window has a real template file, a footer, a remembered size, and the theme. "Map these items onto these slots" is also not only a build's problem — a merchant's stock or a loot split is the same screen.
  - It adds **no scrolling and no height of its own**. The base's window body already scrolls and `squire-tool-content` already carries the padding, the colour and the height chain — a container doing it again produced two scrollbars nested inside each other. This window keeps re-learning the same rule: its chrome is Blacksmith's, and the way to use it is to add nothing it already does.
  - **The wording says what it does and what it does not.** It reads only what is *currently equipped*, touches nothing else in the inventory, and changes nothing on the character — it fills in a plan. And it says the plan is not final: change a row here, or leave it and rearrange the figure afterwards by dragging.

- **Fill From Sheet shows you the mapping and lets you argue with it.** A row per **slot**, head to toe, each carrying the doll's own glyph, the item that landed there, and a dropdown of every slot that item could legally occupy. Everything that landed nowhere follows under a *Not equipped* rule.
  - **Slots, not items.** The first version listed the items, which showed what the character owns and hid the thing you actually need to see: which slots are still **empty**. A gap is invisible in a list of items and obvious in a list of slots. An empty row is greyed and carries no control — there is nothing to decide there, only something to notice — and you fill it from the item's own row further down.
  - The order is **stated, not derived from the doll**. The figure interleaves ring, hip, waist, hip, ring across one row because that is how a body looks; read out row by row it is an order nobody would call head to toe. The pairs belong together in a list even though they sit apart on a figure.
  - Rows **re-sort after every change**, so the table always reads in slot order and an item you just moved appears where it now belongs — including dropping into the Not equipped list when something takes its slot. Casters planning preparation get the same table for spells — Prepared or Not prepared — with a live count against the limit, since this is the one screen where it can be exceeded.
  - **One item per slot, enforced live.** Choosing a slot something else already holds turns that other one loose rather than double-booking the doll, and you watch it drop to Not equipped as it happens.
  - It replaced three tick boxes and an after-the-fact report, and the reason is what equipping does: a build takes everything it does not name **off**. The moment to disagree is before that, against a named list — not afterwards, against a doll that already happened.
  - There are no leftovers to report any more, by construction: every item is on the table with an answer the player chose. The one exception is the automatic first-run snapshot, which still cannot ask, so what it could not place is shown on the doll when the window opens.

### Fixed

- **Transparent token art showed the picture behind it.** A token image usually has an alpha channel, and on a build tile it sat directly on the tile's own artwork — so the figure read as a hole cut in the tile rather than as a token. The preview circles in the rail and the build tiles on the tray handle now have a ground of their own.
  - The portrait circle gets it too. It is normally opaque, but a pair of circles that match only until one of them happens to have an alpha channel is worse than two that always agree.
  - A fixed colour rather than a theme token, and the same value as the tile's own scrim at full opacity: these sit on artwork rather than on the window's surface, which is the same reason the tile's caption fixes its colour instead of inheriting one.

- **Innate spells were listed among the ones a caster prepares.** The Spells panel gave At-Will a section of its own and nothing else, so a spell granted by a feature or a racial fell into its spell level — a fighter's Misty Step sat under **Level 2** as though it were a spell he chose each day, complete with a Prepared toggle he could press.
  - **Innate now has its own section**, with a wand mark rather than the infinity At-Will carries. It is deliberately *not* folded into At-Will, which would have been the smaller change and would have been false: an innate spell commonly has limited uses a day, and "at will" says the opposite. Any limit belongs to the spell rather than the group, which is why the header claims nothing about uses.
  - **The Prepared toggle only appears where preparing is a thing that can be done.** On a spell nobody prepares it wrote `system.prepared`, which changes nothing anybody can see — a control that does not control.
  - That test reads dnd5e's own `CONFIG.DND5E.spellcasting[method].prepares`, the same table the system's `countsPrepared` consults and the same one `canBuildPrepare` asks in the builder, so all three agree by construction. A hand-written list of methods would have claimed pact spells do not prepare, which dnd5e says they do.

- **A character with a spell but not a caster's shape could not plan a prepared list.** The prepared column appeared only for someone with a preparing class or spell slots — both inferences about what *kind* of character this is, and both missing the same case: a fighter carrying Misty Step from a subclass, an item or a feat had nowhere to plan it, because nothing on their sheet said they were the sort of person who prepares anything.
  - It now also asks the direct question: **does this character own a spell a build could prepare?** Same test `applyBuild` uses to decide what it may set, so the column appears exactly when there is something to put in it. A cantrip or an innate spell still answers no — neither is ever chosen — and nor does a domain spell that is always prepared.
  - **And the limit follows the same rule.** It was the sum of `preparation.max` across preparing classes, which for a character with none came to **zero** — putting all twenty-six cells past the limit, dimmed to a fifth and refusing drops, so the column would have appeared and been unusable. Where dnd5e has an answer it is still the only one that counts; where it has none, the ceiling becomes the number of preparable spells the character owns. That constrains nothing they could have done anyway, and the grid then shows as many live cells as there are spells to fill them rather than twenty-six empty ones for a character with two. The GM set that number by handing the spells over.

- **A caster's three spell slots were permanently marked as drifted.** Drift compared *every* filled slot against the character's equipped items, and a spell can never be equipped — so a caster wearing exactly the build they had on saw a warning triangle on all three of their spells, each one adding to the "N differences" count beside **Last worn**. The check was asking the wrong question about three slots in six.
  - A spell slot now asks whether the spell is **prepared**, which is the thing that decides whether it can be cast, and the tooltip says so: *"Flame Blade is not prepared…"*. "Not equipped" is nonsense about a spell, and a mark that misnames its own reason teaches the wrong lesson about the window.
  - A spell sitting in a doll slot is checked **always**, not only when the build plans a prepared list — putting it there is itself the statement that this build means to cast it. It is also no longer counted as an *extra* prepared spell, since the build does name it.

- **Editing the costume you are wearing and putting it back on said "was already on".** Two faults stacked. The token's **size, fit and scale** were applied all along and never counted as a change, so a costume whose only edit was its scale wrote the token, visibly resized it, and then reported that nothing had happened — the toast contradicting the thing the player was looking at. Geometry is counted now.
  - **And it says it is an update.** Re-applying something already on now reads *"<name> updated — Re-applied with your changes: …"* rather than the plain name, which read as a fresh change of kit. The test differs by kind because "currently on" means different things: a build *is* the worn build, which the active-build flag records; a costume never becomes that flag, so the evidence is that its pictures needed no changing and whatever else moved is the edit landing.
  - "Was already on" now means what it says: nothing at all changed.

- **A costume snapshot recorded no image fit when the token had none.** Width, height and scale all fell back to a real value; `fit` alone fell back to null, so taking "what this character looks like now" produced three answers and a shrug. It now falls back to Foundry's own token default, `contain` — the value the prototype token sheet shows on a token nobody has changed. Both snapshot sites: the costume import and the auto-created Default Costume.
  - This changes only what a snapshot *captures*. An unset fit on a costume still writes nothing when worn, leaving the token's own — "no opinion" and "set it back to standard" remain different things.

- **Converting a build to a costume silently un-favourited it.** A `favorite: false` reset landed in `convertBuildMode` instead of `createBuild` when favourites were added. Converting changes what kind of thing an entry is, not which thing it is — it keeps its name and its pictures for exactly that reason, and its heart and its sound now survive too.

- **`updateTray()` destroyed the handle and never rebuilt it.** The tray template renders the strip's structure; everything *in* it — health bar, conditions, build tiles — is put there by `HandleManager`, and the `replaceWith` at the end of `updateTray` threw all of that away. It went unnoticed because, as its own docblock records, the method had never once run; the `element` getter that made it reachable arrived later. It calls `updateHandle()` at the end now.

- **The tray did not update when a build was equipped.** It took switching characters and back. Three things were wrong at once:
  - **The build window never told the tray.** Applying refreshed the window and the handle; the tray's panels were left to the `updateItem` hook. They are now re-rendered once, explicitly, after the write — both correct and cheaper than the hook's per-item path, where a twelve-item build would rebuild the weapons panel twelve times. Only on apply and undo; editing a build writes a flag and changes nothing the tray shows.
  - Through `renderPanels`, not `updateTray`. The latter re-renders the tray template and `replaceWith`s the whole element — handle included — so the first attempt at this fix wiped the health bar and the status icons off the handle every time a build was equipped. The panels are what changed, so the panels are what re-render.
  - **The `updateItem` hook had no branch for spells.** `system.prepared` is in its visible-change list, so preparing a spell got all the way through and then found no panel to refresh. Spells now refresh the spells panel, and count towards the favourites panel like weapons and inventory already did.
  - **Six actor-identity gates compared `.id`.** An unlinked token's synthetic actor shares the base actor's id, so with two copies of one prototype on a scene these let through edits belonging to the other token and rejected nothing — the tray refreshing from the wrong character's item, or refusing to refresh from the right one. All six now compare `uuid`: both item hooks, both effect hooks, the actor hook and the token hook.

- **Equipping a build could only ever *unprepare* spells, never prepare them.** `applyBuild` gated on dnd5e's `system.countsPrepared`, read as "this spell can be prepared". It is not — it is *"is currently prepared, and so counts against the limit"*:

  ```js
  get countsPrepared() {
    return !!CONFIG.DND5E.spellcasting[this.method]?.prepares
      && (this.level > 0)
      && (this.prepared === CONFIG.DND5E.spellPreparationStates.prepared.value);
  }
  ```

  An unprepared spell fails that last clause, so every spell a build wanted to prepare was skipped. A build naming six spells the character had not prepared changed nothing at all, and the window went on marking them drifted because they genuinely were.
  - Replaced with `canBuildPrepare()` — the same getter with the state clause dropped and always-prepared excluded explicitly, since a domain or subclass spell is granted rather than chosen and nothing here should be able to take it away. Cantrips stay out: always available, never chosen, which is why they are not in this window at all.
  - The other three `countsPrepared` reads in the file are correct and unchanged. They mean the state — the importer reads what a character *has* prepared, and drift compares against it.

- **The worn build never put anything on the tray handle.** The whole builds section of the handle was drawn only `{{#if (getHandleBuilds actor)}}` — the builds you have *dragged there by hand* — so a player who had never dragged one got no action strip either, however the option was set. Two independent features behind one gate. Each half now has its own condition and the section appears if either has something to show.

- **A caster's Main Hand and Off Hand were silently dropped from the handle strip.** It collected the big row plus every body slot that `accepts` a weapon or an ability, and a caster's Main Hand and Off Hand declare no `accepts` at all — they sit on the doll's small row and take what the layout says — so those two were skipped while the sheath was kept. See the strip's new rule below, which makes the property irrelevant rather than patching around it.

- **The import window ignored every dropdown you changed.** Picking a slot for an unmapped item left it unmapped and did not evict whatever already held that slot. The listener matched `.squire-import-slot`, which had been renamed to `.squire-import-slot-select` in the markup to stop it colliding with the row's leading icon column — that column keeps the old name and is a *sibling*, so `closest()` walked past something it could never reach and returned null.
  - **It failed in the worst direction available.** A `select` shows its own selection with or without a listener, so the window looked like it had taken the change; but `answer()` reads the assignment map the dead handler never wrote to, which means **Fill Build imported the original plan and silently discarded every correction made to it**. A visibly broken dropdown would have been better than one that looked like it worked.
  - Both control names are now single constants shared by the markup, the listeners and the reads, because there is no way to notice when a class name and the selector that hunts for it stop agreeing.

- **The delete confirmation appeared twice.** ApplicationV2 replaces the *contents* of `this.element` on a redraw and keeps the element itself, so a listener bound to the root survives — and every render added another copy. The second dialog was not the first one reappearing: the first delete had already run and selected the next entry, and the second copy of the handler was offering to delete *that*. Everything bound to the root is now bound once; anything delegated from the rail or the workspace was always safe, because those elements really are replaced and take their listeners with them.
  - The same latent bug was in the empty page's New Build / New Costume buttons, which are also delegated from the root — two renders in, one click would have made two builds.
  - And in the import window, where the existing guard returned out of `_onRender` entirely rather than around the binding, so a redraw skipped the item cards and the prepared count with it.

- **The delete dialog said "Delete Build" for a costume**, while the footer button beside it said "Delete Costume" — which reads as a different question about a different thing. It names what it is deleting now.

- **Two unlinked tokens of the same prototype shared one build window.** The builder was keyed on `actor.id`, and a synthetic actor shares the base actor's id — so opening builds for the second of two copy-pasted tokens found the first one's window already open, brought it to the front and showed the wrong token's builds. Keyed on `uuid` now, punctuated down to something usable as a DOM id, since a uuid is full of dots and a dot is a class separator in a CSS selector. Same class of bug as the seven fixed in the tray; this one was in the window's own identity rather than in a lookup, which is why the earlier sweep did not reach it.

- **Open Prototype Token now checks for a parent, not just for a token.** The sheet reads the actor off the prototype as `options.prototype.parent` while it is still assembling its own options, so a parentless one throws inside Foundry's constructor with a stack that names nothing of ours. Asking here costs nothing and produces a sentence instead.

- **The build selector jumped back to the top on every click.** Selecting a build redraws the whole window, and a fresh DOM starts scrolled to the beginning — so with more than a handful of builds, choosing two in a row meant scrolling back down to a spot you had just been looking at. The rail's scroll position is now carried across the redraw through Blacksmith's own `_saveScrollPositions` / `_restoreScrollPositions` hooks, which the rail needs an entry in because it is a second scroller inside the tool body the base class already tracks.
  - Those two hooks look dead from the outside: `window-base.js` calls them as `this._saveScrollPositions()`, so a grep for either name finds no caller, and the first version of this fix hand-rolled the same behaviour in `_preRender` beside them for exactly that reason. Going through the base also buys the `requestAnimationFrame` the hand-rolled version did not have — the difference between writing `scrollTop` after layout and writing it before.
- **"Not equipped" was factually wrong**, and the items it named were the proof: every one of them *is* equipped on the character. They are simply not **mapped** to a slot in this build. The section, the dropdown and the intro all say mapped now, and the intro says what it costs — an unmapped item stays equipped but is not part of the build, so equipping the build later takes it off.
- **A row that landed nowhere says why.** Three reasons with three different fixes, indistinguishable from the outside until now: *nothing could work out where this goes*, *belongs in Neck — already taken*, and *not read as something worn*. The third is the one that made an Amulet of Health an unanswerable question three times running: dnd5e types some wearable magic items `consumable`/`trinket`, which the classifier reads — correctly by its own rules — as "not body equipment at all", the same answer it gives a potion. Verified: the same item as `equipment`/`trinket` or `loot`/`trinket` resolves to the neck; as `consumable`/`trinket` it resolves to nothing. The dropdown still offers every slot, so it was always mappable by hand; what was missing was any way to know that.

- **The slot is a column now, first on every row.** It was the row's *meta* line when something occupied the slot and the row's *title* when nothing did — so the one thing you scan the list for moved between two positions depending on whether it had been filled, which is the opposite of scannable. Every row carries the same three columns in the same order: slot, picture, name, control, with the picture's space held open on an empty row so nothing shunts left.
  - This is the only structural addition to `blacksmith-list-row`, and it is one the API genuinely lacks: its row has a single image zone, and this screen needs two marks — what the slot *is*, and what is in it.

- **A dagger goes in the sheath, not the off hand.** dnd5e gives a light weapon and a shield the same grip, and this took that to mean "off hand" for both — but for the light weapon it is a dagger: the thing on your belt, not the thing in your other hand. Most characters carry one primary weapon and a sidearm; the off hand is for actually fighting with two, which nothing here can know. A second light weapon still reaches the off hand once the sheath is full, which is the dual-wielder's case falling out of the same rule.
- **The proposal now respects the slots' own rules.** It checked that a slot existed and was free, but never that it would accept the item — so a candidate list could propose something the doll itself would refuse, and a shield landed in the sheath the moment light weapons started preferring it. Two placement loops had drifted apart on this; both check now.

- **An unarmed strike is ranked last and can never be sheathed.** It was taking a hand ahead of real weapons and being put in the sheath, which is storage — there is nothing to store. It is not excluded, because punching someone is a real way to fight and belongs in a hand; it is simply the last thing that should get one.
  - **The rule is physicality, not a name.** dnd5e types some innate weapons `natural`, but the classic `items` pack types Unarmed Strike `simpleM`, exactly like a dagger — so the subtype alone gets it wrong in half the worlds in existence, the same pack-dependence that made the clothing rule wrong. A thing you can carry has mass and a thing you can buy has a price; something with neither is not an object at all, whatever the compendium called it. Checked against every weapon in both packs: **359 of 364 have both**, and the five that do not are two Unarmed Strikes, a Clawed Gauntlet and a template entry. No false positives on real gear.
  - Natural weapons are no longer excluded from builds outright — that hid them rather than ranking them.

### Added
- **The system's item card on every row of the import window.** The screen asks where a Rod of Lordly Might should go, and nobody can answer that from a name — the card is what makes the question answerable. Reapplied after each redraw, because the rows are replaced whenever something moves between slots.

- **The import table's cells were `display: flex`, which took them out of the table.** A `td` set to flex stops being a table cell: it leaves the column model, widths stop applying, `colspan` stops working, and every column collapses to its own content — so the item names and pictures were rendering the whole time with nowhere to be, and the dialog looked like it had pulled in no data at all. Each cell keeps `display: table-cell` now and does its layout in a div inside.
- **The import list scrolls, and the table has a stated width.** A character with forty equipped items produced a dialog taller than the screen with its own buttons pushed off the bottom. The list scrolls inside a fixed height; the heading and the controls do not. The width is stated rather than automatic, because three columns of known size should land in the same place on every row.

- **Copy-pasted tokens switch the tray again.** Drop one monster, copy it four times, and selecting a different copy left the tray showing the first — and clicking them in the Party tab did nothing either. An unlinked token's actor is *synthetic*, built from the base actor plus that token's delta, and it carries the **base actor's id**: four pasted goblins report four different uuids and one identical `.id`. Seven comparisons across the module asked identity with `.id`, which is a question about the *kind* of creature rather than the creature.
  - Both symptoms were one bug. The Party panel was already right — it keys on `token.id`, which is genuinely unique per copy, and calls `token.control()`. The click selected the correct token and the tray then refused to follow, because the `controlToken` path compared actors by `.id` and returned early. When two entry points fail together, the shared gate downstream is the thing to look at.
  - Also fixed by the same sweep, none of which had been reported: handing an item from one copy to another was read as a self-drop and silently did nothing; favouriting on one copy repainted the panel while a different copy was on screen; and resolving "the token for this actor" returned whichever copy came first in the controlled set rather than the one being shown.

- **A prepared spell past the limit was unreachable.** Cells beyond what a character can prepare are dimmed and inert — correct for an empty one, and wrong for a full one, which happens whenever the limit falls or a build outlives a level. The spell rendered at 22% opacity with pointer events off: it could not be read, hovered or right-clicked away. A filled cell is now fully legible and fully live wherever it sits, marked amber if it is past the limit.
- **Prepared spells show the system's item card**, like every other filled slot in the window. They carried `data-item-id` where dnd5e's tooltip layer looks for `data-item-uuid`, so they were the one filled thing here you could not hover to read.
- **One list of what a build never touches**, used by the importer, by applying, and by drift alike. It was written out twice and the copies had diverged: siege and improvised weapons were excluded from classification but not from the unequip sweep, so equipping any build would have unequipped a ballista. Natural weapons, siege and improvised weapons, and containers — and nothing else, because being unplaceable is not the same as being ignorable.

- **A build of the character's own gear is made the first time the builder opens**, filled from whatever they have equipped — the same courtesy the Default Costume pays their face. Without it, the first thing anybody does here is make a build, drag twelve things into it, equip it, and discover that equipping unequips everything it does not name: the correct rule, learned the worst possible way. With it there is always a way back to what they had.
  - **It does not plan prepared spells.** Preparation is opt-in per build for good reasons, and a snapshot taken automatically is the last place to start overriding that — a caster's list is theirs and this has no business claiming an opinion about it.
  - It becomes the **worn** build, because it is: the character is wearing exactly what it names. That also means the window opens on their gear rather than on the empty page.
  - Made once and never again, and a character with nothing equipped gets nothing — an empty snapshot protects nobody from anything.

- **The empty window explains the tool.** It is the one screen anybody reads before they know what this window is, so instead of a line of grey text it now says what a **Build** and a **Costume** each are, carries a New button for both, and notes that nothing reaches the character until the green button on a tile is pressed — which it asks about first. It says which of the two empty cases you are in: no builds at all, or none chosen.

- **Prepared spells are opt-in, per build**, on a switch in the title band. **Off by default**: gear and preparation are two decisions on two rhythms, and a build that silently unprepared a caster's whole list because it was written before they picked one is this module overreaching. Off, the column is not drawn, the window is narrower by it, and applying does not touch a single spell — which is not the same as "prepares an empty list", the thing that would have wiped the list on the way past.
  - A build that already holds a prepared list defaults to **on**, so nothing built before this existed quietly stops working.
  - Drift ignores preparation on a build that does not plan it. Otherwise every spell the character had prepared would count as an extra against a build that never had an opinion about them.
- **Pull From Sheet**, beside that switch: fills the build from what the character has equipped and prepared *right now*. The answer to setting a kit up on the sheet before finding this window, and to the commoner case of changing something there and wanting the build to catch up. Two checkboxes, gear and prepared spells, because they are the same two decisions.
  - A third checkbox, **Empty the build first**, clears everything including the parts not ticked above. Each half an import touches is already replaced rather than merged, so this is only for the half it does *not* touch: taking gear alone into a build that also plans spells otherwise leaves the old list sitting there — correct when you meant to keep it, surprising when you did not. It can be ticked on its own, which is simply "empty this build". The name and the pictures survive either way; those are what the build *is*, and this empties what it holds.
  - **Which slot each item lands in is cosmetic, deliberately.** Applying equips exactly the set the build names and unequips everything else, so any arrangement of the same items reproduces the same character — the placement only has to look sensible. It is a light heuristic (weapons to the hands, a shield to the off hand, armour to the chest, rings to the rings) and anything it cannot guess goes in the next free body slot rather than being dropped: a build missing the item you were looking at is worse than a build with a lantern in the neck slot, and the second is one drag from fixed.

### Changed

- **`images/` moved to `assets/images/`.** The module now keeps everything it ships under one `assets/` folder — sounds and images together — which is where a Foundry module is expected to put them. Two references updated: the tray banner in `tray-shell.css`, and the release zip, where `assets/` now covers what `images/` used to.
  - **This breaks any saved path pointing into the old folder.** Squire itself stores none, but a world where somebody browsed to one of these files with a file picker — a scene background, a journal image, a token — is holding `modules/coffee-pub-squire/images/…` and will show a broken image after upgrading. Re-pick the file from `assets/images/`.

- **Switching rail tabs now clears a selection the new tab cannot show**, dropping the workspace to its empty page. The opposite was tried first and argued for — filtering a list is a smaller request than moving the selection — but in use it meant standing on the Builds tab looking at a costume, with nothing in the list to explain where it came from. A workspace showing something the rail beside it says does not exist reads as a bug, whatever the reasoning behind it.
  - It does not jump to whatever is first in the new tab. Clearing says "you are looking at Builds now, pick one"; selecting for you would be a choice made on your behalf, and the empty page already invites the next click.

- **The `All` tab is now `Favorites`, and the builder opens on it.** Every entry is still one click away — a build is on Builds and a costume is on Costumes, so nothing is hidden by losing the everything-view — and the tab that replaced it answers the question that actually gets asked of a long list: *which of these do I use?* It is empty until you star something, and says so.

- **`Weapons on handle` is now `Actions on Handle`, and only appears on the Builds tab.** What it puts there depends on the character — a martial's three weapons, a caster's three spells — and one word true of both beats a label rewritten per character to stay honest; the tooltip still names the actual three. It is hidden on the other tabs because a costume equips nothing, so there it was a switch for something you were not looking at.

- **The Prep switch is gone. The list is the plan.** A build with spells in its prepared column prepares exactly those and unprepares the rest; a build with an empty column does not touch a single spell. That was always the intent, and it needed no switch to express it — a gear-only build has an empty column, so the empty list already said everything the switch was saying.
  - What the switch cost was a second thing to get right. The column and the switch could disagree, only one of them was visible on the doll, and a caster opening a new build got no column at all until they found the toggle — so the window that exists to plan a spell list opened without the place to plan it.
  - **The prepared column is now drawn for anyone who can prepare spells**, standing empty as the invitation. Filling it is what makes the build plan a list.
  - The importer offers the prepared list to anyone who can prepare, too. It used to check the switch first, so it silently skipped spells for every build that had not been told in advance to expect them.
  - Drift follows the same rule from the same place — a build naming no spells has no opinion about the character's list — so apply and drift can never disagree about whether a build plans preparation.
  - The one case this cannot express is a build that deliberately prepares *nothing* and enforces it. Nobody prepares zero spells on purpose.

- **A dashed border now means exactly one thing: nothing is here.** An empty gear slot, an empty prepared cell, a spell rank this character cannot cast, an image the build does not set — an empty slot is an invitation and a filled one is a statement, and the border says which without spending a word on a 62px box.
  - **Drift and over-limit are solid amber now.** Both are facts about a slot that *is* filled, and both were drawn dashed amber — so the same stroke carried "the build says nothing here" and "the build says something and it is not being met", which are near opposites, told apart only by colour. Amber alone is loud enough, and it is already what drift means everywhere else in the tray.
  - An empty cell past the prepared limit was `dotted` — a fourth stroke saying the same thing as the third, and indistinguishable from it at 22% opacity. It keeps the dashed stroke it already had; the dimming is what says "and you cannot reach this one".

- **The handle strip is the doll's big three, and nothing else.** A martial gets Main Hand, Both Hands and Off Hand; a caster gets their Primary, Secondary and Tertiary spells. Same three slots the doll gives that character, so the strip shows what their build is actually built around rather than a fixed idea of what a build is for — a wizard has no business keeping a greatsword to hand, and now gets the three things they will actually reach for.
  - **Three is the budget, deliberately.** The handle is a narrow strip that already carries health, conditions and hand-placed favourites; five or more build icons is more than it should hold, and the key items are enough. What this drops: a sheathed weapon, and a martial's two quick-cast spell slots from the small row. Adding "just one more" slot here later is reopening that decision rather than extending it.
  - **The toggle is named for what this character would get** — "Spells on handle" for a caster, "Weapons on handle" for everyone else, with the tooltip naming the actual three. One global setting still, but a wizard reading "weapons on handle" would reasonably conclude it was not for them and leave it off.
  - It follows the DOLL's caster test (the class's spellcasting progression), not the prepared-column one — otherwise it would promise weapons to a caster whose build happens not to plan a spell list.

- **"Only equipped" and "only prepared" now hide what cannot answer them.** Pressing Equipped used to hide the *unequipped* and leave everything with no opinion standing — the loot, the trinkets, the feats — so the shorter list you pressed the button for still had the whole bag in it. A thing that cannot be equipped is not equipped, and it is now hidden too.
  - **On All, both toggles together are an OR.** No weapon is prepared and no spell is equipped, so requiring both would empty the tray every time; pressing both means "show me what is equipped **or** prepared", and a row surviving either survives.
  - **A question is only asked on a tab that offers it.** The flags are global by design — one Equipped, one Prepared, shared across tabs — and the old rule was safe against that by accident, since "only equipped" simply did not apply to a spell. Under the new rule it would empty the Spells tab from a control that is not on screen there, so `TAB_TOGGLES` now gates the filtering as well as the buttons. A toggle you cannot see must not be filtering what you are looking at.

- **Wearing a costume no longer asks first.** Equipping a *build* still does, because it takes things off — everything the build does not name is unequipped, which is the correct rule and a genuinely destructive one worth naming before it happens. A costume changes artwork and how the token is drawn, touches no gear and no spells, and its toast already carries an undo, so the dialog was standing between somebody and the fast thing they came here to do in order to warn them about the safe one. Trying on three costumes cost three dialogs and six clicks.
  - The costume wording is gone rather than left unreachable, and with it the careful list of grid size, image fit and scale — good content for a question that should not have been asked.

- **`Set Artwork as Default` is now `Reset Default Artwork`.** It and the new entry above it both set the builder's defaults and differ only in where they *read* from, which is the whole difference between them and was the part you had to guess from two near-identical names. Named for their source now: **Set As Default Artwork** takes the selected entry, **Reset Default Artwork** takes whatever is on the character sheet. Resetting also clears the `Default` mark from any entry that held it, since the answer no longer comes from there.

- **The builder's default artwork is no longer frozen at first open.** It was captured once, before any build could touch it, and then trusted forever — which was right while nothing could set it deliberately. Now that an entry can be made the default, that flag holds the *current* default rather than the original face. The way back to their real face is unchanged and is the thing it always should have been: the auto-created **Default Costume** build, which a player can see and click, rather than a flag nobody can point at.
- **The selected build uses the party roster's selected and hover treatment** — its green border and dark ground, and the roster's orange hover — instead of a coloured left edge private to this window. A card you click to choose is the same gesture wherever it lives.
- **The scale readout follows the slider while it is dragged.** It only moved on release, which is the one moment you no longer need it. The value written still waits for release: `input` fires per pixel, and a flag write per pixel would re-render the window out from under the control being dragged.

- **The builder opens on what the character is WEARING**, not on whichever build happens to sit first in the list. That fallback picked a build by nothing except its position, so the window opened describing a plan the character was not on and a doll full of gear they were not in. What is worn is the one build that is a fact rather than a guess.
  - If nothing is worn, **nothing is selected** and the workspace says so — *Nothing Selected · Choose a build or costume from the left*. Picking one on the player's behalf would be inventing an answer where there is not one.
- **A build on the tray handle wears the same face as its tile**: the spell a caster leads with, the weapon anybody else does, a costume's own picture. It was the build's picture in one place and its headline item in the other, which is two answers to "what does this build look like". `resolveTileImage` is now the single one, and both read it.

- **Convert to Costume / Convert to Build moved to the right-click menu**, and the switch beside the name is gone. It sat in the most prominent place in the window for an operation nobody does twice, and put there it implied the two modes were a setting on one thing — while New Build and New Costume make that choice up front, which is when it is actually made. The header band is the build's name alone now.
  - **Converting discards the other mode's contents**, and says so first. Keeping them was the obvious thing to do, and it is what produced the ghosts: a costume went on carrying invisible gear, its tile drew a weapon nobody could see the source of, and converting back handed you a build full of whatever was in it weeks ago. What conversion is actually worth is the **name and the pictures** — the slots were always a few drags — so it keeps the expensive half and drops the cheap one, and the result no longer depends on which direction you came from.

- **A build's tile is faced with its headline choice**: the spell a caster leads with, the weapon anybody else does, and for a costume its own picture — which is the whole of what a costume is. It falls back to the build's picture when that slot is empty.
- **The tile is laid out as a card**: name and apply button, then what it is, then whether it is on, then the portrait and token across the hem, as wide as the tile allows. Those two are the question the tile exists to answer — what wearing this would make you look like, the one thing the doll does not show — and at 38px they were two smudges. **Worn** moved onto its own line rather than sitting as a third chip among the counts, because it is a fact about the *character* and they are facts about the *build*.

- **An item dropped on the tray shows you where it went.** The column opens on the sheet at **All**, scrolls the new row into view and pulses the whole row six times — the quest-entry highlight the map pin used to draw, brought back for the item that just landed. A drop lands somewhere you may not be looking — a longbow dragged in while the Spells tab was open used to arrive with no visible sign it had arrived at all — and the toast tells you WHAT was added without telling you where to find it.
  - **All, rather than the tab that owns the item.** A drop is not a navigation: you were looking at something when you did it, so the least surprising landing is the one view where the new row is visible whatever it turned out to be, instead of being moved to Spells because the thing you dragged was a spell.
  - Best-effort, and deliberately quiet when it cannot deliver: if a search term or a filter chip is hiding the new row it stays hidden, because clearing a filter you set on purpose to show off an animation is the worse trade. The toast still says what arrived.
- **The tray's own compendium search is gone; the magnifying glass opens Blacksmith's palette instead.** It sits with the broom and the builds icon, on the actions side of the separator, because it opens a window rather than changing what the column shows — and being a mode was half of what was wrong with it. Squire's version took over the panel stack, so finding something and looking at what you already have were mutually exclusive; you pressed a button and then went hunting for where the item landed, instead of dragging it where you wanted it; it searched less and found less; and two compendium searches a click apart left the honest question of which one to use. Blacksmith's is a window beside the tray with facets, a browse mode, and native drag onto the sheet.
  - **Nothing was given up to delete it.** The rules it used to enforce moved out of it in the same release and now govern every path content can take onto a sheet, including the drag out of Blacksmith's palette. The search left; the gate stayed.
  - **The *Look only* rung is gone**, folded into *Off*. It permitted searching and reading in Squire's own column and nothing else — Blacksmith's palette is a player's to open from their own menubar, and not Squire's to gate — so it had become *Off* with a longer name. A world set to it moves to *Off* on load.
  - The *Clear search and keep open on add* option went with the column it belonged to.
- **Adding content to a character is governed in one place now, whatever door it came through.** The four rungs of *Let Players Add Content* — off, look only, ask the GM, add freely — used to be checked by the tray's own compendium search and by nothing else, so the rule a GM set governed the one path that happened to be ours. Every acquisition runs through the same gate: the compendium panel, a drop on the tray, a drop on a party card. A player on **Ask the GM** now gets the request card for a world item dragged out of the sidebar exactly as they do for a compendium spell, and a player on **Look only** gets a refusal that says which rule stopped them rather than nothing happening.
  - **Transfers are deliberately untouched.** Handing an item from one character to another is a different question with its own setting and its own approval cards; routing it through here as well would make a player on Ask the GM need two approvals for one handoff.
  - The setting is renamed on screen because it no longer only means compendiums. The stored key is unchanged, so no world loses its choice.
- **One chat card for anything arriving on a sheet from outside.** There were two, and they disagreed: a drop on a party card announced that *the GM* had added the item whoever had actually done it. The card names the user now, and it is posted for player acquisitions only — a GM stocking a character out of the compendium search does it many times in a row, and a card each would bury the log under a record of what the GM already knows they did.

### Fixed
- **The import report is in the window, not in notifications.** It was a fading toast, which took the list of names away before anybody read them; then two permanent ones, which is a stack of warnings over the corner of the screen. Both were the wrong place. These are things to **drag onto the figure**, so the list belongs beside the figure — where you can read a name and place it without the notice going away when you click. It sits over the foot of the doll with a dismiss button, and clears itself when you select another build, since it describes an import into the one you just left.
- **Weapons go where merit says, not where the sheet's ordering says.** Placement followed whatever order the character sheet happened to list things in, which put an Unarmed Strike in the main hand and an Oathbow in the sheath. Contested slots now go to what the character actually leads with, ranked by four signals in the order they deserve weight: **favourited on the sheet** (the player saying so in their own words), **on the tray handle** (the same statement made with a drag), **damage** (what separates an Oathbow from an Unarmed Strike when nothing else has an opinion), and **magical or attuned** as a tiebreak. **Armour outranks a garment for the chest** by a margin no amount of dice can overturn: a Robe of the Archmagi and a suit of studded leather both claim it, a character has one chest, and the armour is what the window's AC badge is reading — losing it to a robe on a tie in list order was the worst of the two outcomes. The classifier was never wrong about these — both are weapons and both can be held — so the question was never "where could this go" but "which of these do they lead with", which is occupancy and ours.
- **Containers are never given a slot, and never unequipped.** Blacksmith answers `back` for a backpack, which is a fair general answer; this doll declines it, because a slot spent on a Fanny Pack of Holding says nothing about how a character fights or what they look like, and the back is one of thirteen places a cloak could have gone. Applying a build now skips them for the same reason it skips natural weapons — no build names one, so without this, equipping anything would take the character's pack off their back. Their contents need no special handling: an item stowed in a bag is not equipped, so it was never in scope.

- **The doll's shape follows the CLASS, not whether the character prepares anything.** A ranger prepares spells and is not a spellcaster, so they were handed a wizard's doll with three quick-cast slots where their weapons belong. dnd5e already grades this on the class item — `full` and `pact` are casters, `half` and `third` and `artificer` are martials who also cast — and that grading is exactly the distinction this layout needs.
  - **The preparation switch asks a different question**, and a looser one: does this character have anything to prepare at all. So a ranger, a paladin and an eldritch knight all get the switch on a martial's doll, which is right for every one of them. In modern rules half the martial classes cast something, and having spells says nothing about what a character leads with.
- **The importer leaves an item alone rather than inventing a home for it.** It used to force every equipped item into some free slot, so a doll filled up with arrows on the arms and a kit on the feet — confidently wrong, which is worse than plainly incomplete. Anything it cannot place is now named back to you so you can drag it in yourself. *Wrong imports are worse than none.*
  - **Two failures, reported apart.** *Nothing could say where this goes* is a gap in what anything knows, and you fix it by dragging the item in. *The slot was taken* is not a failure at all — a character can equip two robes on their sheet and has one chest — and rolling the two together made the second look like a defect. A better classifier makes collisions the commoner case, not the rarer one.
  - **Two empty answers, kept distinct.** A potion, a scroll, a natural weapon are *not body equipment* — there is nothing to decide and nothing to say, so they are silent. An item whose home is merely unknown, or whose slot was already taken, is *named*. Collapsing the two means either nagging about every potion or silently dropping the thing somebody actually wanted.
  - **Classification moved to Blacksmith**, as `api.equipLocations.resolve()`. Squire deleted its vocabulary table, its property helper and every structured rule; what is left is fifteen lines mapping a body location onto a slot on *this* doll. That division is the point: knowing a ring goes on a finger is classification and belongs to the suite, knowing this character already has one on is occupancy and belongs here — and Vault, Merchant and Blacksmith's own importer would otherwise each have written the first half differently.
  - Squire's slot keys were deliberately kept OUT of the shared contract. `sheath`, `hip1` and `bothhands` are positions in this window's layout; the API answers with thirteen generic body locations and this file turns them into the twenty-one keys the doll has. `sheath` needs no location of its own — it falls out of a light weapon's grip.
  - Both entry points **degrade rather than fail** on an older Blacksmith: the import button says so and does nothing, and the first-run gear snapshot skips silently. Without that, every item would come back unplaceable and read as a broken importer rather than an out-of-date dependency.

- **Importing places things in TWO PASSES.** Everything with a claim on a particular slot is placed first, and only then do the claimless take what is left. In one pass an arrow reached the neck slot before the Amulet of Health was considered at all, and the amulet ended up on the character's feet — not because the guess was wrong but because the guesses were made in the order the items happened to be listed. That ordering was most of what looked like random stuffing.
  - **dnd5e models no body slots and never has.** `miscEquipmentTypes` is clothing, ring, rod, trinket, vehicle, wand, wondrous; there is no data anywhere saying a helm is worn on the head, which is exactly why the doll's body slots accept anything. Blacksmith has nothing for it either. So the engine asks the data everything it can answer — weapons, ammunition, shields, armour values, rings, containers, tools — and reads the item's name for the rest, which is the only evidence that exists.
  - **Natural weapons are excluded outright.** Claws and unarmed strikes are a fact about the creature rather than something it picked up, so they spend no slot — and applying now refuses to unequip one, since a build never names them and would otherwise turn them off. Drift skips them for the same reason: counting them would report every character with claws as permanently drifted from every build.
- **Importing places things where they belong.** It asked the data four questions and then dropped every leftover into the first free body slot starting at the head, which is how a fanny pack ended up on somebody's scalp and arrows on their feet. It now asks the data everything the data can answer — weapons, ammunition, shields, anything with an armour value — and then reads the item's **name** for the rest, which is the only evidence there is: nothing distinguishes a helm from a boot in the data, which is precisely why those slots accept anything. Leftovers start at the pouches rather than the head.
  - Off hand before both hands for a second weapon: a sidearm is far commoner than a greatsword, and Both Hands claimed for a shortsword is the one placement that says something wrong about how you fight.
- **The drift count sits in the portrait's bottom-right corner** instead of across the middle of its face. It carried no position at all, which for an absolutely positioned box means "wherever you would have been in the flow".

### Added
- **Gear can be dragged from one slot to another**, swapping with whatever is already there. Fixing a placement — after an import, or after changing your mind — cost clearing one slot and finding the item again in the tray. The destination's rules still apply: a torch dropped into the ammunition circle is refused whether it came from the tray or from the character's own belt.

- **The compendium access migration ran before the setting it migrates existed.** It was called from one `ready` callback and the settings are registered in a later one, so it reached the registry too early. It never surfaced because the first thing it did was a raw storage read that needs no registration and returns nothing on a world with no legacy value -- so it took an early return before touching anything. A world that actually held the old `compendiumAddPlayers` boolean threw into its own catch and silently kept the old value, which is the case the migration exists for. It now runs immediately after the settings are registered.
- **Dropping an item on the tray or a party card no longer bypasses the player content rules entirely.** Both drop handlers created the item on the strength of "a character is selected" — so a player on any rung below *Add freely*, including **Off**, could drag the same document out of a compendium browser, the Items sidebar, or another sheet and put it on their character anyway. The gate was on the one door and the wall beside it was open.
- **A drop on someone else's party card says so.** It refused further down as a raw Foundry permission error, or silently; it now refuses at the drop with a toast naming the character you do not own.
- **The legacy Item Directory drop resolved nothing.** It looked the item up by id using a uuid, so it never matched — harmless only because the modern sidebar sends a payload that lands elsewhere.
- **The empty window no longer collapses, and no longer contradicts itself.** With no build on the doll the workspace shrank to the height of its message — and the rail beside it is a flex child taking whatever height the row has, so the build list was squeezed to nothing and the window announced *Nothing Selected* while holding a list of things to select. It now holds the window open at the height a build would have taken.
- **The preparation switch no longer appears on a costume.** A costume has no spells to plan, so it has no switch for planning them.

- **A costume on the handle looked like a build.** The strip drew a runner on every entry — the glyph for the *action*, not the thing, and the wrong action for a costume, which is worn rather than equipped. It uses the shirt and the masks now, the same two glyphs the rail's tiles and the New buttons use, and its tooltip says what the entry is (a costume names itself and offers "click to wear" instead of quoting an armour class it does not have). The rail's own "Equip This Build" menu entry, the confirmation and the toast were the same mismatch and now match too: the costume side already named the thing, so only the build side was still naming the action.

- **A costume no longer shows a weapon.** Switching a build to a costume leaves its gear slots filled, deliberately, so that switching back restores them — and the tile was reading the main-hand slot without asking what kind of thing it was drawing, so a wardrobe change came out holding a sword. The weapon thumbnail is gone from the marks entirely; where a build's gear belongs is the tile's face, and only when it is a build.

- **The builder opens in the dark theme.** The base class defaults every tool window to light, which is right for the ones that are mostly text — this one is a wall of artwork, portraits and tokens and item pictures at every size, and dark is the ground that lets them be the bright thing in it. A default and not a lock: the titlebar's theme control still works and the base remembers whatever is picked, under a named key so a class rename cannot orphan that choice.

- **Set Artwork as Default**, on a build's right-click menu, records the character's current portrait and token as the artwork every unset image slot falls back to. The defaults are captured once, the first time the builder opens, and then trusted forever — which is right for what they are for, since a costume overwrites `actor.img` and a record that followed it would stop being a record of anything. What they cannot survive is the **file moving**: the flag then names a path to nothing, every unset slot falls back to that same dead path, and one renamed file makes the whole window look broken.
  - It asks first, and the confirmation names the hazard rather than the action: this reads what the character looks like *right now*, so doing it while a costume is on would record the costume as the original — the one thing the defaults exist to prevent.

### Fixed
- **A dead image path no longer renders as a broken picture.** Any image that can come from the captured defaults falls back once to the character's live artwork, and hides itself if that fails too, leaving the slot's own glyph showing. The browser's error event is the only cheap way to learn a path has gone stale — knowing otherwise means an async file browse on every render.
  - It deliberately does **not** heal the flag. A transient failure would overwrite a good default with whatever the character happens to have on, and if that were a costume it would record the costume as the original. The repair is the deliberate menu action above.

- **The top of the window is a header band.** The build's name and the prepared column's heading share one ground and one height across row one, so the rule between them reads as splitting a bar rather than as a line that happens to pass two captions. That row was the emptiest part of a window whose middle is dense.
- **The prepared column is titled "Preparation"**. It sits in the header band rather than inside the column, because above the cells it would push every one of them half a row out of line with the doll.
- **The prepared cells stay square, and the column ends fifteen pixels short of the doll.** Filling that gap was tried and reverted: stretching the grid to the full height made the cells 40.2 tall against 39 wide, which traded a visible gap at the foot for a pixel of error in every row — by row thirteen the drift was the same fifteen pixels, spread through the middle where it broke the alignment instead of sitting harmlessly at the bottom. Only the first row still lined up with the body beside it. The remainder at the foot is the honest leftover of a grid that matches the doll exactly.
- **The Build/Costume switch leads the title row**, with the name after it. It is the more consequential of the two — renaming is cosmetic, and this decides what wearing the thing does — and it is a fixed width, so putting it first gives the name the rest of the band however long the switch's labels run.

- **Empty slots say what belongs in them**, instead of "drag an item here" — which told you the gesture and nothing else, and only after you had already worked the gesture out. Each slot now names the kinds of thing that go there (*Helms, hats, circlets, crowns*), and every one of them ends with where to drag from: **the Squire tray or your character sheet**. One tooltip answering both questions at once.
  - The body slots are worded as **suggestions**, because that is what they are: nothing in the data distinguishes a hat from a boot, so those slots accept any physical object and always have. The ones that *do* enforce something — the sheath, ammunition, the quick-use slots — are worded as the rule they actually apply, since there a refusal is possible and "why did nothing happen" is a real question.
  - The prepared cells got the same treatment, including the dimmed ones: they now say what they are (*Not yet — the cell is here so you can see what levelling up will buy*) rather than only what they are not.

- **The Sheath is round**, matching the ammunition beside it. It was square on the argument that a sheathed weapon is wielded while ammunition is only spent — but in the row as drawn those two are the pair that is neither worn nor held, and a matched pair of circles says so better than a distinction nobody was reading.

- **Worn tells the truth now.** The `activeBuild` flag records which plan was last applied, and nothing ever re-checked it — so equipping something from the character sheet, or editing a build after wearing it, left the tile claiming a state that was no longer true. A build's slots are now compared against what the character actually has equipped and prepared, and the tile drops to **Last worn**, with a warning, when they have parted company.
  - **The flag stays as the record, and the check only qualifies it.** Which plan is in play still has a right answer when the character has drifted, and it is what the handle's weapon strip genuinely wants. Deriving "worn" outright instead would let an empty build match a naked character and let two identical builds both claim it; clearing the flag on mismatch would silently empty the handle strip the first time somebody picked up a torch.
  - **"Last worn", not "modified".** The first wording claimed something the check cannot see: the plan and the character disagree, and nothing here knows which of the two moved — you unequipped a sword, or you edited the build after wearing it. "Last worn" says only what is certain. The full **Worn** is kept for the case that passes, because there the character genuinely is wearing it and a label should be as strong as its evidence.
  - **The mark goes on the thing that moved.** The tile says *that* it happened; each slot holding an item that is not on the character gets an amber warning and a dashed edge, saying *where*; and a plate on the portrait counts what the character has on that this build never named, since there is no box on the doll for an item the plan does not mention. Amber and not red — drifting from a plan is a normal thing to do.
  - Marked only on the build being **worn**. On any other build every slot would be "not equipped" and the mark would mean nothing.
  - Compared with the same test `applyBuild` uses, so the two cannot disagree about what counts as equippable or as counting against a preparation limit. Portrait and token are deliberately *not* compared — artwork is not equipment, and a costume worn over a build changes them by design. Attunement is not either, since applying never sets it.
  - The whole rail costs one walk of the sheet rather than one per tile: the equipped and prepared sets are read once and every build is compared against them.
  - Known limitation: this window keeps no hooks on the actor, by design — a flag write that fires `updateActor` re-renders the entire tray for one slot. So equipping from the sheet while the builder is open will not repaint it. The mark is right on open and after any interaction with the window.

- **A costume sets how the token is DRAWN, not just what it is drawn with**: its dimensions in grid spaces, the image fit mode, and the scale — Foundry's own three token-config settings, applied along with the artwork. The picture was only ever half of what a costume changes: a giant in disguise is not the same size on the map, and a portrait cropped tall wants a different fit from one cropped square to sit right in the same box.
  - **A gear build never touches any of it.** Equipping a breastplate does not change how many squares you stand in, and a build that reset your token's size would be deciding something that belongs to the character rather than to the kit. It uses whatever the token already has.
  - **All three on one row**, because they are one decision — how big the token is, how the picture is fitted into that, and how large it is drawn inside the fit. Stacked they read as three unrelated settings.
  - **The dropdown's tooltip lists what every fit mode does to the scale**, all five at once rather than only the one currently chosen — the point of the note is deciding between them, and a description that changes as you change the thing it describes cannot help with that. It was a permanent line of italics under the whole row, which is a lot of standing furniture for a fact about one control.
  - The three captions **sit on one line**. The row was bottom-aligned, so it hung off whichever control happened to be tallest: a range input is shorter than a text box, which left the scale's caption floating clear of the other two with a gap under it that looked like padding nobody asked for. Every control row is a stated 22px now and the row aligns to the top.
  - The warning mark is **sized to the caption it sits in**. At 0.9em of a 0.66em label it was bigger than the words beside it and off their baseline, which reads as a mark that has landed in the wrong place.
  - Every control can be put back to **no change** by clicking its warning mark. That was a right-click on the field, which nobody would guess at and nothing announced; the mark is already the thing saying "this will act on the character", so clicking it to stop that is the obvious reading — and it is a visible target rather than an invisible gesture over an area holding three live controls. Clicking it clears the whole field, since Dimensions is two boxes saying one thing and half of it is a width with no height.
  - **Each control is as wide as what it holds.** They were equal thirds, so two single-digit boxes and a dropdown whose longest entry is "Full Height" were stretched across a third each and read as fields expecting a sentence — and the scale's caption floated over the middle of nothing. The slider takes the remainder, being the one control here that is genuinely better long.
  - **The warning follows its label** instead of leading it. In front it pushed the words sideways the moment a control was set, so the three captions stopped lining up with each other exactly when one of them began to matter.
  - The warning tooltips **say what will happen and how to stop it** — "will resize the token to 2 x 2 grid spaces / click here to leave the size alone" — rather than naming the control, which the caption beside them already does.
  - **Only what CHANGES is marked**, with an amber dot. The first version marked the opposite: a "no change" tag on every untouched control, which put three notices on the commonest state and none on the one worth noticing. The same inversion went through the image slots, which carried a "no change" caption for the same reason and now carry the same dot when they will actually set something.
  - It is a **dot and not a caution triangle**, which was wrong twice over. Nothing here is an error — there is no problem to fix and nothing broken — and the triangle is already how this window says a real one: a slot whose item is not equipped, a build the character has drifted from. A dot says *active*; a triangle says *wrong*; they cannot be the same glyph. The tooltips say it in those terms too: "**On.** Wearing this costume sets the image fit to Fill. Click to switch it off, and the token keeps whatever fit it already has" — rather than the previous "leave the fit alone instead", which named neither what was happening nor what stopping it would do.
  - **The token controls sit under the portrait and token circles**, above the costume's own picture. They describe how the *token* is drawn, and under the main picture they read as settings for that — the one image in the view they have nothing to do with. The build's own picture lost its caption outright: it is never written to the character, so there was no change to announce either way.
  - The **Default Costume** now records the token's own size, fit and scale when it is created. It is the costume that means "back to normal", and one that changed the picture while leaving a previous costume's dimensions in place would not get anybody there.
  - The fit modes are read from **Foundry's own `TEXTURE_DATA_FIT_MODES`** rather than listed here. They are core's to change, and a hardcoded list fails silently — a mode nobody can pick, or one written into a flag the token document then rejects.
  - One canvas write carries the artwork and the geometry together rather than one for each, and only the fields that actually differ on each token: they describe the same token, and somebody watching it should see it change once.
  - Undo puts all of it back. The previous geometry is read before the first write whether or not the costume touches it, since undo is cheaper to make unconditional than to make conditional on a record of what was written.

- **The build rail scrolls**, and the tiles are **square**. A list of arbitrary length was making the window taller instead — the one thing a list like that must never do. Only the list scrolls: the buttons and the options stay put, because a New Build button you have to scroll to find is a button nobody presses. Square because everything else in this window is, and because the portraits people choose for a build are portraits: a short wide band shows the middle of whatever was picked rather than the whole of it.

- **New Build and New Costume, side by side.** Two buttons rather than one and a switch to throw afterwards: you know which of the two you are setting out to make before you start, and the switch beside the name is for changing your mind. Neither is the main one, so they are equal halves of the row.

- **Casters and martials get different dolls.** The layout was one shape for everybody and that shape was a fighter's: three big slots at the bottom for main hand, both hands and off hand, with anything a caster does pushed off to the side. So a wizard's window led with the three weapons they do not use. A character who prepares spells now gets the big three at the bottom for **quick-cast abilities** — primary, secondary, tertiary — with their weapons as the smaller slots in the row above, and their prepared grid directly over them. A martial keeps the weapons big and has no such column at all. Same window, same rhythm, opposite emphasis, decided by whether the character prepares anything.
  - Both layouts share their slot keys where they mean the same thing, so switching (multiclassing into a caster, say) never strips a slot: `mainhand` is `mainhand` on either doll. `BUILD_SLOT_KEYS` is a de-duplicated union of every layout, which is what makes a build's stored slots outlive a change of shape.

- **The prepared column**: twenty-six cells, two across and thirteen down, beside the doll, holding what a caster has prepared. It briefly held **carried potions** for everybody else, and that was cut: everything else in this window is a claim that Apply *enforces*, and there is no carried state in the system to set — so those cells looked exactly like the ones around them and did nothing. A martial's build is the doll. Their window is narrower by this column rather than padded out with something inert.
  - **Its size is not a choice.** The workspace is six tracks: the doll spans five and the column takes the sixth, with the body grid's own 6px gap between them. So the doll's five columns divide back to exactly one track each — a gear slot *is* a track — the column is one track wide, and its two cells share that same 6px gap. Four cells in a two-by-two therefore come to exactly one gear slot: you could drop them into the neck box and they would fit it. Two stack into one body row, so the two grids share every horizontal line down the window. Twenty-six is what thirteen of those rows comes to; the number fell out of the layout rather than being picked.
  - **The column starts one row down**, level with the top of the neck slot rather than with the portrait circles. The doll's first row is the head and the two images, which the pack has nothing to sit beside — starting up there put every cell half a row above the slot it should have lined up with. A square at the head of the column supplies the offset, and because a square one track wide is one track tall there is no hard-coded number doing it.
  - **No heading and no count on the column.** They were the first thing to go once the alignment was right: a label above the grid pushes every cell out of true, and it was telling a cleric that they are a cleric and counting cells they can see. The spell slots fill that square at the head instead — the one place in the window they cost nothing.
  - **Every size in the window comes from four numbers now** — a track, a gap, a gutter, and the doll's height derived from them — and they are fixed pixels rather than fractions of the window. While the tracks were `1fr` the slot size depended on how wide the window happened to be, so a caster's doll and a martial's came out different sizes and their windows came out different heights; the two widths would only have agreed at one exact window size, which is a coincidence rather than a layout. Fixed, the doll is the same object in both, and a window a few pixels wider than it needs is a few pixels of space rather than everything inside it quietly resizing.
  - **Two widths, and only two**: the doll, plus the prepared column for those who have one. This is not the resizing that came out earlier — that was one window changing size under the cursor when a switch was thrown. A fighter's window is simply a different window from a wizard's, and neither ever becomes the other. Sharing one width would have paid for a column half the characters do not have by shrinking every gear slot on the other half.
  - **A rule between the doll and the column**, mirroring the one between the rail and the workspace, and running the full height past the title the way the rail's does. It gets a track of its own rather than a border or padding on either side, since either would eat into a column the rest of the layout is measured against.
  - **The title and the Build/Costume switch are part of the build area**, not a band across the whole window: they are the first row of the same grid, so they stop where the doll stops and the rule stands beside them.
  - **The height never changes, for anyone, in any mode.** The workspace's second row is pinned to the doll's height, so a costume is exactly as tall as a build and both are the same for every character. Toggling used to give a different size than opening straight into costume mode — two paths to the same state that did not agree, which is what it looks like when a size is being derived from whatever happens to be on screen.
  - **One base width, and one exception.** A martial's build, a martial's costume and a caster's costume are all exactly the doll. Only a caster's *build* is wider, by exactly the prepared column, so switching a caster to costume takes the window back down rather than leaving it stretched around empty space. The width is re-derived on every render, which means the mode switch, picking another build from the rail, and opening straight into a costume all reach the same answer without any of them having to remember to.
  - **The frame is measured, not guessed.** Everything inside is laid out in fixed pixels, so the width the content needs is known exactly — but the chrome a theme draws around it is not. Rather than guess once and live with the slack, the rail and the workspace are measured against the room they were actually given and the difference is handed back. The constant only has to be close enough to render once.
    - It runs **a frame after the render, not inside it**. ApplicationV2 applies the position it was constructed with *after* `_onRender` returns, so a width written inline was overwritten by the opening guess on the first render and only on the first render — every window opened at the wrong size and then snapped right the moment anything made it render again. A frame later puts the measurement after the position pass instead of before it, on every render alike.
    - The measurement is **relative**: the slack comes off the width the window *has*, not the width it *wants*. Those two are only equal when nothing has changed, so taking it off the target over-corrected by the whole width of the prepared column on a mode change and then oscillated between too wide and too narrow on alternate renders — a strip of dead space one way, a horizontal scrollbar the other. Measured against the current width it converges in one pass from anywhere and needs to know nothing about which mode it is in.
  - **The rule beside the doll sits in the same 21px the rail's does** — 10px, the rule, 10px. Its track was 21px on top of a gap either side, which put 16px of clearance on each side and made the right-hand division half again as wide as the left.
  - **One gap everywhere in the doll.** There were four different spacings in a single column — 6px inside the body, 8px between the weapons, 10px of margin under the body and 14px between the two grids — so the break between what is worn and what is held read as a mistake rather than a division. All six now.
  - **The spell slots are a three by three**, all nine ranks, in the square at the head of the column. A rank the character cannot cast yet is dimmed and marked `--` rather than left out, for the same reason the prepared cells past their limit are drawn: a block that is a different shape at every level is a block you have to read rather than recognise.
    - Each is a **captioned cell** — `Lvl 3` over the number of slots — with its own border, and a tinted band behind the caption running edge to edge. Two lines of bare text in a twenty-six pixel box read as one smudge; the band separates the label from the figure without spending a border or a pixel of gap on it. It was nine bare figures on the argument that a cell's position is its rank, which is true and useless until you already know it. Abbreviated because the column is one gear slot wide and each cell a third of that, twenty-six pixels: "Level 3" does not fit there at a size anybody could read. The tooltip says it in full.
  - **An empty cell shows its number**, centred, and nothing else. It shared the box with a sparkles glyph marking the cell as open, and the two spent thirty-nine pixels arguing: the glyph said what the cell's own dashed border and full brightness already say beside a dimmed one, and it pushed the number into a strip along the bottom too small to read at a glance. The number is context while the box is empty ("the eleventh of seventeen") and noise once there is a picture in it, so it still goes when the cell fills.
  - **The cells past a caster's limit are drawn, dimmed, and refuse drops.** They are not empty cells, they are cells this character does not have YET, and showing them is how the column says what levelling up will buy — and a column that lost cells as it filled would stop being a fixed shape. The drop handler refuses them as well as the CSS: `pointer-events: none` is a cursor hint, not a permission check.

- **Prepared spells are one pooled list**, not one list per class. In 5e preparation is a flag on the *spell*: a Cleric 5 / Wizard 3 prepares a single list against a single combined limit, and drawing two grids with two counts invented a rule the game does not have — the same mistake as making Both Hands lock Main and Off. Builds written under the old shape are flattened on read rather than migrated, since a concatenation fixes for free what a migration would fix with a write on every read of every build.
- **A Sheath slot**, square, beside the hands: the dagger or hand axe you draw without thinking about it. It replaces the second ammunition circle, which was never needed — one ammunition slot says "arrows" and a second said nothing a build could use. Square rather than round, because a sheathed weapon is held and used; the circle belongs to ammunition alone, which is spent by the weapon rather than wielded.

- **Costume mode serves its own view**: the build's picture large, the portrait and token beneath it with labels, and the name. The doll is *absent* rather than hidden — a costume never touches gear or spells, so sixteen slots that could only sit empty would be a promise the mode does not make, and the armour class, the plates and the spell column all describe equipment this view has nothing to do with. The window does **not** resize with it — an earlier version did, and a window that moves and resizes under the cursor costs more than the empty space it recovers. The costume fills that space instead: the two images it writes share a row at the top, and its own square picture takes everything under them. They were stacked around it — one above, one below — which spent the column's height on three rows and forced all three to be small; on one row they cost a single row between them and the square gets the rest. The circles are 140px here against 60px on the doll, since there they are two of sixteen and here they are two of three.
  - The portrait and token circles get written labels here. On the doll they sit beside a head and have to earn their space with a glyph; in this view there is room for the word.

- **A build has its own picture**, in the middle of the doll, browsed for the same way the portrait and the token are. Unset, it falls back through the build's portrait to the character's captured artwork — never to `actor.img`, and that distinction is the whole point: a costume worn a moment ago has already changed `actor.img`, and a centre image that followed it would be the one thing in this window that moves when the outfit does. Applying a build never writes it, because it belongs to the *build* rather than to the character.
  - It is deliberately not part of `BUILD_IMAGE_SLOTS`, which is the pair flanking the head. The centre is not a slot in that ring, and rendering it as one would put a third circle where the character's body is — so it takes the click behaviour and none of the shape.

- **Builds reorder from their right-click menu**, with Move Up and Move Down. Blacksmith's menu has no `condition` hook, so an entry that cannot apply is simply not pushed — the build at the top has no Move Up rather than a dead one that looks clickable. Reordering deliberately does not change which build is selected: it is about the list, and having the doll jump to whatever you just nudged would make a tidy-up feel like navigation.

- **Two quick-use slots on the doll**, taking a spell *or* a feature, at the ends of the Feet row with the ammunition moved in beside the boots. **Only the ammo slots are round.** All four were for a while, on the grounds that none of them is worn — but Rage and Fire Bolt are things you *use*, exactly like the weapons below, and a square says so. Ammunition is the odd one out: it is not used, it is spent by the weapon that fires it, and it keeps the circle to say that. Two rather than a list on a martial's doll: the pair you reach for without thinking. A caster gets **three**, and gets them as the big slots at the bottom — see the layout swap above. They join the weapons on the handle when that option is on, so the strip carries five things at most.
  - A spell **or** a feature — Rage and Second Wind belong here as much as Fire Bolt does. The question the slot asks is "what do you reach for", and restricting it to spells made two slots a barbarian could never fill. A cantrip is welcome too, unlike in a prepared slot: it is the most reachable thing a caster owns.
  - The stored keys stay `spell1` and `spell2`. Renaming them would strip the slot on every build that already has one, and a key is not a label.

- **The worn build's weapons appear on the handle**, in a zone of their own above the hand-placed favourites. Main Hand, Both Hands and Off Hand only — the handle is for things you click to use, and a belt would be an icon that does nothing when pressed; ammunition and spells are each their own conversation. **Derived from whichever build is worn, never stored**: a second list would go stale the moment somebody edited the build it was copied from. The separate zone is the load-bearing part — without it, applying a build would have to guess which icons were its to remove, and the only honest answer to "who put this here" is to have recorded it. Items dragged onto the handle by hand are never touched.
  - That needs one new fact: `activeBuild`, the build last applied, set on apply and restored on undo. It earns its keep twice, because the rail can now mark which build is **worn** as distinct from which is *selected* — two different things the window had no way to show.
  - Gated on a **Weapons on handle** option, in a new global section at the foot of the rail. A setting rather than a per-build flag: nobody wants it on for their combat kit and off for their travelling clothes, and a per-build version would be one more thing to set correctly on every build to express something decided once.

- **A Default Costume is created the first time a character's builds are opened**, holding their own portrait and token. The defaults captured by `captureDefaultImages` are a safety net nobody can see or click; this is the clickable one. Created once and never re-created, so deleting it is allowed to mean deleting it.

- **Build or Costume**, on Blacksmith's own `.blacksmith-toggle` switch beside the build's name — the suite has one switch and this was not the place to invent a second. Labelled on both sides rather than one, because neither state is "off": a costume is as deliberate a choice as a build, and an unlabelled slider would make one the absence of the other. A costume applies only the portrait and token and leaves gear and spells exactly as they are — which is *not* the same as a build with empty slots, because applying one of those would strip the character bare. Two labelled buttons rather than a tick, since this decides what applying does and "will this take my armour off" should never be a state you read off a checkbox. The confirmation changes wording with it.

- **Undo, offered on the toast after applying.** Blacksmith's toast has a single `onClick` and no button row, so it is "click to undo, ignore to keep" rather than a Keep/Undo pair — which is the right default anyway, since keeping is the common case. The snapshot is taken before the first write and held in memory rather than in a flag: undo is a right-now offer, not a history the world should carry. `showSquireToast` forwards `onClick` now, and the subtitle says the click is there, because an actionable toast that does not announce its action just eats a click.

- **Applying writes the portrait and the token separately, and reads each back.** They were one `actor.update()` carrying both keys, and when the portrait stopped changing there was no way to tell from outside whether the write had been rejected, the path was empty, or the update had run at all — the canvas token repaints through its own call, so a silent failure still looked half-successful. Two writes and a verified read cost one round trip and make the failure legible; the receipt now says "changed portrait" and "changed token" separately, and a portrait that does not take is logged with what was wanted and what is there.
- **An image slot that changes nothing says so**, marked **no change**. It shows the character's *current* artwork when the build has not chosen one, which made it look chosen — and applying writes only the images a build actually set, so an unset portrait leaves the character's alone. The marker read "unset" first, which named the state rather than the consequence; the consequence is the part anybody needs, and it is exactly the case where one image changed on apply and the other did not. The tooltips say it in full.

- **Applying repaints tokens already on the canvas.** `prototypeToken` is the stamp for tokens made *later* and does nothing to the ones already standing on the map, which is where everyone is looking — so applying a build changed the portrait and the sidebar and left the figure on the table wearing the old face. Matched on the actor's **uuid**, not its id: an unlinked token's synthetic actor shares the base actor's id, so an id check would repaint every token made from the same prototype, and a room of identical guards would all change because one of them did.

- **Weapon swaps report their damage.** `AC` and weight say nothing about trading one sword for another, so a swap now reads `1d8 + 3 slashing → 1d10 + 3 slashing`. Uses dnd5e's own `damage.base.formula` getter, which already resolves a custom formula or assembles number/denomination/bonus, rather than rebuilding a dice expression by hand.

- **Builds can be kept on the tray handle.** Drag one from the builder's rail onto the handle and it joins a strip above the favourites; **clicking it equips that build**, which is the whole point of it being there — switching kit without opening anything. Right-click takes it off. It confirms first like every other route to applying, and carries the first item picture in the build as its face, since a build has no artwork of its own and a column of identical shirts would defeat the purpose of putting them somewhere glanceable.
  - A separate list from the builds themselves, deliberately: which builds are worth a handle slot is a different question from which builds exist, exactly as the handle's favourites are separate from the favourites panel. Ids that no longer name a build are dropped on read.
  - Above the favourites, because switching a whole kit is a rarer and bigger act than reaching for one item, and it should not sit at the end of a list that can grow past the strip's height.
  - The drop is recognised by a flag rather than a payload — `dataTransfer` is protected during dragover, so the handle has to know it is being offered a build before the drop lands. The payload it does carry is deliberately not a Foundry document, so "put this build on the handle" can never create something on the canvas.

- **Builds can be equipped.** The runner icon on a build's tile — and an entry on its right-click menu — puts the build on the character. It asks first, and the confirmation *names what will happen* rather than saying "are you sure": how many items will be equipped, that everything else will be unequipped, how many spells will be prepared, whether the artwork changes. Same reasoning as the cleanup window's preview — nobody can evaluate a question that does not say what it will do.
  - **The tile itself still opens the build.** Applying is a separate target on purpose: this is the only control in the tray that re-equips a character, and clicking a build to look at it must never change the sheet.
  - Three rules, chosen so applying twice is a no-op and applying another build afterwards is a clean swap. Gear in the build is equipped and **every other equippable item is unequipped** — a build is a complete statement of what is worn, not a set of additions, or a light kit applied over a heavy one leaves you in both. Spells in the build are prepared and everything else that counts against a limit is unprepared; cantrips and always-prepared spells are untouched, because `countsPrepared` says they are not part of the daily choice. Portrait and token are written **only where the build set them** — a slot showing the character's own face means "this build does not change it".
  - **Attunement is deliberately not touched.** Attuning is a short rest and a decision at the table, not a consequence of putting a ring on, and silently attuning six items would be the module making a call that is not its to make. The confirmation says so.
  - Every item change goes out as one `updateEmbeddedDocuments` call rather than one per item, which would re-render the sheet and every panel watching it sixteen times. The result is reported as a receipt — "equipped 4, unequipped 7, prepared 3" — and "was already equipped" is a real outcome that says so rather than looking identical to a success.

- **The totals moved onto the portrait as plates** — attunement top left, weight top right, the unattuned warning bottom left. They were a line of text under the whole window, which is where things go when nobody has decided where they belong, and the armour class badge had already proved a portrait's corners are the most readable surface here. The "a plan, nothing changes until you equip it" disclaimer is gone with them: with a Build/Costume switch and an Equip button on every rail entry, it was explaining something the window now says structurally.
  - The portrait's `overflow` is visible rather than hidden, which is what was slicing the AC badge in half at its hem. The image rounds its own corners now — the only thing the clip was ever for.

- **The armour class is a big badge on the portrait's hem**, where Baldur's Gate puts it and for the same reason: it is the number you are actually playing against, and it belongs on the character rather than in a line of footnotes. It **updates live while an item hovers a slot**, showing the value the swap would produce and a green or warm delta beside it — so "is this better?" is answered while the item is still in the air rather than after it has landed.
  - That needs the item's identity during `dragover`, and `dataTransfer` is protected until the drop: a target is told something is over it, never what. So the tray's own dragstart parks the item id on `PanelManager._trayDragItemId`, the same trick the handle's reorder uses, and clears it on dragend. The badge is written directly rather than re-rendered — dragover fires every frame, and a render per frame would tear the drag apart.
  - The preview stays silent for an item the slot would refuse. Promising an AC change for a drop about to be turned down would be a lie.

- **An estimated AC**, on every build tile. Armour, shield and Dexterity, with `system.armor.dex` respected as the cap it is — 0 on heavy, absent on light — and magical bonuses included for free, since dnd5e folds them into `armor.value` during preparation. Labelled **est.** everywhere it appears, and that label is not decoration: it cannot see Unarmoured Defence, a Defence fighting style, or a bonus granted through an active effect, so a bare "AC 18" beside a real attunement count would read as a fact about the character rather than a comparison between builds. Comparing builds is the question it answers.

- **Dropping an item on a filled slot reports what changed** — `AC 16 → 18 (+2) · +5 lb`. This is the honest form of "which is better": no invented score, just the two numbers that actually moved, and silence when nothing did. A torch swap says nothing; a breastplate that costs two points of AC says so before the window is closed.

- **Hovering anything holding an item shows the system's own item card**, gear and prepared spells alike — the same card the tray rows and the character sheet show. Empty slots keep their "drag something here" text, which is the more useful thing to say about an empty slot.

- **Rail entries are tiles carrying the build's own picture**, the way a favourite tile carries its item's — the image behind a dark gradient, with the name and figures over it. The gradient is not decoration: pale text has to stay readable over a picture nobody chose for the purpose, which is exactly what a flat panel fails at. The name and stats take fixed light colours rather than the theme's, since they sit on artwork rather than on the window's own surface and a theme colour there is a coin flip that comes up dark-on-dark in the light theme.
  - Three marks on the tile: **portrait, token and main hand** — how you look, how you look on the map, and what you are holding. It was five gear thumbnails, which said what was *in* the build, and the doll shows that in full the moment it is selected; five item icons at 20px is a row of smudges rather than a summary. The main hand earns a mark of its own because it is what most distinguishes two builds that dress the same. The two images are circles and the weapon is square, which says which of the three is a different kind of thing without spending a label on it.
  - The handle's build icons wear the build's own picture too. They borrowed the first item in the build because a build had no artwork of its own; it does now, so the borrowing is gone — and `buildSummary`'s `preview` field went with it, having lost its last caller.

- **Gear builds.** A **Builds** section above Favorites holds a tile per build; the **+** in its header makes one and opens it. A build is a paper doll — sixteen slots around the character's portrait, laid out head/face/neck, back/chest, arms/hands, rings and hips around a waist, feet, then main hand / both hands / off hand — and you drag items from the tray into them. Built on Blacksmith's tool window (`BlacksmithToolWindowBaseV2`), styling content only and taking its colours from the `--blacksmith-tool-*` variables rather than fighting the shell.
  - **A build is a saved plan and writes nothing to the sheet.** No `system.equipped`, no item updates — filling a slot changes only Squire's own `builds` actor flag. An "equip this build" action is a separate feature with its own questions (what gets unequipped, what about attunement, what about items no longer owned), and the window says so at its foot, because a ring of slots around a portrait otherwise reads as a statement about the character right now.
  - **The character's own portrait and token are captured before any build can touch them.** Applying a build will overwrite `actor.img` and the prototype token's texture, and the moment it does the real artwork exists nowhere — a second apply would then "restore" to whatever the first one set. So it is recorded in a `defaultImages` flag the first time a build window opens against that actor, which is the earliest possible moment and comfortably before anything can overwrite it. The capture writes only when the flag is absent: a capture that ran twice would be worse than none, because the second run would look like a success while recording a costume as the face. `restoreDefaultImages()` is the other half and is ready for the apply step; it deliberately does not clear the flag, since the defaults are the character's identity rather than a one-shot undo.
  - Unset image slots fall back to that captured artwork rather than to whatever the actor currently shows. Once builds can be applied those stop being the same thing, and an unset slot showing the previous build's costume would be the wrong answer to "what does this build change".

  - **Portrait and token slots flank the head.** Round, like the ammo slots, and a click rather than a drop — they hold an image path, so there is nothing on the sheet to drag into them. Clicking opens Foundry's own file picker, started at whatever the slot is currently showing, because the common edit is a variation on the current picture rather than a search from the root; right-click resets. A slot the build has not set falls back to the character's own portrait or prototype token artwork, so the pair always shows a face rather than two empty circles, and stays dashed to say the build changes nothing there — "unset" and "set to exactly what it already is" are different intentions, and only the second should survive being applied. These are groundwork: applying a build will eventually set the actor's portrait and token from them.
  - The window body uses the same 8px padding `.squire-tool-content` gives the cleanup and transfer windows. It was at 4px and read as cramped beside them; a tool window in this suite should not be identifiable by its margins.

  - **Duplicate a build** from its tile's right-click menu, landing directly after the original because a variant belongs beside the thing it came from. The copy carries the same item ids, which is correct — both plans name the same longsword — and nothing is cloned on the sheet, since a build has never owned an item, only pointed at one. Each class's prepared list is copied rather than shared, or editing one build's spells would edit the other's.
  - **The footer totals the gear's weight.** Gear only: prepared spells weigh nothing. Quantity is deliberately ignored — a build slots one arrow to mean "arrows", not to mean the whole stack of sixty, so multiplying out would report a weight nobody is carrying because of this plan. Absent entirely when nothing in the build has a weight, rather than claiming a confident zero.
  - **The build name reads as a heading and edits as a field** — no box or border until you go near it. As a full-width boxed input it was the biggest thing in the window and the least important thing in it, which is a poor trade for a word most people set once.

  - **A filled slot keeps its glyph in the corner.** Once artwork covers a slot the label is gone, and a full doll is otherwise sixteen pictures with no way to tell which hole each is filling. Small and faint, so it reminds rather than competes. The two corners now mean the same thing everywhere in the window: one marks *what kind of thing this is* (the slot's glyph, a spell's level, a stack's count), the other *what it asks of you while in play* (attunement, or concentration).
  - **Prepared spells show their level, and concentration is marked.** Concentration is marked and never counted: preparing six concentration spells is perfectly legal — you simply cannot run two at once — so it is a fact about each spell rather than a limit a build can exceed, and a total would imply a constraint the game does not have.
  - The weapons row got its separation back. It lost it when the doll gained a wrapper for the two-column layout: the body grid and the weapons grid became plain block siblings with nothing between them.

  - **Cantrips are gone from the window.** They are always available, never prepared and never chosen, so the strip was a row of pictures nobody could act on, taking height from the list that matters.
  - **The slot readout appears once**, in the square at the head of the pack column, rather than per class. Spell slots are the character's and not any one class's — a multiclass caster casts from a single pool — so a copy for each would be the same numbers claiming to be different ones.

- **Casters get a prepared-spell column.** One section per class that actually prepares, sized to that class's own limit, with a `3 / 9 prepared` count. dnd5e computes `preparation.max` from each class's formula and knows which spells count via `countsPrepared`, so nothing here re-derives "ability modifier plus level" — a rule with a decade of exceptions the system already owns. A **known** caster (sorcerer, bard, warlock) has no preparation maximum and gets no section rather than an empty one; their list is not a daily choice. A multiclass caster gets one section per preparing class, because the limits are independent and a combined figure would be flatly wrong. The window opens 840px wide for a caster and 520 for everyone else, rather than leaving 300px of nothing.
  - **What the spell column deliberately is not:** a grid of slots by spell level. In 5e you prepare a *list* and then cast any prepared spell with any slot of sufficient level — there is no "this spell lives in that slot". Modelling it that way would look right and invent a rule the game does not have, the same mistake as making Both Hands lock Main and Off. The slot pyramid and the cantrip strip are readouts beside the list, not containers.
  - Spell slots validate where gear slots do not, because here there is something real to check: a non-spell is refused, and so is a cantrip — it is always available and never counts, so letting one occupy a prepared slot would make the count wrong in the one place the count is the point. Prepared lists are padded and truncated to the class's current limit on every read, so levelling up widens the list with no migration and a lost preparation does not keep its overflow alive invisibly.

  - **Filled slots glow by rarity.** `system.rarity` runs common through artifact, and the border plus a soft outer glow carry it — not the artwork, which would fight whatever the item's own picture is doing, and not the caption, which is 0.6em text on a dark gradient. Unrated items stay plain, which is the point: the colour means something because most of what a character owns has none. The key is camel-cased back to `CONFIG.DND5E.itemRarity`'s form first, since the field holds whatever the sheet wrote.
  - **Attunement is counted, and shown per slot.** A lit gem on an attuned item, a hollow warm one on an item that *requires* attunement and has not got it — the second being the case worth seeing, because that item is in the build and would do nothing. The footer totals it as **"2 / 3 attuned"**, drawn from `system.attributes.attunement.max` so a world that changed the allowance is respected, and turns warm when a build spends more than it has. Not an error: planning past your limit is a thing you might be doing on purpose, it should just be impossible to miss. Counted over the build's own slots rather than the whole sheet, because the question is whether *this set of gear* fits inside three.
  - **The three weapon slots are thirds, so they are the biggest thing in the window** — everything above is worn, these are what the character swings, and a doll with its weight at the bottom reads as a character rather than a list. They were briefly on the body's five columns to make them square; `aspect-ratio` on the slot means a third of the width is square at a third of the width, so squareness no longer costs them their size.
  - **Two round ammo slots** flank Feet, directly above the weapons they feed. Round because ammo is the one thing on the doll that is neither worn nor held, and a circle says "different kind of thing" without spending a word on it. Two rather than one per weapon: a quiver is something you carry, not something each hand carries. A round slot's caption sits under it rather than in a bar across the bottom, since the corners of a gradient would fall outside the curve.
  - Every slot is square, stated as an `aspect-ratio` on the slot so the grid rows follow it at any window width. A flat row height was the first answer and it is what made them rectangles — the columns are a fifth of the window and the rows were a fixed 62px, so the two could only have agreed by accident. The weapon row moved onto the body's five-column track with its three slots at columns 1, 3 and 5: equal thirds made those the only slots that could not be square, because a third of the width is not a fifth of it.
  - **A filled slot is drawn like a favourites tile** — the artwork fills it edge to edge with the item's name over the bottom under a gradient, rather than a thumbnail in a box. Same reasoning as there: a flat caption panel becomes a band of colour across every slot, and a text shadow disappears on a pale icon. An empty slot shows the glyph for what belongs in it (a helmet, a ring, a boot, a shield) over its label, because a word alone in a 62px box is a label with nothing to label. Two glyphs are substitutes rather than matches: Font Awesome has no belt, so the waist wears `fa-grip-lines`, and the back gets a backpack, which is at least worn there.
  - **Only items the character owns.** Slots store an item id and resolve synchronously against the actor; a drop from a compendium or another sheet is refused with a warning rather than stored as an id that would never resolve. An item that later leaves the sheet leaves its slot marked missing rather than blank — the difference between "never filled" and "the sword you put here is gone" is most of why anyone opens an old build — and the id stays in the flag, so re-importing the item restores the slot.
  - **Slots enforce exactly where dnd5e has a field to answer the question, and nowhere else.** There is no general equipment-slot concept in the system, but "most slots cannot be checked" is not "none can":
    - **Nothing non-physical, anywhere.** A spell, a feat, a class entry or a background is not an object, and `item.type` says so outright.
    - **`ammo` is a real `consumableTypes` key** that content reliably sets, because ammunition is functionally special in dnd5e — weapon attacks consume it. So the ammo slots only take ammunition; a healing potion is refused.
    - **Both Hands takes a weapon**, because nothing else is ever wielded in two. It still does not lock Main and Off: which weapons are two-handed is a rule the system knows and this module would have to re-derive and be wrong about.
    - **Every other slot takes any physical item**, and the reason is worth stating once because it caught two rules that looked defensible and were not: *a key existing in CONFIG is not the same as content using it.* `ring` is a real `equipmentTypes` key, so the ring slots were validated on it — and then refused a Ring of Fire Resistance, because published content types rings as `trinket` and very little sets `ring` at all. "Weapon or shield" on the hands went the same way when it refused a torch. Both were grounded in a field that existed, and both turned down more real items than the imaginary ones they caught.
    - Every refusal names what the slot wanted. "Nothing happened" is the least useful possible answer to a drag that failed.
  - Right-click a slot to empty it, right-click a tile to open or delete. Deleting asks first, the way clearing all favourites does — a build is a lot of drags to rebuild.
  - The panel re-queries its container *after* awaiting its template rather than reusing the node it found before. `PanelManager` builds a new tray element, appends it and reassigns `PanelManager.element`, and it fires every panel's render without awaiting any of them — so a tray rebuilt mid-fetch leaves the earlier node detached and the markup lands in a fragment nobody is looking at. Favourites never exposed this because six other call sites re-render it afterwards; a panel with one call site renders perfectly into nothing.
  - Stored slots are rebuilt from the current slot list on every read, so a key that is no longer a slot is dropped rather than carried forever, and a slot added later arrives as empty on every existing build with no migration.

### Changed
- **Builds moved out of the tray entirely.** The section above Favorites is gone, along with `panel-builds.js` and its template: it gave a lot of a narrow column to something touched rarely, and it split one feature across two places — a build was edited in its window and applied from the tray. A **shirt icon in the Character Sheet strip** opens the builder instead, sitting with the broom on the launcher side of the separator, because both open windows rather than changing what the column shows.
  - **The builder is now one window per actor with a rail down its left**, listing every build with its armour class, gear count and first few item pictures. Selecting one shows it on the doll; the rail also creates, duplicates, deletes and equips. It was one window per build, which made the second window a second copy of the same list — and the two would disagree the moment either created or deleted anything.
  - Applying lives in one place, `applySelected()`, reached by the rail, the handle and an open window alike. The handle borrows it through a detached instance that never renders, so the confirmation, the rules and the receipt cannot drift between the routes that trigger them.


## [13.10.0]

### Fixed
- **The favourites right-click menu never opened on a tile.** Foundry's `ContextMenu` injects its markup *into* the row it was opened on and positions it there. A tile is `overflow: hidden` — it has to be, to keep the artwork inside its rounded corners — so the menu was rendering and being clipped to nothing, while the same menu kept working in the list layout.
  - The fix is Blacksmith's `uiContextMenu`, which appends to `document.body` at the pointer and so cannot be clipped by any ancestor. It also brings flyouts, zones and separators, and is addressed by id rather than held as an object, which collapsed three teardown sites into one `close()`. Foundry's `getContextMenu()` helper had no other caller and is deleted with it.

### Added

- **Favourites can be sorted: manual, alphabetical, or by category.** The icon at the right of the Favorites header *is* the current sort, and clicking it opens the three choices with the one you are on shown but not clickable. Category runs in the tray's own panel order — weapons, spells, feats, then the inventory kinds — with names alphabetised inside each block, so a sorted list reads down in the same sequence as the section tabs. An item type Squire does not know about gets a block of its own at the end rather than scattering through the weapons.
  - **Category-sorted lists carry headings**, in the same `.category-header` style the weapons and inventory panels use for Simple Melee Weapons and the rest, so a grouped favourites list looks like every other grouped list in the tray. They are cut from the already-sorted rows rather than bucketed separately, so a heading can only ever appear in the order the sort put its rows in.
  - In the tile layout each group carries its own grid and the headings sit between them, rather than one grid holding headings and tiles alike. A heading inside the grid was a grid item, so `grid-auto-rows` stretched it to a tile's height — a section title in a 116px slab — and nothing fixes that from inside: `align-self: start` shrinks the element but leaves the row, and the row height is exactly what the tiles need. A grid per group also makes `grid-auto-flow: dense` safe under headings, where one shared grid would have let a small weapon backfill a hole left among the spells.
  - **Sorting never writes to the favourites flag.** Alphabetical and category are lenses over the manual order, so switching away and back returns a hand-arranged list untouched. That is also why the move-up and move-down entries disappear from the right-click menu under a sort: they write positions into the flag, and under a sort those positions are not what is on screen — "Move Up" would rewrite an order you cannot see and look like it had done nothing.

- **A favourite tile can be given more of the grid.** Right-click one and pick 1×1, 2×1, 1×2 or 2×2 from the Tile Size flyout — width first, the way CSS grid reads. It joins the reorder entries already on that menu and appears only in the tile layout, since offering to make a list row two cells tall would be offering nothing. The size you are already on is shown but not clickable, so the menu says where you are instead of leaving you to infer it. The two double-width sizes give their name a larger type size and a third line before it clips.
  - Stored per actor in a `favoriteSpans` map, not as a flag on the item: it is a fact about this panel's layout, not about the longsword, and writing it to the item would put a Squire key on a document that may be shared, moved or exported to say something meaningless anywhere else. 1×1 is stored as absence, so the map holds only the tiles somebody actually resized.
  - The grid's rows are a stated 116px now instead of the tiles carrying `aspect-ratio: 1`. A 2×1 cannot express its shape as a ratio — its width is two columns *plus the gap between them*, and `aspect-ratio` cannot see the gap. The cost is that cells go gently oblong as the tray widens past its 400px floor, which is the same trade the merchant module's shop wall makes and the reason its rows are a stated height too. `grid-auto-flow: dense` backfills the hole a big tile leaves beside a column of small ones.

- **Favourites draw as tiles as well as a list.** A grid of squares, each one the item's own artwork with the name across the bottom, the row controls on a plate top-right and the quantity opposite. Borrowed from the merchant module's shop wall, with one deliberate difference: merchant packs three tile sizes and computes an explicit placement for each, because it sells the leftover cells as advertising and has to know which are free. Nothing here is for sale, so every favourite is an equal square in a plain grid and the browser places them. Three across at the tray's 400px floor, `auto-fill` so a wider tray gets a fourth column rather than three fatter squares.
  - The tiles are the list's markup under a different class, not a second template. Every control on a favourites row is delegated from the panel, so re-shaping rows in CSS keeps rolling, equipping, unfavouriting and drag-to-handle working with nothing to keep in step. The hover-to-roll overlay is `inset: 0` on its container, so on a tile it becomes a full-tile scrim with the die in the middle -- the list's behaviour scaled up rather than a new one.
  - The caption is two lines: the name, bigger and heavier in a warm cream, then kind and weight ("Weapon · 4 lb") with the action badge and quantity at the far end of the same line. A grid rather than a flex column, because line two is two things at opposite ends. Spells say their level instead of a weight, having none and being sorted by the other thing. The detail line is drawn only by the tiles -- a list row has the whole panel width and does not need telling that a longsword is a weapon.
  - The list/tiles switch sits at the right of the Favorites header rather than in the Character Sheet strip: it is a choice *within* this view, and the strip's icons say which view you are in. Two icons rather than one that toggles, because a single button has to show either the state or the action and is read as the wrong one half the time.

### Fixed
- **Hovering a favourite's name gives back the Foundry item card, and the feather now shows it too.** The tile caption was `pointer-events: none` as a whole block so that clicks fell through to the roll overlay, which also meant the name could not be hovered -- and the name is where `applyItemTooltips` hangs the card. The caption stays inert; the name and the editable badges take their own events back. The feather gets the same card in every item panel, which is a straight gain: it is the control that opens the sheet, so the card previews exactly what clicking it will show, and on a tile it is an easier target than two clipped lines of name in a corner. Those feathers carried no tooltip of their own to displace.

### Changed
- **The action chip row had 14px of air under it and 6px over it.** The row's own `margin-bottom` stacked on top of the 8px `.panel-containers` already contributes, which is not visible from either rule on its own — five small glyphs were sitting in a band of empty space. Now 1px under and 3px over, with the totals doing the work.
- **The favourites and quick-add views end on a heading with another heading right under it.** With the search box, tabs and chips all hidden, the Character Sheet strip is just its title — and the next thing down is the Favorites bar, a filled black block. Two headings back to back in two different treatments read as a mistake. They get 8px between them now rather than being made to match: they *are* different kinds of heading, one naming the panel you are in and the other the list below it, so the fix is to stop them touching. Sheet mode never showed this because the search box and tabs sit between the two.

- **Docs caught up with the session's changes.** The README's "fourteen chips over one search box" and the architecture files' descriptions of the Control panel, the player-view panel order and the party tab's containers all still described the arrangement these changes replaced. The settings guide claimed the item-type chips were remembered and the action ones were not, which is now three remembered things (view, tab, favourites layout and sort) and two deliberately forgotten ones. Tray Width's documented floor was still 350.

- **The filter bar sits at its two ends instead of spreading across the row.** Action costs left, availability right, and the hairline between them is gone — the ends now do the dividing it was drawn to do. An even spread was the right answer when four groups of chips competed for one row; with two groups left it read as five chips scattered across half a bar for no reason. The five chips also gained 2px of gap, so they still read as five things once they are sitting together.

- **The Character tab reopens on the view you left it in, and starts on favourites.** `controlMode` remembers 'sheet' or 'favorites'. Quick-add is never written to it: it is something you are in the middle of doing rather than a place you live, and restoring into it would also mean restoring into a mode the GM may since have revoked access to.
- **The mode icons have room to breathe, and the lit heart matches its neighbours.** The cluster's gap went from 4px to 7px when the heart made it three: at 4px a row of three glyphs reads as one shape rather than three targets, and each is a click target barely wider than its own ink. The heart's red `.active` colour is gone -- it now dims and lights exactly like the person and the magnifying glass, which is what a three-way switch should look like.

- **Favorites is a view of its own, behind a heart in the Character Sheet strip.** It was pinned above whichever tab was open, which meant a favourite weapon appeared twice on the Weapons tab -- once in the pinned block and once in the section below it -- and the block ate the top of a column where vertical room is the scarce thing. The heart sits left of the person icon; the view has no tabs, no search box and no filter bar, because there are no sections to move between, no action costs worth filtering a hand-curated shortlist by, and a search box over a list you built yourself is a control looking for a job. The list keeps its own header and its **Clear All Favorites** button, which is the one control it does need.
  - `_compendiumMode` was a boolean and the title bar is now a three-way switch, so it is a `_mode` string over `MODES` -- sheet, favorites, search. The person icon is no longer gated behind `canUseCompendiums`: it used to be half of a two-state pair whose other half was compendiums, and now there is always somewhere to switch back from.
  - Favourites are out of the tab and filter machinery entirely rather than exempted from it case by case. `SHEET_PANELS` is the four the tabs govern; `_applyFilters` returns early outside the sheet, so a favourites row is never stamped rather than stamped-and-cleared, and there is no state to fall out of step.
  - The row-level item-type predicate is gone with them. It existed because Favorites could hold anything while sitting above every tab; every remaining panel is homogeneous (inventory takes equipment/consumable/tool/loot/containers, features takes only feats), so it could no longer fire. `FILTER_REASONS` drops `'type'` and `tray-item.css` drops the matching rule -- four reasons now, not five.
  - `filtered-empty` is explicitly cleared from the favourites container. Panel containers outlive their contents, the class is now only ever *set* inside the sheet loop, and a stale one would beat `.visible` and leave the heart opening onto nothing.

- **The Character tab's fourteen-chip filter bar is five section tabs, five action chips and two toggles.** The bar had two problems and they needed different fixes. Fourteen controls of identical visual weight is too many to leverage; nine of them persisting across sessions is how you end up staring at a half-empty sheet with no idea which dimmed icon did it. `settings.js` had already named that failure -- "logging in a week later to a half-empty sheet, with one dimmed chip as the only clue, is a bad morning" -- and exempted the five action chips from persistence on those grounds, while persisting nine others anyway.
  - **The five item-type chips are now a tab strip: All, Weapons, Spells, Feats, Inventory.** They were a multi-select whose common use was single-select, and all five could be off at once. A tab has no off state, so the item-type dimension can no longer be filtered into nothing, and where you are is a lit label rather than an inference from which of five icons is not dimmed. This loses showing weapons and spells together without inventory; All covers the common case and the intermediate combinations were not worth the failure mode.
  - **Favorites is out of that group and pinned above whatever the tab shows.** It is a flag rather than an item kind, which the old code said in as many words while still listing it as the first of five type chips. On a specific tab favourites narrow to match, so the Weapons tab does not show a Favorites block full of spells.
  - **The four equipped/unequipped/prepared/unprepared chips are two "only" toggles.** Show all, or show only what is usable. This deliberately gives back "what am I carrying but not wearing", which the four-chip split existed to make askable -- a real question, a rare one, and worth trading for two controls that read at a glance. The toggles are global, not per-tab: per-tab state makes the All tab unanswerable, since Weapons saying only-equipped and Inventory saying all leaves All to invent a rule. Which toggle is *shown* follows the tab (Weapons and Inventory share Equipped, Spells owns Prepared, Feats shows neither, All shows both); what they mean never does.
  - **Neither toggle persists, and the tab is the only thing that does.** A global lens set last Tuesday is worse than a per-tab one, not better. The tab persists because a lit, labelled tab explains itself on sight, which is exactly what the chips could not do.
  - The safety property is in `AVAILABILITY`: "only equipped" hides rows that say `unequipped`, rather than rows that fail to say `equipped`. A spell carries no equip state at all, so the first reading leaves it alone and the second would empty your spell list. Same shape as the rule the chips already followed, inverted.
  - The open tab's own panel never collapses when a filter empties it. Favorites still does -- a heading over nothing is noise -- but a character with no weapons who opens the Weapons tab gets "No weapons available" rather than a blank tray under a lit tab.
  - Adding an item from a compendium now switches to the tab that holds it. Adding a longbow with the Spells tab open used to leave you on a sheet with no longbow on it, while the reveal helper polled a hidden panel and gave up in silence.
  - Nine settings deleted (`filterType*`, `filterShow*`), one added (`controlActiveTab`). Shift-click solo now applies only to the action chips, the one group left with siblings to solo against.

- **Minimum tray width is 400px, up from 350.** Groundwork for the section tab strip, which has to fit five labels across it -- below 400 they truncate or fall back to icons, and icons are what the tabs are replacing. The floor is `SQUIRE.TRAY_MIN_WIDTH` rather than a literal in the slider, because raising a range setting's `min` does not touch what is already stored: anyone sitting at 350 or 375 would have kept that width, expressible by no position on the slider they were looking at. It is clamped once at ready so the stored value and the control agree again.

- **The Party tab's roster is sorted, and its controls no longer scroll away.** The list was in canvas placement order -- "whichever token got dropped first" -- which is not an order anybody can read down. It is now the living first, then the dead, alphabetical within each tier. The two tiers exist because the panel answers two questions with different urgency: who can still act is the live one, and a downed character sinking to the bottom of the list is itself the status change worth noticing. "Dead" is HP at or below zero, which is what the card's skull and drained portrait already say. A token with no HP track at all sorts as living rather than being buried under the corpses.
  - Both halves of the panel sort the same way -- the party and, for the GM, the MONSTERS & NPCs list under the divider.

- **Party Reputation, Party Health and the new filter are pinned; only the roster scrolls.** The tab used to be one scroller from top to bottom, so a scene with a dozen tokens pushed the reputation bar and the health total off the top. They are the tab's readouts and its controls, and scrolling a control away to reach what it controls is backwards. The scrolling half holds the roster and the Party Stats panel beneath it -- everything the filter acts on.

### Added
- **A name filter on the Party tab, below Party Health.** Deliberately the character tab's search box, declaration for declaration: two tabs, one search affordance. Substring, case-insensitive, matching on the token name alone -- the cards also carry class, level, CR and disposition, but matching those would mean "orc" quietly finding every character whose class contains the letters. Escape or the X clears it.
  - The MONSTERS & NPCs divider hides when nothing under it matches, and a filter that matches nothing says so rather than showing an empty tab.
  - Filtering hides rendered cards rather than re-rendering the roster from a narrowed token list: the cards carry live drag targets and click handlers, and rebuilding them on every keystroke would tear those down and rebuild them a dozen times a word. The typed text and the caret both survive the re-renders the panel does on token and actor updates, which otherwise fire mid-word and would drop you out of the box.

## [13.9.3]

### Changed
- **Adopted the suite-wide documentation standard.** `documents/` is `documentation/`, which is the whole reason none of the shared tooling reached Squire before now -- nothing looks in `documents/`. The three architecture files were already correctly named and moved with `git mv` so history follows; each gained the uniform header and audience line the standard requires, and `architecture-squire.md` no longer describes Notes, the Codex and Quests as Squire's, which they have not been since 13.7.0.
  - The two `TODO.md` files are one. The root file was already a redirect stub carrying no live work, so it is deleted rather than merged; `documentation/TODO.md` is the single list the standard allows.
  - Cross-repository entries are out of Squire's TODO -- five tracking rows and six items, every one of them work owed by Blacksmith rather than by Squire. The standard puts cross-module work in the hub's `TODO-GLOBAL.md`. The extracted text was handed to the author to place there; nothing was dropped.
  - Verified by `node tools/check-docs-structure.mjs`, which reports OK across 8 documents, 7 published, and by `node tools/wiki-sync.mjs build`, which builds all seven pages plus Home and the sidebar with every internal link resolving to a real page.

- **README rewritten as a product page.** It was a feature dump that had drifted from the code: it advertised a **Color Theme** setting whose registration has been commented out in `settings.js` since before this release, a **Maximum Handle Favorites** setting that does not exist, and three "Remember ... Filter" settings replaced by the `filterType*` and `filterShow*` keys, which are stored silently and have no settings-page control. It also pinned Blacksmith at 13.12.2 while `module.json` requires 13.19.1. All four claims are gone, and the file now follows the standard's order: what it is, what it does, requirements, install, where to read more, the suite, licence.
  - It carries the suite's AI-assistance disclosure verbatim between `global:ai-assistance` markers, copied from Blacksmith's `documentation/global/global-ai-assistance.md`. The structure checker compares the two and fails on drift, so it is edited there and nowhere else.
  - Verified by the structure checker's shared-block report, which now finds the disclosure present rather than missing.

### Added
- **Eleven screenshots, and the five guide corrections they caught.** `documentation/assets/` carries current captures: two product screens the README and `home.md` both draw on, and nine the getting-started guide references. Named for the document that owns them, `product-` for the two shared ones, per the assets rule.
  - The guides were written from source, and source told them five things wrong. The panel header reads **Summary**, not Character Summary -- only the setting says Character Summary. The Party tab has a **Party Health** panel that was not documented at all. Compendium mode replaces the filter bar as well as the panel stack, and the results panel is titled **Add from Compendiums**. The **Clear search and keep open on add** tickbox sits under the search box, not under the results. And Cleanup's undo covers the merge alone -- the window itself warns in as many words that there is no undo for the run, which the guide had implied there was.
  - This is the screenshot rule earning its place. Every one of those was invisible in the source and obvious in an image.
  - The seven files in `product/` are now superseded and referenced by nothing; retiring them is a TODO rather than part of this change, because three of them document Quests, the Codex and Notes and may be worth handing to Librarian and Blacksmith rather than deleting.

- **`documentation/home.md`, `known-issues.md`, and two user guides.** Home routes rather than explains; known-issues carries three real, unfixed defects -- player-to-player currency needing write access to both characters (`panel-inventory.js:683`), the die overlay on a container row that opens rather than rolls (`helpers.js:654`), and the handle's all-or-nothing conditions grid. `userguide-getting-started.md` and `userguide-settings.md` are written for a person at the table: how to open, pin and resize the tray, how to point it at a character, what each panel does, and every settings control by its on-screen name.
  - Both guides are drafts until somebody walks them in a running world. They were written from source and from the templates' literal English labels, which tells you what exists but not what a screen calls it or what order things appear in. `documentation/assets/` holds only a `.gitkeep`, and no screenshots are published, because every image in `product/` predates the module split and shows a five-tab strip -- TOKEN, PARTY, NOTES, CODEX, QUESTS -- against the two tabs the tray has today.

- **Re-synced two publisher files after the hub moved.** `.gitattributes` gained `*.webp binary`, and `tools/check-docs-structure.mjs` now scans `testing/` for emoji as well as `documentation/` -- the emoji rule was going unenforced in exactly the place the standard tells people to put a testing document. Both re-copied; all five verified byte-identical to the hub's committed blobs again.
  - The `.webp` rule arrived a commit after Squire committed eleven of them. Checked rather than assumed: every committed blob is byte-identical to the file on disk, because `text=auto` detects the NUL bytes in a WebP and leaves it alone. The explicit rule removes the reliance on that detection.

- **The five publisher files, copied from Blacksmith unchanged**: `.gitattributes` first, then `tools/wiki-sync.mjs`, `tools/check-docs-structure.mjs`, `tools/.gitignore`, and `.github/workflows/sync-wiki.yml`. Squire had no `.gitattributes` and no wiki pipeline at all, only `release.yml`. Nothing in any of the five is edited per module; identity and branch are derived at run time from `module.json` and the repository.
  - Verified by comparing each staged blob against the hub's committed blob rather than the working-tree file. `core.autocrlf` is true here, so a working-tree diff would have gone on looking clean until the next checkout and then reported every line changed, which reads exactly like a local edit that never happened. All five match.

- **`testing/TESTING.md` discharged its shipped section and now declares its own state.** The 13.6.1 quest-removal section was thirteen ticked boxes for a release two versions back, which the standard's testing rule and the file's own preamble both say to delete rather than leave ticked -- a document full of ticks is indistinguishable from one nobody has run. Gone, along with the stray code fences three of its items had grown. The two remaining sections, the codex extraction and the favourites sheet sync, are 114 open items between them and neither has been walked; the file says so at the top now, which testing rule 1 requires and it was not doing.
  - Also fixed a missing line break that had run the "Codex removed" heading onto the end of the previous section's last item, so it was not rendering as a heading at all.

### Fixed
- **Character sheet print never opened in the Foundry desktop client** (`utility-print-character.js`). It called `window.open('', '_blank')` and, when that returned null, reported "Pop-up blocked. Please allow pop-ups for this site." -- sending people to a browser setting that could not have helped. The desktop client is Electron, where a renderer may only open a window if the main process registered a `setWindowOpenHandler`, and Foundry's does not. No pop-up blocker is involved and there is nothing a user can allow.
  - It was fragile in the browser too, for a separate reason: the `window.open` ran after `renderTemplate()` and several other awaits, so it was spending the click's transient user activation before asking for the window. It worked because Chrome allows roughly five seconds, not because it was correct.
  - The sheet now opens in a Foundry window -- `scripts/window-print-character.js`, on Blacksmith's tool-window base like Cleanup and Transfer, with `styles/window-print-character.css`. Same window in both clients, resizable, position remembered, one per actor.
  - It holds the sheet in an **iframe** rather than inlining it. The sheet is a complete HTML document with its own `head`, `body` rules, `@page` and `@media print` blocks; inlining would drop all of that into the same cascade as Foundry's and Squire's. The iframe also makes the Print button correct, because printing an iframe prints its document rather than the application around it.
  - **Print or Save as PDF** is a button in the window's footer, not something that happens on the way in. The sheet is worth reading; a print dialog opening over it answers a question nobody asked. It focuses the frame before printing -- an unfocused frame prints the parent document in some engines, which would print Foundry instead of the sheet.
  - Removed with the popup: `PRINT_CONFIG.ERROR_MESSAGES.POPUP_BLOCKED` and `IMAGE_LOAD_TIMEOUT`, the image-wait race the popup needed, and -- already dead before this change -- an uncalled `getBlacksmith()` helper and the unused `MODULE`, `SQUIRE` and `moduleDelay` imports.
  - Verified statically: `python testing/preflight.py` passes across 34 files and `python testing/css-check.py` across 22 stylesheets. The window itself is unproven in either client and is logged in `testing/TESTING.md`.
  - Note for another repo: `coffee-pub-scribe/scripts/scribe.js:460` carries the identical `window.open('', '_blank')` pattern and will be broken in the desktop client the same way.

- **`testing/TESTING.md` discharged its shipped section and now declares its own state.** The 13.6.1 quest-removal section was thirteen ticked boxes for a release two versions back, which the standard's testing rule and the file's own preamble both say to delete rather than leave ticked -- a document full of ticks is indistinguishable from one nobody has run. Gone, along with the stray code fences three of its items had grown. The two remaining sections, the codex extraction and the favourites sheet sync, are 114 open items between them and neither has been walked; the file says so at the top now, which testing rule 1 requires and it was not doing.
  - Also fixed a missing line break that had run the "Codex removed" heading onto the end of the previous section's last item, so it was not rendering as a heading at all.

### Fixed
- **Character sheet print never worked in the Foundry desktop client** (`utility-print-character.js`). It called `window.open('', '_blank')` and reported "Pop-up blocked. Please allow pop-ups for this site." when that returned null -- a message that sent people to a browser setting that could not fix it. The desktop client is Electron, where a renderer may only open a window if the main process registered a `setWindowOpenHandler`, and Foundry's does not. There is no pop-up blocker involved and nothing a user can allow.
  - It was fragile in the browser too, for a second reason: the `window.open` ran after `renderTemplate()` and several other awaits, so it was spending the click's transient user activation before asking for the window. It worked because Chrome allows roughly five seconds, not because it was correct.
  - And it never actually printed. The old path opened a window, wrote the HTML, waited for images, and stopped -- printing was left to whoever thought to press Ctrl+P.
  - Now an off-screen iframe, written the same way and printed with `contentWindow.print()`. An iframe is same-origin, can be created at any time, and needs no activation, so both clients take the same path. It is positioned off-screen rather than hidden because a `display: none` frame has no layout, and the sheet is `max-width: 900px` with a `100vh` cover page -- both resolve against the frame's viewport before `@media print` takes over. The frame is removed on `afterprint`, never earlier, because tearing it down while the dialog is open cancels the job, with a 60-second backstop for engines that do not fire the event.
  - `PRINT_CONFIG.ERROR_MESSAGES.POPUP_BLOCKED` is deleted rather than reworded; nothing else referenced it.
  - Verified statically only: `python testing/preflight.py` passes across 33 files. The print itself is unproven in either client and is logged in `testing/TESTING.md`.
  - Note for another repo: `coffee-pub-scribe/scripts/scribe.js:460` carries the identical `window.open('', '_blank')` pattern and will be broken in the desktop client the same way.

- **One emoji removed from the CHANGELOG** (`13.3.x`, the Blacksmith API notes entry). It sat inside a quotation of a Blacksmith heading, so the words are unchanged and only the glyph is gone. The standard's no-emoji rule is absolute and covers the whole repository, published or not, and the structure checker enforces it there.

## [13.9.2]

### Fixed
- **Squire required Coffee Pub Blacksmith 13.19.0, which does not contain the base-class bridge export Squire imports.** It first appears in **13.19.1**. A world on exactly 13.19.0 satisfied the dependency check and then hit a link error on `import { BlacksmithToolWindowBaseV2 } from '.../api/blacksmith-api.js'` — and because ESM caches a failed module evaluation, the Cleanup and Transfer windows would have stayed dead for the whole session rather than failing once. The minimum is 13.19.1.
  - The pin was set while that export was still unreleased, so it named the then-current version rather than the one that would ship it. Verified against the released trees rather than the changelog: `git show BUILD-13.19.0:api/blacksmith-api.js` has no such export and `13.19.1` does.

### Added
- **Disposition on the party card and the character panel's header.** A coloured dot and label — FRIENDLY / NEUTRAL / HOSTILE / SECRET — on the card's details row, using the same treatment as Blacksmith's combat hover card, because it is the same fact about the same token and should not have to be learned twice. The colours are Blacksmith's `--blacksmith-disposition-*` properties, which are Foundry's own `CONFIG.Canvas.dispositionColors` verbatim, so a hostile token is the same red in the tray, the combat bar and on the canvas.
  - Shown on every NPC card, and on a player card only when the disposition is *not* friendly. Labelling every ally FRIENDLY is labelling the default — noise on the common case, and it makes the rare one harder to spot rather than easier.
  - Read from the token **document**, never the actor: two tokens of one actor can disagree about disposition, which is the entire point of the field.
  - On the character panel it sits beside the alignment, and is **not** the same thing: alignment is what the character believes, disposition is how this token behaves toward the party. An NPC can be Lawful Good and hostile. It is omitted entirely when the actor has no token on the scene — there is no disposition to report, rather than a default one to show.
  - One `.squire-disposition` class in `common.css` serves both panels. A badge defined next to the first panel that needed it is a badge the second panel copies.
  - The party panel decorated its player and non-player token lists with two identical `forEach` blocks. They are one `_decorateToken()` now — which is how a field added to one of them ends up missing from the other half of the panel.

### Fixed
- **A pinned tray shifts the Foundry UI on load again.** The tray came back pinned over an unshifted interface, and unpin-then-repin was the only way to correct it. `createTray()` restored `PanelManager.isPinned` from the setting *two lines after* calling `applyHandleMode()`, which ends in the margin calculation — so every load computed the margin against the class default of `false` and reserved a handle's width for a tray that was about to be pinned open. `setPinned()` was the one path that updated the margin with `isPinned` already true, which is exactly why the repin worked.
  - Introduced on 2026-08-22 with the handle width toggle, which is what added a margin update to that spot.
  - **The margin arithmetic was written out four times** — in `PanelManager`, in the ready hook, and twice in `settings.js` — and that is what let the load path drift: three copies handled the pinned case correctly while the fourth ran too early and overwrote them. There is one now, and the other three call it.
  - It is `PanelManager.updateUiMargin()` rather than `_updateUiMargin()`: the underscore claimed it was internal while three other files called it, and a private marker everyone ignores teaches the next reader nothing. Its doc comment now states the precondition it actually has — it reads the static, not the setting, so anything calling it before the tray exists must seed the static first.

### Changed
- **Rolling a container opens it instead of posting it to chat.** The dice overlay on a bag called `item.use()`, which for an item with no activity degrades to announcing its description in chat — dnd5e answering a question nobody asked. The useful verb for a bag is open, the tray already has that verb on the feather, and the dice now agree with it rather than offering a second, worse thing to do with the same row.
  - Shared as `useOrOpenItem()` in `helpers.js` and used by all three places a container can be rolled from: the Inventory panel, the Favorites panel, and the handle — a container can be favorited and dragged onto the strip like anything else. Three copies would have been three chances to fix it in only two.
  - The container type's two dnd5e names are now a single exported `CONTAINER_ITEM_TYPES` rather than a literal pair repeated per file. That pair being written out by hand is what dropped every container from the Inventory panel in 13.9.0; it is named once now, and the four lists that need it spread it.

## [13.9.1]

### Fixed
- **Deleting an item could throw `Cannot read properties of null (reading 'pack')`.** Nine methods on `FavoritesPanel` opened with `actor.pack` as their very first statement, with no null check — so any of them handed a null actor threw before reaching a guard. It stayed hidden because every path to them happened to be filtered by an earlier call that *did* guard; the moment one became unconditional, it surfaced from the `deleteItem` hook. They share one `cannotHoldFavorites()` now, which answers "can this actor store a flag" for a null actor and a compendium actor alike — so the next one cannot be written without the guard.
  - The hook gate underneath it had the same shape of hole: `panelManager?.currentActor?.id !== item.parent?.id` compares `undefined !== undefined` when there is no current actor *and* the item is unowned, which is false, so the gate waved the delete through with no actor behind it. `item.parent` is now tested on its own line first. `updateItem` was written the same way and got the same fix.

## [13.9.0]

### Fixed
- **The resting dim was applied to the control, not to the art inside it.** `filter: brightness(0.9)` sat on the element that owns the border, the 4px radius and the `overflow` clip — which forces that element into its own compositing layer, so the rounded corners and the 1px rim were rasterised separately from everything around them, inside a parent rotated 180°. Dimming a picture never needed the frame to come with it. Every filter in the handle now lands on the `img` (or the glyph), and nothing that paints a border also carries one.
- **Handle control borders rendered thicker on one side and swapped sides when the window was resized.** A device-pixel problem, not a CSS one. At fractional OS display scaling — Windows at 125% or 150% — one CSS pixel is 1.25 or 1.5 device pixels, so a 1px rim physically cannot rasterise evenly: one device pixel on some edges, two on others, and which edges get which shifts as the window moves. The control border is 2px now, which divides cleanly enough at those ratios for the variance to stop showing, and reads better at 32px besides.
  - This is why several source-level fixes did not touch it, and why the computed-styles panel looked correct throughout — computed styles report CSS pixels, and the defect was in device pixels. The diagnosis came from resizing the window and watching the heavy edge move, which no amount of reading the stylesheet would have produced.
  - Separately, the tray's `top` and `height` are snapped with CSS `round()`. They derive from `100vh` and Blacksmith's menubar offset, neither obliged to be a whole number, and that fraction cascades into every control in the handle. The plain `calc()` is kept above each as the fallback for engines without `round()`. This is defence in depth rather than the fix.
- **Handle controls hard-reset `outline` and `box-shadow`** across rest, hover, focus, focus-visible and active. Two of them are real `<button>`s and core Foundry styles `button:focus` with both an outline *and* a 4px shadow, which would have arrived on click. Our rules already out-specified it; this is the one place `!important` is earned, and it is what Foundry itself does for hotbar buttons.
- **The handle's health bar is an ordinary box again.** It had accumulated four things that are each fine alone and unpredictable together: an absolutely-positioned percentage-height fill, an `overflow` clip, a border radius, and an inherited `writing-mode: vertical-lr` — all inside an ancestor rotated 180°. In a vertical writing mode, percentage sizing, static position and flex axes all resolve against the block axis, and the block axis was horizontal; the fill's placement was falling out of that. It resisted four separate fixes because the geometry was genuinely not predictable, not because any one value was wrong.
  - Writing mode is a text concern, so it moved to the two elements that hold text and off the box that does layout. The HP number and the skull read exactly as before.
  - The fill is a normal flow child now — full width, `height` from its inline style, clipped like any other child — instead of an absolutely-positioned overlay.
  - The control's edge is one set of tokens: `--squire-handle-border-width` and `--squire-handle-radius`, with anything painting *inside* a control using `--squire-handle-radius-inner`, the outer radius less the border it sits behind. The fill's radius had been 2px, a third curve agreeing with neither the border nor the clip; the correct inner curve is derived now rather than guessed.
- **Hovering a handle icon never scaled it.** The rule said `transform: scale(1.1, 1.1) rotate(inherit)`, and `inherit` is not a legal value inside a transform function — the whole declaration was invalid and dropped, so the effect had never once run. It is gone rather than repaired: the border is the hover signal now.
- **The tray handle had no width.** `handle.css` asked for `var(--tray-handle-width)`, and nothing has ever defined that variable — the real one is `--squire-tray-handle-width`. The declaration was therefore invalid and the width fell back to `auto`, so the strip was as wide as whatever content happened to be widest inside it, and `TRAY_HANDLE_ADJUSTMENT` had been quietly propping up the collapsed-tray arithmetic to compensate. The handle is now the width it says it is, and that fudge factor is back to zero.
- **The chevron closes a pinned tray instead of scolding you.** Clicking it while pinned popped a warning telling you to unpin first, which is a worse version of what you asked for: it now unpins and closes in one click. The pin button still only unpins, leaving the tray open, so nothing you were reading disappears when you press it.
- **Clicking the handle toggles the tray.** It was supposed to already — but the handler asked for `[data-clickable="true"]`, and the only element carrying that attribute lives in the tray *content*, while the listener was bound to the handle. It could never match, so the whole strip was inert except for the three buttons. Bare handle now toggles, and the portraits, health bars, favourites and condition icons on it keep their own clicks.
- **The pin, collapse and view-cycle buttons hover alike.** The caret took its colour from `.tray-handle:hover`, so it lit up when you hovered anywhere on the handle — including while you were aiming at one of the other two — and the pinned pin's white overrode the shared hover rule entirely, leaving it the one button that didn't react.

### Added
- **The tray collapses shortly after you click somewhere else** (`Collapse Tray When You Click Away`, on by default, unpinned trays only). The delay is `Tray Collapse Delay`, shared with the option below.
- **Optional hover-to-open** (`Open Tray on Hover`, off by default): moving onto the handle expands the tray, moving off the tray collapses it after the same delay. Hover-opening is silent — sweeping the pointer past the handle on the way to the canvas shouldn't chirp the open sound every time.

### Changed
- **A year-old one-time migration is gone.** `cleanupOldFavoriteFlags()` scanned every actor in the world on every canvas load, for every GM, unsetting three flag names Squire stopped writing in August 2025 — and walked every item on any actor that still had one. Nothing has read those flags in that time. Deleted along with its call site.
  - The dead `window.testFavorites` console hook went with it: it resolved the current actor and then did nothing at all, while announcing "Favorites system ready." to the console on every canvas load.
- **Containers were being filtered out of the Inventory panel entirely, and had been for as long as this world has run a current dnd5e.** The item-type filter in `_getItems()` read `backpack` — dnd5e's *old* name for the type — and never gained `container`, the current one. So no bag ever reached the panel: the Containers category has never rendered, and bag view put everything under General because it couldn't find a single container to group by. Both names are accepted now, since an old world can still hold the old type.
  - `itemsByType` is keyed off the *category* type rather than the raw item type for the same reason. The header's filter icons look themselves up by category name, so an old-style `backpack` bucketed under its own key left the Containers filter icon missing on exactly the worlds that still had backpacks. The item's real `type` is untouched — equip checks and drag payloads read that one.
  - **Why this stayed invisible:** the sack icon on a row, and the click that opens the bag behind it, both resolve the container with `actor.items.get(id)` — straight off the actor, ignoring the panel's list. So a *contained* item passed the filter, sat in the panel, and could open its parent bag perfectly well. The bags were never missing from the actor, only from the panel's own list, and everything that reached past that list kept working.
  - Two more places carried the same stale list: the `updateItem` hook that decides which panels to re-render (so editing a bag refreshed nothing) and the item-type icon map.
- **The Inventory panel has a bag view.** A new toggle at the head of its title bar — ahead of the category filters and fenced off from them with the same hairline the control panel uses, because filters say which rows to show and this says how to arrange them — switches between the flat list and a grouping by container: **General** first, then one section per bag, each with the same categories inside it. Rows are untouched, sack icon and all, so the two views are one list read two ways rather than two lists. The choice is per-user.
  - **A container appears only as its own heading, never also as a row inside General.** It is the section; listing it twice would be one object claiming to be in two places. Its row actions stay reachable in list view, which is the view that treats a bag as a thing you carry rather than as a place things are.
  - **Deliberately flat**: a bag inside a bag gets its own top-level section rather than nesting. Nesting is a tree, and a tree in a 400px column is something you navigate instead of something you read — and each row's sack icon already answers "which bag is this actually in".
  - An item whose `system.container` points at an id the actor no longer has falls into General. That's a broken back-reference — the container was deleted out from under it — and the one thing it must not do is vanish.
  - **The bag's sack icon moved from every row to the section heading.** Same class and same data attribute the rows use, so the delegated container listener picks it up with no second handler — one affordance per bag instead of one per row, and the rows stop answering a question the heading above them just answered. The per-row sack stays in list view, which is the view where a row has to say which bag it's in.
  - The heading lost its left rule. It was drawn to make a section look like a container and it did, but nothing else in the tray marks a heading that way, so the one heading wearing it read as a different kind of object rather than as a louder heading.
  - Empty bags keep their section. "This bag is empty" is an answer, and a section that disappears when you take the last thing out of it looks like the bag went with it.
  - **This was a data change rather than a second copy of the list**, because the five near-identical category blocks in `panel-inventory.hbs` became one inline partial and a loop first. Sorting moved into the grouping with them: bag view slices the same items along a different axis, so it has to happen after the slice or each bag's contents come out in collection order.
  - `_updateHeadersVisibility` now scopes its row lookup to the header's own group. Bag view repeats every category once per container, so a panel-wide query would keep an empty "Tools" heading alive in one bag because a *different* bag has tools in it. A bag whose every row is filtered away hides its own heading too.
- **The pin, width toggle and caret stopped responding to clicks once you had enough favorites.** The favorites trim measured against `.tray-handle-content-container` — which *contains* the bottom two buttons. So the column was allowed to run all the way down over them, and the overflowing art swallowed their clicks. It only happened once the list was long enough to reach them, which is why it read as intermittent. The trim (and the overflow fade with it) measures the content *wrapper* now: the flex item that actually stops above the buttons.
  - The wrapper also clips, as belt to that braces. The trim runs *after* a render, so between painting and measuring — or on any frame where a re-render beats it — the column could still spill over the buttons. Clipping means the worst case is an icon that vanishes rather than two controls that stop working.
- **In full mode the conditions count sits beside the glyph instead of on top of it.** Covering the glyph is the right trade at 20px, where a control cannot hold both and a corner badge would hang half outside the column. At 44px there is room for both, so nothing has to be hidden and nothing has to be traded.
- **The empty part of the HP rail reads as a channel now.** The track was `rgba(0, 0, 0, 0.45)` on a dark strip — very nearly the strip — so at full health the rail looked like a floating colored stub with nothing above it, which reads as a broken element rather than a full bar. A bar has to show its own extent to mean anything.
- **Handle entries can be dragged to reorder, and drops land where you aim.** Dropping on an existing icon inserts *above* it; dropping over none of them appends to the end. Same rule whether you're moving an icon already on the strip or dragging a new item in from a panel — an accent line across the top edge of the icon you're over shows where it will land.
  - Adding and reordering are one function, because they're the same operation: an id lands before another id, or at the end. The item is pulled out of the list before being re-inserted, which is what makes a reorder a reorder rather than a duplicate — and is a no-op when it wasn't there, which is what makes the same call serve an add. Two implementations would be two places to get the index arithmetic wrong.
  - Dropping an icon on **itself** is a no-op, guarded explicitly. Without it the removal takes the item out of the list, the lookup for its own id then fails, and it silently teleports to the end — a mind changed mid-drag punished as a reorder.
  - A handle drag sets a Squire-only payload, deliberately **not** `item.toDragData()`. Some data has to be set or the drag never starts, and a real Foundry payload would let "move this icon up two places" drop on the canvas and create a second copy of the item.
  - Handle reorders carry their own flag rather than reusing the panels' one. `dragover` can't read `dataTransfer` — the data is protected until drop — so a flag set at `dragstart` is the only thing available at hover time, and the two drags want different drop effects.
  - The insertion line is an `::before` inside the icon's top edge, not a `box-shadow` and not a line in the gap above. The gap is outside the icon's `overflow: hidden` art clip, and the shared control reset sets `box-shadow: none !important` to kill Foundry's focus ring — which would have killed the indicator too.
- **The handle has a width toggle, above the collapse caret.** Minimal is a single 20px column at 34px wide — everything shrinks with it, the two tray buttons included, because a 32px control cannot sit in a 20px column and a strip that widens for its own buttons is not minimal. Full is a 44px column at 60px — bigger portrait and favorites, and conditions packed two to a row. Same zones in the same order either way; only the sizes change. The choice is per-user and stored in a `handleMode` setting that is deliberately not on the settings page, since the only place the difference is visible is the handle itself.
  - **The setting holds in every tray state** — open, closed and pinned. Nothing overrides it.
  - This is the third and last version of an idea that kept failing in the same place. It first changed the *content* when the tray was open (controls only, everything else hidden), which died on the pinned tray, since pinned is open permanently. Then it changed the *width* when open, which died on the same rock more quietly: pinning meant never seeing your own setting. The lesson isn't about width or content — it's that "while the tray is open" is not a temporary state for anybody who pins, so nothing should be conditioned on it.
  - A wide strip beside an open tray does cost the panels 26px for nothing. That's true, and it still isn't ours to decide: a control that silently disagrees with the button you just pressed is worse than a strip that's wider than it strictly needs to be.
  - Dragging onto the handle and right-clicking to remove work identically in both modes.
  - `SQUIRE.TRAY_HANDLE_WIDTH` is now `TRAY_HANDLE_WIDTH_MINIMAL` / `_FULL` plus a `getHandleWidth()` that knows which is in force. Every consumer goes through it: the collapsed transform and the `#ui-left` margin are both measured off the closed handle, so both move with the mode. `PanelManager.applyHandleMode()` is the one place that sets the class, the custom property and the margin together — change the class alone and the tray slides to the wrong place; change the property alone and the strip is the wrong width behind a correctly-placed edge.
  - How many favorites fit is re-decided on the handle's `width` transition rather than in the toggle handler. What invalidates the count is the width changing, not the click that caused it, so anything else that ever resizes the strip is covered for free.
  - **The conditions count is a badge on the corner of the glyph**, a small colored circle rather than a numeral sharing the box. Sharing only ever worked in the wide layout — at 20px the pair doesn't fit, and hiding the glyph to make room cost the button the only thing that said what it was. Overlapping buys the room back, since a badge doesn't have to fit *beside* anything.
- **Drag anything onto the tray handle.** Pick up a row in Weapons, Spells, Features, Inventory or Favorites and drop it on the handle; right-click an icon on the handle to take it off again. That replaces "favorite it, then handle it" — two gestures to express one intent, with the second one hiding as a dagger icon inside a list.
  - **The handle and the Favorites panel are now unrelated.** The handle used to be a strict *subset* of the panel favorites: adding to it favorited the item first. That rule existed for one reason — the only way off the handle was the dagger in the favorites row, so a handle entry that was not a favorite could never be removed. The handle owns its own removal now, so the rule has nothing left to protect. The heart puts things in the Favorites panel; the handle holds whatever you dragged onto it, favorite or not. Unfavoriting no longer silently empties a handle slot.
  - **Handle order is the order you dropped them in.** It used to be re-sorted to match the Favorites panel, which was only meaningful while the handle was a subset of it. Since the trim drops from the end, the first thing you dragged on is the last to disappear on a short window.
  - **Compendium search results are rejected, and nothing had to be written to reject them.** The whole drop path is gated on `PanelManager._trayItemDragActive`, which the tray's own dragstart sets for `.panel-item[data-item-id]` rows only. Compendium rows carry `data-uuid` and no `data-item-id`, so the flag never goes up for them — and the same gate rejects drags from the canvas, a sheet, or another module, and stops the tray body's transfer drop zone from claiming the same drag.
  - The dropped item must belong to the handle's actor, compared **by uuid, not by actor id**: an unlinked token's synthetic actor shares the base actor's id, so an id check would accept an item from a different token of the same prototype and store a slot pointing at something this actor does not have.
  - Deleting an item now clears its handle slot unconditionally. That cleanup used to be nested inside "was it a panel favorite?", which is exactly the entry that can now exist without ever having been favorited.
- **The Character Sheet header icons were all drawn as the selected one, and the defect was a comma.** The rule for `.control-mode-toggle` ended with a trailing comma before a comment, which folded the base selector into the `.active` rule below it. So the person and the magnifying glass were both permanently painted in the selected style, each sitting in its own filled box, and there was no way to see which mode you were actually in. The same comma dropped `.control-cleanup` out of the selector list entirely — the broom had no rule at all, only a `:hover` two files away, in `rgba(194, 86, 61, 0.9)`: one of the five drifted oranges `--squire-color-hover` exists to have replaced.
  - All three now take the filter chips' vocabulary exactly — the chips' tan, on is full opacity, off is dimmed, no background anywhere. They are the same kind of control as the chips one row below them, so looking like a different kind was the whole bug.
  - CSS will not warn you about this. A trailing comma before a comment leaves the rule perfectly valid; it just silently applies to the wrong elements, forever.
- **The conditions button is the group's summary row again**, spanning the handle's column with the active-condition count inline beside the glyph. It spent a version as a single 20px grid cell with the count as a corner badge, which was wrong twice over: 20px is under a comfortable click target for the one thing in that group that is actually a control rather than something you read, and the count is the one number that survives the grid running out of room — the icons stop answering "how many am I under" the moment the column clips them. A summary line above its own detail earns its row.
- **A dead `[data-panel="health"]` selector**, which survived the pass that was specifically hunting dead panel selectors because a comment sat *between* two selectors in the list and read as though the list began below it. Comments go above a rule, never inside its selector.
- **The tray handle is rebuilt: 60px, one layout, laid out top to bottom.** It was a 42px column of nine identical squares, authored upside down, with a rotated character name taking roughly a third of its height.
  - **One column edge.** The portrait, the HP chip, each favorite and the conditions grid are all exactly the column's width and line up flush on both sides. Only the two tray controls keep Foundry's 32px, because they are Foundry's controls rather than status readouts.
  - **An HP rail** runs the full height of the handle's outer edge — 4px, colored by severity, filled from the bottom. It costs no vertical space, it is readable from peripheral vision while you are looking at the canvas, and it is the one status that stays when the tray opens. The precise number is on the chip under the portrait, which is what you look *at* rather than past.
  - **The handle takes as many favorites as it has room for, and no more.** The cap is gone — the five-item limit, the `Maximum Handle Favorites` setting behind it, the toast that turned the sixth item away, and the startup pass that quietly truncated the stored list. A fixed number was wrong in both directions at once: it cut a big statblock down to a fraction of its kit, and on a tall window it left an empty bar under the last icon. The strip measures itself after every render and every resize and hides what does not fit, so the column ends on a whole icon and grows when you grow the window. Auto-favoriting an NPC no longer discards what it cannot show either — the rest wait in the flag for a taller window.
    - Once one icon does not fit, everything after it is hidden too, even if it would fit alone. Hiding one pulls the next up into its place, so "does this fit" stops being a stable question after the first no — and a column that skips an icon to squeeze in a later one has silently reordered your favorites.
  - **The conditions button is one cell and carries the count.** It used to span both columns of the grid, spending an entire row on a button. It now sits in the grid like anything else with the number of active conditions as a corner badge — which it has to carry, because the grid shows as many icons as fit and "how many am I actually under" stops being answerable from the icons the moment the column runs out.
  - **Conditions pack two to a row** at half the column width. They are the group most likely to overflow and the one you most need to see all of, so they get the densest packing — and because the *group* is still full width, the column's edge stays unbroken.
  - **The character name is gone from the handle.** A rotated string spending the tallest element on the strip to tell you which token you just selected. The portrait answers that, and the tray's own header says it in full.
  - **Pin at the head, collapse caret at the foot** — the foot being where core Foundry keeps its own sidebar collapse control. The caret was briefly moved up beside the pin, on the argument that two controls doing the same category of thing shouldn't sit a screen apart; that loses to the stronger argument, which is that Foundry has already taught everyone where a collapse control lives, and moving it turns a control people know into one they have to find. Both are placed by DOM order now rather than by `order: 1 / 2 / 3`, so the template reads in the order it renders.
  - **The 180° rotation is gone.** The handle used to be authored bottom-up and flipped with `transform: rotate(180deg)` on the content wrapper, so the template read name → portrait → favorites → conditions and the screen showed the exact reverse, with every box inside reasoned about in a rotated vertical writing mode. That one trick is the common ancestor of the health-bar geometry bug, the writing-mode inheritance bug and the filter-compositing bug, all fixed separately above. The health bar is an ordinary horizontal bar under a portrait now, because with the rotation gone that is all it ever needed to be.
  - `SQUIRE.TRAY_HANDLE_WIDTH` is 60px, up from 42 — the handle is what stays on screen when the tray collapses, so that is what the collapsed transform and the `#ui-left` margin are measured off. Foundry's left UI sits 18px further right.
  - **A two-layout version of this was built and withdrawn before shipping**, recorded because the reasoning is worth keeping: the handle would have dropped to 46px and shown only the controls when the tray was open, on the argument that an open tray duplicates the handle. It doesn't survive contact. A *pinned* tray is open permanently, so anyone who pins gets the reduced handle forever; and the duplication was only ever true of favorites, since HP and conditions appear nowhere in the tray. The width change went with it — it was only ever paid for by the content change, and 18px of tray content does not buy an animated edge that has to stay in step with the tray's own slide. The duplicated favorites are accepted rather than solved, and may stop being duplication if the handle becomes a drag-a-favorite-here target.
  - Deleted with the old layout: the three separator variants (in a column this narrow every one rendered as "a line"), the rotated empty-state sentence, and `handle-health-tray.hbs` — a partial no template has rendered since the Health window moved to Blacksmith, along with the `#health-tray-button` click handler that had been waiting for it.
- **Squire requires Coffee Pub Blacksmith 13.19.0**, up from 13.12.2. The old floor was never true: Squire calls `api.inventory.registerTransientFlag` and depends on 13.19.0's stack-merge behaviour to keep identical stacks stacking. With the pin honest, the fallback to `api.compendiums.search()` in `utility-compendium-search.js` is gone — `searchDetailed()` has been there since 13.14.2, and it was the better call anyway, since dropping its report is what forced the truncation guess this file stopped making.
- **The tool windows take their base class from Blacksmith's bridge module** (`api/blacksmith-api.js`) instead of reading it off `module.api` at module scope. `extends` is evaluated when the file is evaluated, and `game` does not exist then; the read threw, ESM cached the failed evaluation, and the module stayed dead for the rest of the session rather than being retried. Squire had been working around that with a dynamic import and a throw-if-absent guard in each window. The guards are gone, the imports stay dynamic for lazy loading, and their comments now say which of the two reasons still applies.
  - Also removed: a `ready`-hook probe that tested `blacksmith.BlacksmithWindowBaseV2` and abandoned the entire tray setup if it was missing. Squire's windows no longer come from that surface, so the check could only ever produce a false negative — and the cost of a false negative was the user's tray.
- **The last of the adopted-tool residue is gone.** Blacksmith confirmed the Dice Tray, Macros, Health and Status Effects tools passed a live functional check with Squire disabled, and cleared us to delete our copies. Those copies went at the time of the move — what was still standing was everything that isn't code and so never failed loudly: hover rules for `#macros-toggle`, `#dicetray-toggle` and `#health-toggle`, panel-container rules for `dicetray`, `macros`, `experience`, `abilities` and `stats`, and two settings headings (`Menubar Configuration`, `Health Configuration`) rendering an empty section apiece. Squire registers no menubar tools at all now; the tray handle is where its tools live, because they are about the selected token.
- **The architecture docs describe the module that exists.** `architecture-squire.md` listed fifteen scripts that are not in the repo — `panel-dicetray.js`, `window-health.js`, `window-status-effects.js` and the rest of the adopted tools, plus the notes, codex and quest panels that went to Librarian in 13.7.0. Its Panels, Windows, Utilities, project tree, Menubar Tools and Pins sections are now checked against the file system rather than against memory, and the handle sections of `architecture-character.md` and `architecture-party.md` no longer promise stat blocks, a macros icon and a dice-tray icon that were removed with their settings.
- **Cleanup now checks that consolidating coins kept their value, instead of trusting that it did.** The before/after strip in the Cleanup window is Squire's own mirror of the conversion arithmetic; the write itself goes through dnd5e's `CurrencyManager`. Two implementations of one sum, and a homebrew denomination or a system change is all it takes to put them out of step — at which point the window would have promised "total value, unchanged" over a write that quietly changed it, and nothing downstream would ever have noticed a player becoming poorer.
  - The total is re-read from the sheet after the conversion and compared with the total before it. If they differ, the coins are put back exactly as they were, the step is reported as not applied, and both totals go to the console. Squire started that write, so undoing it is not a repair of someone else's data — the alternative is leaving a sheet in a state the GM never approved and cannot see is wrong.
  - Compared with a tolerance rather than for equality, because the ratios are floating point and a homebrew rate of 1/3 would fail an exact check while being perfectly correct. The tolerance sits far below one of the smallest coins, so a real loss cannot hide inside it.
  - The preview and the check share one function, `currencyTotal()`, so the safeguard cannot become a third opinion about the same arithmetic.
  - **No dry-run mode was added, deliberately.** The Cleanup window already *is* the dry run — it scans without writing, shows the actual plan, and applies only the rows left ticked. A separate `dryRun` path would be a second implementation of the write that nobody exercises in play, which is how a dry run ends up lying.
- **One hover colour, in one variable.** `--squire-color-hover` in `common.css` replaces six that had drifted apart — `rgba(231,91,1)`, `rgba(185,38,37)`, `rgba(181,80,57)`, `rgba(194,86,61)`, `rgba(255,100,0)` and Foundry's `--color-border-highlight` — two of which read as red rather than orange, so "the pointer is on this" looked like a different thing depending on which panel you were in. Sixteen declarations across nine stylesheets consume it: panel row icons, section and category header icons, filter chips, the search clear button, panel toggles, slot pips, the party card actions, the reputation adjusters, the party toolbar and the handle controls. Change it in one place now.
  - Deliberately left alone: state colours that mean something other than "hovered" (the lit lightbulb, the favourite heart, the statblock warning's amber) and hovers that fill the control and put white text on it rather than tinting an icon.
- **The handle's pin follows the tack idiom.** Lying at an angle means unpinned, upright and accented means pinned — which is what makes it readable at a glance rather than needing the tooltip. The angle is what carries the state, so the pin can share the accent colour with hover without the two becoming ambiguous: a hovered unpinned tack is orange *and* tilted, a pinned one is orange *and* upright.
- **The handle's two buttons hover in the shared accent** like every other icon in the module, rather than going near-white on their own.
- **`tray.css` is eight files.** It was 1,376 lines holding the tray shell, the heading bars, item rows, the control panel, the compendium browser, the view tabs, the party toolbar and the drag-and-drop states — the one file that had never been given a shape, and the one that kept surprising us. It is now `tray-shell`, `tray-headers`, `tray-item`, `tray-controls`, `tray-compendium`, `tray-tabs`, `tray-party-tools` and `tray-interactions`.
  - **The split is a pure move.** Every seam falls between rules and source order is preserved exactly. This was verified mechanically rather than by eye: a script flattens the whole `@import` graph into the ordered list of (selector, declarations) a browser would see and diffs it against the pre-split state — 461 rules, identical order, identical declarations. Every later edit was checked the same way, so the only differences in this pass are the ones described here.
  - **The import order is load-bearing** and is commented as such in `default.css`. Several rules depend on being read after ones in an earlier file; sorting the imports alphabetically would break them.
- **`!important` is down to nine, from thirty-five.** Five more went tonight, each only after checking what could actually compete: nothing anywhere sets `background` on `.section-header`; `.slot-pip.filled` is written above `.slot-pip:hover`, so order already decides the border colour; nothing sets `font-weight` on `.panel-item-name`; and the lit-lightbulb colours are (0,3,0) against a (0,1,1) rule they already beat.
  - The tray is `document.body.appendChild`, not inside a Foundry application window, so dnd5e's sheet-scoped rules cannot reach it — which is what made these safe to judge from source.
  - `.hidden { display: none !important }` is **earned, and now says so**: a (0,1,0) utility that has to beat `.squire-tray .tray-view-content { display: flex }` at (0,2,0). Without it, `.hidden` cannot hide a view.
  - The six on `.squire-tool-row-img` are left deliberately. The evidence says they are unearned too, but they sit inside a Foundry application window where other modules' CSS lands, and that is not a thing to change without seeing the window.
- **The collapse control is core Foundry's caret**, the same `fa-caret` glyph the sidebar uses, pointing out of the tray when closed and back into it when open.
- **The handle is a column of core Foundry controls.** 32px squares with a 4px gutter either side — Foundry's own control geometry — and Foundry's own palette variables rather than a hardcoded orange, so the handle tracks a theme change. Everything else in the strip fills the same column: the portrait, the party portraits, the condition and health-tray buttons, the health bar and the separators all size off one token instead of eight hardcoded numbers. Pinned reads as pressed — filled warm, like the active sidebar tab — and keeps that fill while you hover the button that would unpin it.
  - **Favourite icons went from 22px to 32px**, which is the smallest size the art actually reads at. Below that you were navigating the list by position rather than recognising anything in it. The handle favourites cap comes down to 5 to pay for the height — it is a space limit rather than a preference, so it is now the ceiling as well as the default, and worlds holding a larger number from before are clamped on read.
  - **The collapse caret moved to the foot of the handle**, where core Foundry keeps its sidebar's. The pin stays at the top, where people look for it.
  - **One class, `squire-handle-control`, owns the edge of everything you can click in the handle** — pin, caret, portrait, party portraits, favourites, conditions, the conditions and health-tray buttons, the health bar. Hover changes exactly one property: the border goes orange.
    - It replaces six rules that each drew their own edge and had drifted apart: the image icons drew a highlight border *and* a 1px ring in a second, slightly different red; the group buttons drew a soft 2px glow instead; the health bar drew a third variant on a 2px rim where everything else used 1px; the two buttons drew no border at all.
    - **They could not have been reconciled by editing them, because they were not the same shape.** `.handle-condition-icon` was a bare `<img>` with padding while every other image control was a `div` wrapping an `img` — a rule written for one physically could not apply to the other, which is why this resisted fixing for so long. The markup is uniform now, and one class can own the edge because there is finally one thing to own.
    - The click catch-all that decides "is this bare handle?" keys off the same class. It used to be a hand-maintained list of nine selectors that had to be updated whenever the handle grew a control; it can no longer fall behind the markup.
  - **Removed three sources of the doubled edge.** Inside every image control the `<img>` carried its own background, its own inherited `border-radius` and `object-fit: contain`, so non-square art letterboxed onto a dark ground with a slightly different curve than its container's — a second edge drawn inside the first. The health bar's fill had a 2px radius of its own inside the container's 4px one, drawing a rounded green rectangle inside a rounded dark one. And the `<img>` rule said `transform: rotate(inherit)`, which is not a legal value inside a transform function: invalid, dropped, and never doing anything — the image had been riding its parent's rotation all along.
  - **Orange means "the pointer is here", and nothing wears it at rest.** So pinned brightens rather than turning orange — a permanently orange pin was saying "you are hovering me" for as long as the tray was pinned. Unavailable favourites lost their bright rim for the same reason; the grey already says it, and it said it in the one place a rim means something else.
  - **What is deliberately *not* copied is the direction of the hover.** Foundry's controls float on the canvas, so it hovers them by darkening the ground and lifting the rim to a muted purple. Both are near-black-on-dark against our strip, so mirroring the values literally produced a hover you could not see. The ground now lifts toward the light instead of away from it — the same idea, inverted for the background it sits on.
- **Open, close, pin and unpin are one state machine** on `PanelManager` rather than five call sites each toggling `.expanded` and recomputing the `#ui-left` margin. They had drifted into disagreeing about what "open" meant, which is where the pinned-chevron warning came from.

### Fixed
- **The handle's health bar was squashed to 32x32 and its HP number turned upside down.** Self-inflicted, by the rule that gave every control in the handle's content wrapper one shared box: at (0,3,0) it out-specified the health bar's own (0,2,0) rule, so it imposed a 32px height and a 180 degree counter-rotation on the one control in the strip that is neither square nor rotated — it is 32x80 and orients its text with `writing-mode` instead. It is excluded from that rule now, by name and with the reason written next to it.
- **Three more rules that silently did nothing.** The same class of defect as the undefined `--tray-handle-width` and the invalid `rotate(inherit)` — found this time by linting for the pattern rather than by stumbling over it:
  - The handle's "subtle dots" texture was declared as `background-image` + `background-size` and then wiped two lines later by the `background` shorthand. It has never once rendered. Kept as a comment rather than deleted, since it was labelled "Option 1" — someone was choosing, and the choice is now visible instead of silently lost.
  - `.panel-containers` carried two `!important` declarations that were fighting *its own block*: `margin: 0`, four lines below `margin-top: 8px !important`, would have wiped the gap; the `border-radius !important` competed with nothing at all. It also declared `flex: 1` twice and said `overflow: hidden` then `overflow-y: auto`, which is the long way round of "the two axes differ". Same computed result now, none of the argument.
  - A party card's drop-target state declared `filter` twice, so `grayscale(50%)` was overwritten by `hue-rotate(290deg)` and never applied. Left out rather than merged into one filter chain, which would be a visual change nobody asked for.
- **Squire was overriding a core Foundry animation for every world that installed it.** `@keyframes` names are global — no scoping of any kind, last definition of a name wins for the whole document. `pulse` was defined three times in this module and a fourth time by core Foundry. Module CSS loads after core and `panel-party.css` loads last of ours, so panel-party's definition won everywhere:
  - Foundry's paused indicator (`#pause.paused`) asks for a subtle `scale(1.025)` and was getting `translate(-50%, -50%) scale(1.2)` instead.
  - Squire's own "NEW" badge asked for a gentle opacity fade and got the same displacement, throwing it half its own size up and to the left.
  - Every keyframe in the module is `squire-`-prefixed now, and the two identical copies of the death-skull pulse are defined once in `common.css`.

- **The "NEW" badge had padding it never asked for.** It was a bare inline `<span>` with vertical padding and no `line-height`, and an inline box paints its background across the *font's* content area — ascent plus descent — rather than across the glyphs. With all-caps text the entire ascender gap above the letters was painted as background on top of the declared 2px, so most of the "top padding" was never padding. It is built like `.panel-item-badge` now, the badge sitting directly beside it in the same row: `inline-flex`, `line-height: 1`, matching height. Its `border-radius: 15%` is 3px too — percentage radii resolve against width for the horizontal and height for the vertical, which on a box that small is an ellipse rather than a rounded corner.
  - The gap on its right was the newline between `{{/if}}` and the next element collapsing into a real space character, on top of the 4px margin `.panel-item-context` already had. Handlebars whitespace control removes it at all seven sites, so the spacing now comes from CSS alone. This also tightens the label-to-badges gap slightly when no NEW tag is present, which is the same 4px it was always meant to be.

- **Shared components are defined once instead of per panel.** Panels had drifted into each styling their own copy of things they share, so the same object could look different depending on which panel you were looking at — and fixing one never fixed the others.
  - **Portrait** — frame, health tint and death skull. The character panel and the party card each carried their own; the two overlays were byte-identical, differing only in the ancestor each was scoped to.
  - **Roll overlay** — the d20 that fades in over item art. The handle's was white on a half-black scrim and the panel rows' was blue on a much darker one; they now agree on white at 0.5, which dims the art enough to read the die against without hiding what you are pointing at. Only sizing differs per context.
  - **Badges** — the action-cost, component and quantity markers and the NEW tag are one object. The NEW tag being built differently from the badges beside it is exactly what let it drift into painting an ascender's worth of background as "padding".
  - **Headers** — the panel title and the category bar are the same bar at two volumes.
  - **Empty state** — `.no-character-message` and `.no-party-message` were byte-identical; both keep their name as a hook, the look is shared.
  - **Handle controls** — the box shared by the group buttons and the four image controls moves onto the control class. Scoped to the content wrapper on purpose: the pin and caret wear that class too but are siblings of the wrapper rather than children, so the counter-rotation that keeps controls upright inside it would have turned those two upside down.
  - **Party cards and control-panel toggles** — three near-identical card surfaces and two identical affordances, each stated once with only the real differences after it.

### Removed
- **`panel-control.css`** — an empty file that was still being imported.
- **A stylesheet, 27 dead rules and 13 unearned `!important` declarations.** Every deletion was verified as having zero references in any template or script first — and the verification mattered: three candidates that looked dead were live (`.hidden-by-*` is composed at runtime, `.blacksmith-window-tool-*` belongs to Blacksmith, `.window-content` to Foundry) and are all still there, with a comment on the first explaining why a search for it finds nothing.
  - `panel-favorites.css` was two drop-indicator rules for a favourites drag-reorder that no longer exists. The file and its `@import` are gone.
  - `@keyframes spin` and `@keyframes squire-completion-pulse` had no users.
  - `.squire-tray` was declared three times in thirty lines of `tray.css`, the third block restating every property of the first two at the same values. Two of the three did nothing.
  - The seven `!important`s on the party HP fill were fighting nothing — it is the only rule in the module that touches that element's geometry.
  - The five on the shared health colours only existed to out-weigh a `background: inherit` on the handle's own fill, which itself only resolved to the track's dark ground. Removing that declaration let all five become ordinary rules.
- **Dead rules in `handle.css`**, all verified as having zero references in any template or script: `.tray-handle-label`, `.handle-no-character`, `.tray-handle-content`, and the `.condition-details` dialog styling left behind when conditions moved to Blacksmith's Status Effects window.
- **Seven of the ten handle separator styles.** Solid, dotted, double and ridge in thick and thin, plus a bullet — of which templates have ever asked for three. In a 32px column all ten render as "a line". The three that are used now say what they are for: a gap, a rule between groups, and a rule between peers within a group.
- **The party/character toggle on the handle.** The tray has CHARACTER and PARTY tabs an inch away doing the same job; a third control that cycles between two things saves one click and costs a permanent slot in a one-control-wide column. The tabs remain the only way to switch, and `setViewMode` no longer syncs an icon that isn't there.
- **The Top Offset and Bottom Offset settings.** Two sliders spending settings-page real estate on a gap nobody moved off its default. They are `SQUIRE.TRAY_TOP_OFFSET` and `TRAY_BOTTOM_OFFSET` in `const.js` now, both 10px — one place to change if the tray ever needs to clear something. The stylesheet's own defaults said 70px and 300px, which had been dead numbers ever since the settings started overwriting them at startup; they now agree.
- The dead click-to-collapse affordance on the character panel — a `data-clickable` attribute and a pointer-cursor hover style advertising a listener that was bound to the wrong element and never fired.

## [13.8.1]

### Fixed
- **Tray filters compose instead of overwriting each other.** Search, the equipped/prepared filters and category collapse each wrote `item.style.display` outright, so whichever ran last erased the others' verdict. Searching for a weapon and then toggling the equipped filter wiped the search; the reverse ordering was worse, because a panel re-render ran its own filter first and `reapplySearch()` second, so the search un-hid rows the equipped filter had just hidden. Every source now toggles only its own `hidden-by-*` class and a row stays hidden while any one of them holds, which makes the filters mathematically incapable of clobbering one another.
- **Category headings are derived rather than stamped.** Search and category collapse both used to decide independently which headings survived, with the same last-writer-wins result — and the spells panel needed a second pass of its own because its headings are structured differently. One owner, `_updateHeadersVisibility()`, now works it out from row state for every panel, so the special case is gone.

### Added
- **A filter bar under the tray title, replacing the panel-toggle row.** Fourteen chips in three groups — five item types, five action-economy costs, and four availability buckets — all obeying one rule: *every chip names a bucket, a row hides when its bucket is off, and a row in no bucket in a group is untouched by that group.* The groups differ only in how completely they cover the rows, and that falls out of the data rather than out of behaviour anyone has to learn. They are the same control as the category filters in a panel heading — a bare glyph that dims when it is off — and are styled from the same rules rather than given a look of their own; the action chips use `fa-square-a` through `fa-square-p`, the same family as the spell-level filters' `fa-square-0` through `fa-square-9`. Every one of them is the same kind of control — a predicate over rows — which is what lets them share a row; the old row mixed section toggles with nothing else and the real filters lived elsewhere.
  - **A chip only judges rows that can answer it.** Prepared says nothing about a rope and Equipped says nothing about a spell, so those rows pass untouched instead of vanishing. This is recorded as the absence of a data attribute on the row rather than as a rule anyone has to remember to write.
  - **Item-type chips reach everywhere, favourites included.** Turning off Weapons hides weapons in the favourites list too, and the weapons panel collapses because nothing is left in it. Favourites is the odd one of the five — a flag rather than a type — so its chip hides only its own section.
  - **Items with no activation are selected by the Passive chip.** It is also what makes the action group a complete cover of every row, which is what lets that group start with every chip on and behave exactly like the item-type group beside it. Without it, "no chip lit" would have had to mean "show everything" — so all-off would have meant *nothing* in one group and *everything* in its neighbour, 4px apart and looking identical.
  - **Availability is four buckets rather than two toggles.** A toggle can only ever hide one side, so "what am I carrying but not wearing" and "what could I prepare that I haven't" were unaskable. Equipped, Unequipped, Prepared and Unprepared are chips like every other chip, all on by default, and the two pairs are separated in the bar because they are two questions rather than one group of four — which is also the scope shift-click solos within.
  - **Shift-click a chip to show only that bucket**, and shift-click it again to put its siblings back. With every group on by default, isolating one bucket otherwise means switching off its siblings one at a time, and "only bonus actions" is something you want mid-turn rather than after four clicks. Availability solos within its question: shift-clicking Equipped means "equipped rather than stowed" and says nothing about spells.
  - **Action chips don't persist, deliberately.** "What can I do this turn" is a question about this moment; logging in a week later to a half-empty sheet with one dimmed chip as the only clue is a bad morning. Item-type and Equipped/Prepared chips are remembered per user, as their predecessors were.

### Changed
- **Clearing all favourites asks first.** One click on the header icon emptied the whole list — panel favourites and handle favourites both — with nothing to undo it, from a row where every other control only changes what you're looking at. It now confirms, naming the character and the number of favourites, in the same shape of dialog the quantity editor uses before deleting an item.
- **The search box now sits below the filter bar.** The bar is the primary control surface and search refines what it leaves. In compendium quick-add mode the bar collapses and the search box moves up into the gap — that mode is a different place, not the same panel with things switched off.
- **A section a filter has emptied is suppressed outright, rather than left standing over a "no matches" line.** Asking for bonus actions means you want the bonus actions, not a tour of every section that hasn't got one — and in a tall narrow column, five headings over five apologies buries the one section that answered. The same applies to search.
  - Only when a filter is doing it. A character who simply owns no weapons still gets the "No weapons available" line, because that is a fact about the sheet rather than about the question asked.
  - Category collapse is deliberately excluded: those chips live inside the panel's own heading, so hiding the panel would take away the only control that could bring it back.

### Removed
- **The per-panel filter icons.** An equipped toggle inside weapons and another inside inventory answered the same question twice, and neither reached favourites — where, with every item kind in one list, the answer is most useful. Favourites' own four type toggles used the same four glyphs as the tray-wide row 40px above them, meaning something different; they're gone, and the panel honours the bar instead. Its header keeps its clear button.
- Seven settings that backed those controls (`showOnlyEquippedWeapons`, `showOnlyEquippedInventory`, `showOnlyPreparedSpells`, and the four `show*Favorites`), and the five `show*Panel` settings, replaced by `filterType*` and `filterState*`. No values are migrated — the chips start at their defaults.
- `FavoritesPanel._handleSearch()` — unreferenced, and written against jQuery on a native element, so it would have thrown if anything had called it.
- A second local copy of `getBlacksmith()` in `panel-favorites.js`, duplicating the one in `helpers.js`.
- The "No matches found" line in all five panels, its stylesheet rules, and `PanelManager._updateEmptyMessage()` — all unreachable once an emptied panel hides itself.

### Added
- **Favourites rows show what an item costs to use.** The action badge existed in four panels and not in the one list that mixes spells, weapons, features and gear together — so favourites, where "what can I do as a bonus action" is the most useful question, was the only place you couldn't tell. The badge is now a shared partial rather than a fifth copy of the same markup.
- Panel rows carry `data-action-types`, `data-equip-state` and `data-prepare-state`, which the filter bar reads. A row omits `data-equip-state` or `data-prepare-state` entirely when the concept doesn't apply to it — that absence is how a row tells a chip to skip it, so filtering by Prepared won't empty the weapons panel.

### Changed
- **One answer to "what does this cost to use", instead of four that disagreed.** Each panel had grown its own `_getActionType()`: spells called an activity-less item an Action, weapons did too but returned null for an activation type they didn't recognise, and features and inventory returned null. Harmless while the answer only picked a badge; as a filter, those disagreements decide what a chip shows. `getActionTypes()` in `helpers.js` is now the single source.
  - **Items with no activation are `passive` — a real answer, not a missing one.** A rope, a suit of armour and Darkvision genuinely cost nothing to use, and under the old code they fell into a gap no filter could reach.
  - **Long casting times no longer read as Actions.** A spell taking a minute or an hour used to show the "A" badge because `default:` swept it up with everything else. It now shows no badge, which is what it always should have done.
  - **Every activity counts, not just the first.** An item usable as either an action or a bonus action answers to both filters; its badge still shows the first, because a row has room for one.

### Removed
- `PanelManager.updateSearchVisibility()` — unreferenced since the panels grew their own `_updateVisibility()`, and one of the `display` writers this change exists to retire.

## [13.8.0]

### Changed
- **Chat cards are now composed from Blacksmith's parts rather than rendered from Squire's own template.** `templates/chat-cards.hbs` is deleted. It was a 505-line fork of Blacksmith's `cards-common.hbs` — same variant names in the same order, the same invalid `visibility: none` on line 1 — that had drifted 231 lines from its original, so every fix to a card in Blacksmith stopped at Squire's border. All 26 posting sites now call `chatCards.post()` and Squire writes no card HTML at all. Composition lives in one place, `scripts/manager-cards.js`, the way the template used to.
  - **Over half the deleted template was already dead.** The entire public half — planning start/paused/resumed, combat timer, round announcement, loot drop, movement change, leader change — was unreachable: nothing had set `isPlanningStart`, `isTimer`, `isLootDrop`, `isMovementChange` or `isLeaderChange` for a long time. It was carried forward untouched every time the file was edited because nobody had reason to check. Fourteen card types were actually live, all of them whispered.
  - **World names can no longer reach the enricher.** Item and actor names are renamed by users, so they are untrusted text, and the old template interpolated them straight into card HTML. An item called `Ring of *Power*` italicised the rest of the sentence; one containing `@UUID[...]` or `[[/r 99d6]]` was obeyed. Every name now goes through a literal — escaped, never read as marks or enricher syntax — and still renders bold, because a mark names a treatment rather than supplying markup. The sentences read exactly as they did.
  - **A card can no longer show anybody an empty body.** The old template gated blocks on `isTransferSender`/`isTransferReceiver` with no `else`, so a reader who was neither got a card with a header and nothing under it. Each of these messages is whispered to exactly one audience, so each now carries one unconditional sentence written for that audience — the failure is gone by construction rather than patched.
  - Themes are passed as ids rather than hardcoded `theme-green`/`theme-red` classes, so the cards look the same but the world's theme setting governs the ones that never had an opinion.
- **Request cards retire in place instead of vanishing.** Answering an Accept/Reject, Approve/Deny or ammunition/compendium request used to delete the message, which left whoever pressed the button looking at a gap and the log holding no record of the decision. The buttons are now replaced, on the same message, by a band reading **Accepted**, **Rejected**, **Approved**, **Denied**, **Expired** or **Failed**. The composition and the baked HTML are rewritten together, so chat search and exports agree with the table rather than keeping live buttons forever.
  - This also fixes the double-click guard. Disabling the buttons was a change to one browser's DOM, so a second client showing the same whisper still had live ones; rewriting the message takes them away everywhere.
- **Card buttons are registered once per client at startup, not wired onto each rendered message.** The transfer buttons were attached by walking every chat render for `.transfer-request-button` and routing through the party panel instance — so a transfer could only be answered while a tray happened to be open. They are now registered actions, resolved from Blacksmith's registry each time a card paints, which means they also work on cards already in the log and survive a browser reload.

### Fixed
- **A GM approving a transfer never sent the receiver their card.** The approval called `this._sendTransferReceiverMessage`, which does not exist on the party panel — it lives on `TransferUtils` — so the call threw every time and the transfer stopped dead after the GM said yes. It has been broken for as long as the method has been on the other class.
- **Anyone could accept a transfer addressed to somebody else.** The Accept/Reject handler trusted the whisper to decide who could press: but a whispered message is still a document on every client, so any player could invoke the action for a request meant for another character. The card already records who it was sent to, and the handler now checks that.
- **A player rejecting a transfer announced it to the whole table.** The rejection card is meant for the sender alone; the whisper list was chosen by a condition that path does not satisfy, so it came out `undefined` — which posts publicly rather than failing.
- **The "received via the Squire tray" card named the wrong character.** It reported whichever actor the tray was showing rather than the one the item was dropped on — the same actor only by coincidence.
- **A GM denying a transfer said so on their own screen but not on the player's.** The reason ("The GM denied this transfer request.") was passed to the socket and then dropped on the way into the card, so the sender saw a bare rejection with no explanation whenever the denial was routed through a GM.
- **A receiver rejecting a transfer read as third-person when a GM was the one relaying it.** The two paths posted different wording for the same event; both now say "You rejected the transfer of…" to the person who did it.

### Removed
- **The transfer expiration timer subsystem.** `_scheduleTransferExpiration` had no callers, so no timer was ever created and `_expireTransfer`, `_clearTransferTimer` and `_cleanupTransferTimers` formed a closed loop nothing could enter. Expiry still works — it is the timestamp check made when the button is pressed, which was always the live mechanism.
- `deleteTransferRequestMessage` (its last caller went with the retire change), both copies of `_getTransferCardData`, and the `TEMPLATES.CHAT_CARD` constant.
- An unreachable socket branch in the GM deny path, which sat behind a non-GM test inside a GM-only handler.

## [13.7.1]

### Added
- **Character sheet cleanup** — a broom in the Character Sheet title, beside the mode toggles. GM only, current character only. Phase 1 does the two things that cannot lose anything:
  - **Consolidates currency** to the fewest coins, via dnd5e's own `CurrencyManager.convertCurrency()` rather than a reimplementation — so homebrew currencies convert correctly and the result matches the sheet's own button. Value-preserving: the same money in fewer rows.
  - **Backfills `_stats.compendiumSource`** on items that have none, so an item records where it came from. Resolution goes through Blacksmith's `resolveMany` — one pack-index load for the batch, and it already owns the GM's configured search order, so Squire is not forming a second opinion about which compendium wins.
  - **A preview, not an "are you sure".** A yes/no on a bulk operation is the weakest useful safeguard, because nobody can evaluate a question that doesn't say what will happen. The window shows the actual plan and every row can be unticked; afterwards it becomes the receipt rather than closing behind a toast.
  - **Exact matches arrive ticked, looser ones don't.** A `startsWith` hit on "Potion of Healing" against "Potion of Healing (Greater)" is exactly the case that needs a person.
  - **An item that already records a source is never re-written**, even when the resolver is confident it knows better. A wrong link is worse than a missing one: merging duplicates (phase 2) will treat the source as identity.
- **Character sheet cleanup, phase 2 — merge duplicate stacks.** The same item recorded on three rows becomes one row with the quantities added up. Behind the same broom, in the same preview, and every group can be unticked.
  - **Identity is a fingerprint, not a field list.** A shared `_stats.compendiumSource` (which phase 1 backfills) is necessary but not sufficient — two copies of one compendium entry can still be different things. So both copies are serialised, the handful of per-instance properties are stripped (`_id`, `sort`, `flags`, `ownership`, `_stats`, `system.quantity`, and effect ids/origins), and **the rest must be byte-identical**. A field-by-field comparison can only catch differences somebody thought of in advance; this catches the edited description nobody thought of. The named fields exist only to explain a mismatch in English, never to decide one.
  - **Limited uses do not block a merge, with two exceptions.** Charges look like they should — one stack, one uses tracker — but dnd5e's own `consumeItemUses` decrements the quantity and resets `spent` when a stacked item runs dry, so for anything marked `uses.autoDestroy` uses are per-unit-of-quantity in the system's model and three fresh torches merge to exactly nine uses. What still blocks: items **without** `autoDestroy`, where nothing decrements the quantity and the stack really does share one tracker; and items that are **partly used**, because the sum is only exact from full — three torches at 1 of 3 spent hold 6 uses, but merged would hold 8, since only the first unit carries the spend. Inventing charges is a quieter bug than losing them, not a smaller one.
  - **Equipped state is the one field the fingerprint looks past.** A stack can be equipped — a handful of throwing daggers is one row, carried and thrown as one row — so refusing to merge an equipped copy with an unequipped one was wrong. It costs a rule to relax: the merged row has to be *given* an equipped state, and no answer preserves both copies. **Equipped wins.** The alternative would silently unequip somebody's weapon or armour, which is a far worse trade than losing "one of these was a spare" — a distinction a single row cannot express anyway. The plan row says "will stay equipped" so it is visible before Apply rather than discovered after. Nothing else is relaxed this way, and the cases where being equipped actually does something (attuned items, items carrying active effects) are refused outright regardless, which is what keeps the carve-out narrow.
  - **Active effects are refused outright**, because the loser's effects are deleted with it — and two *equipped* identical items fingerprint the same, so without the rule a merge would halve what the character actually has. **Containers are never considered at all**: each has contents, and merging two bags orphans a bagful.
  - **Anything skipped says why.** A "Duplicates left alone" section lists them with the reason — *one copy is equipped and another is not*, *they are in different containers*, *their descriptions differ*. Silently omitting them would make the window look like it had missed them.
  - **References are remapped to the survivor before the loser is deleted, not cleaned up after.** Deleting an item breaks every reference to its id, and favourites are the immediate casualty: Squire's `favoritePanel` holds raw ids and dnd5e's `system.favorites` holds `.Item.<id>`, so a merge that only deletes would silently unfavourite things — undoing the sync those two share. Order matters, because Squire prunes deleted ids on its own; remapping afterwards would find nothing left to move. `favoritesSyncState`, contained-item parents, and ActiveEffect origins are remapped too, and the survivor is chosen as a favourited copy where there is one, so the fewest references have to move at all.
  - **It can be undone.** Every stack involved — survivors as well as the rows removed — is written to a snapshot flag *before* anything else happens, so a failure halfway through still leaves a way back. Restoring re-creates the deleted items with `keepId`, which is what makes the undo complete rather than approximate: the ids favourites and effect origins pointed at come back too, so the restored favourites resolve. The undo is offered on every state of the window, not just the receipt — the moment somebody wants a merge back is rarely the moment they finished it.
  - **Every group is re-validated at apply time.** Equipping one copy between the preview and the click is exactly the kind of thing that makes two items stop being the same item.
  - **Players can request a restore too.** The undo was GM-only, which left a player able to ask for a merge and then unable to ask for it back — the half of the exchange that matters most when something looks wrong. They now see the same undo section, with the button reading **Request Restore** rather than Restore, and the GM gets the same approval popup the cleanup request uses. A restore is all-or-nothing, so there is nothing to tick: the popup states what would come back and when it was saved, and offers Approve or Deny. If the snapshot has since been used or replaced by a newer merge, it says so instead of pretending it can still be undone.
- **Restoring a merge ends the window rather than re-opening the plan.** It used to re-scan and render a fresh plan under the restore notice, which put **Cancel** and **Apply** directly beneath it — and in that position they read as "cancel the restore" and "apply the restore" rather than as a new cleanup. A restore now shows only what it put back, with a single Close; tidying again means opening the broom again. The scan is skipped entirely in that state, so the window is not building a plan nobody asked for either.
- **The window re-scans after applying and offers what that unlocked**, rather than making you close and reopen. Linking an item is what lets Squire tell whether it duplicates another, so the moment a pass finishes is exactly the moment there is new work to show — sending someone back round for something we already know is busywork. The receipt and the follow-up plan are now sibling blocks rather than two branches of one condition, and the plan's banner changes when it sits under a receipt: **"Nothing below has been done yet"**, because a fresh plan under a list of completed work would otherwise read as more things that already happened. The footer follows the same rule — it offers Apply while work remains and Close only when none does.
- **Players can run character sheet cleanup on characters they own — as a request.** The broom is no longer GM-only. A player gets the same window, the same preview, and the same tickable rows; what they do not get is a write. Applying sends the plan to the GM, whose primary button reads **Request Approval** rather than Apply so the difference is visible before the click.
  - Same reasoning as the ammunition request. Foundry would permit it — a player owns their character and could make every one of these edits by hand — but consolidating coins, rewriting item provenance and deleting rows in one click is a table decision, not a permissions one.
  - **The GM gets a popup, not a chat card**, and it is literally the same window: the same sections, rows and wording the player was looking at. A summary card would be a second description of the plan that could quietly disagree with the plan itself.
  - **The approval shows only what was asked for.** Rows the player left unticked are filtered out rather than shown unticked — otherwise "approve this request" turns into "do a cleanup", and the player would have no idea things they declined had happened anyway.
  - Review rows (the ones whose compendium entry has a different name) arrive **ticked** in the approval, unlike on the player's own plan. The player already made that judgement; the GM is confirming it, and an unticked row would read as rejected before they had looked.
  - Closing the approval without answering counts as a refusal — the player is waiting either way, and silence is the one outcome that helps nobody. Ownership is re-checked when the request arrives, so a character reassigned between the send and the answer drops the request rather than applying it.
  - Gated on `actor.isOwner`, not on "is a player": the tray follows canvas selection, so without it a player able to select another character's token could propose changes to it. New **Players Can Request Cleanup** setting, on by default.
  - The undo stays with the GM. It writes to the actor, and inside an approval window it would be answering a different question than the one on screen.
- **Inventory warnings for player characters.** A character whose weapon has no usable ammunition now gets the same warning badge NPCs do — the owning player sees it on their own characters, and clicking it **asks the GM** rather than adding anything. The GM gets a whispered Approve/Deny card, the same shape as a compendium add request, because it is the same decision: whether this character may have this equipment now. New **Inventory Warnings** setting, on by default.
  - Deliberately not "let the player fix it". Foundry would allow it — a player owns their character and could create the arrows themselves — but restocking is a table decision, not a permissions one. The GM may want them to have searched the area, or to have stocked up before the fight.
  - **Ammunition only.** The spell-slot check asks "can every known spell be cast right now", which for a statblock means it is broken and for a character is routine — a wizard scribes spells above their casting level, a multiclass or a feat grants one with no matching slots. It would fire constantly and teach people to ignore the badge.
  - **Never auto-repaired.** `statblockAutoFix` exists to save the GM doing at the table what they would have done while building a statblock; on a player character the same write invents equipment nobody acquired, and it would happen the moment their tray opened. It is now NPC-only.
  - Only characters the player **owns** — the tray follows canvas selection, so without that a player who can select another PC's token would see a badge about someone else's quiver.
  - The badge clears as soon as the ammunition lands, on the player's screen as well as the GM's. Panel refreshes are keyed on "which panels does the changed item appear in", which is right for the item's own row and wrong here: an ammunition warning hangs off the **weapon**, so restocking arrows changes a consumable while the stale badge sits on a bow. Neither the weapons panel (arrows aren't a weapon) nor favourites (arrows aren't favourited) would re-render, and the warning survived until the tray was rebuilt.
  - Approval re-detects the problem and re-checks ownership before writing, so a request that has been sitting in chat cannot restock a character who has since bought arrows, or one reassigned to someone else in the meantime.
- **The tray shows the same item cards the character sheet does.** Hovering an item in Favourites, Inventory, Spells, Weapons or Features — or a favourite on the collapsed handle — brings up dnd5e's own rich tooltip, with the full statblock and description.
  - No sheet internals are touched. dnd5e's tooltip layer is declarative and application-agnostic: it fires for any tooltip whose content is a `.loading[data-uuid]` placeholder, resolves that uuid and swaps in the document's `richTooltip()`. Squire sets three dataset attributes and the system renders the card, so it stays correct when dnd5e changes what a card contains.
  - The card attaches to a new `.panel-item-label` span around the item's words. Its parent `.panel-item-name` is `flex: 1` and spans the whole row, so hanging the card there fired it from anywhere except the icons — the same behaviour as putting it on the row, which was the thing being avoided.
  - That span also gave the search a precise thing to read. Three places asked for "the item's name" three different ways: one stripped every child element from `.panel-item-name` to shed the NEW and quantity badges, and two read the container's text and matched the badges along with the name — so searching `new` matched every recently added item. All three now call `getPanelItemName()`, which reads the label.
  - The handle's favourite icons had a hand-built tooltip — a long template expression re-deriving spell/weapon/equipment/feat details. The system card replaces it where dnd5e can do better, and the old one is left as a fallback: `module.json` does not declare dnd5e as required, so Squire must not lose its tooltips under a system that has no `richTooltip()`.
  - Cards open **rightward**, since the tray is pinned to the left edge; dnd5e's sheet defaults leftward for the mirror-image reason.
- **Squire's favourites now sync with the dnd5e character sheet's**, both ways. Favourite something in the tray and it appears on the sheet; favourite it on the sheet and it appears in the tray. On an actor that has never synced, the two lists are merged; after that, each side's changes are honoured — including removals.
  - It is a **three-way merge**, not a union. With only two lists in hand, "they differ" does not say which side moved: an item in Squire but not on the sheet is either a Squire addition or a sheet removal, and guessing wrong undoes a real edit. Each sync records the agreed list in `favoritesSyncState` and the next one diffs both sides against that ancestor. `testing/test-favorites-merge.py` pins the cases that are indistinguishable by inspection.
  - **Squire wins on order, not on membership.** Order is the only thing the two can genuinely disagree about; for membership there is no conflict to arbitrate, since "still has it" is the absence of an edit rather than a competing one. Resolving removals in Squire's favour would have made unfavouriting on the character sheet impossible — the item would reappear on the next sync.
  - **Activities, effects and resource favourites are carried through untouched.** They live in the same `system.favorites` array as items, and Squire has no concept of any of them; rebuilding that array from Squire's item list alone would silently delete data Squire never owned and could not reconstruct.
  - Character actors only — `system.favorites` is a character-sheet field, so NPCs have nothing to sync — and only for actors you own, since both halves are actor writes and a half-applied sync is worse than none.
  - A sync that changes Squire's list repaints the tray. Nothing in the tray watches the favourites flag — the heart icons live in four other panels and on the handle — so the writer has to say so. `manageFavorite` did this inline; that block is now `FavoritesPanel.refreshFavoritesUI()` and both writers call it.
- **Party reputation, in the Party tab.** Blacksmith owns the value; Squire shows it with the thing that makes it readable — **the scene it belongs to.** Reputation is stored per scene (`blacksmithPartyData.scenes[id].reputation`), so a bare number invites the assumption that it is campaign-wide. The readout shows the scene name, the band label (Neutral, Respected, Revered…), and the value. The bar is a **balance, not a progress bar**: the track carries the whole −100..+100 spectrum and a triangle marks where the party sits, because a left-anchored fill implies reputation accumulates from nothing when its resting state is the middle. The centre is gold rather than a straight red-to-green ramp: that ramp puts muddy orange at zero, and a bright yellow would read as traffic-light "caution" — a mild kind of bad — when neutral means no opinion either way. Pitched near the tray's own `#9f9275`, it reads as absence instead. The three band colours are `--squire-rep-hostile` / `-neutral` / `-friendly` if you want to retune them. GMs get **−5 / −1 / +1 / +5** controls; `setPartyReputation` is GM-only in Blacksmith, so players get the readout rather than buttons that would silently do nothing. Clicking the readout posts the current standing to chat.
  - It stays in step with Blacksmith's own bar in both directions, via the `blacksmith.partyReputationChanged` hook they added for this. The payload is deliberately ignored: its `sceneId` is always the *active* scene, so changing reputation for a scene nobody is viewing still reports the active one. The tray only ever shows the active scene's standing, so re-reading is correct where trusting the payload would be correct only by luck. The panel also re-reads on scene change.
- **A Vote button** in the Party toolbar, opening Blacksmith's vote window. Shown to the GM and the party leader.
- **Deploy Party and Clear Party** buttons, using `api.deployParty()` and `api.clearPartyFromCanvas()` (Blacksmith 13.16.1+). Blacksmith keeps the GM guard inside the functions and returns an empty result rather than throwing, so Squire adds no second guard that could drift out of step — it simply does not render the buttons for non-GMs, or against a Blacksmith too old to have them.

### Changed
- **Squire's tool windows share one set of components instead of each inventing its own.** Transfer and Cleanup had grown two separate implementations of the same idea — a section with a heading, and a clickable row with a picture, a name, and something on the right — which had already drifted apart in padding, corner radius, and type size. There is now one `styles/window-tool-shared.css` defining `.squire-tool-section`, `-row`, `-row-select`, `-count`, `-coins`, `-total`, `-flag`, `-note` and `-banner`, and both windows consume it. The measurements match Curator's Loot window, which is the house reference for this shape. It belongs in Blacksmith next to `.blacksmith-list` so every module gets it; that ask is recorded in the TODO.
- **Both tool windows are resizable, and neither can grow to fill the screen.** They opened at `height: auto` with `resizable: false`, so a sheet with forty unlinked items produced a window as tall as the monitor and no way to drag it smaller. They now open at an explicit height, are resizable, and cap at `100vh - 80px`. An explicit height is the point: `auto` plus a `max-height` lets the cap silently refuse the drag. The scroll chain (`window-content` → tool root → tool body, each allowed to shrink) is part of the shared stylesheet, so a window only has to opt in with the `squire-tool-window` class.
- **The interface is no longer set in italics.** Italic was carrying whole paragraphs of explanatory copy in the Cleanup window, which is where it is least legible; it is now reserved for the odd word.
- **Cleanup's `EXACT` / `STARTSWITH` tags are gone.** They were bordered, filled rectangles that read as buttons, and they published the resolver's internal tier names — an implementation detail the GM had to learn in order to read their own sheet. The rows are now split into two labelled runs: the ones whose compendium entry has a different name, which lead and arrive unticked, and the ones matched by exactly the same name, which follow and arrive ticked. What was a tag is now the heading that explains the tick.
- **Cleanup's checkboxes are drawn, not restyled.** The native input is visually hidden and the box is a plain span. Overriding the input in place meant competing with Foundry's own checkbox rules, and Foundry styles `:checked` separately — so ticked and unticked ended up different sizes with different fills. As one span, the two states are the same element at the same size, differing only by a border colour, a faint tint, and the tick. Selection also paints the row, driven by `:has(input:checked)` rather than a JS-applied class — the approach Blacksmith's own entity list uses, and for the same reason: a class can drift out of step with the input, a `:has()` cannot. The tick and the box use `--blacksmith-color-brand-accent`, **not** `--blacksmith-tool-accent`: the latter is a *text* colour that resolves to `#2f241a` under the Light theme, so using it for borders drew a near-black box on every ticked row and turned a 200-row list into a wall of boxes. Blacksmith's own `window-tool.css` flags the same trap. A ticked row now takes a faint wash and keeps its transparent border — ticked is the resting state for most of the list, so it must not shout.
- **Clicking a row no longer leaves a hard outline around it.** The focus ring was on `:focus-within`, which fires on every mouse click, because clicking a `<label>` focuses the input it wraps. It is now `:has(input:focus-visible)` — a checkbox focused by pointer does not match `:focus-visible`, so the ring appears on Tab and not on click.
- **Transfer puts Party and NPCs in separate sections**, the way the Loot window separates Items and Currency, rather than running both under headings inside a single box. They are two entity lists sharing one input name, so radio grouping still makes the choice a single recipient across both.
- **Cleanup shows the money.** The before/after coin strip rendered every denomination on both sides, so denominations that were not changing looked like they were; it now marks only the ones that move. And the window states the **total value**, unchanged before and after — "same money, fewer coins" is a claim, and a claim nobody can check at a glance is worth nothing.
- **Cleanup says there is no undo, and to back up first.** Phase 1 cannot lose anything, but it also cannot be reversed: a consolidated coin split is not recoverable from the total, and a written source is afterwards indistinguishable from one that was always there. Telling someone an operation is safe without telling them it is one-way is the half of the truth that gets them burned, so the banner now says to duplicate or export the actor before applying.
- **Cleanup says what linking is for.** It was the most consequential thing in the window and the least explained. An item dragged onto a sheet is a copy that keeps no record of what it is a copy of, which means it can never be repaired: if the entry behind it is edited, renamed, or deleted, it is stranded with whatever it happened to hold that day. Recording the link is what lets it be refreshed from the compendium later. The window also says plainly that nothing is replaced now — this only writes the link.
- **Cleanup names compendiums the way the sidebar does.** It was printing pack ids: `dnd-players-handbook.feats` is a key, not a name anybody chose, and it is not enough to judge whether a match came from a book you trust. It now reads "D&D Player's Handbook · Feats".
- **"No compendium match" has a denominator and a breakdown.** "30 items could not be found" gives no way to tell whether that is fine or alarming; it now reads *30 of 47* and lists what they are, because seeing that they are class features and species traits is what makes it obviously fine.
- **Warning text adapts to who is reading it.** "…but this creature has none" is right for a GM auditing a monster and wrong for a player looking at their own character; it now says "you have none", or names the character when a GM is looking at someone else's. The badge heading reads *Inventory Problem* on a character and *Statblock Problem* on an NPC, and a player's badge offers "Click to ask the GM" rather than promising a fix its click will not perform.
- **`StatblockUtility`'s single permission gate became three** — may this user *see* problems, may they *repair* them, may they be repaired *unattended*. For an NPC all three collapse to "GM, warnings on"; for a player character they come apart completely, and conflating them is how a GM authoring aid ends up writing to a player's sheet.
- **The party-leader check asks Blacksmith** (`api.isCurrentUserPartyLeader()`) instead of reading its `partyLeader` setting and reimplementing the test. The reimplementation agreed with theirs by coincidence, not construction, and would have diverged the next time that shape changed. Their wrapper takes no arguments deliberately — the internal version has a `moduleId` parameter that returns a silent `false` if a caller passes its own id.
- **"Award" is now "Experience"**, and opens Blacksmith's XP distribution window instead of the dnd5e Award dialog. The old handler reflected over four possible paths to the Award class (`game.dnd5e.applications.Award` and three fallbacks) and guessed the party from controlled tokens; Blacksmith owns XP and decides its own recipients.
- **The Party toolbar no longer wraps.** Every button had `flex: 1`, so three of them split the row three ways and "Select Party" broke onto two lines. It is now one labelled primary action with a right-aligned rail of fixed-width icon buttons: only the primary carries a word, so the row cannot wrap however many tools end up on it, and the rail grows leftward into empty space rather than squeezing the label.
- **The MVP leaderboard shows every party member**, including those with no recorded combats — dimmed, sorted last, with dashes instead of zeroes. It was filtering them out, which made the board answer "who has scored?" when the question it is asked is "how is the party doing?" A character silently missing from the roster reads as a bug.


### Removed
- **Notes moved to Coffee Pub Blacksmith.** Squire is now character and party — the tray, the handle, and the panels that describe the token you have selected. Nothing else.
  - **Run Blacksmith's notes migration before updating.** Note pages are plain journal pages with no document subtype, so unlike the codex move there is no validation cliff: an unmigrated world loses the tray's view of its notes but the pages themselves are untouched and Blacksmith can adopt them at any point.
  - Notes was the last tenant of Squire's journal/pin substrate, so the substrate went with it: `panel-notes.js`, `window-note.js`, `utility-notes-parser.js`, `utility-base-parser.js`, `utility-journal.js`, `manager-pins.js`, `campaign-panels.js`, `window-campaign-browser.js`, two templates, four stylesheets, and `pin-defaults.json`.
  - **Squire no longer uses Blacksmith's Pins API, and no longer watches journals at all.** Five journal hooks and four native ones went, including the note metadata box embedded in the journal page sheet and the `blacksmith.pins.resolveOwnership` responder.
  - Six settings removed: `notesJournal`, `notesPersistentJournal`, `notesGMJournal`, `notesSharedJournalPage`, `notesWindowPosition`, `headingH3NotesConfiguration`.
  - The transfer tool loses its **`note` mode** — "Give Note", and the user-recipient list that only note transfers used. Item transfer and transfer approval are unaffected.
- **Five dead exports.** `escapeHtml` was orphaned by this change; `fillCampaignPlaceholders` and `showBlacksmithWait` had been dead since the codex removal, and `MULTI_SELECT_DELAY` / `SINGLE_SELECT_THRESHOLD` longer than that. Found by sweeping every export for a consumer rather than by reading.



## [13.7.0]

Squire is now character, party and notes. Quests and Codex both moved to
**[Coffee Pub Librarian](https://github.com/Drowbe/coffee-pub-librarian)** in this release.

> **Upgrading a world that used them: install Librarian and run its migration macros FIRST.**
> `macros/migrate-quests-from-squire.js` and `macros/migrate-codex-from-squire.js`, with both
> modules enabled, each defaulting to a dry run. The codex one matters most — Squire no longer
> declares the `coffee-pub-squire.codex` page subtype, so an unmigrated world will fail
> validation on every codex page. Those pages are refused, not damaged: migrating (or
> re-enabling Squire 13.6.1) brings them back.

### Added
- **`testing/preflight.py`** — a static pre-flight run from the module root before loading a world. It checks that every script parses **as an ES module**, that every manifest path exists, that every static and dynamic import resolves *and* that the target actually exports each named binding, and that every stylesheet `@import` and `modules/coffee-pub-squire/...` asset path resolves on disk. It exists because this class of mistake has shipped a broken build twice. Note it checks a `.mjs` copy of each file: `node --check foo.js` parses as CommonJS *script* and accepted a real `SyntaxError` that broke the world at load — checking the `.js` directly is worse than no check, because it reports success.
- **`coffee-pub-librarian` is declared as a recommended module**, so Foundry surfaces it where Quests and Codex used to be.

### Fixed
- **Squire no longer recommends itself.** `coffee-pub-squire` was in its own `relationships.recommends` list — a copy-paste artifact that offered users a module they already had installed.

### Changed
- **`testing/preflight.py` skips `_backups/` and other ignored directories.** It was scanning gitignored scratch copies and reporting their stale asset paths as failures — a false positive is as corrosive to a pre-flight check as a false pass.

### Removed
- **Codex moved to Coffee Pub Librarian**, following Quests. Squire is now character, party and notes.
  - **Run Librarian's `macros/migrate-codex-from-squire.js` with both modules enabled before updating.** This migration is not like the quest one: codex pages are a declared document subtype, so it rewrites `type` on live documents from `coffee-pub-squire.codex` to `coffee-pub-librarian.codex`. It updates in place so page ids — and the `codexUuid` every codex pin references — survive, force-replaces `system` in the same update so entries are not reset to model defaults, and backs both up in a flag so it can be reverted.
  - **`documentTypes` is gone from Squire's manifest.** Any world that has not migrated will find its codex pages failing validation once this ships, one error per page. The pages are refused, not damaged, and re-enabling an older Squire or running the migration restores them.
  - Removed here: `panel-codex.js`, `window-codex.js`, `utility-codex-parser.js`, `utility-resolver.js`, `window-data-export.js`, the codex page model and sheet, five templates, three stylesheets, the codex half of `manager-pins.js` and `manager-notifications.js`, the codex browser-window kind and menubar tool, and the `codexJournal` setting — about 1,000 lines.
  - `initTransientNotifications()` and `recordCreatedPageBaseline()` went with it: both existed only to snapshot codex visibility, and had nothing left to track.
  - `utility-base-parser.js` and `utility-journal.js` **stay** — the Notes panel still uses both. They move, or dissolve, when Notes goes to Blacksmith.

- **Quests moved to Coffee Pub Librarian.** Quests are campaign knowledge, not character sheet, and they belong beside the Codex rather than beside inventory. Librarian now owns the quest log, the single-quest editor, the parser, and the quest/objective pins; Squire's copies are gone. A migration macro shipped with Librarian copies the journal setting, the categories, the per-page and per-user quest flags, and re-stamps every existing quest and objective pin — **run it with both modules enabled before updating Squire**, or the pins stay addressed to a module that no longer claims them.
  - Removed here: `panel-quest.js`, `window-quest.js`, `utility-quest-parser.js`, four templates, three stylesheets, the quest half of `manager-pins.js`, the quest notifier, the quest browser-window kind, the quest settings, and the quest tooltip and task helpers — about 2,300 lines.
  - Settings removed: `questJournal`, `questCategories`, `headingH3QuestConfiguration`, and `pinStrokeMigrationDone` (a one-time quest-pin repair that had nothing left to repair). `autoAddPartyMembers` went too — it was registered but never read by anything.
  - The codex list and the codex pin-placement cursor turned out to be borrowing quest CSS class names, so removing the quest stylesheets would have silently un-styled the Codex. They were given their own; those rules have since travelled to Librarian with the codex itself.


## [13.6.1]


### Changed
- **Health percentages come from Blacksmith too.** Squire divided `(value / max) * 100` in four places that disagreed at the edges — one guarded `max > 0`, one clamped, two did neither and rendered `NaN%` for an actor with no max. All four now use `getHealthPercent` / `getHealthPercentForHP`, so Squire's bars and Blacksmith's windows cannot draw the same actor differently. An actor with unreadable HP now reads as unknown rather than as a corpse: the severity call is passed raw values instead of coercing a missing one to zero, which is what used to make it report `dead`.
- **The tray handle now refreshes when conditions change, whoever changed them.** It used to be told, by three `updateHandle()` calls inside Squire's Status Effects window — so a condition toggled from the token HUD, the character sheet, or another module left the handle stale until something else rebuilt the tray. It now reacts to Foundry's `createActiveEffect` / `deleteActiveEffect` / `updateActiveEffect` for the current actor, which is both more correct and what lets the Status Effects window move to Blacksmith without carrying a Squire dependency.
- **The Status Effects window moved to Blacksmith too.** Conditions are a Foundry concept, not a character-sheet one, and any module holding a token can want the editor. Squire keeps the handle's condition icons and the conditions panel — the display — and opens Blacksmith's window for editing. The `blacksmith-status-effects` id Squire briefly claimed is gone: Blacksmith registers it natively, so the Health window's conditions button is now an ordinary call rather than a slot waiting for a satellite to fill it.
  - It no longer refuses to open without an actor, follows canvas selection when no actor is named, and retargets rather than rebuilding when reopened — so clicking a second condition icon no longer flashes the window closed.


## [13.6.0]

### Changed
- **Quests, Codex, and Notes moved out of the tray into their own windows**: each is launched from the Blacksmith menubar rather than a tray tab. They are campaign content — they describe the world, not the selected token — and the tray is about the token you have selected. The tray now carries Character and Party only.
  - The panels were **re-hosted, not rewritten**. They were always `render(hostElement)` classes that look for their own container inside whatever they are given; the tray was one such host and a window is another. Their stylesheets moved from `.squire-tray[data-position="left"]` to `.squire-panel-host[data-position="left"]`, a class both hosts carry, so one set of rules still serves both — 304 rules, same specificity, no duplicated stylesheet.
  - Reaching a panel no longer means reaching through the tray. A new registry (`campaign-panels.js`) replaced 21 `PanelManager` lookups across 8 files: callers ask for a *kind*, and whichever host is showing it supplies the element and decides what "reveal" means. Clicking a quest, codex, or note pin now **opens** the relevant browser if it isn't already open, instead of doing nothing.
  - **Campaign code now makes no calls into character UI at all.** The one apparent exception, the pinned quest on the tray handle, turned out to be dead: neither `handle-player.hbs` nor `handle-party.hbs` has rendered it since the handle was simplified, so `_getPinnedQuestData`, its cache, a click handler and two handlers bound to a class that no longer exists were all removed — `manager-handle.js` lost 205 lines and four unused imports.
  - Removed with the tabs: the `showTabNotes` / `showTabCodex` / `showTabQuests` settings, the Notes/Codex/Quest entries in Default Tab and view mode, and the three `handle-*.hbs` partials. A client whose saved view mode was one of the removed tabs falls back to Character on load.
- **The tray's first tab is now called "Character"** rather than "Token", and its tooltip matches. The stored value is unchanged, so nothing needs reconfiguring.

### Added
- **Transfer recipients are grouped and named properly**: the recipient list is split into **Party** and **NPCs** sections, sorted alphabetically within each, using each token's own name and artwork. Grouping is a new optional `group` field on Blacksmith's shared entity list, so it is available to every consumer rather than faked here.
- **Macro favourites show their own artwork** in the menubar list instead of a column of identical play triangles, falling back to the triangle when a macro has no image.

### Fixed
- **Quest and codex cards would not expand once a browser window was open**: a panel keeps one `AbortController` and aborts it on every render, so with both the tray and a window hosting the same panel instance, whichever rendered last silently killed the other's event listeners — the markup stayed and the interactivity did not. Only one host renders a given panel now.
- **Deprecation warning on every pin click**: the browser windows called `bringToTop`, which v13 shims to `bringToFront` and logs about. They call the current name where it exists.
- **Party panel health shortcuts threw instead of opening the Health window**: both the "select the party" button and a click on any party member's HP bar called `healthPanel._onPopOut()`, which stopped existing when Health became a standalone window — `_onPopOut is not a function`. Both call sites now use `openWindow()`, and force the token update so the window cannot show a stale selection.
- **Dragging an item off an unlinked token copied it instead of transferring it**: the drop classifier tested `data.uuid.startsWith("Actor.")`, but an item on an unlinked token is `Scene.x.Token.y.Actor.z.Item.i` — it contains `Actor.` without starting with it. Any NPC token's item was therefore classified as a *world item*: created on the target, left on the source, and past every transfer guard on the way. A packed sack arrived with none of its contents and the original stayed put. Both classifiers now match `/Actor\.[^.]+\.Item\./`.
- **The container guard sat too far forward.** It ran at the drop handlers only, so any path reaching the mutation directly skipped it — the same shape as the quantity bug fixed in 13.5.2. It now also runs inside all three `_completeItemTransfer` copies, where it cannot be routed around.
- **Chat cards and toasts showed the prototype name for token actors**: `actor.name` on a synthetic actor is the prototype's, so every NPC reported itself as "Cultist". New `getActorDisplayName()` asks a synthetic actor's own TokenDocument; linked actors keep the sheet name rather than picking arbitrarily among several placed tokens.
- **Transfer chat cards did not match Blacksmith's**: ours used `class="section-header"` where Blacksmith's cards use `class="card-header"`, so the theme applied but the header typography never did. All 27 headers corrected.
- **One transfer produced up to three chat messages**: a "you sent" card, a "you received" card and a GM copy, so every GM read the same event three times. Now a single card whispered to both owners and the GMs, using wording that reads correctly for all of them. `transfer-utils.js` already did this; the panel copies had drifted.
- **Every Cultist on the scene was disabled as "the source"**: the transfer tool compared `actor.id`, and unlinked tokens from one prototype share the base actor's id. Compared on `uuid` now, so only the actual source is greyed out.
- **Objective and quest pins could be placed repeatedly**: the panel re-rendered immediately after placing, but `pins.list()` is served from a cache the create has not landed in, so the icon still read "unpinned" and another click placed a duplicate. Both placement and both unpin paths now reload the pin cache first.
- **Placing a pin for a hidden objective looked like a failure**: it is created hidden, correctly, but nothing appeared on the canvas and the toast said only "Objective pin placed." Both placement paths now say when a pin was created hidden and where to find it.


### Removed
- **The Dice Tray, Macros, and Health windows now live in Blacksmith.** They were hub tools sitting in a character module: none of them is about the selected token in the way the tray is, and two of them booted the entire tray just to read one actor. Blacksmith adopted the settings and macro data before Squire's copies were deleted, so nothing needs reconfiguring.
  - Removed here: six scripts, three templates, five stylesheets, three menubar registrations, three window registrations, and roughly 2,000 lines of panel wiring inside `PanelManager` — including a 109-line block that reattached open windows across actor switches, which existed only because the windows belonged to a tray that rebuilt itself.
  - Ten settings removed. Moved to Blacksmith: `diceTrayShowRecentRolls`, `userMacros`, `userFavoriteMacros`, `showHealthMenubarTool`, `healthAdjustmentAmount`, and the three health thresholds. Dead and simply deleted: `showMacrosPanel`, `showHealthPanel`, `showDiceTrayPanel`. `showHandleHealthBar` stays — it drives the handle, not the window.
  - **`userFavoriteMacros` is client-scoped**, so it lives per browser. A user on a second machine sees an empty favourites list there, as they did before; no migration on either side can change that.

### Changed
- **These windows now follow canvas selection**, with `game.user.character` as the fallback, rather than the tray's current character. The visible difference: opening an actor sheet no longer re-points the Dice Tray. Squire's tray keeps its own behaviour — sheet opens still re-point *it*.
- **Health thresholds now govern more than Squire's bars.** Because the thresholds moved with the window, a customised threshold changes Blacksmith's combat bar rings and canvas blood indicators alongside the health bars. They previously disagreed.
- **Health colours come from Blacksmith.** The handle and party panel now ask `getHealthSeverityForHP()` and map the result to Squire's own `squire-tray-healthbar-*` classes, so the thresholds are configured in one place. Two consequences: a new `hurt` band (damaged but above Injured) maps to healthy so appearance is unchanged, and threshold boundaries are now inclusive — a creature sitting exactly on the bloodied threshold reads as bloodied, where the old comparison put it one band lighter.
- **Squire's health bars open Blacksmith's Health window, showing the token you clicked.** The handle's health bar, a party member's bar, and the party panel's health button each pass their tokens to `openWindow('blacksmith-health', { tokens })` rather than selecting tokens on the canvas to make the point. Clicking a health bar no longer changes what you have selected. The set isn't sticky by design — the next canvas selection takes over, since the window resumes following the user.
- **Renamed `_updateHealthPanelFromSelection` to `_updateTrayFromSelection`.** Re-pointing the tray was always the part that mattered; the health update was the part that left.

## [13.5.3]

### Added
- **`isNew` is declared as a transient flag to Blacksmith**: Squire calls `inventory.registerTransientFlag('coffee-pub-squire.isNew')` on ready, telling Blacksmith's stack-merge predicate that the flag carries no identity. Without it, an item Squire has stamped and an identical one it hasn't compare as different documents, so identical stacks merge or don't depending on timing — and no other module can compensate, since none of them know Squire stamps items at all. Optional-chained, so it is inert until a Blacksmith build with `api.inventory` is installed.

### Fixed
- **Every item creation, not just transfers, stops colliding with dnd5e's encumbrance effect**: 13.5.2 fixed Squire's own six creation call sites by putting the arrival flag in the create payload. The generic `createItem` hook still stamped **every** item created on an owned actor with a follow-up `setFlag`, so any module or system action creating items on a loaded actor could still produce `The _id [dnd5eencumbered0] already exists` — one rejection per document created, not per call. Found by Blacksmith's harness after the transfer-path fix landed.
  - The flag is now injected at `preCreateItem` via `updateSource`, making it part of the original write. One create, one encumbrance recompute, no follow-up write anywhere. Awaiting the first write was never a fix: the recompute is triggered by the write and completes after it resolves.
  - The hook is registered natively rather than through Blacksmith's hook manager. `preCreate` hooks cancel the operation when a handler returns `false`, and routing a cancel-capable hook through a wrapper whose return value Squire does not control risks silently blocking item creation world-wide. This is deliberate and stays that way — see the note in Blacksmith's TODO.
  - Beyond the console error, the follow-up write made stack-merge identity timing-dependent for anything comparing item flags. Injecting at creation removes the cause rather than compensating for it.

### Changed
- **`withArrivalFlag` removed**: the helper 13.5.2 added, and its six call sites, were a second mechanism doing what the `preCreateItem` hook now does for every creation path. One place decides what stamping means.


## [13.5.2]

### Added
- **Players can research without being able to add**: The single "Let Players Add From Compendiums" switch is now a four-rung setting — **Off**, **Look only**, **Ask the GM**, **Add freely** — because "may they add things" and "may they look things up" are different questions. A player who doesn't understand how grappling works, or who wants to read the spell another character just cast, needs the compendium open, not write access to their own sheet. The GM is always on the top rung.
  - **Look only** keeps search and the details button and removes the add button. Drag-to-sheet is disabled at the same time: dropping a result onto a sheet performs the same creation the add button does, so leaving it live would be an unguarded second door into what the setting just closed. The row's `draggable` attribute goes false and the drag handler re-checks permission, so editing the attribute in devtools doesn't reopen it.
  - **Ask the GM** is the new default. Clicking add sends the GM a whispered card naming the player, the character, the item, and its source compendium, with Approve and Deny; approval performs the add and tells the player, denial tells them it was declined, and either way the request card is removed rather than left in the log as a decision already made. Requests carry actor and item **UUIDs** rather than ids, so a request against an unlinked token actor resolves — `game.actors.get()` returns nothing for those. Ownership is re-checked at approval time, since a request can outlive the ownership that justified it if a character is reassigned in between. With no GM online the player is told so instead of the request vanishing.
  - Existing worlds that had the old switch **on** keep that permission — it migrates to Add freely. Worlds that never touched it move from no access to Ask the GM, which is a live behavior change on upgrade rather than new-world-only. The legacy setting is read out of world storage once and its stored document deleted, rather than being kept registered as a vestigial switch.

### Changed
- **Compendium settings have their own section**: "Let Players Use Compendiums" was rendering under **NPC Auto-Favorites**, having been registered between the auto-favorite settings and the next heading. It now sits under a **Compendiums** heading placed beside Transfer Configuration, since both govern how content arrives on a character sheet.
- **Transfers no longer thread `hasQuantity` through the mutation**: the three direct-transfer paths derive the available quantity from the live document instead. The GM socket path's existing check was gated on the client's `hasQuantity` claim, so a caller reporting an item as non-stackable skipped validation entirely; it now checks unconditionally.

### Fixed
- **Handing over a packed container no longer orphans its contents**: dnd5e stores containment on the child as `system.container`, pointing at the parent's id. Copying a backpack to another actor minted a new id there, so the contents stayed behind on the source pointing at an id that no longer existed — the bag arrived empty and the source kept items no panel would render, with nothing reversible once both halves had run. Transfers of a container holding anything are now refused, in front of the quantity dialog rather than after it, with a message naming how many items to unpack first. Empty containers hand over normally: the block is about contents, not about being a container. Enforced at all four entry points plus the GM socket handler.
- **A stale quantity could duplicate items**: only the GM socket path re-checked the requested quantity against the stack at the moment of mutation. The three direct-permission paths took the value the dialog produced, so if the stack had been spent, sold, or partly handed to someone else in between, the transfer created the full requested amount on the target and deleted the source stack. All three now validate against the live document and refuse rather than mutate.
- **Transfers no longer collide with dnd5e's encumbrance effect**: a transfer that pushed the recipient over an encumbrance threshold could throw `The _id [dnd5eencumbered0] already exists within the parent collection`. dnd5e recomputes encumbrance after every item create, update, and delete, and that recompute is a check-then-create against one fixed effect id with no lock. Squire wrote twice in a row — create the item, then set the `isNew` flag on it — and the second recompute read the same still-empty effects collection and tried the same id. Both writes were individually awaited and still collided, because the recompute outlives the write that triggered it. The arrival flag now rides along in the create payload at Squire's six item-creation call sites, so those paths are one write per actor. The badge behaves identically; the durable half just arrives with the document.
- **Compendium results respect pack visibility**: search runs on the requesting client, and a GM-only pack is still present in a player's `game.packs`. Now that players can search, results are filtered against `pack.visible` so a player can't see names out of packs they aren't allowed to open. Compendium results whose pack won't resolve are dropped rather than kept.


## [13.5.1]

### Changed
- **Health tool claims the shared party-health capability**: The Squire Health menubar registration now declares Blacksmith's `party-health` intent, allowing compatible Blacksmith surfaces to discover the handler without coupling to Squire's tool id.
- **Tool windows follow Blacksmith themes automatically**: Dice Tray, Health, and Transfer now use Blacksmith's theme-aware field, raised, sunken, hover, selected, and muted-text properties for neutral content surfaces. Removed redundant Light/Dark/Glass workarounds while retaining deliberate semantic colors for health actions, advantage/disadvantage, warnings, and drag targets.
- **Tray Position hidden pending removal**: The single-option Tray Position setting remains registered for runtime and stored-setting compatibility but is no longer shown in Settings. A follow-up TODO records the required JavaScript, template-data, and position-scoped CSS cleanup before the setting can be removed safely.

### Fixed
- **Players retain the settings heading hierarchy**: Introduction, The Tray, Tray Configuration, Panel Configuration, Handle Configuration, and Menubar Configuration headings are now user-scoped, so player-visible user/client settings no longer appear as an unexplained flat list. Only heading scopes changed; the scopes and behavior of the settings beneath them are unchanged.


## [13.5.0]

### Added
- **Compendium quick-add**: A `+` beside the global search box swaps the stacked panels for a results view; typing searches the compendiums configured in Blacksmith and lists matches grouped by compendium in the GM's configured priority order, each with an add button and a details button. Adding copies the item onto the character at quantity 1 — adjust it afterwards with the inline count badge rather than filling the results list with quantity fields for a value that is almost always 1.
  - Built on Blacksmith's `api.compendiums.search()`, which reuses the pack indexes Blacksmith already caches and invalidates. Squire deliberately does not read pack indexes itself: a second cache would drift out of sync after any compendium edit. All API contact is funnelled through one adapter, so the panel only ever sees a normalized result shape.
  - Group headers render the API's `sourceLabel` and `sourcePackage` as two elements — pack name leading, package name quiet and right-aligned — rather than deriving or concatenating a label. Several packages ship a pack called "Equipment", so the pack name alone is ambiguous; the package name is suppressed when it merely repeats it. Groups are keyed on `source`, never on the label, since two packs can share a name but never an id.
  - `limit` stops the API's scan rather than just capping output, so a broad query can leave lower-priority compendiums unindexed entirely. The panel reports this from the API's own `truncated`/`skippedSources` via `searchDetailed()`, naming how many compendiums went unsearched. Not inferred from a full result page: a scan that fills the cap with the last available candidate is complete, so that test would raise a false "content is missing" on any query landing on a round number.
  - Results can be dragged onto a character sheet, the canvas, or a journal, using Foundry's native `{type, uuid}` payload. `type` is the API's `documentClass`, not the subtype on the row badge — a spell result is class `Item`, so deriving it from the searched type token would produce payloads no sheet accepts, and only for spell rows.
  - No "items vs spells" mode. Item, Spell, and Feature are searched together in a single multi-type call, and grouping by source separates them anyway — a type toggle would be a second organizational scheme competing with the compendium headers. One call rather than one per type is load-bearing: synthetic types have no packs of their own, so a pack mapped to both Item and Spell would return its spells through both passes and list every one twice, and merging separately-grouped result sets would re-interleave the packs the source ordering exists to keep together.
  - The panel-visibility toggle row collapses in quick-add mode rather than sitting greyed out, since it has nothing to act on and vertical space in the tray column is scarce.
  - The section is now titled **Character Sheet** rather than Global Filters, which stopped being accurate once the search box did double duty — and matches how players use it, as the thing they reach for instead of opening the sheet. Mode is chosen by a two-state switch in the title bar's right zone (a person icon for the character's own items, a magnifying glass for compendium search), the same slot the GM Details and Character Summary chevrons occupy, so a right-edge icon consistently means the header has an action. The previous `+` sat inside the search field, where it read as acting on the search box rather than on the section.
  - A **Clear search and keep open on add** checkbox below the search box chooses what happens after adding. On (default): the query empties and the caret returns, so adding several things is type-add-type rather than type-add-select-all-retype. Off: the tray returns to the character sheet and scrolls the new item into view with a brief highlight. Remembered per user, only shown in search mode, and neither branch fires on a failed add — the query is what you need to retry with, and there is no item to go look at.
  - Restricted to the GM by default. A world setting allows players to add to characters they own, off by default since who may pull arbitrary compendium content onto a sheet is a table policy question.
- **Inline quantity editing**: Click the `x12` count badge on any item in the Inventory, Favorites, or Weapons panel and it becomes an editable field — type a value, Enter commits, Escape cancels, clicking away commits. Setting the quantity to zero deletes the item, since "I used the last one" and "I have zero of these" are the same statement about a stack. Requires ownership of the actor. Favorites and Weapons rows gained a count badge to hang this off; Inventory already had one, and its badge is now shown at zero so an emptied stack is still reachable.
  - Deleting is confirmed only when losing the item would hurt: magical, attuned, requiring attunement, better than common rarity, or worth more than a configurable gold threshold (default 50gp, settable to 0 to disable the value check). Ordinary stackables — arrows, rations — delete without a dialog so mid-combat edits stay frictionless. If Blacksmith's dialog API is unavailable, a deletion that *would* have been confirmed is refused rather than performed silently.
  - Deliberately not built on Blacksmith's `api.quantitySplit`: that control is a Give/Keep *split* for transfers, with a floor of 1 and no mutation of its own. It can't express an absolute quantity and can't reach zero. This stays local to Squire as row presentation rather than shared window chrome; if another module needs the same control later, it can be contributed upward the way `quantitySplit` itself was.
- **Handle favorites are capped**: The tray handle is a narrow strip, and past a handful the icons shrink below a comfortable click target. It now holds five by default (configurable up to twelve). Adding another once full is refused with a toast naming the item and asking you to remove one first, rather than silently evicting an existing pick — which one to drop is the user's call. NPC auto-favoriting truncates to the same limit, so a large statblock fills the handle with its first few entries and leaves the rest in the favorites panel. Worlds that exceed the limit are normalized down to the top entries on actor selection.
- **GM toast for player quantity edits**: When a player changes an item's quantity from the tray, the GM gets a Blacksmith toast naming the player, actor, item, and new value — or that the item was removed. No socket is involved; the document hooks already fire on every client and carry the acting user's id, so the GM's client notifies itself. Only deliberate tray edits are reported: the editor tags its own updates, so dnd5e consuming ammunition during a ranged attack stays silent. Repeated edits to the same item replace in place via `stackKey` rather than piling up.
- **NPC statblock checks with one-click repair**: NPCs are routinely imported or hand-built with a bow and no arrows, a crossbow and no bolts, or a slot-casting spell list and no spell slots — each of which only surfaces at the moment someone clicks the thing mid-combat. Affected weapons and spells now carry a GM-only warning badge in the Favorites, Weapons, and Spells panels; clicking it repairs the problem. A new world setting repairs automatically on token selection instead, and another sets the restock quantity. Warnings are never shown to players — these are authoring problems, and "this monster has no arrows" isn't theirs to see.
  - Ammunition detection uses dnd5e's own `system.ammunitionOptions`, so arrows-vs-bolts-vs-needles subtype matching stays correct without Squire maintaining a weapon-to-ammo table, and distinguishes "no ammunition at all" from "ammunition present but depleted". Repairs pull the standard item from `CONFIG.DND5E.ammoIds`.
  - Spell-slot detection reads `CONFIG.DND5E.spellcasting` to decide which casting methods consume slots, so at-will, innate, and ritual casters — most modern statblocks — correctly stay silent, and homebrew methods registered by other modules are handled without a code change. Repairs set the NPC caster level, which is the single field dnd5e derives the whole slot table from; the required level is found by inverting the system's own slot table rather than assuming the 5e progression.
  - Pact-magic NPCs with no slots are reported but marked unrepairable, since one caster-level field can't correctly express pact progression. The badge renders inert rather than pretending to offer a fix.

### Changed
- **Campaign details now come from Blacksmith**: Removed Squire's six campaign settings — campaign name, party name, party size, party makeup, party level, and rulebooks — along with the Campaign Common heading they sat under. Four of the six were registered and shown in the settings UI but never read by any code. The two that were read duplicated fields Blacksmith already owns, so a GM configured the same campaign twice and the two copies could silently disagree. Blacksmith's campaign data is now the only source, read through a single `getCampaignContext()` helper; when it isn't configured there, Squire simply doesn't have the value rather than offering a second place to set it. The party tab keeps its existing "Party" fallback for an unconfigured world.
- **Codex and Quest import templates fill more placeholders**: The template copy button substituted one token, `[ADD-RULEBOOKS-HERE]`, from Squire's own setting. It now fills campaign name, party name, size, level, makeup, class list, and the realm/region/site/area geography from Blacksmith's flattened prompt context — none of which Squire could previously supply. A placeholder whose value isn't configured is left in place rather than blanked, so the template still shows what's missing.
- **Settings grouped under second-level headings**: Fourteen H3 sections previously hung directly off the introduction with a single H2 (Campaign Settings) appearing near the bottom, so most of the list read as flat. Sections are now grouped under four H2s — **The Tray** (tray, panels, handle, menubar), **Run the Game** (auto-favorites, statblock checks, health, transfers), **Campaign** (campaign details, notes, codex, quests), and **Canvas** (token lighting). Token lighting moved out of Campaign, where it had been the trailing section despite governing canvas behavior rather than campaign records. No setting keys changed, so nothing needs reconfiguring.
- **Handle simplified to token state only**: Removed Primary Stats, Secondary Stats, the Dice Tray icon, and the Macros icon from the tray handle, along with their four settings, four partials, event handlers, template context, and CSS. The handle is a narrow strip whose value is showing what *this* token has; the Dice Tray and Macros are global tools that ignore selection, and both are already one click away in the Blacksmith menubar. Conditions, Favorites, and the Health Bar remain.
- **Favorited macros moved to the menubar**: Macro favoriting is unchanged, but favorites are now reached by right-clicking the Macros tool in the Blacksmith menubar — Show Macro Window, then each favorite listed directly. The list is supplied as a function so it rebuilds on each open rather than being frozen at registration. Left-click still opens the Macros window.
- **Removed the Hide Foundry Hotbar setting**: Squire injected its own `#hotbar { display: none }` style from a setting that competed with Blacksmith's hide-UI feature — a dependency that already owns this. Two modules writing the same element meant the result depended on which ran last. Blacksmith is now the only owner. The separate logic that *moves* the hotbar as the tray opens and closes is untouched.

### Fixed
- **Favorites filter toggles threw on every click**: All four read `event.currentTarget` after an `await`, and the browser nulls `currentTarget` once dispatch completes — so each threw `Cannot read properties of null` and left the filter half-applied. The element is now captured before awaiting.
- **Three settings were registered twice**: `codexJournal`, `headingH3NotesConfiguration`, and (introduced this release) `handleFavoritesMax` each had two registrations. A duplicate key keeps its **first** registration's position in the settings list but takes the **last** one's values, which is why the Notes heading rendered in an unrelated part of the list with nothing beneath it while the Notes Journal picker appeared much later with no heading above it.
- **Codex and Quest journal pickers were unreachable**: Both were `config: false` while their section headings were `config: true`, so Codex Configuration and Quest Configuration rendered as empty back-to-back headers with no way to choose a journal from the settings UI. Both pickers are now exposed under their own headings.

### Added
- **Container indicator on stored items**: dnd5e keeps a container's contents in `actor.items` like everything else — membership is only a `system.container` id — so the tray was listing a bag's entire contents flat, indistinguishable from what the character is actually carrying. Items stored in a container now show a box icon in the Inventory, Weapons, and Favorites panels, with a tooltip naming the container; clicking it opens that container's sheet. Dimmer than the action icons by default, since it's primarily informational.
- **Show GM Details Panel setting**: The GM panel had no visibility toggle — it appeared for every GM unconditionally. It now sits with the other panel toggles in Panel Configuration. Still GM-only regardless of the setting.

### Fixed
- **Panel filters no longer overwrite each other**: Every panel's `_updateVisibility` queried `.panel-item` across the whole tray and set `display` on any row whose id it recognised. Favorited items render in both the Favorites panel and their source panel under the same `data-item-id`, so the Favorites type filters and the Spells prepared / Weapons and Inventory equipped filters were writing over each other's results — whichever panel rendered last won. The visible symptom was a filter appearing to apply to only some categories, inconsistently. All five panels now scope to their own container, as `_updateHeartIcons` already did for the same reason, and their category-header and empty-message updates are scoped with them.
- **Prepared filter hid castable spells**: The Spells panel's prepared filter tested `system.prepared` directly, which is 0 for innate and pact spells even though they are always castable, so "show only prepared" hid them. It now uses the shared `isSpellPrepared` helper, matching the handle and the favorites panel.
- **The NEW badge now appears in every panel**: The `isNew` flag has always been written for every item added to an owned actor, but only the Inventory panel rendered it — so a newly added weapon, spell, or feature was marked as new with nothing to show for it. Weapons, Spells (all four row layouts), Features, and Favorites now render the badge too. Inventory tested the session map and the persisted flag as two separate conditions and could draw two badges at once; both sources are now folded into one `isNew` value in the view model, so it draws once.
- **Handle favorites now read in the same order as the Favorites panel**: The handle's 180° rotation was being cancelled by sorting the favorites list backwards in JavaScript. That rendered correctly but left the underlying array reversed, so ordering logic downstream operated on it upside down — capping the handle to its "top" entries would have kept the lowest-priority ones. The rotation is now cancelled in CSS with `flex-direction: row-reverse`, matching the fix pinned quests already used, and the sort is a plain ascending one.
- **Auto-favorites no longer undo themselves**: Auto-favoriting is now incremental instead of all-or-nothing. Each NPC records which items it has already considered in an `autoFavoriteSeen` flag, so re-selecting a token no longer repopulates a list the user cleared, and an item added to an NPC after the first pass is now picked up instead of being ignored because favorites already existed. Manual removals stick. Actors favorited under the old rule adopt their current sheet as already-considered on first sync, so existing curation is preserved.
- **Equipping an NPC weapon could un-favorite it**: The `updateItem` auto-favorite path called `manageFavorite`, which toggles, and tested the item's current state rather than the change payload. Any unrelated edit to an already-equipped weapon (a description tweak) therefore silently removed it from favorites, and a second edit added it back. It now fires only on the actual equip/prepare transition and only ever adds. The same path's prepared check compared against `true`, which never matched dnd5e 5.x's numeric `prepared`, so preparing an NPC spell never favorited it at all.
- **At-will, innate, and pact spells showed as unavailable**: The handle greyed out any spell whose `system.prepared` was falsy. Those three casting methods sit at `prepared: 0` and are castable regardless — and are exactly what NPC auto-favorites selects — so most of a monster caster's handle rendered dimmed. Availability is now computed in the view model via a shared `isSpellPrepared` helper, which the favorites panel's prepared indicator also uses.
- **Prepared toggles wrote a boolean into a numeric field**: The sun icons in the Favorites and Spells panels set `system.prepared` to `true`/`false`; dnd5e 5.x models it as 0 (unprepared) / 1 (prepared) / 2 (always prepared). Both now read and write numbers.
- **Racing auto-favorite calls**: `FavoritesPanel`'s constructor fired auto-favoriting without awaiting it, racing the awaited calls in `PanelManager` and the `createItem` hook for the same actor flag. The constructor call is removed; the two awaited entry points remain.
- **Orphaned handle favorites**: `addHandleFavorite` no longer creates a handle entry for an item that isn't a panel favorite. The handle sorts by panel order and the panel is the only place to manage favorites, so such an entry was unremovable from the UI; the item is promoted to a panel favorite instead.

### Changed
- **Fewer generic actions auto-favorited**: The built-in actions an actions-compendium drops onto NPC sheets are rules reminders, not statblock content. `Jump`, `Mount`, `Dismount`, `Swim`, `Long Jump`, `High Jump`, `Break an Object`, `End Concentration`, `Travel Pace`, and others were missing from the ignore list and were being favorited as though they were creature features. They are now recognized, and the set kept anyway has been narrowed from seven to the two that actually come up mid-turn — Ready and Disengage. Dash, Grapple, and Shove no longer take a favorite slot.
- **Generic-action list extended, and its setting now extends rather than replaces**: Stabilize and Suffocation were still being auto-favorited — Stabilize was missing from the ignore list outright, and the list carried "Suffocating" while the compendium in use spells it "Suffocation". Matching is exact, so any unlisted spelling silently becomes a favorite. Added those plus Take Cover, Don/Doff Armor, Short/Long Rest, Disarm, Use a Magic Item, Climb Onto a Bigger Creature, Shove Aside, and several variant spellings. The **Also Ignore These Actions** setting now ADDS to the built-in list instead of replacing it, so covering a future miss costs one word rather than restating sixty-six names.
- **Auto-favorites are configurable**: Added a world-scoped **NPC Auto-Favorites** settings section — an on/off toggle plus editable comma-separated name lists. The ignore list extends the built-in set; the keep list replaces it, since the useful edit there is narrowing rather than extending. The keep default is exactly Ready and Disengage.
- **Removed dead handle-favorites pipeline**: `HandleManager` built a second, differently-shaped `handleFavorites` array into its template context that no template ever read; the handle partial calls the `getHandleFavorites` Handlebars helper directly. Removed it along with a redundant dynamic import of `FavoritesPanel` that shadowed the module's static one.

## [13.4.0]

### Fixed
- **Instance-safe Application V2 actions**: Codex, Note, and Quest editors now bind Save, Cancel, Delete, and Save & Place actions to the window that rendered them instead of resolving Blacksmith's class-static `_ref`. Opening multiple editors can no longer redirect an action to the most recently rendered window, discard edits from an older window, or leave its controls inactive after another closes. Status Effects now uses the same per-instance action binding while retaining its intentional singleton opener through an explicit Squire-owned reference.
- **Macros Tool drag stability**: Dragging a Macro from Foundry's directory into the ApplicationV2 Macros Tool no longer decorates or changes the positioning mode of any Application frame, which could make the sidebar or surrounding UI flash and jump. Non-layout-changing feedback is scoped to Squire's body content, Foundry's native drag-data reader now resolves directory payloads before a defensive MIME fallback, internal macro drags stop at their slots, and successful drops, reorders, favorites, and removals perform one render instead of two consecutive full window renders.
- **Window V2 startup ordering**: Squire's window-registration `ready` handler now waits for Blacksmith independently before importing any Window V2 subclass. Foundry runs async hook callbacks concurrently, so the separate Squire callback that already waited for Blacksmith did not protect window registration; Notes could consequently evaluate before `BlacksmithWindowBaseV2` was published and fail for the remainder of the client session.

### Changed
- **Toast-first transfer feedback**: Giving a private note now confirms through Blacksmith's themed toast API with the recipient portrait instead of Foundry's core notification queue. Transfer accepted/declined status confirmations use the same toast convention; validation failures and actionable warnings remain Foundry warnings/errors.
- **Unified Blacksmith Transfer Tool**: Replaced the separate Character/User pickers and transfer quantity/approval dialogs with one ephemeral, multi-instance `BlacksmithToolWindowBaseV2` used by Inventory, Weapons, private Notes, Party drops, direct tray drops, and incoming approvals. The Tool combines details, optional `api.quantitySplit`, selectable `api.entityList` or a fixed recipient, and action buttons in one Light/Dark/Glass-compatible flow. Every instance has a unique id, does not persist position, guards duplicate submission, remains open on failure, and clears its host lock on every close path. Removed the obsolete picker classes/templates/styles, transfer dialog template/CSS, and Squire's local quantity-control contribution now that Blacksmith owns and has verified it.
- **Blacksmith minimum version**: Squire now requires Blacksmith 13.12.2, the first supported contract floor for the verified Dialog, Entity List, Quantity Split, Tool-window, and per-instance action APIs consumed by 13.3.19.
- **Quest kind and status normalization**: Quest categories are now the two supported kinds—Main Quest and Side Quest. Main quests use the flag icon and Side Quests use the map-signs icon in both the tray and Blacksmith quest pins, while `main`/`side` taxonomy tags remain intact. Quest statuses are Available, Active, Succeeded, or Failed; the tray groups the two terminal statuses beneath its Complete filter, and the status context menu lists Active, Available, Succeeded, then Failed. Legacy `Not Started`, `In Progress`, `Complete`, and obsolete completion-category data are normalized on read. A repeat-safe GM migration API and pasteable `macros/migrate-quest-journal.js` macro rewrite the configured journal and remove obsolete category/outcome flags.
- **Character and User picker Application V2 migrations**: Migrated the final two custom legacy `Application` windows to Blacksmith's `BlacksmithWindowBaseV2`, with a direct base-module fallback so their eagerly imported panels can load safely before Blacksmith publishes its ready-time API. Inventory and weapon transfers retain quantity selection and actor callbacks, including synthetic-token Actor resolution; cancelling either picker now always clears its transfer lock, including after choosing a stack quantity. Giving a private note retains its player-recipient callback. Blacksmith now supplies the shared frame, title bar, minimize/close behavior, viewport handling, and per-user position persistence. Removed the V1 render wrappers, jQuery compatibility, manual close/minimize/listener handling, custom viewport and position persistence, obsolete picker position settings and template constants, and the old frame-level CSS overrides. Picker CSS is now limited to the compact portrait grids and their interactive states.
- **Legacy Dialog migration**: Removed all 22 remaining V1 Dialog call sites in favor of Blacksmith's `api.dialog` dismissal contract. Destructive confirmations now use explicit critical actions; Notes and Quest scene-scope choices use `choose`; clipboard fallback uses DOM content so copied text cannot be parsed as markup; journal and journal-page selection share one DialogV2-backed utility; current Codex/Quest imports and transfer quantity/approval flows retain their behavior through `wait`. Codex and Quest exports now share a multi-instance-safe `DataExportWindow` on `BlacksmithWindowBaseV2`, with JSON preview, copy, download, summary, and Quest scene-pin information. Removed the unreachable duplicate Quest import/export listener implementation. The future Blacksmith importer and unified Transfer Tool remain separately tracked until their public APIs and shared components exist.
- **GM integration test harness**: Added a pasteable, persistent tabbed Script Macro under `testing/test-harness-macro.js`. It exercises real Squire windows, Blacksmith confirm/choose/prompt/wait dismissal contracts, journal pickers, transfer quantity and recipient previews, Quest normalization/data audits, the shared export window, current API capabilities, and a browser-side source scan for legacy Dialog calls. State-changing transfer and Quest migration scenarios are clearly marked LIVE and require a second destructive confirmation.
- **Blacksmith integration verification and quantity contribution**: Extended the GM harness with the two upstream acceptance checks needed by the final Transfer Tool: a real `api.entityList` hosted in a Tool window and cycled through Light, Dark, and Glass, plus two simultaneous Tool instances whose `ACTION_HANDLERS` clicks are programmatically asserted to reach the correct instance. Added an exact, accessible Give/Keep quantity-control contribution under `contributions/blacksmith/`, including Handlebars markup, Tool-theme CSS, an attachable per-instance controller, lifecycle contract, and verification matrix.
- **Public window-base resolution**: Character picker, User picker, Note editor, and shared Export window now resolve `BlacksmithWindowBaseV2` only from Blacksmith's public runtime API. Removed direct imports of Blacksmith's internal `scripts/window-base.js` path so a future internal file move cannot silently break Squire.

## [13.3.18]

### Fixed
- **Quest category selector safety**: Restoring collapsed quest categories no longer inserts category text into a CSS selector. Status matching now uses one DOM-safe helper, preventing whitespace, quotes, or formatted names such as Side Quests from causing `querySelector` syntax errors.

### Changed
- **Notes panel theme cleanup**: Removed the Notes-only Light card theme, its title-bar toggle, per-user `notesCardTheme` flag reads and writes, conditional template classes, and Light-theme CSS. Notes now consistently use the tray's native dark presentation without carrying a separate theme system.
- **Dice Tray Blacksmith tool-window migration**: Migrated the standalone Dice Tray from legacy `Application` V1 to Blacksmith's compact `BlacksmithToolWindowBaseV2` using its new Micro title bar. The tray keeps its existing formula builder, advantage/disadvantage rolls, modifiers, and recent-roll controls while gaining the shared parchment shell, thin native drag rail, hover/focus ellipsis menu, native focus and minimize/close behavior, viewport constraints, and automatic per-user position persistence. Its fixed compact layout shows roughly three recent rolls, keeps the formula and dice controls stationary, and scrolls only the history list when additional rolls exceed the available space. Dice Tray now follows Blacksmith's persisted Light, Dark, and Glass Tool themes through the shared Tool variables and theme-state classes, with readable theme-aware fields, controls, history, scrollbar, and green/red roll accents. A native Tool title-bar action hides or restores Recent Rolls and contracts the window when hidden; roll history now lives in panel state so theme/action rerenders do not erase it. Registered it with the Blacksmith Window API for menubar, macro, and cross-module opening; removed the legacy tray wrappers and their 200px content cap along with the V1 listener/frame/position workarounds, redundant dark frame/body and tray-era styling, adaptive height experiments, and obsolete `diceTrayWindowPosition` setting.
- **Macros Blacksmith tool-window migration**: Migrated the standalone Macros window from legacy `Application` V1 to `BlacksmithToolWindowBaseV2` with the Micro title bar and Window API registration. Macro execution, favorites, internal reordering, external macro drops, slot removal, actor updates, and singleton reopening are preserved; the Macros Folder action is exposed through Blacksmith's tool-titlebar controls. Blacksmith now owns native dragging, focus, minimize/close behavior, title-bar mode switching, and per-user position persistence. The macro grid uses compact body padding and true border-box 40px slots so resizing aligns cleanly with complete icon columns without premature wrapping or excess gutters; its normal opening height fits one row in Micro mode without a scrollbar and its maximum width is 2400px. Consumer minimum-height constraints were removed from Macros and Dice Tray so Blacksmith can collapse their Application frames completely when minimized. Removed the V1 listener workaround, custom minimize/close and position code, obsolete `macrosWindowPosition` setting, legacy tray/popout wrappers and template branches, dark frame overrides, and duplicated drop-target CSS.
- **Health Blacksmith tool-window migration**: Migrated the standalone Health window from legacy `Application` V1 to `BlacksmithToolWindowBaseV2` with the Micro title bar, a dedicated body template, and Window API registration. Single- and multi-token HP changes, full healing, death toggling, live Actor updates, selection switching, actor display names, and singleton reopening are preserved. The window remains registered against every displayed Actor so any selected Actor's HP update refreshes the same tool, while Blacksmith now owns dragging, focus, minimize/close behavior, viewport constraints, and per-user position persistence. Party, handle, and Health-tool bars now resolve the same configured thresholds through one helper and consume the same global semantic color classes; the healthy color is unified at `rgba(42, 100, 48, 1.0)`, and duplicate handle colors and animation were removed. Health rows combine a compact portrait with a single readable name/current/maximum bar on a darker, tighter track and sit on tightly padded card backgrounds that carry the hover and selected states; each individual row also exposes the handle's Conditions control, including a centered red ActiveEffect count badge when more than one is present, and opens Status Effects for that row's Actor. Aggregate rows use Blacksmith's helmet and dragon encounter icons and show the bare canvas Party or Monster CR value from `getCombatAssessment`, falling back to group counts when that API is unavailable. Multi-selection prepends aggregate Party and/or NPC bars as applicable. With no token selection, the tool remains useful by showing live Party and NPC scene summaries (including empty groups), registering against their Actors for updates, and treating all scene tokens with HP as its default operation set. Clicking an individual or aggregate row exclusively highlights and targets it for every HP toolbar action, clicking it again clears the target, and changing the displayed selection clears any target that no longer exists. The GM toolbar adds scene-wide Party and NPC selection, fixed ±10 adjustments, and a per-client remembered adjustment amount whose text auto-selects on entry. Removed the V1 listener workaround, custom minimize/close and position code, obsolete `healthWindowPosition` setting, legacy tray/popout wrappers and template branches, dark frame overrides, and the unused tray-era Health template and stylesheet.
- **Health Tool themes and menubar access**: Health now follows Blacksmith's persisted Light, Dark, and Glass Tool themes with readable theme-aware rows, controls, inputs, state colors, and translucent Glass surfaces. A new per-user **Show Health Tool in Menubar** setting adds a heart-pulse launcher immediately after Dice Tray and refreshes the menubar live when changed.
- **One useful Character Summary instead of three disconnected panels**: Replaced the separate Experience, Abilities, and Attributes panels—and their three visibility settings, three collapse settings, templates, scripts, and styles—with one default-enabled **Show Character Summary Panel** setting and one remembered collapse state. Its outer title uses the same top-level `tray-title-small` treatment as GM Details and Global Filters, while its contents reuse the tray's established Weapons/Inventory presentation classes: labeled category dividers, left-aligned dark list rows, compact typography, context badges, and hover treatment. A labeled, 24px Health-style XP progress bar leads the pane with current/maximum values overlaid on its fill and extra separation below. Full-width Core, Abilities, and Skills sections are stacked beneath it, while each section arranges its compact data rows in two columns. Core includes Level/CR, Initiative, Speed, Armor, Proficiency, and Passive Perception for an even six-row grid. Abilities uses dnd5e labels with modifiers and score badges; Skills adds dnd5e labels, modifiers, proficiency badges, and the same leading 24px hover-d20 click target. Ability targets roll checks on click and saves on right-click; skill targets roll their skill check. Its body scrolls only when content exceeds the cap, preventing character data from pushing the high-use spell and item panels down the tray. Actor switching and relevant stat, ability, movement, armor, initiative, XP, and skill updates refresh the unified panel directly.

## [13.3.17]

### Added
- **Status Effects window – Blacksmith Application V2 migration and effect management**: Replaced the inline legacy Add Effect dialog with a registered Blacksmith Window API window. The window enumerates only core-toggleable statuses from `CONFIG.statusEffects` and uses `Actor#toggleStatusEffect`, ensuring dnd5e creates and removes canonical condition effects instead of Squire manufacturing lookalikes. Changes are gated by actor ownership, active state comes from `actor.statuses`, Exhaustion displays its current level, duplicate operations are guarded, and Remove All clears official statuses through the core API.
- **Other Effects management**: Added a removal-only section for the actor's remaining ActiveEffects, including temporary, custom, disabled, and suppressed effects without duplicating canonical conditions. Effects are removed by stable document ID, and the handle's existing right-click removal was updated to use the same ID-safe lookup and ownership rules.
- **Real effect descriptions in a master/detail layout**: Official conditions and Other Effects now show their real, enriched descriptions—including dnd5e `@Embed` rules content—in a persistent, independently scrolling right-hand pane. Handle effect clicks open the window directly to the relevant description. The two-column layout keeps condition/effect controls visible, uses a narrower detail pane, highlights the current selection, clamps long condition names, and aligns the applied and information indicators.

### Removed
- **Legacy status-effect UI and description code**: Removed the V1 Add Effect and condition-description dialogs, hand-built official ActiveEffects, pseudo-condition toggles, manual compendium/journal parsing, generated dialog markup and inline CSS, and the obsolete `window-descriptions.css` stylesheet.

## [13.3.16]

### Fixed
- **Dragging a tray item over the tray no longer offers (or performs) a self-transfer**: the drag-out feature made every tray row draggable, but the tray is also the item-transfer drop zone — so starting a drag immediately lit the tray up as a drop target, and dropping there ran the transfer flow with the same actor as both source and target, duplicating the item (drag a shortsword two inches, get two shortswords). A `_trayItemDragActive` flag set on tray `dragstart` (cleared on `dragend`) now makes the transfer zone ignore the whole gesture: no highlight, no hover sound, and no `preventDefault` on dragover, so the browser itself refuses the drop. Belt-and-braces, the drop handler also early-returns whenever source and target resolve to the same actor — which additionally covers dragging an item from this actor's own character sheet onto the tray, a second route to the same duplicate.
- **NPC auto-favorites actually pick up spells and monster features again**: `initializeNpcFavorites()` was still filtering on dnd5e 2.x-era data paths, and on dnd5e 5.x two of its three rules matched nothing. Spells checked `system.prepared === true`, but `prepared` is now a *number* (0 unprepared / 1 prepared / 2 always) — a number is never strictly equal to `true`, so zero spells ever qualified, even though dnd5e defaults every NPC spell to `prepared: 1`. Monster features checked `system.featureType` and `system.activation` — fields that no longer exist (`system.type.value === "monster"` and per-activity activation replaced them), so no features qualified either; that's the worst miss, because 2024-style statblocks express monster *attacks* as feat items with attack activities rather than weapon items. Only the equipped-weapon rule still worked, which is exactly why auto-favorites looked mostly empty. The rules are now: weapons that are equipped *or* carry an attack activity; spells with `prepared > 0` or an at-will/innate/pact casting method; and feats with at least one activation-typed activity — actions, bonus actions, and reactions in, passive traits out. The feat rule is deliberately not gated on `system.type.value === "monster"`: dnd5e only stamps that on feats created directly on an NPC, so hand-built companions and drag-copied abilities never carry it, and on an NPC anything usable is statblock content anyway. Universal actions (Dash, Dodge, Help, Hide, Search, Check Cover, …) are the exception — when an actions compendium drops the full set onto every NPC they all carry usable activities and would flood favorites with rules reminders, so they're matched by name against a closed list and only a curated few auto-favorite: Dash, Disengage, Grapple, Shove, and Ready (Action/Spell). Real statblock features are never name-filtered. Both lists are constants at the top of `panel-favorites.js`. The curated generic actions sort to the bottom of the favorites list — weapons, spells, and statblock features are what the creature *is*; the generic actions are rules reminders — and they are excluded from handle favorites entirely, since handle slots are scarce and Dash/Disengage belong to every creature rather than this one's kit.
- **Action badges (A/B/R/S) show again — activities were being read as a plain object**: dnd5e 4+ initializes `system.activities` as an `ActivityCollection`, a Map subclass, and `Object.values()` on a Map returns an empty array — so every `_getActionType()` silently saw "no activities". The failure was invisible because the spells panel *defaults* to "A" when the lookup fails (which is why spells looked fine) while weapons defaulted the same way and inventory/features returned null (no badge at all). All seven activity-reading sites now go through one `getActivityList()` helper in helpers.js that normalizes the collection to an array. This also revives two handle-favorite tooltip helpers that were doubly stale: `getWeaponType()` checked the pre-4.0 `rwak`/`mwak` activity types (now `attack.type.value` on an attack activity), and `getDamageInfo()` read damage parts as `[formula, type]` tuples (now DamageData objects with a `formula` getter and a `types` set) — the melee/ranged label and damage line in handle tooltips had quietly stopped rendering with them.
- **Favorite hearts (and the other row icons) click reliably again**: making the tray rows draggable in 13.3.14 quietly broke clicking the icons inside them. With `draggable="true"` on the row, Chromium commits the gesture to a drag after only a few pixels of mouse travel — and once a drag starts, the `click` event is never dispatched. A quick click on a small icon almost always includes that much travel, so the heart (and shield, lightbulb, share, feather) read as dead. A delegated `mousedown` on the tray root now turns the row's draggability off whenever a press begins inside `.tray-buttons`, so the action icons can never start a row drag; every fresh mousedown recomputes the flag and re-renders restore the template's `draggable="true"`, so dragging by the item image or name is unaffected.
- **The heart you click now repaints — the update was landing on the wrong heart**: a pre-existing bug the dead clicks had been masking. `_updateHeartIcons()` in the inventory, weapons, spells, and features panels searched the *entire tray* with `querySelector`, which returns the first match in DOM order — and the favorites panel sits above all four in the tray. Since `manageFavorite()` re-renders the favorites list *before* updating the hearts, the just-added favorites row stole the match: the class toggle landed on the favorites panel's always-solid heart while the icon actually clicked stayed stale until the next full render (the flag itself was always saved correctly, which is why a refresh showed the right state). Each panel now scopes the lookup to its own `[data-panel]` container. The same first-match hazard existed in `_updateLightIcons()` for inventory and weapons — a favorited torch renders a lightbulb in the favorites list too — and is scoped the same way.

## [13.3.15]

### Added
- **Quest menubar notifications are clickable**: Blacksmith 13.9.3 lets menubar notifications carry an `onClick`, and every quest notification now uses it. Clicking the persistent pinned-quest or active-objective notification opens the quest panel and scrolls to that quest — highlighting the specific objective for the objective tracker; the transient "objective completed" / "quest completed" toasts jump to their quest too, and quest-completed pulses for attention. The navigation is the same flow the canvas pin double-click has always used, now extracted into `focusQuestInPanel()` in `manager-pins.js` so both callers share one implementation (filter fallback, expand, scroll, highlight) instead of growing a second copy. The persistent notifications' handlers are set once at creation and deliberately **not** passed to `updateNotification` — instead they resolve the pinned quest / active objective from user flags at click time, so the text-only updates that swap which quest is tracked can never leave the handler pointing at the old one. Clicking removes the notification (Blacksmith behavior), and dismissal via timeout or the × now fires `onDismiss` — both paths null the stored static notification ID, which fixes a small pre-existing wart: closing the tracker with the × left a stale ID that the next update call had to trip over (a warning-and-recreate path) before recovering. Requires Blacksmith 13.9.3; on older builds the extra options argument is simply ignored and everything behaves as before.
- **Transient notifications for party-visible events** (new `manager-notifications.js`): short-lived menubar toasts now announce the moments the party cares about — a quest becoming active, available, completed (pulses), or failed; an objective completed, failed, reopened, or newly revealed (all linked: click jumps to the quest, highlighting the objective); a codex entry unlocked, i.e. its ownership raised to Observer (linked to the entry; a burst of unlocks from auto-discover collapses into one "*N* codex entries unlocked" toast instead of a barrage); an active effect landing on an actor you own (no link — there's nothing to open); and a party-visible note being edited (linked via the notes panel's existing `showNote`). The initiating user is always skipped — the GM who clicked the checkbox already got the local notification the panel has always shown; these toasts are for everyone *else*, riding the document hooks that broadcast the change to every client. Status changes need a before-state that update hooks don't carry, so quest statuses/objective states and codex visibility are snapshotted once at ready and diffed per update; pages first seen later enter the baseline silently. Player-facing guards: no toasts for quests flagged invisible, hidden objectives, private notes, or objectives *becoming* hidden (GM housekeeping). The codex pin double-click navigation moved to `focusCodexInPanel()` in manager-pins.js so pins and notifications share it, same as `focusQuestInPanel()`.
- **GM pins and active objectives now reach the players**: pinning a quest or setting an active objective as the GM changed nothing on any player's screen, which defeats the point of a party-wide quest tracker. Both are stored as per-user flags, so the GM's write only ever landed on the GM's own User document — no player tray, handle, or menubar notification could see it, and no hook existed to tell them anyway. Two halves fix it: the GM's pin/active/clear actions now mirror the flag onto every player's User document (`_mirrorTrackerFlagToPlayers` — GMs can write User documents; players' own pin actions stay local), and a new `updateUser` hook on each player's client reacts when *their* document is changed by *someone else* — the same asked-the-world pattern as the ownership hook, including the operator-prefix diff-key handling. The hook lifts the ×-dismissal suppression for whichever tracker actually changed (a GM broadcast is as deliberate as a local repin), explicitly clears an emptied tracker (the notify paths only create or update), re-renders the quest panel if it has rendered — or drives the notifications directly if the tab is still lazy, via the newly extracted `_checkAndNotifyActiveObjective()` — and refreshes the handle. Bonus: the GM hiding a quest already cleared player pin flags (`_unpinHiddenQuestFromPlayers`), but players never found out until reload; the same hook now picks that up too.
- **Dismissing a quest tracker notification now sticks**: previously the persistent pinned-quest and active-objective notifications came back on the next panel refresh no matter how the user got rid of them — any objective change re-ran the render-path notify and recreated what the user had just closed. The × is now remembered for the session (a static `…Dismissed` flag set in `onDismiss`, checked before recreating), and only a deliberate act lifts it: repinning a quest clears the pinned-quest suppression, setting an active objective clears the objective suppression. Clicking the notification body is *not* treated as dismissal — that's navigation, and the tracker returning on the next update is the point of a persistent tracker. A reload clears both flags, so the notifications reappear next session as before.

### Added
- **Drag items out of the character tray**: inventory, weapons, spells, features, and favorites are now draggable — to chat, a journal page, a Squire note, the hotbar, another actor's sheet, or any of Squire's own drop zones (codex links, quest participants and treasure, favorites). Nothing in Foundry drags unless it is explicitly wired to, and the tray never was: no `draggable` attribute, no `dragstart` handler. The payload is `item.toDragData()` — the canonical `{type, uuid, data}` shape every Foundry drop target already understands, rather than a hand-rolled object that would rot the moment core changed. The row carries `draggable="true"` in the template so it survives a re-render for free, and a single delegated `dragstart` on the stable tray root supplies the payload — bound once rather than per item per render, which is the pattern that keeps leaving handlers attached to markup that no longer exists.

- **Show a pinned codex entry on the canvas**: a codex entry pinned to the scene you're viewing now shows a crosshairs button that pans and pings its pin — the same control the Notes list gained. Available to players, not just GMs: the panel only shows an entry to someone who can observe it, and the pin inherits that ownership, so if they can see the card they can see the pin. `panTo` now lives in `manager-pins.js` (`panToPin()`) and both panels call it, rather than each reaching into the pins API themselves — that file is meant to be the single gateway, and this was about to become the third hand-rolled copy. `panToPin()` verifies the pin is on the scene you're actually viewing instead of trusting the caller, and says which scene it's on if not.

### Changed
- **Notes rows: a `...` menu instead of five buttons**: Give, Edit, and Delete move into a per-note `...` menu (the same Blacksmith context menu the codex entries and titlebars use), leaving the row as `[Show on Canvas] [Pin/Unpin] [...]`. Pin/Unpin is a single toggle again, exactly as before. "Give Note To..." only appears for a private note you author (or any private note, if you're the GM) — the same rule the old inline button used, now computed once in the note data instead of nested in the template, so the control and the menu can't disagree.

### Fixed
- **Handle condition click shows its icon and description again**: clicking a status icon in the tray handle produced a dialog with a broken image and "No description available." Two independent breaks, one dialog. The image read `event.currentTarget.src` — correct when each icon had its own listener, but the v13 refactor moved the handler to a delegated listener on the handle container, where `currentTarget` *is* the container div and `.src` is undefined; the src now comes from the clicked `<img>` itself. The description matched conditions on `condition.label`, a field dnd5e 4+ renamed to `name` (pre-localized at i18nInit), so the lookup matched nothing and the rules-journal reference was never followed; the match now checks `name` with a `label` fallback for older systems. The same rename had also silenced a dormant fallback: the handle icon map read `conditionTypes[...]?.icon`, which dnd5e renamed to `img`. The description is also readable now: it prefers the rule page's short `system.tooltip` over the full article (for pseudo-conditions like Diseased the referenced article is DM lore about plagues as plot devices, not a stat blurb — that's what dnd5e links to, so the tooltip is the sane cut), runs the text through `enrichHTML` so `&Reference[...]` and `@UUID[...]` render as proper reference chips and content links instead of raw enricher syntax, and drops the newline-split `<p>` re-wrapping that was mangling what is already paragraph HTML.
- **Codex and notes pin state no longer describes the scene you just left**: the "Show on Canvas" button, the pin icon's active/dim state, and the "pinned on *scene*" tooltip are all computed when the panel refreshes — and nothing refreshed those panels on a scene change. `canvasReady` only re-rendered the character panel, and the tray rebuild it calls first returns early whenever the current actor has a token on the new scene (the common case), so it couldn't be relied on. The stale control was live: clicking "Show on Canvas" for a pin left behind on the previous scene panned the *current* canvas to coordinates that meant nothing there and pinged empty ground. Both panels now refresh on `canvasReady` (only if they've actually rendered, so the lazy tabs stay lazy), and `panToPin()` re-checks the scene at click time rather than trusting the button — belt and braces, since any stale render would otherwise reintroduce it.
- **`PanelManager.instance.element` was permanently null, silently killing ~10 render paths**: every panel class assigns `this.element` in its own `render()`; `PanelManager` declared the same field to match that convention and then never assigned it — `createTray()`/`updateTray()` only ever wrote the **static** `PanelManager.element`. So `instance.element` sat at its constructor `null` forever while ten call sites across `squire.js`, `panel-party.js` and `manager-panel.js` read it to decide whether to render, or passed it straight into `render()`. All failed silently, with no error, because passing `null` to a render is a no-op and `&& instance.element` is just false. Casualties: **`updateTray()` could never run at all** (it guarded on `this.element`, then used `PanelManager.element` to do the work — mixing the two in one method); the global `updateActor` hook's AC/movement branch was gated behind `&& instance.element`; and the item-transfer drop handler re-rendered five panels into `null`. `element` is now a getter onto the static, so the two can never drift apart again.
- **Players see ownership changes without reloading**: when a GM granted or revoked a player's ownership of an actor, the character switcher didn't change until that player reloaded their client. The switcher is built from `game.actors.filter(a => a.isOwner)` in the **tray's** render data, and every existing `updateActor` hook is scoped to something that is false in exactly this case — the party and party-stats hooks bail on `hasPlayerOwner`, and the global hook bails unless the changed actor *is* the one being viewed. Granting a player a new actor while they were looking at a different one therefore reached nothing. Ownership changes now get their own hook that re-renders the tray. It decides whether to act by recomputing which actors the user owns and comparing that to the last rendered set — asking the world rather than parsing the diff. That matters, because the diff is not shaped the way it reads: a permission change arrives as `{ "==ownership": {...} }` — Foundry prefixes diff keys with operators (`==` replaces an object wholesale, `-=` deletes) and may flatten paths — so `changes.ownership` is simply `undefined` and any check for it silently drops every grant. Asking `actor.isOwner` instead sidesteps the whole encoding, and folds in default permission, per-user grants, removals, and GM status for free. Comparing the owned set also collapses a GM's bulk permission edit into a single rebuild instead of one per actor. If the revoked actor is the one the player is *currently* viewing, the tray now falls back — assigned character, then any owned character, then anything else owned, then the no-character state — rather than leaving them on a sheet they can no longer open.
- **Codex auto-discovery now sees items inside containers, and weapons**: the scan filtered inventory to `['equipment','consumable','tool','loot','backpack']`. dnd5e 5.x migrates the `backpack` item type to `container` on load (`dnd5e.mjs:75937`), so a modern world has no `backpack` items at all — containers were excluded from the scan outright, and `weapon` was never in the list, so an artifact that happened to be a sword could never be discovered. The code that was *meant* to walk container contents was dead three times over: it tested `item.type === 'backpack'` (now `container`), read `item.contents` (the getter lives on the data model, `item.system.contents`), and guarded with `Array.isArray()` on what dnd5e returns as a `Collection`. It has been removed rather than repaired — dnd5e stores a contained item as an ordinary embedded item on the actor tagged with `system.container`, never nested inside the container, and `Container#contents` is itself derived by filtering `actor.items`. So `actor.items` already holds everything in every container at any depth; the walk was redundant as well as broken. Both the matching pass and the "Discovered By" attribution pass now share one item-type list, so they can no longer disagree about what counts as owned.
- **Notes: unpin no longer strands an orphan pin**: unpin used `pins.unplace()`, which moves a pin into Blacksmith's *unplaced* store rather than deleting it. Notes have no UI that can ever re-place an unplaced pin, so every unpin left an orphan there with the page's `pinId` flag still pointing at it — and the GM's every-refresh ownership sync calls `pins.update()` for any note carrying a `pinId`, which is the source of the repeated *"Pin not found — it may have been deleted externally"* in the console. Unpin now **deletes** the pin, which is what the button has always claimed to do; the `deleted` hook clears the flag, so no orphan and no stale flag. Deleting also happens while the pin is still on the scene — the path that tears the canvas element down properly.
- **Notes: you can find a pinned note on the map again**: dropping the card view in 13.3.11 removed `.note-location-section` — the element whose click handler panned the canvas to a note's pin. The handler survived the refactor and kept binding to a selector that no longer matched anything, so the capability silently vanished with no error and no replacement control. A pinned note on the current scene now shows a **Show on Canvas** crosshair button that pans and pings the pin. It appears only when the pin is on the scene you're looking at, which is the only time panning can do anything.

## [13.3.13]

### Changed
- **One journal picker, sorted, everywhere**: `showJournalPicker()` had two UIs — a clean dropdown and a wall of book cards — and the **grid was the default**, so Quests and Notes got it purely because they never passed `mode: 'select'`. Only Codex opted into the dropdown. The grid is deleted (121 lines → 73), along with the gold thumbtack it drew on the current selection (tooltip: "Pinned for players" — it did nothing) and the "Refresh List" button, which existed because the grid was built once and went stale. Every picker is now the same dropdown, **sorted alphabetically** with the clear option pinned first — Codex's list was unsorted because the caller hand-built its own `choices` in `game.journal` order; the helper now builds and sorts them, so that call site loses its inline copy too. Journal names are escaped on the way into the `<option>`. The hint above the control is plain text in Foundry's native `.notes` style instead of a hand-styled panel of `<p>` tags with inline colours, and it no longer restates the dialog title: Notes says *"Players need Observer ownership on this journal to create notes."*, Quests says *"Each page in this journal is one quest."*


### Fixed
- **Codex pins use their category's icon again**: the tray card and the canvas pin each kept their own category→icon map, and they drifted — 13.3.9 added `Establishments` (fa-shop) and `Landmarks` (fa-monument) to the tray's map only, so pinning either produced the `fa-book` fallback, and `Lore` was in neither. The pin also ignored an entry's custom `system.categoryIcon`, which the tray has always honoured, so a custom icon appeared on the card but not on the map. There is now one map (`CODEX_CATEGORY_ICONS` in `const.js`) used by both surfaces, plus `Lore` (fa-scroll); adding a category in one place now covers card and pin together. Existing pins keep their old image until re-pinned or until their entry is edited (`updateCodexPin` refreshes it).
- **Codex auto-discovery scans the party, not the canvas**: the inventory scan built its actor list from `canvas.tokens.placeables`, so it only ever saw player characters deployed on the currently-open scene — a PC who wasn't on the map was silently skipped, and anything in their pack failed to reveal its codex entry. Worse, the result depended on which scene happened to be open when the GM ran it. Discovery is about what the party *owns*, so it now uses the same `getPartyActors()` (Blacksmith's configured campaign party) as the rest of the module. The scan no longer touches the canvas at all, and the "Discovered By" attribution covers every party member rather than the deployed subset.

## [13.3.12]

### Added
- **Quest and Codex imports turn plain-text names into document links**: Squire had no name→document lookup of any kind. An imported treasure entry `{ "name": "Arcanic Wayfinder Part 2: Casing" }` was written into the journal as plain text and stayed plain forever; the only links that ever appeared were ones that arrived pre-baked as `@UUID[...]` in the JSON or were dragged in by hand. Both import paths now resolve bare names through Blacksmith's Compendiums API (`api.compendiums.resolveMany`), which owns the GM's compendium mapping and all of the search semantics — world-first/world-last ordering, exact-across-all-sources-then-prefix tiering, and Spell/Feature subtype filtering. Squire still contains zero compendium search code: names go in, UUIDs come out. Quest treasure resolves as `item`, participants as `actor`. Entries already carrying a UUID pass through untouched, and anything that fails to resolve falls back to its plain name, so the worst case is exactly the previous behaviour. New `scripts/utility-resolver.js` is the single place Squire touches the API; resolution is batched by type via `resolveMany`, and Blacksmith caches each pack index after first read, so a large import doesn't re-read them per name.
  - **Requires Blacksmith 13.8.4+** for `api.compendiums`. On an older Blacksmith the resolver simply isn't there and every name falls back to plain text — no error, no links.
  - **Requires the GM's Blacksmith Compendium Mapping to include the world for the type being resolved.** Player characters and most NPCs live in the world, not a compendium, so an Actor mapping with world search disabled resolves *nothing* — quest participants and Characters codex entries stay plain text even though the actors plainly exist. If names aren't linking, check Compendium Mapping in Blacksmith's settings before suspecting the import. Nothing in Squire can detect this and warn you; the import reports the names as unresolved and is otherwise silent.
- **Codex: `related` entries — a relationship graph between codex entries**: a new `related` field holds plain names of other codex entries (`"related": ["Valjevo Castle", "Black Fist"]`), rendered as a **Related** section on the card and as links. Codex entries are `JournalEntryPage`s inside one journal, so they can never be found by the compendium resolver (`type: "journal"` searches `game.journal`, i.e. JournalEntry *documents*) — feeding a real AI-authored codex to the resolver above produced 22 links on one entry of which **19 were structurally unresolvable**, every one of them a place, faction, or district. The model wasn't over-linking; it was describing a graph the schema had no field for. Resolution is a `Map<name, page>` built once per render from the codex journal's pages, which is also why `related` stores **only names**: a name whose entry doesn't exist yet renders as plain text and becomes a link the moment that entry is created — no rescan, no stored UUID, and no import-ordering problem (an entry may reference one defined later in the same JSON array). The index respects the viewer, so players never see links to entries they can't open.
- **Codex: location levels are links**: the REALM / REGION / SITE / AREA rows on a card resolve through the same page index, so an entry whose location is `"Faerûn > Moonsea > Phlan"` links each level to that entry when it exists. Related and location references open the target **in the tray** — expanded, scrolled to, and flashed, exactly as double-clicking its codex pin does — because they name codex entries, not documents. Document `links` are unchanged and still open the document itself. This is what makes `related` non-hierarchical: the path is already a relationship and is now navigable as one, so `related` is reserved for connections the hierarchy doesn't carry.
- **Codex: "Auto-Link Unresolved Links" (GM)**: a codex-menu action that retries every unresolved *document* link against Blacksmith's compendium mapping, using the same progress bar as inventory auto-discovery and the same asserted/speculative reporting as import. Only document links need it — `related` and location levels self-heal at render. Manual by design: it is a bulk write to journal pages, so an import now *reports* how many links are still unresolved and points at the action rather than running it unasked.
- **Codex: typed cross-reference links, and a self-link derived from the category**: `links` entries may now be `{ "name": "...", "type": "actor" | "item" | "spell" | "feature" | "journal" | "rolltable" }` — plain names the importer resolves, instead of UUIDs a generator has no way to know. Each link carries its **own** type because codex links are heterogeneous cross-references (an NPC entry may point at the actor, their faction's journal, and their sword); a category describes the entry, not the documents it points at. Separately, an entry's own name is resolved using its category (Characters → actor, Items/Artifacts → item, everything else → journal), so an entry about a real document links to it with no authoring at all. The AI prompt's standing instruction — *"Always leave `links` as an empty array — document links are attached inside Foundry by dragging documents onto the entry, never generated here"* — is removed: it was a workaround for the missing resolver, codified as policy. **Unresolved names are retained, not discarded**: `links` stores `{name, type, uuid?}`, an unresolved link renders as plain (dimmed, italic) text, and "Auto-Link Unresolved Links" retries it later. A codex is authored incrementally — a name written before its document exists is a real statement, and the source JSON is gone by the time it would matter. Link identity is therefore the **name**, not the uuid: a uuid is the *result* of resolution, so keying on it would give one link two identities either side of Auto-Link and duplicate it on merge. Legacy links (uuid + label, no name) backfill `name` from `label`, so old data stays stable with no migration.
- **Imports report what linked and what didn't**: quest and codex imports now notify the GM (`linked 3 references. 1 named reference did not resolve.`) with a full report — resolved count, misses, and inexact (`startsWith`/`includes`) matches — logged via `postConsoleAndNotification`. Misses are split by kind: an explicit `{name, type}` link is an **assertion** that a document exists, so its miss is reported; an entry's category-derived self-link is **speculation** (most Locations and Factions legitimately have no same-named journal), so its miss stays in the debug payload only. Without the split a 50-entry codex import would announce "3 of 50 linked" and train the GM to ignore the notification. Inexact matches are surfaced separately because `startsWith` can silently grab the wrong document.


### Fixed
- **HTML escaping no longer builds a DOM node per call**: `escapeHtml()` used a `createElement`/`textContent`/`innerHTML` round-trip. It runs up to twice per related name and per location level, so a real 314-entry codex was paying thousands of DOM node constructions on **every** render — every pin toggle, visibility flip, and import step. Now a regex replace. It also closes a correctness hole: the DOM approach leaves `"` and `'` unescaped, and the escaped value is interpolated into a `data-uuid="…"` attribute.
- **Codex no longer jumps to the top when you pin, unpin, or reveal an entry**: `render()` replaces the panel's `innerHTML`, which destroys the `.codex-content` scroll container and recreates it at `scrollTop` 0 — so any action that re-renders threw the GM back to the top of the codex. Scroll position is now captured before the rebuild and restored after listeners are attached (the notes and quest panels already did this; codex was the one that didn't).
- **Codex categories no longer collapse on every render (pinning, unpinning, importing, revealing an entry)**: `render()` applied collapsed state **twice** — once correctly from the template (`cat.collapsed`, an exact key lookup on `codexCollapsedCategories`), and then again in a second pass that iterated *every* key in the flag and matched sections with `.trim()`. That mattered because an older version derived those keys from rendered element text, so real worlds have flags polluted with entries like `" Locations\n "`, `" Artifacts\n \n Browse\n \n \n "`, and HTML-escaped `"Crafting &amp; gathering"`. Trim-matching made a junk key saying *collapsed* silently override the real key saying *expanded* — on every single render. The redundant pass is removed (the template already does this correctly), and malformed keys are pruned once per session so the flag stops growing and no future trim-style matching can revive the bug. Separately, jumping to an entry via a Related/location reference or a codex pin double-click now *records* the category it opens, instead of only removing a CSS class the next render would undo; all category-collapse writes go through one helper rather than three copies of the same update.
- **Codex entries no longer collapse themselves when you touch anything**: the card template hard-coded `class="codex-entry collapsed"` and expansion lived only as a DOM class, so *any* re-render — pinning an entry, toggling its visibility, an import, an Auto-Link pass — slammed every open card shut. Which entries are expanded is now tracked per entry and persisted to the `codexExpandedEntries` user flag, so it survives both re-render and reload (matching how `codexCollapsedCategories` already worked for category headers). Stale ids are pruned on write, since re-import replaces pages with new uuids. Double-clicking a codex pin records the expansion too, so the entry it opens also stays open — it previously reopened and then closed itself on the next refresh.
- **Editing a codex pin's visibility in Configure Pin now says it does nothing, instead of silently doing nothing**: codex pin visibility is *derived* from the codex entry's ownership, not configured — and the pin's `ownership` (not `blacksmithVisibility`) is what actually gates players. So setting a codex pin to "visible" on a hidden entry was a triple no-op: it didn't reveal the entry in the tray, it didn't show the pin to players (ownership still excluded them), and `updateCodexPinVisibility()` silently reverted it the next time the entry's visibility changed. The GM saw the pin change in their own view and concluded it had worked. The edit is now detected on the `pins.updated` event (gated on `patch.config.blacksmithVisibility`, so Squire's own sync writes never trip it) and answered with a notification pointing at the entry's visibility toggle in the tray, which is the control that actually does this. Behaviour is unchanged — visibility still follows the entry; only the silence is fixed.
- **Re-importing a codex entry no longer destroys hand-dragged links**: the importer rebuilt `system.links` from the JSON alone and handed it to `page.update()`, which replaces arrays wholesale — so any document a GM had dragged onto an entry vanished on the next re-import of that codex, unrecoverably (the link never existed in the JSON). Dragging was the *only* way to add a codex link before this release, so every link in an existing codex was exposed to this. Links already on the page that an import doesn't produce are now preserved. The trade-off is that a link can no longer be removed by re-importing — remove it in the Edit Entry window instead; silently destroying manual work is the worse failure. (The same defect on quest treasure is fixed below; they were one bug wearing two hats.)
- **Re-importing a quest no longer strips hand-dropped treasure links**: `_mergeJournalContent` carefully preserved existing task state, status, and participants, but rebuilt the treasure list from the import JSON alone — so a UUID a GM had dragged onto a quest was silently downgraded to dead plain text on the next re-import of that quest, with no way to recover it (the link isn't in the JSON). Existing treasure UUIDs are now extracted from the journal and re-attached by name before resolution. The import remains the source of truth for *which* treasure exists; the journal keeps the *link* for anything it already had. A UUID a human picked by hand outranks whatever the resolver would guess for the same name.
- **Codex auto-discovery: entry names containing a double space never matched party inventory**: item names were normalized with `.toLowerCase().replace(/\s+/g, ' ').trim()` in four places, but the codex entry name they were compared against got only `.toLowerCase().trim()` — no interior-whitespace collapse — so any entry whose name contained a run of two or more spaces could never be discovered, even against an identically-named item. All five sites now share one `normalizeItemName()` helper; inlining the expression is how the two sides drifted apart in the first place.

### Changed
- **Party roster comes from Blacksmith's Campaign API**: four sites independently rebuilt "the party" as `game.actors.filter(a => a.type === 'character' && a.hasPlayerOwner)` — the quest participant picker, both `autoAddPartyMembers` import paths, and the MVP leaderboard — and had already drifted apart (only the leaderboard excluded token actors). All four now call one `getPartyActors()` in `helpers.js`, which returns `api.campaign.getParty().members` resolved to actors in the GM's configured order. Worlds with no configured party fall back to the historical heuristic (now including the `!isToken` guard everywhere) so nothing silently empties. Note this is the *configured* party — "tokens on the canvas" and "actors I own" remain separate concepts with their own call sites and are unchanged.
- **Blacksmith API docs are referenced, not vendored**: `documents/blacksmith/` held four copies of Blacksmith's API docs (`api-core.md`, `api-canvas.md`, `api-chatcards.md`, plus a Squire-authored `blacksmith-apis.md` index). The `api-core.md` copy predated the Compendiums API and still taught the `BLACKSMITH.arrSelected*Compendiums` iteration pattern that Blacksmith's own current doc opens by marking **"Superseded by the Compendiums API"** — and the index listed the Campaign API but no Compendiums entry at all, which is a fair part of why the resolver was never wired. All four are deleted in favour of a pointer in `documents/architecture-squire.md`: the Blacksmith repo's `documentation/api/*.md` is the source of truth, the wiki is a convenience mirror in a separate repo that does not auto-update, and where they disagree the repo wins.

### Removed
- **Dead "Item Lookup" compendium settings**: `itemCompendium1`–`itemCompendium5` ("The #N compendium to use for item linking. Searched in order.") and `searchWorldItemsFirst` were registered in Squire's own namespace and read by **no code anywhere in the module** — they described an item-linking search that did not exist. A GM could configure all five and get silence. `searchWorldItemsFirst` was additionally registered **twice**, at two separate points in `settings.js`, with identical definitions. Blacksmith's compendium mapping replaces all six: configure compendiums once in Blacksmith and every Coffee Pub module resolves against them. Existing stored values become inert.
- **Dead `_getItemUUID()` helper** (`manager-panel.js`): hand-built `@UUID[Compendium.${pack}.Item.${id}]{...}` strings and was never called from anywhere.

## [13.3.11]

### Changed
- **Notes tray is list-only**: Removed the card / list view toggle. The Notes tab always uses the compact list rows (title, visibility, pin/edit actions). The light / dark list theme toggle remains in the notes `…` menu (still stored as `notesCardTheme` so existing prefs keep working).

### Added
- **Notes list hover preview**: Hovering a note title shows a Foundry `data-tooltip` with a plain-text excerpt of the note body (stripped HTML, truncated). Opening the note window still shows the full enriched content.

### Fixed
- **Notes tray refresh cost**: `_refreshData()` no longer runs `enrichHTML` for every changed note just to paint cards. The list builds from flags + raw page text; enrichment stays in the note window.
- **Note window view mode – `@UUID` links not enriching**: Read-only note content was injected as raw HTML (`{{{note.content}}}`), so `@UUID[...]{Label}` strings stayed literal. View mode now runs `TextEditor.enrichHTML` (documents/links/rolls) before render; edit mode still uses raw content for ProseMirror.

### Removed
- **Notes card view UI**: Card templates, card CSS, and the `notesViewMode` user flag. Existing `notesViewMode` values become inert; `notesCardTheme` continues to drive list light/dark.

## [13.3.9]

### Added
- **Codex data model — custom journal page type**: Codex entries are now a real Foundry page subtype (`coffee-pub-squire.codex`) instead of parsed HTML. Structured fields (summary, category, plot hook, location, link, tags, image, discovered-by) live in `page.system` with a `TypeDataModel` schema — nothing is scraped from page HTML anymore, so a hand-edit can no longer silently break an entry. The page's native `text.content` holds **Expanded Details**: free-form rich lore edited with the standard ProseMirror editor and rendered below a styled field block by a custom page sheet (extends the v13 `JournalEntryPageTextSheet`). "Codex Entry" appears as a page type in the journal's Add Page dialog.
- **Codex: Expanded Details + "Read More"**: The tray card stays bite-size and gains a **Read More** pill button (book icon, animated chevron, orange accent) on every entry — right-aligned below the summary — that opens the entry's journal page in the reading view (the custom sheet: image, summary, meta fields, then the full lore). The tooltip notes when expanded details are present.
- **Codex: card layout — links and location**: The entry card lists each link on its own line under the LINKS label, and the location renders as labeled hierarchy rows (REALM / REGION / SITE / AREA) matching the picker's levels; empty levels don't render.
- **Codex: location picker polish**: Each level's dropdown includes a "+ New …" item (clears and focuses the segment); level labels and inputs carry Foundry tooltips defining Realm/Region/Site/Area with examples; placeholders read as hints ("e.g. Faerûn", italic and dimmed) instead of resembling entered values.
- **Codex: Edit Entry window validation**: Saving with a missing name or category no longer reaches the document layer (previously a `DataModelValidationError`) — the save action now runs the form's native required-field validation (`reportValidity`, with the standard browser cues) plus a hard guard with a clear warning notification.
- **Codex: Expanded Details editor height**: The Edit Entry window's lore editor grew from 280px to a 700px minimum (capped at 75% of viewport height) — comfortable for long-form writing.
- **Codex: Expanded Details editable in the Edit Entry window**: The tray's Edit Entry window gains an "Expanded Details" section with a full ProseMirror rich-text editor bound to the page's `text.content` — create or edit an entry's lore without leaving the form. The editor is mounted programmatically via `HTMLProseMirrorElement.create({ value })` (the same pattern as the note window) because the `<prose-mirror>` element discards innerHTML, and its live state is read directly on submit (`prose-mirror` elements aren't reliably captured by `FormData`).
- **Codex: journal page edit form restyled**: The typed page's edit mode now renders as a structured form — "Codex Fields" section header, full-width Summary/Plot Hook, a two-column grid for Category/Location/Link, a `<string-tags>` chip input for tags (submits a real array — a plain text input was saving the whole comma string as one giant tag), uppercase field labels, and an "Expanded Details" divider ahead of the standard ProseMirror content editor.
- **Codex: multiple links with drag-to-link**: The single Link UUID field is replaced by a `links` array in the data model. The Edit Entry window's Links area is a drop zone — drag actors, items, journal entries, or pages onto it to link them (deduped by UUID), shown as removable chips; the auto-populate drop zone now *adds* a link instead of overwriting one. The tray card and journal page render all links as enriched content links, and the journal page's edit mode has its own links drop zone (chips with remove, drag documents to add — writes `system.links` directly). Import/export use `links` (legacy single `link` still accepted on import); the AI prompt pins `links` to an empty array — links are attached in Foundry, not generated.
- **Codex: hierarchical location picker**: The Edit Entry window's location select is replaced with a segmented Realm > Region > Site > Area path — four combo inputs joined by chevrons, each offering every value already used at that depth across the codex (caret shows the full list, typing filters it, free text creates new values). Custom dropdowns, not native `<datalist>` — Chromium positions datalist popups in pre-transform viewport coordinates, which renders them nowhere near the input inside Foundry's transformed windows. Segments join to the canonical `"A > B > C"` string on save. The AI prompt now defines the hierarchy's makeup (Realm/Region/Site/Area, broadest to most specific, reuse exact spellings so levels group).
- **Codex: Edit Entry window layout**: The image section is compact — thumbnail preview and Browse button side by side instead of a tall stacked block.
- **Codex: entry image derives from the first Expanded Details illustration**: Restored the pre-data-model behavior — the tray card image is `system.img` if explicitly set, otherwise the first `<img>` in the page's Expanded Details. The journal page edit form has no image field (the illustration IS the image); the Edit Entry window previews the resolved image and only writes `system.img` when the user explicitly picks a different one, so a lore-derived image stays dynamic rather than being frozen on save. Export emits only the explicit `system.img` (a derived image already travels inside `expandedDetails`).
- **Codex: category icons for Establishments and Landmarks**: `getCategoryIcon()` gains `Establishments` (fa-shop) and `Landmarks` (fa-monument); the AI prompt template now instructs place-related entries to be split — Establishments for businesses/services, Landmarks for distinctive named sites, Locations reserved for broad geography — to keep the Locations category from absorbing everything.
- **Codex: import/export on the new model**: The JSON schema gains optional `expandedDetails` (HTML string → `text.content`); export emits the clean schema (name/img/category/summary/plotHook/location/link/tags/uuid/expandedDetails) instead of dumping internal panel state. Import creates typed pages; when it matches an existing **legacy text page** (by `codexUuid` flag or name) it **replaces** it with a typed page, preserving ownership and sort — **re-import is the conversion path** (no automated migration, by decision). The AI prompt template documents `summary` and `expandedDetails`.

### Fixed
- **`ImagePopout` deprecation warnings eliminated (v13 AppV2 signature)**: All four call sites (codex entry image, character portrait, party card portrait, quest window image preview) used the legacy `new ImagePopout(src, { title })` constructor, which logs deprecation warnings since v13 and breaks in v15. All now use `new foundry.applications.apps.ImagePopout({ src, uuid, window: { title } })`.

### Changed
- **Codex: "Description" renamed to "Summary"**: The tray card label, the Edit Entry window field, the data model field, and the import/export schema all use *summary*. Import still accepts JSON with legacy `description`.
- **Codex panel reads typed pages only**: Legacy text pages in the codex journal are no longer displayed; the GM gets a one-time notice with the count and the re-import instruction. The Edit Entry window prefills from and saves to `page.system` (it never touches Expanded Details), and refuses to save over a legacy page. Auto-discovery records discoverers in `system.discoveredBy` instead of injecting an HTML paragraph.

## [13.3.8]

### Fixed
- **Journal/party tabs render lazily**: `renderPanels()` built and rendered the Notes, Codex, Quest, and Party panels on every full tray render even when their tabs were disabled in settings or simply not the active tab. Disabled tabs now never render; enabled-but-inactive tabs defer their first render until the tab is actually opened (or an event-driven refresh renders them), then stay warm. The persistent pinned-quest menubar notification — previously restored from the quest render path — is still established on load without paying for a full quest panel render.
- **GM Details biography: cleaned block-formatted text instead of raw HTML, cached**: The biography rendered as raw enriched HTML (images, embeds, and all) via `{{{biographyHtmlRaw}}}`, which displayed poorly in the narrow GM panel — and `CharacterPanel.render()` re-ran `TextEditor.enrichHTML` on it every render, which since 13.3.6 includes every AC/movement/effect tick. The biography is now enriched (so `@UUID` links resolve to display names and `@Embed[...]` references expand to their content), stripped of media only (images, video, audio, iframes — NOT `<figure>` wrappers, which is how Foundry delivers embedded journal content and dnd5e 2024 monster descriptions), and extracted **block-aware**: one paragraph per source block element, headings kept distinct (bold uppercase), figure captions preserved as text, list items bulleted, and table rows joined cell-by-cell with separators — a flat plain-text extraction was mashing headings into adjacent sentences and collapsing table rows into unreadable fragments. All extracted text is HTML-escaped before rendering. The result is cached by the raw source string so the enrich+parse cost is paid only when the biography actually changes. `biographyHtmlRaw` is removed from the data flow entirely.
- **Quest pins: removed the write-only `sceneId` mirror flag**: `_syncQuestPinMirror` wrote a `sceneId` flag on quest pages after every pin place/unplace that no code ever read — quest scene resolution comes from live Blacksmith pin records per the pinId-only contract. Each write was a pointless world document update whose cascade also invalidated the new page-parse cache for that page. Only `pinId` is mirrored now; existing stale `sceneId` values on quest pages are inert. (Notes' own `sceneId` flag is unrelated note metadata and is untouched.)

## [13.3.7]

### Fixed
- **Notes/Codex/Quest panels no longer re-parse the entire journal on every render**: Each panel's `_refreshData()` re-enriched (`TextEditor.enrichHTML`) and re-parsed every page of its journal on every refresh — cost scaled with total journal size, not with what changed (the quest panel calls `_refreshData()` from ~10 sites). All three panels now cache parsed page data keyed by page UUID + `_stats.modifiedTime`: unchanged pages skip enrich+parse entirely, and any document update (content, flags like `pinId`/`visible`, ownership) invalidates exactly that page. Volatile state is still recomputed on every refresh — live pin/scene lookups, codex ownership and active-scene pin flags, quest numbers, notes editor avatars — so nothing canvas- or Blacksmith-dependent is served stale. Caches prune against the journal's current pages, which also handles switching journals. With a 100-entry journal, editing one note now costs one enrich+parse instead of one hundred.
- **Party panel renders debounced and gated**: The panel re-rendered fully on every token movement step, every HP tick, and once per token during multi-select (`controlToken` fires per token). The three handlers now coalesce through a 100ms debounced render, and the hook wiring ignores tokens/actors without player owners — NPC movement and NPC updates no longer touch the party panel at all. With this, all four of Squire's `updateActor` hook registrations (character, party, party-stats, global) cheap-exit on irrelevant updates.


## [13.3.6]

### Fixed
- **Handle no longer renders the entire tray template on every update**: `HandleManager.updateHandle()` rendered `TEMPLATES.TRAY` — the markup for every panel — into a temp div just to slice out the handle wrapper, on nearly every actor/item/effect hook (many times per second in combat). It now renders only the view-specific handle template (`handle-player`/`handle-party`/`handle-notes`/`handle-codex`/`handle-quest`) directly into the wrapper.
- **Handle listeners bound once instead of clone-and-rebind per update**: `_attachHandleEventListeners()` cloned the whole `.tray-handle` (plus ~10 individual buttons) and re-attached ~15 listeners on every `updateHandle()`. All handle handlers are now delegated to the stable `.tray-handle` element and bound once per tray. This also fixes two silently broken handlers: the party-member portrait click was attached to the detached pre-clone element, and the pinned-quest objective tooltips used non-bubbling `mouseenter`/`mouseleave` with delegation (now `mouseover`/`mouseout` with a `relatedTarget` guard, so the tooltips actually work).
- **Pinned quest no longer re-parsed on every handle update**: With a quest pinned, every `updateHandle()` ran `fromUuid` + `enrichHTML` + `QuestParser.parseSinglePage`. The parsed result is now cached by quest UUID + page `modifiedTime` and only re-parsed when the pinned quest changes or its journal page is actually edited.
- **Party-stats leaderboard recompute debounced and filtered**: Every `updateActor`, `updateCombat`, and `createChatMessage` triggered an immediate full leaderboard recompute with one sequential `getStats` await per party member. Updates are now debounced (250ms trailing), stats fetch concurrently via `Promise.all`, NPC/monster actor updates are ignored, and plain chat messages (no rolls) no longer trigger a recompute at all.
- **Item updates re-render less**: A single item change re-rendered weapons/inventory (already type-gated) plus the favorites panel plus a full handle rebuild regardless of what changed. Now: invisible changes (e.g. description edits) skip all re-renders; the favorites panel only re-renders when the changed item is actually favorited; and the handle only rebuilds when the item is a handle favorite (the handle displays nothing else item-derived).
- **Handle quest objectives now number 1→n top-to-bottom**: The handle content wrapper renders vertically via `writing-mode: vertical-lr` + `rotate(180deg)`, which reverses the visual order of flex children — so objective 1 appeared at the bottom. A scoped `flex-direction: row-reverse` on `.handle-pinnedquests` cancels the rotation for the quest progress strip. (Fixed in CSS deliberately — reversing the tasks array in JS would have broken `data-task-index` and the `{{add @index 1}}` numbering.)
- **AC/movement changes no longer rebuild the whole tray**: `changes.system.attributes.ac`/`movement` were in the "major change" set that triggered full `PanelManager.initialize()` + `renderPanels()` — but both recompute constantly from active effects, conditions, and mounts. They now do a targeted character-panel + stats-panel render plus a handle update. Full re-initialization is reserved for name/image/proficiency/level changes.
- **`blacksmith.pins.resolveOwnership` hook no longer duplicates on module re-enable**: The ownership resolver was registered with a bare `Hooks.on(...)` — no stored ID, no teardown in `teardownPinManager()`, and no duplicate guard, so each disable→re-enable cycle stacked another resolver. Now tracked in `_resolveOwnershipHookId`, guarded on registration, and removed on teardown, mirroring the `updateScene` sync hook pattern.
- **Health window: no more scrollbar-inside-a-scrollbar on multiselect**: The popped-out health window reuses the tray's `panel-health.hbs`, whose `.tray-panel-content` wrapper gets a tray-sized `max-height: 200px; overflow-y: auto` from common.css — nesting its own scrollbox inside the window's scrolling `.window-content` when many tokens are selected. The tray scope already had an `overflow: visible` override (panel-health.css) but the popout scope never got it; the override is now mirrored for `.squire-popout`/`.squire-window-health`, so the window's own scrollbar is the only one. (Root-cause follow-up tracked in TODO.md: migrate the five legacy V1 `Application` windows to the Blacksmith window framework.)
- **Favorites panel: removed all seven `cloneNode` listener-rebind sites**: Every listener was already registered with an `AbortController` signal that `_activateListeners` aborts before rebinding, making the clone-and-replace dance (the pre-signal listener-stripping mechanism) pure redundant DOM churn on every render. The filter toggles and clear-all button now bind directly; the per-item roll-overlay and detail-icon bindings became single delegated listeners on the panel, so listener setup no longer scales with favorites-list size.

## [13.3.5]

### Fixed
- **Tray: handle no longer updates twice per HP/effect change**: The `globalUpdateActor` handler called `updateHandle()` for HP/effect changes, then fell into a separate `if (spells) ... else updateHandle()` branch that ran it **again** for any update without a spell-slot change — two full handle rebuilds per HP tick during combat. The branches are now structured so the handle updates at most once per actor update; spells-only changes still skip the handle and re-render just the spells panel.
- **Memory leak: Health, Dice Tray, and Macros panels stranded `actor.apps` registrations on actor switch**: All three panels self-register via `actor.apps[this.id] = this` so Foundry re-renders them on actor updates, but `HealthPanel` and `DiceTrayPanel` had no `destroy()` method and `MacrosPanel.destroy()` never deleted its `apps` entry. Every hard actor switch stranded a dead panel — holding detached DOM — on the previous actor, and Foundry kept invoking `render()` on those dead panels on every future update of that actor (a GM cycling NPC tokens accumulated one dead panel per actor per panel type). All three now unregister from `actor.apps` in `destroy()`; `PanelManager.cleanup()` also now delegates panel destruction to `_cleanupOldInstance()` so the full panel set is torn down on module disable.
- **Tray: half-updated state after multiple token deletions**: When the GM deleted several tokens at once (e.g. both characters a player owns), the per-event `deleteToken` handler raced against itself — one event's direct panel-field reassignment interleaved with another's rebuild, leaving the handle showing one actor and the panels another. The handler now coalesces deletion bursts with a 100ms debounce and performs one full rebuild through `PanelManager.initialize()`. The old direct-reassignment branch (which also skipped the `actor.apps` handoff) is deleted.
- **Tray: deleting the last owned token left a stale tray**: The `deleteToken` handler nulled `PanelManager.instance` directly — skipping panel destruction and leaving the tray showing the deleted actor. Worse, the rebuild was silently swallowed by the 100ms init debounce, which the `controlToken` release event stamps just before `deleteToken` fires. `initialize()` now accepts a `force` option for deliberate rebuilds, and the `controlToken` handler ignores release events for tokens that no longer exist in the scene.
- **Inventory: NEW badge now appears for drag-dropped items**: The `isNew` flag behind the inventory panel's NEW badge was only ever set by transfer flows — plain drag-drop from the sidebar or a compendium never set it (the `markItemAsNew()` method built for this had no callers). The `createItem` hook now sets the flag before panels render, only on the creating client (avoiding duplicate flag writes from other connected clients) and directly on the item document (so it also works on unlinked NPC tokens). The badge clears after ~5 minutes via the existing sweep.
- **Idle 30s sweep no longer writes documents or re-renders**: `cleanupNewlyAddedItems()` iterated all actor items calling `unsetFlag(...)` every 30 seconds with no idle guard, and the sweep force-rendered the inventory panel every pass regardless of change. The sweep now early-returns when nothing is tracked and the current actor's flags were already swept, scans for stray `isNew` flags once per actor (flags persist across reloads while the tracking map doesn't), and only re-renders the inventory panel when a NEW marker actually expired or was cleared.

### Added
- **Character switcher**: Players who own more than one actor get a row of portrait chips directly under the tab bar, above the character identity block. Any owned actor is included — NPCs like pets and companions, not just characters — sorted assigned character first, then characters, then the rest. Chips are grouped — actors with a token on the current scene first, then a thin divider, then off-scene actors rendered slightly desaturated with a "(not on this scene)" tooltip; all remain clickable (switching to an off-scene actor changes the tray without selecting anything on canvas). Chip grouping refreshes on scene change. The active character is ring-highlighted; clicking another chip switches the entire tray to that character and syncs the canvas selection — the character's token is selected if one is on the current scene, otherwise the current selection is released so selection-driven updates don't drag the tray back to the previously selected token. (Supporting this, `controlToken` release events no longer re-initialize the tray to the released actor — only control *gains* initialize.) The chips also appear in the no-character message, turning the "select a token" dead end into a recovery path — there they show even for single-character players. The choice is remembered per user (`lastCharacterId` user flag) and becomes the first preference in the tray's fallback order (last chosen → assigned character → any owned character). Hidden entirely for single-character players with an active tray, and for GMs (the GM tray stays selection-driven).
- **Tray actor fallback rules**: A single shared resolver (`reinitializeTrayForCanvas()`) now decides which actor the tray shows whenever canvas state changes — token deletion, scene load (`canvasReady`, which previously never re-evaluated the tray), and world load. Rules: if the current actor still has a token on the scene, leave the tray alone; a still-controlled token wins; players fall back to their token on the scene, then their assigned character, then any character they own; GMs get the no-character tray until they select a token.

### Changed
- **GM tray is now strictly selection-driven**: Deleting the current token no longer auto-jumps the GM's tray to a random remaining token, and loading a world/scene with tokens present but nothing selected shows the no-character tray instead of auto-picking the first owned token. Selecting a token populates the tray as before.


## [13.3.4]

### Fixed
- **Quest/objective pins: legacy status-colored borders cleared**: Pins created before the 13.3.0 Blacksmith migration had their old per-state ring color (failed = red, completed = green, hidden = grey) baked into `style.stroke` and frozen there — Blacksmith renders the border purely from `style.stroke` and has no status-based border logic, so those stale colors persisted indefinitely while newly-created pins correctly used the white design default. A new one-time GM migration (`migrateSquirePinStyles`) resets `style.stroke`/`strokeWidth`/`iconColor` on all existing quest and objective pins (placed and unplaced) to what the current create path writes, via `_buildMergedDesign` so any GM-saved "default for type" still wins. `fill`, ownership, and `blacksmithVisibility` are left untouched (Blacksmith continues to own visible/hidden rendering). The migration is idempotent and gated by the new world flag `pinStrokeMigrationDone`, so it runs exactly once and a GM's own later stroke customizations persist.

## [13.3.3]

### Fixed
- **Quests: panel no longer jumps to the top after pin/visibility actions**: `QuestPanel.render()` rebuilds the panel by replacing `questContainer.innerHTML`, which destroys and recreates the `.quest-content` scroll container at `scrollTop` 0. Placing/unplacing a quest or objective pin and toggling quest visibility all re-render, so the GM was thrown back to the top of the list each time. Collapse states were already restored from flags, but scroll position was not. `render()` now captures `.quest-content`'s scroll position before the `innerHTML` swap and restores it after all collapse/expand states are reapplied, so the panel stays where the GM left it. This covers every quest-panel re-render, not just pin clicks.

## [13.3.2]

### Fixed
- **Codex: toggling entry visibility no longer collapses the panel**: Clicking the "Show to Players" / "Hide from Players" eye icon updated the page's `ownership.default`, which fired the `updateJournalEntryPage` hook and forced a full codex panel re-render. The re-render reset every entry's expand/collapse state and scroll position, so the GM had to scroll back down, re-expand the section, and find their place again. The visibility toggle now opts out of the re-render (via a `squireSkipCodexRender` update option that `_routeToCodexPanel` honors) and patches the eye icon, its title, and the sibling menu's `data-visible` attribute in place instead. The panel keeps its scroll position and expanded entries.

## [13.3.1]

### Fixed
- **Note sharing: ownership update now succeeds**: `syncNoteOwnership` was passing the nested `{ default, users: {...} }` structure returned by `buildNoteOwnership` directly to Foundry's `page.update()`. Foundry expects a flat mapping `{ default, userId: level }` — the `users` key was treated as a literal user ID, causing a validation error. The nested object is now flattened before the update call.

### Added
- **Note sharing: success notification**: After successfully sharing a note with another player, a `ui.notifications.info` message confirms who the note was shared with.
- **`pins.on()` lifecycle events**: All Blacksmith pin lifecycle handling migrated from raw Foundry Hooks (`Hooks.on('blacksmith.pins.*')`) to the `pins.on()` API, following the Blacksmith 13.7.6+ API update that added `'created'`, `'placed'`, `'unplaced'`, `'updated'`, `'deleted'`, `'deletedAll'`, and `'deletedAllByType'` lifecycle events. All handlers are now scoped by `moduleId` and cleaned up automatically via `AbortSignal`. The Foundry Hooks remain as legacy fallbacks in Blacksmith but are no longer used by Squire. The `_registerBlacksmithHooks()` function and `_syncHookIds` tracking array have been removed; teardown is handled entirely by `AbortController`.
- **Dynamic codex category tags**: Codex pins no longer use a hardcoded `CODEX_CATEGORY_TAG_MAP` to assign tags. Tags are now derived dynamically from the entry's category name via slug normalization (`'Characters'` → `'characters'`, `'My Custom'` → `'my-custom'`). This means user-created categories automatically get a matching tag without any code changes.

### Changed
- **Notes: `blacksmith.pins.updated` no longer triggers panel re-renders**: Removed notes from the `updated` lifecycle handler entirely. Blacksmith owns pin design after initial create — syncing the `noteIcon` flag back on every pin update was wrong in principle and caused unbounded panel re-renders on hover (Blacksmith fires `updated` on animation state changes). Notes now correctly ignore `updated` events.
- **Notes: `placed` and `created` lifecycle events are no-ops**: `createNotePin` writes the `pinId` flag itself; the resulting `updateJournalEntryPage` hook cascade drives the panel render. Listening to `placed`/`created` for notes was redundant and added extra renders.
- **Notes: `createNotePin` writes `pinId` flag internally**: The flag is now written inside `manager-pins.js` (after `pins.reload()` so the canvas data is populated before the render fires), matching how `createCodexPin` works. `panel-notes.js` no longer calls `page.setFlag('pinId', ...)` after `createNotePin` — the double-write was causing a render cascade.
- **Notes: removed explicit renders from `_createNotePin` and `_unpinNote`**: Both methods now delegate refresh entirely to the `created`/`unplaced` lifecycle hooks and the `updateJournalEntryPage` cascade. Removed the explicit `_refreshData()` + `render()` calls that were causing 4+ renders per pin operation.
- **Notes: removed legacy `sceneId` flag checks**: `_beginNotePinPlacement`, the pin button click handler, and the delete handler all previously read `page.getFlag('sceneId')` — a flag that was never written by the new code. Replaced with live API checks (`pins.get(pinId)?.sceneId`) and `deleteNotePin()`.
- **Notes: `window-note.js` no longer writes `pinId` flag after `createNotePinForPage`**: Four call sites that manually called `page.setFlag('pinId', pinId)` after `createNotePinForPage` have been cleaned up. The flag is written by `createNotePin` internally; the extra writes were causing redundant `updateJournalEntryPage` events.
- **Codex pin visibility now sets `blacksmithVisibility`**: `updateCodexPinVisibility` and `createCodexPin` now update `config.blacksmithVisibility` (`'visible'`/`'hidden'`) in addition to `ownership`, matching the pattern quests use. Previously codex pins always created with `blacksmithVisibility: 'visible'` and never updated it, so hiding a codex entry had no effect on the canvas pin.
- **Codex interaction changed from `click` to `doubleClick`**: The `pins.on('click')` handler for codex has been changed to `pins.on('doubleClick')`, matching the quest panel pattern.
- **Pin defaults updated**: `PIN_DEFAULTS` updated for all four pin types (quest, objective, note, codex) with revised colors, text sizes, drop shadow, and event animations to reflect the agreed design language.
- **Quest and objective taxonomy updated**: Quest and objective suggested tags changed from `['quest', 'main', 'side', 'optional', 'backstory']` to `['quest', 'main', 'side', 'faction', 'backstory']` and objective taxonomy expanded from `['objective']` to `['objective', 'main', 'side', 'faction', 'backstory']`. `QUEST_CATEGORY_TAG_MAP` updated accordingly (`'Optional'` → `'Faction'`).
- **Notes pin active state style**: The `note-pin-active` CSS class now applies the same orange color and glow (`color: var(--color-border-highlight)`, `text-shadow`) as quest, objective, and codex pin active states.

### Removed
- **`_registerBlacksmithHooks()`**: Removed entirely. All lifecycle handling moved to `pins.on()` calls in `_registerEventHandlers()`.
- **`_syncHookIds` array**: No longer needed; `AbortSignal` handles all `pins.on()` cleanup.
- **`CODEX_CATEGORY_TAG_MAP`**: Replaced by the dynamic `_codexCategoryToTag()` normalizer.

## [13.3.0]

### Added
- **Unified pin manager (`manager-pins.js`)**: All Blacksmith Pins API interaction is now routed through a single gateway module (`scripts/manager-pins.js`). Quest, objective, note, and codex pins share one consistent implementation for create, delete, update, event handling, context menus, taxonomy registration, ownership, reconciliation, and lifecycle hooks. Panels import from `manager-pins.js` and never call the Blacksmith API directly.
- **Initial pin defaults (`PIN_DEFAULTS`)**: Per-type design defaults (size, shape, style, text layout, event animations, access/visibility config) are declared inline in `manager-pins.js`. These apply only on first create — all subsequent appearance changes are owned by the GM via Blacksmith's Configure Pin tool.

### Changed
- **Pin placement — single-step API create**: All pin placement (quest, objective, note, codex) now uses a single `pins.create({ ..., sceneId, x, y })` call instead of the previous two-step create-unplaced → `pins.place()` pattern. The two-step pattern was silently failing — pins showed a success notification but never appeared on the canvas. The fix matches the pattern used by Artificer and the Blacksmith API documentation.
- **Pre-placement cleanup**: Before entering placement mode, any existing pin for the quest/objective/codex entry is now **deleted** (not unplaced). On pointer-down a fresh pin is created directly at the clicked position. This eliminates the accumulation of stale unplaced pins in the Blacksmith store.
- **Flag contract enforcement**: Squire stores only `pinId` on journal page flags. Position (`x`, `y`, `sceneId`), design, and visibility are owned by Blacksmith and never cached in page flags or written back from Squire.
- **Note pin placement preview**: The `_beginNotePinPlacement` preview element now uses hardcoded note defaults (`60×60`, `rgba(205,200,117,0.9)`, circle, drop-shadow) instead of calling deleted design-getter functions, eliminating a `ReferenceError` that crashed placement entirely.
- **Permission model**: Quest and codex pins use `blacksmithAccess: 'gm'`; note pins use `blacksmithAccess: 'private'`. Visibility uses `blacksmithVisibility: 'visible' | 'hidden'` (schema v7 — `'owner'` removed).
- **Tags replace group**: All pins use `tags[]` for classification. The legacy `group` field is no longer written.
- **`module.json` esmodules**: Removed the four deleted legacy scripts and added `scripts/manager-pins.js`.

### Removed
- **`scripts/utility-quest-pins.js`** (~1,084 lines): Replaced by `manager-pins.js`.
- **`scripts/quest-pin-events.js`** (~513 lines): Replaced by `manager-pins.js`.
- **`scripts/utility-codex-pins.js`** (~648 lines): Replaced by `manager-pins.js`.
- **`scripts/codex-pin-events.js`** (~178 lines): Replaced by `manager-pins.js`.
- **Six pin design settings**: `notesPinDefaultDesign`, `questPinDefaultDesign`, `questPinTitleSize`, `questPinTitleMaxWidth`, `questPinTitleOffset`, `questPinScale` removed from `settings.js`. Initial appearance is now defined in `PIN_DEFAULTS`; the GM uses Blacksmith's Configure Pin (with "Use as Default" toggle) for persistent customization.
- **`updateQuestPinStylesForPage`**: Removed entirely. Quest and objective pin updates now call `updateQuestPinText()` which only updates text, tags, and config — never style. All appearance decisions after initial create belong to Blacksmith.

## [13.2.7]

### Fixed
- **GitHub tag releases – release body size limit**: Tag builds no longer publish the entire `CHANGELOG.md` as the GitHub Release description (GitHub rejects bodies over 125,000 characters). The workflow now writes only the changelog section for the tagged version into `release-body.md` before `softprops/action-gh-release` runs, so releases succeed instead of failing with HTTP 422 and “Too many retries.” The release zip still includes the full `CHANGELOG.md`.

## [13.2.6]

### Fixed
- **Quest panel – objective pin state now reads from live API**: `_refreshData()` no longer reads `task.hasPinOnScene` from the `objectivePins` journal page flag (a manually-maintained mirror). A `liveObjectivePins` map is now built from `listAllQuestPins()` during the same pass that populates `liveQuestPins`, keyed by `questUuid|objectiveIndex`. Render-time objective pin state now matches the live Blacksmith pin store, eliminating the class of drift bugs where the flag and the store disagreed.
- **Quest panel – canvas deletion not reflected in panel**: `renderQuestPanelIfOpen()` now calls `_refreshData()` before `render()`. Previously it only called `render()`, which repainted the UI from the existing (stale) `this.data` — the rebuilt live map never ran. Manual tray refresh called `_refreshData()` first, which is why it worked while the hook-triggered path did not.
- **Quest panel – objective unplace silent failure**: Removed the `pins.exists({ sceneId })` pre-check in `unplaceObjectivePinForPage` that would bail out entirely if the stored `sceneId` was stale, leaving the pin on the canvas without error. Also stripped `sceneId` from the fallback `pins.update({ unplace: true })` paths in both objective and quest unplace functions, so the API resolves placement across all scenes rather than failing silently against the wrong scene.
- **Quest panel – deletion hook no longer manually patches flags**: The `blacksmith.pins.deleted` handler and `syncQuestForDeletedPins` no longer read or write `objectivePins` flags. Single-delete, bulk-delete, and scene-sync paths now all trigger a re-render via `renderQuestPanelIfOpen()` and let the live API drive state, matching the pattern used for quest-level pins.
- **Quest/objective pins – no longer override pin appearance on create or update**: Quest and objective pins no longer force `fill` or `stroke` colors when created or when quest content changes. `createQuestPin`, `createObjectivePin`, and `updateQuestPinStylesForPage` now only set layout defaults (`strokeWidth`, `iconColor`) and leave color entirely to Blacksmith pin tool defaults and user configuration. Status and objective state changes update `config`, `tags`, and `text` only — appearance is never touched.

### Removed
- **`_syncObjectivePinMirror` and `objectivePins` flag**: Removed the `_syncObjectivePinMirror` method, all flag writes to `objectivePins`, and the `objectivePins` reconciliation block in `reconcileQuestPins`. The flag was a stale mirror of placement state the Blacksmith API already owns; nothing reads it anymore.
- **`getQuestPinColor`, `getObjectivePinColor`, `QUEST_STATUS_COLORS`, `OBJECTIVE_STATE_COLORS`**: Removed the status-to-color lookup maps and their exported functions. Color is no longer derived from or driven by quest/objective status.
- **`pinStyleUsesSquireBootstrap`, `pinHasConfiguredAppearance`**: Removed both internal helpers that gated color application. No longer needed since Squire does not set pin colors.

## [13.2.5]

### Changed
- **Quest tray – status labels vs tabs**: User-visible quest status text now matches the tray filter tabs: **Available** (stored `Not Started`), **Active** (stored `In Progress`), **Succeeded** (stored `Complete`), and **Failed**. Applies to the quest card “…” → Change Status submenu, the quest window status dropdown, expanded entry status line, export preview HTML, and quest pin tooltips. Journal content and parsed values remain the canonical strings (`Not Started`, `In Progress`, `Complete`, `Failed`) for compatibility.

### Fixed why
- **Codex tray – unplace vs pin on another scene**: The map-pin control now treats “pinned” as **any** scene with `codexPinId` + `codexSceneId`, not only the active canvas, so you always get **Unplace** when a pin exists elsewhere. When the pin is on a different scene than the one you’re viewing, the tooltip names that scene (e.g. “Unplace pin (pinned on City Map)”). `unplaceCodexPin` resolves the real placed pin/scene from the Pins API (matching quest pins), uses the same `unplace` → `update({ unplace: true }, { sceneId })` fallback as quests, and only clears `codexSceneId` after a successful API call. Placement mode checks live pins across scenes so stale journal flags do not strand pins on the map or block re-pinning with a misleading “unpin first” message.
- **PanelManager – new-item cleanup interval**: The 30s `cleanupNewlyAddedItems` / inventory refresh sweep is no longer double-registered in timer bookkeeping (`trackModuleInterval` + `trackInterval`), and `PanelManager.cleanup()` no longer calls `clearInterval` on the same handle after `clearTrackedInterval` already cleared it. There is only one periodic sweep in the current tree (no separate module-load interval).
- **Blacksmith Manage Pins – Squire note pin taxonomy**: Legacy note pins stored with non-taxonomy `type` values (for example `note-pin`, `coffee-pub-squire-sticky-notes`, or display-style labels such as `Note Pin`) no longer break visibility filtering in Blacksmith’s Manage Pins window. On `ready`, the GM client runs a one-time migration (`migrateSquireNotePinTypes` in `scripts/utility-quest-pins.js`) that rewrites matching pins to the canonical `moduleId` / `type: note` keys expected by the pin taxonomy JSON. New note pins were already created with `type: note`; this corrects existing worlds only.

## [13.2.4]

### Added
- **Notes tray – sort control**: Added a sort toggle next to the filter icon in the notes tab search bar. Click to switch between **date added** (newest first, default) and **alphabetical** order by note title. The choice is saved per user (`notesSortMode`).

### Fixed
- **Quest panel – objective pin canvas deletion**: Deleting an objective pin directly from the canvas now correctly reflects in the quest panel without requiring a manual tray refresh. The `blacksmith.pins.deleted` hook now clears the matching `objectivePins` journal flag entry by pin ID directly, bypassing the Blacksmith cache (which does not reliably refresh objective-type pins via `pins.reload()`).
- **Quest panel – objective pin state source of truth**: `_refreshData()` now reads `task.hasPinOnScene` from the `objectivePins` journal page flag instead of from the Blacksmith pin cache (`pins.list()`). This matches the flag-based pattern used by Notes and eliminates cache-staleness as a failure mode for objective pin display.
- **Quest panel – objective pin placement flag**: The `objectivePins` flag is now written with an explicit `canvas.scene.id` on placement rather than relying on the sceneId returned by `pins.place()`, which may be absent depending on the Blacksmith version.


## [13.2.3]

### Changed
- **Notes window – view-mode privacy control**: The note header `Private` switch is now available outside edit mode for users who own the note. Visibility changes persist immediately from the view state instead of requiring an edit/save cycle.

### Fixed
- **Notes window – visibility sync path**: Unified the note visibility update flow so the live header toggle and the normal save path both apply the same `visibility`, `editorIds`, and ownership synchronization logic.
- **Notes window – long note view layout**: Fixed view mode so long note content scrolls inside the note body instead of pushing the tags panel and action bar out of place.


## [13.2.2]

### Changed
- **Notes window – Blacksmith Application V2 editor migration**: Reworked the sticky note window (`scripts/window-note.js`, `templates/window-note.hbs`, `styles/window-note.css`) to use a V13/Application V2-compatible ProseMirror mount path instead of the legacy helper/form behavior. Existing notes now round-trip through the shared Blacksmith window shell while preserving view/edit toggle behavior.
- **Notes window – tag UX simplification**: Replaced the split `Suggested` / `Common Tags` note tag groups with a single clickable tag cloud below the tags input. Core note tags are shown first, then existing world note tags are appended after case-insensitive de-duplication.
- **Notes window – tags panel presentation**: Wrapped the note tags area in a standard Blacksmith section so the note body stays visually open while the taxonomy controls match the Codex / Quest window treatment.

### Fixed
- **Notes window – ProseMirror content loading**: Fixed the migrated note editor so existing note HTML loads into edit mode correctly instead of opening with an empty ProseMirror document.
- **Notes window – editor interactivity**: Fixed the note editor state so the rich text area and HTML source mode are actually editable in edit mode rather than rendering as a non-interactive surface.
- **Notes window – editor layout sizing**: Fixed the note window flex/layout chain so the editor expands to fill the available vertical space down to the tags section instead of leaving a large dead gap below the note content.
- **Notes window – tag active state consistency**: Fixed note tag chip highlighting to behave case-insensitively and align with the shared Blacksmith active-chip styling used by Codex and Quest.

## [13.2.1]

### Changed
- **Quest window – Blacksmith Application V2 migration**: Replaced the legacy Quest import/edit form path with a registered Blacksmith Window API / Application V2 window (`scripts/window-quest.js`, `templates/window-quest.hbs`, `styles/window-quest.css`). Quest create/edit now opens through the shared Blacksmith window system and follows the same shell, section, action bar, and button patterns as Codex.
- **Quest window – structured editing workflow**: Rebuilt the quest editor around form-first sections instead of large text blocks. Objectives are now edited as individual cards, participants use selectable party portraits, the hidden flag uses the shared Blacksmith header switch, and the image area uses the same persistent preview/browse workflow as Codex.
- **Quest window – identity and world layout**: Cleaned up the quest form layout by splitting information into clearer sections, putting `Category`, `Status`, and `Timeframe` on a single row, and tightening the location/category flows to reduce dead space in the form.
- **Quest window – fixed taxonomy behavior**: Removed `+ New Category` from quests. Quest categories are now treated as fixed values in the quest window.
- **Quest window – objective UX**: Objective cards now have a clearer stacked layout with numbered titles, compact status controls, field tooltips, reorder controls, explicit `Delete Objective` actions, and a separate `Current` / `Set Current` control.
- **Quest tray – spacing and presentation**: Added visible spacing rhythm between quest cards so the quest list reads more like the Codex tray instead of appearing tightly stacked.
- **Party tray – selection state cleanup**: Removed the old shared multi-select action bar path from the tray so the party tab now relies only on the working `tokens selected / Clear All` state instead of a second broken `Clear / Combat` bar.

### Fixed
- **Quest save/objective serialization**: Fixed a critical quest save bug where editing and saving objectives could serialize structured objective data back into broken `[object Object]` journal content instead of valid quest objective text.
- **Quest objectives – add/reorder/delete behavior**: Fixed the `Add Objective` action and stabilized objective card state so blank draft objectives can be created, reordered, and deleted reliably before save.
- **Quest objectives – active vs status semantics**: Fixed the quest window so `Active` is no longer treated as an objective status. “Current objective” is now tracked separately and synced to the same active-objective flag used by the quest tray.
- **Quest treasure drop targets**: Added proper item drop support for both the main quest treasure area and per-objective treasure inputs so quest rewards can be populated directly from dragged items.
- **Quest edit round-tripping**: Improved quest edit round-tripping for objectives, participants, treasure, and related parsed quest data so existing quest pages survive edits more faithfully.
- **Codex startup/window compatibility**: Fixed early Codex window bootstrap issues during module load and completed follow-up compatibility fixes around save handling and HTML entity decoding for category/location values.

### Removed
- **Legacy Quest form assets**: Removed the old Quest form template and stylesheet (`templates/quest-form.hbs`, `styles/quest-form.css`) and their legacy load path after the Blacksmith window migration.
- **Legacy tray selection wrapper**: Removed the unused shared selection-wrapper template, runtime wiring, and related styling for the broken `Clear / Combat` multi-select bar.

## [13.2.0]

### Changed
- **Codex window – Blacksmith Application V2 migration**: Replaced the legacy Codex add form path with a registered Blacksmith Window API / Application V2 window (`scripts/window-codex.js`, `templates/window-codex.hbs`, `styles/window-codex.css`). Codex now opens through `registerWindow` / `openWindow`, uses the shared Blacksmith window shell and section classes, and exposes `openCodexWindow` on the module API.
- **Codex window – Blacksmith-aligned layout**: Rebuilt the window internals to match the shared Blacksmith window patterns instead of the older custom Codex chrome. Header, body, sections, action bar, and buttons now use the shared window template structure, and the oversized drag/drop hero was reduced to a compact callout.
- **Codex window – create/edit workflow**: Codex now supports both creating and editing entries in the same window. The header title reflects the current entry name when editing and uses `New Codex Entry` when creating.
- **Codex window – image workflow**: Added a persistent image section with preview, remove action, and native Foundry `FilePicker` browse action so entries can set artwork without drag/drop.
- **Codex window – category/location UX**: Category and location controls now use dedicated rows. `+ New Category` and `+ New Location` appear as the second option in their dropdowns, and the conditional create-new inputs appear inline beside the dropdown when needed (`[dropdown] [new value] [icon]` for category, `[dropdown] [new value]` for location).
- **Codex window – custom category icon**: New categories can now define a Font Awesome icon class (for example `fa-solid fa-map`) alongside the category name. The icon field is shown only when `+ New Category` is selected and is required together with the new category name.
- **Codex window – suggested tags**: Added clickable suggested tag chips in the Tags section. Clicking a chip adds or removes it from the tags input, and manual edits in the input keep chip active state in sync.
- **Codex tray – entry interactions**: Clicking an entry title now toggles the entry open/closed, and clicking a category title now toggles the category section. Entry images in the tray now open in Foundry’s native `ImagePopout`.
- **Codex tray – image presentation**: Expanded Codex tray images now render full width and scale to entry width without the prior max-height clamp.
- **Codex tray – edit action**: Added `Edit Entry` to the per-entry `...` menu so existing Codex pages can be loaded directly into the Codex window for editing.

### Fixed
- **Codex drag/drop field mapping**: Expanded drag/drop population for actors, items, journal entries, and journal pages so more Codex fields are filled consistently, including description text, link UUID/label data, and related metadata.
- **Codex drag/drop descriptions**: Dropped descriptions now append plain text to the existing description instead of overwriting it, with normalization for line breaks and duplicate content.
- **Codex drag/drop link persistence**: Fixed cases where dropped linked-document UUID data could be lost because the form state and rendered inputs were not fully synchronized.
- **Codex category list normalization**: Category dropdown options are now normalized and deduplicated case-insensitively so values like `Artifacts` and `artifacts` do not appear as separate options.
- **Codex new-category / new-location reveal**: Fixed the conditional new-category and new-location inputs so they actually appear when selected.
- **Codex save action handler**: Fixed the Application V2 save action path after the Blacksmith migration (`_ref` resolution for `ACTION_HANDLERS`).
- **Codex save compatibility warning**: Replaced deprecated global `expandObject(...)` calls with `foundry.utils.expandObject(...)` in Codex and Quest window save paths.
- **Codex category/location entity decoding**: Fixed category and location values containing HTML entities so characters like `&` round-trip correctly instead of reappearing as escaped entity text.
- **Codex panel pointer affordance**: Added pointer cursor styling for clickable entry and category titles so hover feedback matches the new click behavior.

### Removed
- **Legacy Codex form assets**: Removed the old Codex form template and stylesheet (`templates/codex-form.hbs`, `styles/codex-form.css`) and their CSS import path after the Blacksmith window migration.


## [13.1.15]
  - **Codex Panel - Image display**: Codex entries now display their associated image in the panel if available.
  - **Codex Panel - Visibility toggle**: Codex entries now display their associated visibility toggle in the panel if available.
  - **Codex Panel - Link display**: Codex entries now display their associated link in the panel if available.
  - **Codex Panel - Discovered by display**: Codex entries now display their associated discovered by in the panel if available.
  - **Codex Panel - Category display**: Codex entries now display their associated category in the panel if available.
  - **Codex Panel - Name display**: Codex entries now display their associated name in the panel if available.
  - **Codex Panel - Description display**: Codex entries now display their associated description in the panel if available.
  - **Codex Panel - Tags display**: Codex entries now display their associated tags in the panel if available.

## [13.1.14]

### Added
- **Codex pin lifecycle utilities**: Added dedicated codex pin utilities and sync handling (`scripts/utility-codex-pins.js`) to keep codex page pin flags aligned with Blacksmith pin create/update/place/unplace/delete events.
- **Codex linked-document field**: Codex entry form now supports a **Link UUID** field (`templates/codex-form.hbs`), and codex entries render that link in the panel for quick navigation to related documents.

### Changed
- **Codex pin open interaction**: Codex pins now open/navigate the Codex entry on **single click** (`scripts/codex-pin-events.js`) instead of requiring double-click.
- **Codex panel UX and layout**: Updated codex panel markup and styling (`templates/panel-codex.hbs`, `styles/panel-codex.css`, `scripts/panel-codex.js`) for improved entry readability, toolbar actions, and category/entry visibility behavior.
- **GM visibility controls in entries**: Added direct per-entry visibility eye toggles in Codex and Quest entry toolbars (`templates/panel-codex.hbs`, `templates/partials/quest-entry.hbs`) with supporting panel logic.

### Fixed
- **Codex pin navigation reliability**: Codex pin handlers now consistently switch to the Codex tray view, render the panel, and focus/highlight the matching entry after click.


## [13.1.13]

### Changed
- **Quest / objective pins – tray navigation**: Double-clicking a quest or objective pin (Blacksmith **`doubleClick`**) opens the Squire tray on the **Quests** view, switches the **quest status filter** (Active / Available / Complete) so the target quest is in a **visible** section, then scrolls to the entry and applies the existing highlight behavior. Pin handling no longer relies on a strict **`moduleId`** match when the pin is clearly a Squire quest/objective pin (type or **`config.questUuid`**).

### Fixed
- **Quest tab vs pin status**: Fix for when the panel was on e.g. **Complete** but the pin’s quest lived under **Active** — the code previously treated a quest as “found” if its DOM node existed, even when that status section was hidden. Visibility is now based on the parent **`.quest-section`**, and the handler falls back across status filters until the quest is actually shown.
- **Quest status button switching from pin open**: Double-click pin open now resolves the destination tab from live quest data (`entry.status`) instead of relying only on pin config, then applies the same UI path as clicking a status button (`_applyStatusFilter` + `.quest-status-button.active` sync). This fixes cases where the quest list stayed on the wrong tab even though scroll/highlight logic ran.

## [13.1.12]

### Changed
- **Quest / objective pin styling**: Merges Blacksmith **`pins.getDefaultPinDesign(MODULE.ID, 'quest' | 'objective')`** (Configure Pin “Default for [type]”) into quest design resolution before module setting and page flags. Squire’s legacy brown fill + status stroke is applied **only** when the merged style has **no** `fill` and **no** `stroke`; otherwise appearance is left to the pin tool / defaults. **`updateQuestPinStylesForPage`** no longer overwrites `style` when the pin already has a configured fill or stroke (still updates `config`, `text`, and `tags`). Objective pin creation now respects type defaults for size, shape, image, text options, and style when present. On **`pins.create`**, type defaults also supply **`eventAnimations`**, **`allowDuplicatePins`**, **`lockProportions`**, and **`iconText`** when saved for that type (PinData fields Squire did not previously forward).
- **Objective pin Squire baseline**: When Blacksmith has no saved default for the **`objective`** pin type, new pins use **50×50 circle**, **#8c2d0d** fill, **5px** white border (state-colored stroke on updates), no drop shadow, text below / hover / 100 max chars / 25 chars per line, scale-with-pin off, **event animations** (ripple + `interface-pop-01` on hover; scale-small + `book-open-02` on click; fade + `interface-pop-03` on delete). **`pins.getDefaultPinDesign`** still overrides any of these when the user sets “Default for objective pin”. Quest placement preview uses the same circle size and border width.
- **Pin type migrations removed**: Dropped **`pinTypeMigrationV1`**, **`pinTypeMigrationTaxonomyV2`**, and **`pinTypeMigrationTaxonomyV3`** world settings and all **`ready`** migration loops; creation relies on correct **`pin.type`** plus **`enforceSquirePinTaxonomyType`** when needed.
- **Note “Use as default” + Foundry settings**: **`NotesForm`** **`pins.configure`** calls pass **`defaultSettingKey: notesPinDefaultDesign`** (via **`NOTES_PIN_DEFAULT_DESIGN_SETTING_KEY`**) so Blacksmith’s default-for-type flow lines up with Squire’s **`game.settings`** key, matching the quest panel’s **`questPinDefaultDesign`** pattern.

### Fixed
- **Pin `type` vs Blacksmith taxonomy**: `pin.type` for Squire pins uses the same keys as Blacksmith’s module taxonomy JSON — **`quest`**, **`objective`**, **`note`**, **`codex`** — not `*-pin` suffixes. **`pins.create`**, **`getDefaultPinDesign`**, **`getModuleTaxonomy`**, **`registerPinType`**, list filters, context menus, and note flows use **`getSquirePinType()`** (validated against **`getModuleTaxonomy(MODULE.ID)`** when available) plus **`isSquirePinCategory`** / **`listSquirePinsByKind`** so pins still stored with legacy **`quest-pin`** / **`objective-pin`** / **`note-pin`** strings are still recognized where needed.
- **Pin `type` showing “Quest Pin” / “Objective Pin”**: Saved **`getDefaultPinDesign`** blobs could carry **`type`** as a **display label**; Blacksmith **`pins.create`** can merge that over Squire’s **`quest` / `objective`** key. **`getPinTypeDefaultDesign`** strips **`type`**, **`id`**, and **`moduleId`** from defaults; objective structural merge omits **`type`**; **`enforceSquirePinTaxonomyType`** runs after quest/objective/note **`pins.create`**; internal **`SQUIRE_PIN_TYPE_FIX_MAP`** maps label and legacy strings to taxonomy keys for that enforcement path.

## [13.1.11]

### Changed
- **Pin taxonomy – Blacksmith-owned**: Removed all hardcoded pin tag lists from Squire. Taxonomy (types + tags) is now owned entirely by Blacksmith's global JSON and read at runtime via `pins.getModuleTaxonomy(MODULE.ID)`. Squire no longer calls `registerPinTaxonomy`.
- **Pin type names**: Renamed pin type strings to match Blacksmith's taxonomy keys — `'quest'` → `'quest-pin'`, `'objective'` → `'objective-pin'`, `'coffee-pub-squire-sticky-notes'` → `'note-pin'`. Updated across all creation, filtering, and event-handler code (`utility-quest-pins.js`, `panel-notes.js`, `panel-quest.js`, `quest-pin-events.js`).
- **Pin tags – quest and objective pins**: Quest and objective pins now carry taxonomy-driven tags derived from `questCategory` at creation and on style refresh. `'Main Quest'` → `['quest', 'main']`, `'Side Quest'` → `['quest', 'side']`, etc. Tags are validated against the live Blacksmith taxonomy and fall back gracefully if unavailable.
- **Pin tags – note pins**: Note pins now carry a taxonomy-driven tag derived from the note's visibility flag (`'party'` → `'party'`, `'private'` → `'personal'`), sourced from `getModuleTaxonomy` with fallback. Tag is kept in sync on pin update.
- **Pin taxonomy registration**: Added `registerPinType` calls for all four Squire pin types (`quest-pin`, `objective-pin`, `note-pin`, `codex-pin`) so Blacksmith's UI labels them correctly. `codex-pin` is registered but has no creation code yet.

### Fixed
- **Existing pin migration**: One-time GM-only migration runs on `ready` to rename existing world pins from old type strings to new taxonomy keys. Guarded by a `pinTypeMigrationV1` world setting so it runs exactly once per world.
- **Note pin console spam**: Removed `logPinPackage` debug logging function and all three of its call sites from `panel-notes.js`.

## [13.1.10]

### Fixed
- **Blacksmith bootstrap order**: When Squire’s `ready` ran before Blacksmith finished wiring window globals, `BlacksmithModuleManager.registerModule` and `BlacksmithHookManager.registerHook` could throw on `null`. Squire now `await`s `BlacksmithAPI.waitForReady()` when Blacksmith is active, registers via `game.modules.get('coffee-pub-blacksmith').api.registerModule` with a `BlacksmithModuleManager` fallback, and routes hook registration through `api.HookManager` (with global fallback). The delayed tray `trackModuleTimeout` callback also waits for Blacksmith before registering `controlToken`. See [API: Core Blacksmith](https://github.com/Drowbe/coffee-pub-blacksmith/wiki/API:-Core-Blacksmith).

## [13.1.9]

### Added
- **PanelManager – menubar readiness**: `ensureReadyForMenubar()` and `actorForMenubarFallback()` so Blacksmith menubar actions can bootstrap the tray when `PanelManager.instance` is not ready yet (same actor resolution as delayed init: controlled owned token, first owned token, then assigned character).

### Changed
- **Blacksmith menubar registration**: Dice tray, macros, and quick note tools are registered only after the excluded-user check (they depend on the tray). Explicit `groupOrder: 999` on those tools per Blacksmith menubar API guidance. Calls `renderMenubar(true)` after registration so the bar picks up tools when registration runs later in `ready`.

### Fixed
- **Blacksmith menubar – macros and dice tray**: Fixed `TypeError: Cannot set properties of null (setting 'macrosPanel')` / equivalent dice tray failure when opening from the menubar before delayed tray init or while another `initialize()` was in flight. `openMacros` and `openDiceTray` now await `ensureReadyForMenubar()` and show a clear warning if the tray is unavailable (e.g. excluded user).

## [13.1.8]

### Changed
- **Macros icon**: Replaced macros icon with `fa-solid fa-code` in the tray handle and in the Blacksmith menubar tool registration.
- **Unfavorited heart icon**: Unfavorited (dimmed) heart in Favorites/Character tab now uses the same neutral color and dimness as the prepared and shield icons (`#9f9275` at 0.3 opacity) instead of dimmed red.
- **Icon hover color**: Tray, party panel, and handle icon mouseover color set to `rgba(231, 91, 1, 1.0)` (tray buttons, spell/weapon controls, search clear, party card actions, handle pin/viewcycle/toggle, chevron, pinned quest name).
- **Shield icon hover**: Equipped (non-dimmed) shield icon now uses the same orange hover color instead of staying blue.
- **Dimmed icon hover**: Tray and spell/weapon control icons in dimmed (faded) state now go to full opacity on hover so the hover color is visible.

### Fixed
- **Party panel – portrait and open-sheet clicks**: "Click to share portrait with all players" and "Open character sheet" (feather icon) did nothing when clicked. Listener setup order was corrected so card replacement no longer removes those handlers; portrait and open-sheet listeners are now attached after card replacement.



### Changed
- **Tray panels - shared item structure and styling**: Unified stacked tray item markup and selectors across Favorites, Weapons, Spells, Features, and Inventory to use shared classes (`panel-item`, `panel-item-row`, `panel-item-name`, `panel-item-image-container`, `panel-item-roll-overlay`) and shared `data-item-id` targeting.
- **Item context badges**: Normalized action/components/count display to `panel-item-context` + `panel-item-badge` variants. Action badges are round and color-coded, spell component badges are square and color-coded, and count/use/level values use shared `context-count`.
- **Top panel shells**: Consolidated duplicated tray shell styles for Health, Experience, Abilities, Attributes, GM, Global Filters, Dice Tray, and Macros into one shared rule in `styles/tray.css`.

### Fixed
- **Quest pins – journal permission on reconcile**: Fixed "User lacks permission to update JournalEntryPage" when a player triggered quest pin reconcile (e.g. double-click gather pin flow). `reconcileQuestPins` was writing `pinId`, `sceneId`, and `objectivePins` flags to journal pages on the client; those writes require edit permission. Reconcile now runs only for GMs (`if (!game.user.isGM) return`), so player-triggered reconcile no-ops without throwing.
- **GM Details empty state spacing**: Removed empty header/content gap by hiding the entire GM details panel when no resistances, immunities, or biography data exist.

### Removed
- **Legacy tray item hooks/classes**: Removed unused per-panel item/count class hooks and legacy inline/partial remnants that duplicated shared tray item behavior.


## [13.1.6]

### Changed
- **Tray**: Cleaned up tray CSS (`styles/tray.css`).

### Fixed
- **Codex Panel - Invalid selector on restore**: Fixed `SyntaxError: Failed to execute 'querySelector' on 'Element'` when restoring collapsed category state. Category names stored in `codexCollapsedCategories` can include newlines/whitespace (e.g. from "Characters" / "Browse" UI), making attribute selectors like `[data-category="${category}"]` invalid. Replaced `querySelector` with the same safe approach used elsewhere: select all `.codex-section[data-category]` and find by matching trimmed `data-category` to the stored category.

### Removed
- **Quest pin legacy (Blacksmith migration)**: Removed unused quest pin tooltip template `tooltip-pin-quests-quest.hbs` (only objective tooltip is used, from the tray handle). Removed `themes/quest-pins.json` and `TEMPLATES.TOOLTIP_QUEST_PIN`; pin appearance is fully handled by Blacksmith and module settings.


## [13.1.5]

### Fixed
- **Spells Panel - Undefined spellbook**: Fixed `TypeError: Cannot read properties of undefined (reading 'spell1')` when rendering the spells panel for actors without spell data (e.g. NPCs, loot, vehicles). Added guards for `actor.system.spells` in `_getSpellSlots()` and the spell slot pip click handler.
- **Panel Manager - Token deletion race**: Fixed `TypeError: Cannot read properties of null (reading 'macrosPanel')` and `Cannot read properties of null (reading 'renderPanels')` when deleting a controlled token. Race between `controlToken` and `deleteToken` hooks caused null access. Added abort checks after each `await` in `PanelManager.initialize()` and null guard before `renderPanels` in the `deleteToken` callback.
- **Spells Panel - Duplicate listeners on re-render**: Added `AbortController`-based listener lifecycle so delegated click handlers are torn down before rebind. Prevents stacked handlers, double actions, and gradual memory/performance degradation during frequent panel renders.
- **Features Panel - Duplicate listeners on re-render**: Added `AbortController`-based listener cleanup and panel `destroy()` teardown to prevent listener accumulation and repeated callback execution after multiple renders.
- **Favorites Panel - Duplicate listeners on re-render**: Added centralized listener abort/rebind flow for panel-level and cloned-control listeners, plus explicit `destroy()` cleanup (including context menu close) to prevent stale handlers and retained references.
- **Quest Panel - Incomplete destroy teardown**: Updated `destroy()` to call `_clearQuestPinPlacement()` and abort `_questListenersAbort`, ensuring canvas/window listeners are removed when panel instances are replaced.

## [13.1.4]

### Added
- **Print Character - Cover Page**: Cover page with character name, race • class • level subtitle, and full-width portrait. Uses `page-break-after` for separate first page when printing.
- **Print Character - Biography Section**: Biography tab data after Skills: physical traits (eyes, hair, skin, height, weight, age, gender, faith), character details (race, background, size), personality traits, ideals, bonds, flaws, and biography text.
- **Print Character - Stats & Combat**: Initiative, speed (walk/fly/swim/climb/burrow), hit dice, temporary HP, experience points, saving throws, and trait badges (senses, resistances, armor proficiencies, weapon proficiencies, languages).
- **Print Character - Inventory Extras**: Encumbrance, currency (PP/GP/EP/SP/CP), and dedicated Weapons section (separate from equipment) with damage formulas.
- **Print Character - Image Overflow Fix**: CSS for images inside item descriptions, additional details, biography content, and features so they scale to fit (`max-width: 100%`) and do not overflow.

### Changed
- **Print Character - Cover Subtitle**: Replaced pipe (`|`) with bullet (`•`) between race and class/level on cover page.
- **Print Character - Ability Labels**: Ability Scores section now uses prepared abilities with proper labels (Strength, Dexterity, etc.) from CONFIG.DND5E instead of raw system data.
- **Print Character - Appearance Section**: Removed duplicate Appearance block; physical traits remain in the Biography section grid only.

### Fixed
- **Print Character - ES5 Compatibility**: Replaced nullish coalescing (`??`) and optional chaining (`?.`) in `utility-print-character.js` with ES5-safe patterns to fix SyntaxError in environments that do not support ES2020.
- **Print Character - Missing Ability Labels**: Ability score boxes now display labels (Strength, Dexterity, etc.); template was using `actor.system.abilities` which lacks a `.label` property.

## [13.1.3]

### Added
- **Quest Status Filter Buttons**: Quest tab now uses filter buttons (like Notes) to show one status at a time: Active, Available, Complete. Removed "All" option.
- **Quest Subgroup Headers**: Complete section shows "Succeeded" and "Failed" as subgroup headers instead of expandable title bars.

### Changed
- **Quest Status Labels**: Renamed "In Progress" → "Active", "Not Started" → "Available", "Completed" → "Complete". "Failed" unchanged.
- **Quest Active/Available Sections**: Removed redundant expandable title bars; these sections are always expanded (no collapse).
- **Quest Complete Section**: Merged Failed into Complete; both appear under the Complete button with "Succeeded" and "Failed" subgroup headers. Replaced expandable Complete title bar with subgroup headers.
- **Character Panel Search**: Search term is now persisted and re-applied when stacked panels (Favorites, Weapons, Spells, Features, Inventory) re-render (e.g. 30s cleanup, item drops). Added `reapplySearch()` to restore filtered view after panel refreshes.
- **Quest Pin Sync**: Debounced quest-pin-sync handler (50ms) to reduce rapid successive panel refreshes.

### Fixed
- **Quest Panel Collapse/Expand**: Fixed quests becoming un-expandable after setting an objective active or placing a pin. Duplicate event listeners on re-render caused double-toggle (expand then collapse). Now uses `AbortController` to clear previous listeners before adding new ones.
- **Quest Panel Redundant Renders**: Removed duplicate full re-renders after placing/unplacing quest and objective pins; sync hooks alone now trigger the refresh.

## [13.1.2]
### Added
- Notes now create a note + unplaced pin immediately on open (no draft hiding); "Untitled Note" behavior matches typical note apps.
- Save-and-place flow in Notes window: **Save and Place Pin** launches the canvas placement cursor after save.
- Quick Note tool registered in the Blacksmith menubar (left/general group).
- Unplaced pin support across the notes system (create, update, delete, and configure without a scene).
- Pins API hooks wired for create/place/unplace/update/delete to keep note flags in sync.
- Note edit locks with “being edited” indicators (tray + window). Locks are per-note flags and auto-expire after 30 minutes of idle time.

### Changed
- Notes pin workflow fully migrated to Blacksmith Pins API (create/update/delete/placement/ownership sync).
- Note icon configuration uses Blacksmith `pins.configure()` (legacy NoteIconPicker removed).
- Default note visibility set to **private**.
- Default sticky note pin fill set to `rgba(205, 200, 117, 0.9)` when no user default is set.
- Notes pin defaults now pull from Blacksmith per-user defaults via `pins.getDefaultPinDesign()` with world default fallback.
- Note edit locks now clear on save/close, on client load for the current user, and when a user disconnects.

### Fixed
- Pin configuration now works for unplaced pins (recovery + create-on-demand in note window).
- Prevented pin ownership/visibility desyncs and improved unpin behavior using `unplace`.
- Normalized note icon storage to avoid `fa-solid` spam and `<img>` 404s.
- Reduced log spam and sync loops caused by pin updates.
- Players can save pin design defaults without world-setting permission errors (client-scope defaults).
- Player pin updates for **unplaced** pins now route through GM (prevents world-setting permission errors; GM must be online).
- GM edits no longer convert a player’s private note into a GM private note.
- Early-load settings guard prevents startup errors when `notesJournal` is not yet registered.
- Pin placement/unplacement now reloads the scene so pins disappear/appear immediately.
- Player pin placement now routes through GM, with fallback for older proxy actions.
- Save and Place Pin button reliably triggers the placement flow.

## [13.1.1] 
### Added
- Notes view mode with Edit toggle in the header (view/read-only vs edit).
- Notes list view with dedicated template/layout and view toggle.
- Pin context menu items: View Note, Edit Note, Delete Pin and Note.
- Note form header meta now shows editor avatars, location, and formatted date.

### Changed
- Notes window title now shows "Edit Note" / "View Note" (title shown in header body).
- Notes pin creation sends size, icon, style, ownership consistently; note updates sync pin data.
- Notes styling reorganized with clear Card/List sections and theme-specific blocks.
- Notes CSS loading moved to `styles/default.css` imports (removed runtime injection).
- Removed legacy pin reload workaround now that `pins.update()` handles icon/image swaps.
- Removed unused note pin color constant.

### Fixed
- Note pin placement cursor behavior and pin preview alignment.
- Notes view mode layout to keep content scrollable above tags.
- Removed duplicate note pin text scale writes during pin configuration and note icon updates.
- Player pin placement now routes through a GM socket when direct pin creation is denied.

## [13.1.0] - Sticky Notes

### Added
- **Complete Notes System Redesign**: New card-based notes panel matching Codex and Quest styling
  - Dark theme with transparent content container and bordered cards
  - Header layout: visibility badge (icon-only) | title | action buttons (edit, pin, delete)
  - Footer layout: editor avatars (left) | timestamp (right)
  - Tags displayed at bottom of cards with Codex-style formatting
- **NotesForm Class**: New FormApplication for creating and editing notes
  - Supports both create and edit modes with proper data loading
  - Window title updates dynamically ("New Note" vs "Edit Note: [Title]")
  - Form remembers window size and position
- **Notes Ownership Sync**: GM-mediated ownership updates via Blacksmith sockets with owner/none model
  - Non-GM users can create notes; GM syncs ownership based on visibility
  - Socket handler `squire:updateNoteOwnership` for cross-client synchronization
- **Notes Window Persistence**: Notes form now remembers size and position
- **Notes Footer Avatars**: Note cards display editor avatars instead of author icon
  - Shows multiple editor avatars when note has been edited by multiple users
  - Falls back to author name with icon if no avatars available
- **Notes Filter Toggle**: Collapsible filter section with toggle button
  - Filters can be hidden/shown via filter icon in search bar
  - Matches Codex/Quest filter UX patterns

### Changed
- **Notes Panel Styling**: Complete visual overhaul to match Codex and Quest panels
  - Content container: transparent background, 6px border radius, 2px white border
  - Note cards: dark charcoal background (rgba(0,0,0,0.3)), light borders, golden-brown text
  - Filters: dark background (rgba(0,0,0,0.6)), matching Codex/Quest filter styling
  - Search input: white text on dark background, clear button, filter toggle
  - Tags: red-tinted styling matching Codex/Quest tag appearance
- **Notes Editor**: Switched to Foundry ProseMirror editor for note content
  - Rich text editing with full FoundryVTT editor capabilities
  - Native image handling through editor (drag/drop, paste from clipboard)
- **Notes Form Layout**: Complete redesign matching XP window patterns
  - Header section with banner image background and circular portrait/icon
  - Title input in header with meta information
  - Visibility toggle switch in header controls
  - Sectioned body with collapsible headers (CONTENT, TAGS, etc.)
  - Styled form actions footer with Save/Cancel buttons
- **Notes Visibility UI**: Replaced dropdown with full-width icon+label button group
  - Three buttons: All, Party, Private with icons
  - Active state highlighting with golden-brown accent
  - Matches modern UI patterns from other Blacksmith modules
- **Notes Filters**: Codex/Quest-style filter UX with clear button and tag cloud toggle
  - Clear search button (X icon) that resets search and filters
  - Filter toggle button to show/hide filter section
  - Tag cloud with clickable tags for filtering
  - Scene filter dropdown (when scenes available)
- **Tags Normalization**: Notes tags forced to uppercase for consistent filtering
  - Tags displayed in uppercase on cards and in filter cloud
  - Tag matching is case-insensitive but display is normalized
- **Note Header Image**: Uses first note image as header portrait when available
  - Circular portrait in form header shows note's first image
  - Falls back to icon if no image present
- **Image Handling**: Removed custom image upload UI in favor of editor-native behavior
  - Images handled directly through ProseMirror editor
  - Drag-and-drop and clipboard paste supported
  - No separate image upload section in form
- **Note Card Layout**: Reorganized card structure for better information hierarchy
  - Actions moved to header (right side) for quick access
  - Footer moved after tags for better visual flow
  - Visibility badge icon-only (no text) positioned before title
  - Removed separate image display section (images in content only)

### Fixed
- **Notes Filters**: Tag filtering now uses precomputed tag CSV and additive matching
  - Tags stored as comma-separated string in data attribute for efficient filtering
  - Multiple tag selection works correctly with additive logic
- **Notes Clear Search**: Clear button now resets search and filters
  - Properly clears search input and resets all filter states
  - Button disabled state when search is empty
- **Notes Tag Interactions**: Clicking a note tag filters by that tag
  - Tag clicks in cards and filter cloud properly update filter state
  - Active tag highlighting shows selected filters
- **Notes Panel Refresh**: Panel now refreshes automatically on note create/update/delete
  - Hooks registered for `createJournalEntryPage` and `deleteJournalEntryPage`
  - Panel refreshes when notes are modified via form or journal
- **Notes Form Editing**: Edit mode properly loads existing note data
  - Title, content, tags, visibility, and location correctly populated
  - Image extraction from content works for editing
  - Ownership updates correctly when visibility changes (GM only)


## [13.0.8] - Settings Scope Migration

### Changed
- **Settings Scope Migration**: Converted 36 user preference settings from `client` scope to `user` scope for cross-device synchronization
  - User preferences now sync across devices when logging in from different browsers or computers
  - Settings affected include:
    - Tab visibility settings (Party, Notes, Codex, Quests)
    - Panel visibility settings (Experience, Party Stats, Health, Abilities, Stats, Dice Tray, Macros)
    - Handle display settings (Conditions, Primary/Secondary Stats, Favorites, Health Bar, Dice Tray Icon, Macros Icon)
    - Panel visibility preferences (Favorites, Weapons, Spells, Inventory, Features)
    - Filter states (Prepared Spells, Equipped Weapons/Inventory, Favorites filters)
    - View modes (Default Tab, View Mode)
    - User macros and favorite macros
    - Quest pin text display preference
    - Hide Foundry hotbar preference
  - Device-specific settings remain as `client` scope (window positions, sizes, offsets, collapsed states, sound paths)
  - This change ensures user preferences follow them across all devices while maintaining device-specific UI state

## [13.0.7] - Macro Drag & Drop Improvements

### Fixed
- **Macro Window Layout**: Fixed macros window content not filling the entire container
  - Updated CSS in `window-macros.css` to ensure `macros-content` expands to fill `panel-container`
  - Changed height from `auto` to `100%` for proper flexbox expansion
  - Content now properly fills the window without empty space at the bottom
- **Internal Drag Detection**: Fixed drop target showing during internal macro reordering
  - Added `isInternalDrag` flag tracking to distinguish internal vs external drags
  - Drop target (green border and last slot highlight) now only appears for external macro drags
  - Internal reordering no longer triggers the drop target visual feedback

### Changed
- **Simplified Macro Drop System**: Completely refactored macro drag-and-drop for better reliability
  - Removed complex `showAddSlot` logic with timeouts and multiple state management paths
  - Simplified to window-wide drop target approach: drag anywhere over window shows drop target
  - External macros always add to the last slot regardless of where dropped
  - Internal reordering still works per-slot (drag from one slot to another)
- **Drop Target Visual Feedback**: Improved visual feedback for external macro drops
  - Added green dotted border overlay (`::before` pseudo-element) on window/panel when dragging external macros
  - Added green glow highlight on last slot to indicate where macro will be added
  - Visual feedback uses overlay approach to prevent content shifting
  - Drop target only appears for external macro drags, not internal reordering

### Technical
- **Code Cleanup**: Removed unused `showAddSlot` state management and related cleanup handlers
- **Event Handling**: Improved drag event handlers with better state tracking and cleanup
- **CSS Organization**: Identified duplicate CSS definitions between `panel-macros.css` and `window-macros.css` (documented in TODO.md for future cleanup)

## [13.0.6] 

### Fixed
- **PanelManager jQuery Method Error**: Fixed `PanelManager.element.addClass is not a function` error
  - Replaced jQuery `.addClass('expanded')` with native DOM `classList.add('expanded')` in `manager-panel.js` (line 2178)
  - Error occurred when restoring expanded state after token selection changes
  - Now uses consistent native DOM methods matching other parts of the codebase

## [13.0.5] 

### Changed
- **Menubar Tools**: Update our menubar tools sto support the changes to the blacksmith API.


## [13.0.4] - Build Fix
### Fixed
- forgot to include the new resources folder with the light source mapping.

## [13.0.3] - Event Listener Fixes & jQuery Migration

### Fixed
- **Duplicate Event Listeners in Weapons Panel**: Fixed item/weapon action buttons triggering multiple times when clicked
  - Implemented proper event listener management in `panel-weapons.js`
  - Added `_eventHandlers` array to store handler references for cleanup
  - Updated `_removeEventListeners()` to explicitly remove stored handlers using `removeEventListener`
  - Modified `_activateListeners()` to store handler references before adding them
  - Prevents accumulation of duplicate listeners on panel re-renders
- **Duplicate Event Listeners in Inventory Panel**: Fixed inventory item action buttons triggering multiple times when clicked
  - Implemented proper event listener management in `panel-inventory.js`
  - Added `_eventHandlers` array to store handler references for cleanup
  - Updated `_removeEventListeners()` to explicitly remove stored handlers using `removeEventListener`
  - Modified `_activateListeners()` to store handler references before adding them
  - Prevents accumulation of duplicate listeners on panel re-renders
  - Action buttons (use, equip, favorite, send) now trigger only once per click
- **Light Icon State Synchronization**: Fixed light icons sometimes showing incorrect state
  - Simplified to use actor flag as single source of truth (matching favorites pattern)
  - Removed token state checking that caused timing issues
  - Icons now reliably reflect active light source state
- **Quest Entry Expand/Collapse Button**: Fixed quest entry expand/collapse button not working
  - Updated `_activateListeners()` in `panel-quest.js` to use `getNativeElement()` helper for consistency
  - Fixed event handler to properly stop propagation and prevent header click handler interference
  - Quest entries now properly expand and collapse when clicking the chevron icon
- **Party Panel jQuery Migration**: Completed jQuery to native DOM migration in `panel-party.js`
  - Fixed Dialog callback (line 663) to use native DOM `querySelector()` instead of `html.find()`
  - Migrated GM approval buttons (lines 843-855) to use `querySelectorAll()` and `addEventListener()`
  - Migrated transfer request buttons to native DOM with proper handler attachment tracking
  - Fixed disabled button state (lines 964-965) to use native DOM `disabled` property and `classList`
  - Fixed processing message (lines 1288-1290) to use `createElement()` and `appendChild()` instead of jQuery `append()`
  - All jQuery patterns replaced with native DOM methods for FoundryVTT v13 compatibility
- **Party Panel Syntax Error**: Fixed missing closing parenthesis in `panel-party.js` forEach loop
  - Corrected event handler closure structure for transfer request button handlers
  - File now loads without syntax errors
- **Favorites Panel Async/Await Issues**: Fixed "Cannot read properties of undefined (reading 'forEach')" errors
  - Added missing `await` keywords to all async method calls in `panel-favorites.js`
  - Fixed `_getItems()`, `_getWeapons()`, `_getSpells()`, and `_getFeatures()` calls to properly await results
  - Updated `panel-inventory.js` and `panel-features.js` to return proper object structure when actor is missing
  - Prevents panels from trying to iterate over Promise objects instead of data arrays
- **Favorites Not Removed on Item Deletion**: Fixed favorited items remaining in favorites panel after deletion
  - Updated `deleteItem` hook in `squire.js` to remove deleted items from both panel and handle favorites
  - Added favorites panel refresh when items are deleted
  - Ensures favorites list stays synchronized with actual actor items
- **Favoriting Performance**: Fixed favoriting operations taking 3-10 seconds to update icons
  - Removed duplicate `_getItems()`, `_getWeapons()`, `_getSpells()`, and `_getFeatures()` calls from heart icon handlers
  - `manageFavorite()` already refreshes all panels, making duplicate calls redundant
  - Favoriting is now near-instant instead of taking several seconds
- **Event Propagation Issues**: Fixed multiple click events firing when clicking icons in favorites panel
  - Added `event.preventDefault()` and `event.stopPropagation()` to all icon handlers in favorites panel
  - Added processing guards to light icon handlers to prevent multiple rapid clicks
  - Applied fixes to light, heart, shield, sun, feather, and roll overlay handlers
  - Prevents "Item does not exist" errors from multiple consumption attempts
  - Applied same fixes to inventory and weapons panels for consistency
- **CharactersWindow onClose Callback**: Fixed "Cannot set properties of undefined (setting 'onClose')" error
  - Added `onClose` callback support to `CharactersWindow` constructor
  - Overrode `close()` method to call `onClose` callback if provided
  - Updated `panel-inventory.js` to pass `onClose` through constructor instead of accessing non-existent `app` property
- **mergeObject Deprecation Warnings**: Fixed deprecation warnings for global `mergeObject` access
  - Updated `panel-codex.js` and `window-quest.js` to use `foundry.utils.mergeObject` instead of global `mergeObject`
  - All files now use namespaced FoundryVTT v13 API

### Changed
- **Inventory Panel**: Added light icon support with state management
  - Light icons appear before shield icon in item buttons
  - Icons update automatically when light state changes
  - Integrated with existing favorite and equipped state management
- **Weapons Panel**: Added light icon support matching inventory panel functionality
  - Light icons for weapons that are light sources (e.g., Flame Tongue, Sun Blade)
  - Same visual feedback and toggle behavior as inventory panel
- **Favorites Panel**: Added light icon support for favorited light sources
  - Consistent behavior across all panels
  - Light state synchronized with actor flags
- **Quest Panel**: Improved event handler consistency
  - Updated to use `getNativeElement()` helper method for jQuery detection
  - Standardized with other migrated panels for better maintainability
- **Party Panel**: Complete jQuery to native DOM migration
  - All Dialog callbacks now use native DOM methods
  - Event handlers use `addEventListener()` with proper cleanup tracking
  - Button state management uses native DOM properties (`disabled`, `classList`)
  - Message creation uses `createElement()` and `appendChild()` instead of jQuery

### Added
- **Token Lighting System**: Comprehensive light source management for items and weapons
  - New light icon in inventory, weapons, and favorites panels for items that can be used as light sources
  - Light icon appears orange/yellow when light is active, faded when inactive
  - Clicking light icon toggles light on/off for player's token
  - Switching between different light sources automatically replaces the previous light
  - Light state persists across sessions using actor flags
- **Light Sources Configuration**: New `resources/light-sources.json` file defining all available light sources
  - Supports all FoundryVTT light configuration fields (dim, bright, angle, color, alpha, animation, etc.)
  - Includes base light sources: torch, candle, lamp, lantern, oil
  - Includes magical light sources: driftglobe, moon-touched sword, flame tongue, sun blade, holy avenger, lightbringer, gem of brightness, midnight oil
  - Each light source can have aliases for name variations (e.g., "Hooded Lantern" vs "Lantern, Hooded")
  - `consumable` field (boolean) to mark items that should be consumed when used
  - `actionable` field (boolean) to mark items that should trigger their action when light is activated
- **Fuzzy Matching**: Base light source fallback system
  - When `tokenLightingFuzzyMatch` setting is enabled, items with light-related keywords automatically match base light sources
  - Supports fuzzy matching for: candle, lantern, oil, lamp
  - Only activates when no exact match is found (last resort)
- **Light Utility Module**: New `scripts/utility-lights.js` with comprehensive light management
  - `LightUtility` class for all light-related operations
  - Name normalization for case-insensitive, punctuation-agnostic matching
  - Alias support for handling item name variations
  - Actor flag-based persistence for active light source tracking
  - Token light application and removal with full configuration support
- **Settings Integration**: Three new world settings for light system
  - `tokenLightingFuzzyMatch`: Enable fuzzy matching for base light sources (default: true)
  - `tokenLightingConsumeResource`: Consume items when light is used (default: false)
  - `tokenLightingLinktoAction`: Trigger item action when light is activated (default: false)
- **Quest System Architecture Documentation**: Created comprehensive `overview-quests.md` documentation
  - Documents the complete quest system architecture for reuse by other modules
  - Covers core design philosophy (journal-based storage, HTML state markers, scene pin integration)
  - Details all architecture components (QuestParser, QuestForm, QuestPanel, QuestPin)
  - Explains data flow for quest creation, display, completion, and pin management
  - Documents key design patterns (parser-based architecture, state-based tasks, hash-based numbering)
  - Provides template structure documentation and integration points
  - Includes best practices, extension points, and migration considerations
  - Follows the same format as `overview-codex.md` for consistency

### Technical Improvements
- **jQuery Migration Progress**: Continued migration from jQuery to native DOM methods
  - `panel-party.js`: Fully migrated all remaining jQuery usage (Dialog callbacks, button handlers, DOM manipulation)
  - `panel-quest.js`: Standardized jQuery detection using `getNativeElement()` helper
  - `panel-experience.js`: Complete jQuery to native DOM migration
    - Replaced all jQuery methods (`.find()`, `.html()`, `.click()`, `.addClass()`, `.toggleClass()`, `.hasClass()`, `.css()`)
    - Added `getNativeElement()` helper usage for consistent jQuery detection
    - Converted event handlers to use `addEventListener()` with proper null checks
    - Matches migration pattern used in `panel-stats.js` for consistency
  - `panel-party-stats.js`: Complete jQuery to native DOM migration
    - Removed jQuery detection pattern (`instanceof jQuery`)
    - Replaced `.find()` and `.html()` with native DOM equivalents
    - Converted `.length` check to native DOM null check
    - Simplified code by removing jQuery dependency
  - All migrated files now use consistent patterns for jQuery detection and native DOM operations
  - Improved code consistency and maintainability across panel files
  - **All standard panels now fully migrated** - jQuery usage eliminated from all panel files
- **jQuery Detection Pattern Audit**: Completed comprehensive audit of all jQuery detection patterns
  - Reviewed all files for unnecessary detection patterns on `querySelector()` results
  - Verified all remaining jQuery detection patterns are necessary and correctly placed
  - Updated JSDoc comments for accuracy (`panel-codex.js`)
  - **Result:** All detection patterns are necessary for FoundryVTT v13 compatibility
  - No unnecessary patterns found - codebase follows best practices
- **Event Handler Optimization**: Improved event handling across all panels
  - Removed duplicate data fetching calls that were causing performance issues
  - Added proper event propagation control to prevent multiple click events
  - Implemented processing guards to prevent rapid-fire clicks on async operations
  - Enhanced error handling for deleted items and missing actors

## [13.0.2] - Panel Normalization & Bug Fixes

### Changed
- **Panel CSS Normalization**: Refactored all collapsible panels to use shared CSS classes and IDs
  - Created normalized `.tray-panel-content` class for all panel content containers
  - Standardized toggle icons with IDs (`#gm-toggle`, `#abilities-toggle`, `#stats-toggle`, `#macros-toggle`, `#dicetray-toggle`, `#exp-toggle`, `#health-toggle`)
  - Added centralized CSS rules in `common.css` for consistent panel behavior
  - Removed duplicate CSS from individual panel stylesheets (abilities, stats, macros, dicetray, experience, health, GM)
  - Updated all panel templates to use IDs and shared content class
  - Panels now share consistent expand/collapse animations and styling
- **Panel Structure Refactoring**: Updated panel templates and JavaScript to use normalized pattern
  - All panels now use `id="[panel]-content"` and `class="tray-panel-content"` for content areas
  - All toggle icons use `id="[panel]-toggle"` for consistent targeting
  - JavaScript updated to query by IDs instead of classes
  - Health panel refactored to match normalized pattern

### Fixed
- **Stats Panel Animation**: Fixed expand/collapse animation visual inconsistencies
  - Corrected chevron positioning and layout to match abilities panel
  - Fixed CSS `display`, `position`, `width`, and `height` properties for `.stats-toggle`
  - Chevron now properly positioned and rotates correctly
- **GM Tools Content Scrolling**: Fixed GM Tools panel content not scrolling when larger than container
  - Added `overflow-y: auto` and `overflow-x: hidden` to `.tray-panel-content` in GM panel
  - Content now scrolls properly when exceeding container height
- **Macro Panel Content Scrolling**: Fixed Macro panel content not scrolling when larger than container
  - Added `max-height: 200px`, `overflow-y: auto`, and `overflow-x: hidden` to macro panel content
  - Macros list now scrolls when there are many macros
- **Panel Collapse/Expand Issues**: Fixed panels not collapsing/expanding after CSS normalization
  - Fixed GM panel inverted toggle logic (`isCollapsed` assignment corrected)
  - Fixed dice tray duplicate listeners by cloning `trayTitle` element
  - Fixed health panel not using normalized CSS (refactored to use IDs and shared class)
  - All panels now properly collapse and expand with consistent animations
- **Health Panel Controls Layout**: Fixed health panel controls not filling width and buttons not flexing
  - Added `width: 100%` to `.hp-controls` container
  - Added `flex: 1` to `.hp-btn` buttons for equal width distribution
  - Added `flex: 1` with `min-width: 60px` to `.hp-amount` input
  - Controls now properly fill tray width and buttons expand correctly
- **Ability Roll API Errors**: Fixed `Error: One of original or other are not Objects!` when rolling ability checks
  - Updated `rollAbilityCheck` and `rollSavingThrow` calls to use correct D&D5e v5.2.2 API format
  - Changed from string parameter to object with `ability` property: `{ ability: abilityKey }`
  - Applied fix to both `panel-abilities.js` and `panel-character.js`
- **Ability Save Method**: Fixed `TypeError: this.actor.rollAbilitySave is not a function`
  - Changed `rollAbilitySave` to `rollSavingThrow` (correct method name in D&D5e v5.2.2)
  - Updated both ability panel and character panel save handlers
- **Double-Click Issue**: Fixed ability buttons triggering duplicate roll dialogs
  - Added button cloning in `panel-character.js` to prevent duplicate event listeners
  - Cloned toggle button in `panel-abilities.js` to prevent duplicate toggle listeners
  - Ensures clean event handler setup when `_activateListeners` is called multiple times
- **Health Panel Update Error**: Fixed `TypeError: this.element?.find is not a function` in `_onActorUpdate`
  - Migrated remaining jQuery code in `panel-character.js._onActorUpdate()` to native DOM
  - Replaced `.find()` with `querySelector()` using `getNativeElement()` helper
  - Replaced `.css()` with direct `style.height` assignment
  - Replaced `.append()` with `createElement()` and `appendChild()`
  - Replaced `.remove()` with native `remove()` method

## [13.0.1] - Quick fix

### Changed
- Added the themes folder to the release.yml

## [13.0.0] - v13 Migration

### Important Notice
- **FoundryVTT v13 Required**: This version requires FoundryVTT v13 or later
- **D&D5e v5.1+ Required**: This version requires D&D5e system v5.1 or later
- **Breaking Changes**: All deprecated APIs have been migrated to new namespaced APIs

### Added
- **API Helper Functions**: Created centralized helper functions in `scripts/helpers.js` for FoundryVTT v13 namespaced APIs
  - `renderTemplate()`: Wraps `foundry.applications.handlebars.renderTemplate`
  - `getTextEditor()`: Wraps `foundry.applications.ux.TextEditor.implementation`
  - `getContextMenu()`: Wraps `foundry.applications.ux.ContextMenu.implementation`
- **Quest Pin Configuration System**: Externalized quest pin appearance configuration to `themes/quest-pins.json`
  - Hybrid structure with shared properties and type-specific overrides (quest/objective)
  - Supports theming and easier maintenance without code changes
  - All visual properties (dimensions, colors, fonts, icons, offsets, shapes) are now configurable
- **Handlebars Partial Registration**: Implemented asynchronous partial registration system for handle components
  - Ensures partials are available before template rendering
  - Prevents "partial not found" errors during module initialization
  - Supports `handle-character-portrait` and other handle partials

### Changed
- **FoundryVTT v13 API Migration**: Updated all deprecated global API access to namespaced versions
  - `renderTemplate` → `foundry.applications.handlebars.renderTemplate` (via helper)
  - `TextEditor` → `foundry.applications.ux.TextEditor.implementation` (via helper)
  - `ContextMenu` → `foundry.applications.ux.ContextMenu.implementation` (via helper)
  - `JournalTextPageSheet.activateListeners` → `foundry.applications.sheets.JournalTextPageSheet.activateListeners`
- **D&D5e v5.1+ API Migration**: Updated spell data and movement type access
  - `spell.system.preparation.mode` → `spell.system.method`
  - `spell.system.preparation.prepared` → `spell.system.prepared`
  - `CONFIG.DND5E.movementTypes[type]` → `CONFIG.DND5E.movementTypes[type].label` (with fallback for legacy string values)
- **jQuery to Native DOM Migration**: Replaced all jQuery usage with native DOM methods
  - `scripts/panel-macros.js`: Migrated `.find()`, `.on()`, `.off()`, `.each()`, `.toggleClass()`, `.hasClass()`, `.css()`, `.html()`, `.val()`, `.append()`, `.remove()` to native equivalents
  - `scripts/panel-health.js`: Migrated all jQuery selectors and methods to native DOM
  - `scripts/panel-dicetray.js`: Migrated all jQuery selectors and methods to native DOM
  - `scripts/panel-stats.js`: Migrated all jQuery selectors and methods to native DOM
  - `scripts/panel-abilities.js`: Migrated all jQuery selectors and methods to native DOM
- **Context Menu API**: Updated context menus to use native DOM elements instead of jQuery
  - Added `{ jQuery: false }` option to ContextMenu constructor
  - Updated callbacks to use `li.dataset.itemId` instead of `$(li).data('item-id')`
- **Quest Pin Font Awesome**: Migrated to Font Awesome 6 Pro
  - Updated font family from `"FontAwesome"` to `"Font Awesome 6 Pro"`
  - Added `fontWeight: '900'` to PIXI.Text icon styles to render solid icons
  - Made font weight configurable via `quest-pins.json`
- **Quest Pin Configuration**: Refactored from hardcoded values to JSON-based configuration
  - All pin appearance values now load from `themes/quest-pins.json`
  - Game settings still override JSON config values (maintains backward compatibility)
  - Scale factor applies to all dimensions except title vertical offset

### Fixed
- **Window Rendering Errors**: Fixed `Cannot read properties of undefined (reading 'parentElement')` errors
  - Added `_activateCoreListeners` override in `window-macros.js`, `window-health.js`, and `window-dicetray.js`
  - Prevents FoundryVTT's default form listener activation for non-form windows
  - Wrapped `super.activateListeners(html)` in try-catch blocks for graceful error handling
- **Panel jQuery Errors**: Fixed `panel.find is not a function` errors in all panels
  - Migrated all jQuery selectors to native DOM `querySelector()` and `querySelectorAll()`
  - Replaced jQuery event handlers with native `addEventListener()` and `removeEventListener()`
  - Updated DOM manipulation to use native methods (`classList`, `style`, `innerHTML`, `value`, etc.)
- **Quest Pin Hide Button**: Fixed `TypeError: Cannot read properties of null (reading 'classList')` when clicking "hide quest pins"
  - Added fallback to `newButton` if `event.currentTarget` is null
  - Added null checks before accessing `classList` on icon element
- **Handle Button Actions**: Fixed handle buttons (pin, toggle tray, etc.) not working
  - Corrected variable references after element cloning (`handle` → `handleElement`)
  - Fixed "pin" button `classList` access with proper null checks
  - Extracted `toggleTray()` helper function to reduce duplication
  - Added dedicated event listener for toggle tray button separate from general handle click
  - Updated `toggleTray()` to use correct tray element reference
- **Condition Management**: Fixed multiple issues with condition/effect management
  - Improved condition icon loading to check multiple properties (`icon`, `img`, `image`) from `CONFIG.DND5E.conditionTypes`
  - Added fallback paths for common D&D 5e conditions
  - Added `onerror` handler to condition `<img>` tags for graceful fallback
  - Fixed `DataModelValidationError: ActiveEffect5e validation errors: name: may not be undefined`
    - Ensured `name` and `icon` properties are always defined when creating `ActiveEffect` documents
    - Added fallback logic: `condition.label || condition.name || conditionId` for name
  - Fixed `TypeError: Cannot read properties of null (reading 'classList')` in condition management
    - Stored `e.currentTarget` reference before async operations
    - Added null checks before accessing `classList`
- **Quest Pin Icons**: Fixed quest pins on canvas no longer showing icons
  - Updated Font Awesome font family name to match v6
  - Added `fontWeight: '900'` to ensure solid icon rendering
  - Made font weight configurable in JSON for future customization
- **Handlebars Partial Error**: Fixed `Uncaught (in promise) Error: The partial handle-character-portrait could not be found` on first player load
  - Added safeguard in `createTray()` to ensure partial is registered before rendering
  - Fetches and registers partial if not already present

### Technical Improvements
- **Code Organization**: Centralized API access through helper functions for easier future migrations
- **Error Handling**: Enhanced error handling with null checks and fallback logic throughout
- **Event Delegation**: Improved event handling using native DOM methods and proper event delegation
- **Configuration Management**: Externalized hardcoded values to JSON for better maintainability and theming support
- **Asynchronous Safety**: Added safeguards for race conditions during module initialization and partial loading

## [12.1.14] - Final v12 Release

### Important Notice
- **FINAL v12 RELEASE:** This is the final build of Coffee Pub Squire compatible with FoundryVTT v12
- **v13 Migration:** All future builds will require FoundryVTT v13 or later
- **Breaking Changes:** Users must upgrade to FoundryVTT v13 to use future versions of this module

## [12.1.13] - Character Panel Render Safety Fix

### Fixed
- **Character Panel Render Crash**: Fixed `TypeError: Cannot read properties of null (reading 'find')` error in `CharacterPanel.render()` method
  - Added comprehensive safety checks after async operations to validate `this.element` exists and is a valid jQuery object
  - Added validation for character panel container existence in DOM before attempting DOM manipulation
  - Prevents crashes when element becomes null during async operations (TextEditor.enrichHTML, renderTemplate)
  - Added graceful error handling with early returns when element is invalid

### Added
- **Render Cancellation System**: Implemented render cancellation flag to prevent race conditions
  - Added `_renderInProgress` flag and `_renderCancellationToken` tracking to prevent overlapping renders
  - Cancels stale renders when new render starts, preventing race conditions during rapid token selection
  - Ensures only the most recent render completes, preventing UI inconsistencies
  - Added `try/finally` block to guarantee render flag is always cleared, even on errors

### Changed
- **Error Handling**: Enhanced `CharacterPanel.render()` with comprehensive validation and error logging
  - Added validation checks after async operations to ensure element is still valid before DOM manipulation
  - Added error logging using Blacksmith API for better debugging when render issues occur
  - Improved error messages with actor context (actorId, actorName) for easier troubleshooting

### Technical Improvements
- **Memory Safety**: Verified no memory leaks introduced - all new properties are primitives (boolean, Symbol) that are properly garbage collected
- **Performance**: Improved performance by preventing wasted async computation and DOM manipulation when element is invalid
- **Race Condition Prevention**: Implemented token-based cancellation system to prevent overlapping renders from interfering with each other
- **Code Quality**: Removed redundant flag clearing (finally block handles cleanup), improved code clarity



## [12.1.12] - Auto-Favor Actions for NPCs

### Fixed
- **NPC Auto-Favoring**: Fixed auto-favoring not working when items were created on NPCs before the panel was initialized
  - Updated `createItem` hook to trigger `initializeNpcFavorites` for NPCs even when panel isn't active
  - Added deferred execution pattern using `Promise.resolve().then()` to prevent race conditions during actor/item creation
  - Re-fetches actor to ensure latest state before initializing favorites
  - Added duplicate work prevention to avoid re-initializing if favorites already exist
- **Item Creation Race Conditions**: Fixed potential race conditions when items are created as part of actor creation by deferring auto-favor initialization until after synchronous hook cycle completes

### Changed
- **Error Handling**: Enhanced `createItem` hook with comprehensive try-catch error handling to prevent hook failures from breaking other functionality
- **Safety Checks**: Added validation for item and parent existence before processing in `createItem` hook

### Technical Improvements
- **Deferred Execution**: Implemented microtask-based deferred execution to ensure items are fully initialized before auto-favoring logic runs
- **Actor State Verification**: Added actor re-fetch and state verification to ensure accurate favorite initialization

## [12.1.11] - Timer Tracking & Memory Leak Fixes

### Added
- **Timer Utilities**: Introduced `scripts/timer-utils.js` with shared helpers (`trackModuleTimeout`, `trackModuleInterval`, `moduleDelay`, etc.) so every timeout/interval is registered and automatically cleaned up during `cleanupModule()`.

### Changed
- **Global Timer Usage**: Updated `squire.js`, `manager-panel.js`, quest panels, notes/codex/macro panels, quest pins, helpers, and transfer flows to use the new timer helpers, ensuring consistent cleanup and easier diagnostics.
- **Cleanup Module**: Replaced the zero-delay `setInterval(() => {}, 0)` sweep with targeted `clearAllModuleTimers()` plus tracked animation-frame cancellation to avoid spawning a runaway interval.

### Fixed
- **Canvas Selection Leak**: Wrapped `canvas.selectObjects` only once per session and restored the native method during cleanup so scene swaps no longer stack wrappers or timers.
- **Quest Pin Drags**: Added `_forceEndDrag()` plus PIXI removal hooks to guarantee document-level `pointermove`/`pointerup` listeners are removed even when pins are deleted or scenes change mid-drag; hover tooltips now auto-hide on drag start/end.
- **Quest Tooltips**: Added auto-hide timers and proper cancellation, preventing hover tooltips from lingering indefinitely when events are missed.

## [12.1.10] - Party Stats Panel Improvements

### Changed
- **Party Stats Panel**: Updated MVP leaderboard to use Blacksmith lifetime data, removing the obsolete stats code path.

## [12.1.9] - Multi-Select Performance Improvements & Name Fixes

### Added
- **GM Details Panel**: Introduced a dedicated, collapsible GM-only panel that surfaces resistances, immunities, and enriched biography content with a fixed-height, scrollable layout.
- **GM Panel State Setting**: Added a persistent `isGmPanelCollapsed` client setting so each GM retains their preferred panel state between sessions.
- **Token Display Helper**: New shared utility normalises token display names (token document → token → prototype → actor) for use across panels and handle logic.

### Changed
- **Panel Manager Lifecycle**: Updated `PanelManager` to instantiate, track, and destroy the new `GmPanel`, including shared caching via `PanelManager.setGmDetails` and tray template updates.
- **Stylesheet Organization**: Hooked the new GM panel stylesheet into the default bundle to keep styling centralized and consistent.
- **Handle & Panel Names**: Character panel, handle manager, health panel, and tray headers now rely on the token display helper so UI labels always match placed tokens.
- **Party Panel Namespace**: Renamed party panel classes and selectors to a dedicated `party-` prefix, avoiding CSS bleed from the character panel.
- **Party Feather Click**: Suppressed tray re-initialization when the party-view feather icon opens an actor sheet so the tray no longer jumps actors.
- **Party Stats Panel**: Replaced the legacy combat/session aggregates with a streamlined MVP leaderboard sourced from Blacksmith lifetime data, removing the obsolete stats code path.

### Fixed
- **Multi-Select Performance**: Eliminated 5-10 second lag during multi-token selection with early return optimization
  - Added smart early return check in `_updateHealthPanelFromSelection` to skip expensive operations when nothing changed
  - Prevents unnecessary full panel re-renders, animations, and sounds during rapid multi-select
  - Reduces ~80% of unnecessary DOM operations during multi-token selection
- **Macros Panel Crash**: Fixed "Cannot read properties of null" error in macros panel during multi-select
  - Added null safety check to prevent rendering when DOM placeholder doesn't exist
  - Prevents crashes when tray is being rebuilt during rapid token selection events
- **Token Name Display**: Restored token-based naming across handle portrait, party listings, character panel, health, macros, and dice tray panels so custom token labels appear everywhere.

## [12.1.8] - Hook Restoration & Critical Sync Fixes

### Added
- **Critical Hook Restoration**: Restored missing `globalUpdateActor` hook that was causing major synchronization issues
- **Token Deletion Handling**: Restored `globalDeleteToken` hook to prevent tray crashes when tokens are deleted
- **Active Effect Hooks**: Added `createActiveEffect` and `deleteActiveEffect` hooks for proper condition synchronization
- **Comprehensive Hook Audit**: Created detailed audit report identifying 5-6 missing critical hooks
- **Multi-Token Selection Support**: Enhanced `globalControlToken` hook with optimized multi-select handling and debouncing
- **Bulk Selection Tools**: Added canvas selection support for lasso and box selection tools via `globalCanvasReady` enhancement
- **New Token Detection**: Restored `globalCreateToken` hook for automatic handle updates when new tokens are created
- **Auto-Favoriting for NPCs**: Restored automatic favoriting of equipped weapons and prepared spells for NPCs/monsters
- **Pause Game Handling**: Restored `globalPauseGame` hook to prevent stale data after game pause/resume
- **Item Transfer System**: Added "send item" functionality to weapons panel matching inventory panel capabilities
- **Panel Refresh Optimization**: Implemented targeted panel refresh for item transfers (weapons/inventory only) instead of full panel re-render

### Fixed
- **Health Panel Sync**: Health bars now update immediately when HP changes externally (spells, damage, healing)
- **Handle Synchronization**: Handle now refreshes when actor attributes change (AC, level, movement, etc.)
- **Effect Display**: Status effects in handle now update when conditions are added/removed via token HUD
- **Spell Slot Updates**: Spells panel now refreshes when spell slots are modified
- **Token Deletion Crashes**: Tray no longer crashes when active token is deleted, gracefully switches to next available token
- **Memory Leaks**: Removed legacy dead code from panel cleanup methods that was causing hook accumulation
- **Multi-Select Performance**: Fixed 3-5 second lag during multi-token selection with optimized update logic
- **Selection Display Updates**: Fixed selection display not updating properly during rapid token selection
- **Canvas Selection Tools**: Fixed lasso and box selection tools not updating tray display
- **New Token Integration**: Fixed handle not updating when new tokens are created on canvas
- **NPC Equipment Management**: Fixed NPCs/monsters not auto-favoriting equipped weapons and prepared spells
- **Game Pause Issues**: Fixed stale data display after game pause/resume cycles
- **Item Transfer Panel Updates**: Fixed weapons and inventory panels not refreshing after item transfers
- **"New" Badge Display**: Fixed "new" badges not appearing on weapons panel after item transfers
- **Transfer Performance**: Eliminated 5+ second delay during item transfers by optimizing panel refresh logic

### Changed
- **Hook Management**: Migrated to centralized BlacksmithHookManager for consistent hook lifecycle management
- **Panel Lifecycle**: Enhanced PanelManager to properly track and update token references alongside actor references
- **Legacy Code Cleanup**: Removed outdated hook cleanup comments and dead code from panel destroy methods
- **Performance Optimization**: Simplified multi-select logic to eliminate complex debouncing that was causing delays
- **Debug Logging**: Removed excessive console.log statements and replaced with clean, production-ready comments
- **Documentation**: Updated false comments about "moved" or "centralized" hooks to reflect actual architecture
- **Code Quality**: Cleaned up temporary debug comments, keeping only durable, necessary documentation

### Technical Improvements
- **Hook Architecture**: Restored proper hook registration pattern following established BlacksmithHookManager conventions
- **Token Reference Tracking**: Enhanced system to maintain both actor and token references for proper name display
- **Error Prevention**: Added comprehensive null checks and fallbacks in hook implementations
- **Performance**: Eliminated unnecessary re-renders by implementing targeted updates for specific change types
- **Multi-Select Optimization**: Implemented efficient selection handling that scales with token count
- **Canvas Integration**: Enhanced canvas selection tools integration with proper event handling
- **Auto-Favoriting Logic**: Restored intelligent auto-favoriting system for NPCs with compendium safety checks
- **Code Cleanup**: Comprehensive removal of debug logging, false comments, and legacy code references
- **Production Readiness**: Cleaned up all temporary development artifacts for production deployment

## [12.1.7] - Bug Squashing

### Fixed
- **Duplicate Quest Notifications**: Fixed multiple identical quest/objective notifications appearing in menubar when selecting tokens
- **Memory Leaks**: Fixed severe memory leaks caused by PanelManager creating new instances without cleaning up old ones
- **Quest Panel Instance Management**: Made notification IDs global static properties to prevent duplicates across QuestPanel instances
- **Panel Cleanup**: Added proper cleanup of old PanelManager instances before creating new ones to prevent memory accumulation
- **Event Listener Leaks**: Fixed event listeners and hooks not being properly cleaned up when switching between tokens

### Changed
- **Quest Notification System**: QuestPanel now uses static notification IDs instead of instance properties to prevent duplicates
- **PanelManager Lifecycle**: Added `_cleanupOldInstance()` method to properly destroy old instances before creating new ones
- **Memory Management**: Enhanced cleanup to destroy all panel instances (questPanel, characterPanel, etc.) when switching tokens


## [12.1.6] - Item Transfer Improvements

### Added
- **GM Approval System**: New setting to require GM approval for all player-to-player transfers
- **Transfer Request Cards**: Interactive chat cards for transfer requests with Accept/Reject buttons
- **GM Approval Cards**: Dedicated approval interface for GMs with Approve/Deny buttons
- **Transfer Validation**: Items are validated before transfer to ensure they still exist and have sufficient quantity
- **Automatic Expiration**: Transfer requests automatically expire after configurable timeout (10-180 seconds, default 30)
- **Transfer Timeout Setting**: New world setting to configure how long transfer requests remain valid
- **Personalized Messages**: Different chat messages for senders, receivers, and GMs for all transfer outcomes
- **Transfer Status Messages**: Clear feedback for waiting, accepted, rejected, expired, and failed transfers
- **Failure Notifications**: Detailed error messages when transfers fail due to missing items or insufficient quantity
- **Transfer from Tray**: New "Send" icon in inventory panel to initiate transfers via character selection window
- **Character Selection Window**: Reusable window for selecting transfer recipients with resizable interface
- **Actor Type Visualization**: Color-coded borders for different actor types (green=characters, red=monsters, blue=NPCs)
- **Unified Transfer System**: Centralized TransferUtils for consistent transfer behavior across all flows
- **Hostility-Based Classification**: NPCs classified as monsters (red) or friendly NPCs (blue) based on disposition

### Changed
- **Transfer Flow**: Completely redesigned transfer system with proper approval workflows
- **Chat Card System**: All transfer messages now use consistent chat card templates instead of hardcoded HTML
- **Message Targeting**: Improved whisper targeting to ensure correct users receive appropriate messages
- **GM Bypass**: GMs can transfer items between characters without requiring self-approval
- **Transfer Cleanup**: Automatic cleanup of request messages and waiting messages after transfer completion
- **Timer Management**: Background timer system for proactive transfer expiration with proper cleanup
- **Code Architecture**: Extracted transfer logic into reusable TransferUtils module for consistency
- **Character Window Logic**: GMs now see all actor types (characters, monsters, NPCs) while players see only party members
- **Transfer Unification**: Both drag-and-drop and send flows now use identical transfer logic

### Fixed
- **Duplicate Messages**: Fixed GM receiving duplicate transfer complete messages
- **Message Persistence**: Fixed sender "waiting" messages persisting after transfer completion
- **Deleted Item Handling**: Fixed crashes when attempting to transfer deleted items
- **Quantity Validation**: Fixed transfers proceeding when insufficient quantity available
- **Template Errors**: Fixed duplicate closing tags in chat card templates
- **Null Reference Errors**: Added proper null checks and fallbacks for deleted items
- **GM Approval for Offline Players**: Fixed GM not receiving approval cards when target player is offline in send flow
- **Transfer Data Consistency**: Fixed "Transfer request data not found" errors by ensuring proper data structure
- **Code Duplication**: Eliminated duplicate transfer methods across different panels



## [12.1.5] - Bug Squashing

### Fixed
- **Codex Import Template**: Updated codex import to load template from `prompts/prompt-codex.txt` file instead of hardcoded template
- **Rulebooks Replacement**: Codex import now properly replaces `[ADD-RULEBOOKS-HERE]` placeholder with user's default rulebooks setting
- **Build Workflow**: Added `prompts/` folder to GitHub workflow build process to ensure prompt files are included in releases

### Changed
- **Consistent Template Loading**: Both quest and codex imports now use the same dynamic template loading approach
- **Template Management**: Moved codex template from hardcoded JavaScript to external text file for easier maintenance

## [12.1.4] - Bug Squashing

### Added
- **Active Objective Notifications**: QuestPanel now manages active objective notifications using Blacksmith API
- **Quest Notification Management**: Enhanced quest notification system with proper creation, updates, and cleanup
- **Party Panel Integration**: Added party and partyStats panels to PanelManager for improved party management
- **Menubar Tool Registration**: Integrated macros functionality with Blacksmith menubar system

### Changed
- **Menubar Tool Titles**: Updated menubar tool titles for clarity - "Open Dice Tray" → "Dice Tray", "Open Macros" → "Macros"
- **Tray Positioning**: Enhanced CSS positioning to account for Blacksmith menubar interface offset
- **Quest Notification Messages**: Improved clarity of quest notification messages for better user feedback
- **Panel Manager Structure**: Enhanced panel management system with proper party panel integration

### Fixed
- **Tray Layout Issues**: Fixed tray positioning conflicts with Blacksmith menubar interface
- **Quest Notification Cleanup**: Improved quest notification cleanup when module is disabled
- **Panel Registration**: Fixed party and partyStats panel registration in PanelManager
- **Active Objective Management**: Enhanced active objective notification handling with proper ID tracking


## [12.1.3] - Quest Improvements

### Added
- GM notes now display inline with objectives instead of requiring hover tooltips
- GM notes use certificate icon (fa-file-certificate) and golden styling for easy identification
- GM notes are only visible to GMs, maintaining privacy

### Changed
- Objective pins on canvas now display objective text instead of quest title
- Improved objective highlighting with yellow border and background when selected from canvas pins
- Enhanced visual styling for GM notes and treasure indicators

### Fixed
- Objective pins now correctly show the actual objective description rather than generic "Objective X" text
- Improved CSS specificity for treasure and GM note icons


## [12.1.2] - Bug Fixes

### Fixed
- Fixed tag

## [12.1.1] - Bug Fixes

### Fixed
- Fixed tag


## [12.1.0] - MAJOR UPDATE - Blacksmith API Migration

### Added
- **Blacksmith API Integration**: Full migration to use Blacksmith API for enhanced functionality and consistency
- **New Favoriting System**: Completely redesigned favoriting system with separate regular favorites and handle favorites
- **Handle Favorite Toggle**: New square-heart icon in favorites panel to toggle items for handle display
- **Auto-Handle Favorites for NPCs**: NPCs and monsters now automatically add their key abilities to both panel and handle favorites
- **Performance Optimizations**: Dramatically improved favoriting performance with targeted DOM updates instead of full panel re-renders
- **Interactive Spell Slot Management**: GM-only click system for managing spell slot usage with visual feedback
- **Party Health Integration**: Clicking party health bar now opens/populates health panel with entire party data

### Changed
- **Favoriting Architecture**: Separated regular favorites (shows in favorites panel) from handle favorites (shows in handle)
- **Heart Icon Behavior**: Heart icons in all panels now correctly reflect regular favorite status
- **Handle Display Logic**: Handle now only shows items that are explicitly handle-favorited, not all favorites
- **Module Structure**: Reorganized module.json to follow standardized structure with proper field grouping
- **Spell Slot Visual States**: Implemented correct visual representation matching character sheet (filled=available, unfilled=expended)
- **Token Selection System**: Migrated from actor ID-based to token ID-based selection for proper multi-token support

### Fixed
- **Heart Icon State**: Fixed heart icons in inventory, weapons, and spells panels not showing correct favorited state
- **Performance Issues**: Eliminated massive over-rendering that caused favoriting operations to be very slow
- **Handle Favorite Logic**: Fixed handle showing all favorites instead of only handle-favorited items
- **Missing Handlebars Helper**: Added missing `getHandleFavorites` helper for handle template functionality
- **Event Listener Duplication**: Fixed critical event listener duplication issue that caused exponential performance degradation
- **Legacy Auto-Sync Logic**: Removed conflicting auto-sync logic for handle favorites to allow full manual control
- **Visual State Updates**: Fixed heart icon states not updating correctly across all panels after favoriting changes
- **Handle Item Availability**: Added "unavailable" class to handle favorites for unequipped/unprepared items
- **Handle Order Consistency**: Fixed handle favorites order to match panel favorites (with visual reversal for handle rotation)
- **Spell Level Filtering**: Fixed broken spell level filtering in Spells panel by correcting event listener target
- **Spell Slot System**: Implemented interactive spell slot management for GMs with correct visual states and click logic
- **Token Selection Logic**: Fixed token selection in Party tab to use unique token IDs instead of shared actor IDs
- **Monster Name Display**: Fixed Party tab to show specific token names instead of generic actor names
- **Dice Tray Button**: Fixed dice tray button not showing in handle due to typo in template condition
- **Memory Leaks**: Fixed severe hook accumulation causing game slowdown by implementing proper cleanup in all panel destroy methods
- **Duplicate Event Handlers**: Removed duplicate event handlers for conditions button, macro icons, party member icons, and print character button
- **NPC Favorites Initialization**: Fixed TypeError in NPC auto-favorite system when accessing actor collection
- **Party Health Bar Click**: Fixed party overview health bar to properly select all player-owned tokens and populate health panel
- **Handle Favorites Order**: Fixed handle favorites to display in correct order matching panel favorites (reversed for handle rotation)

### Technical Improvements
- **Targeted DOM Updates**: Replaced 4 full panel re-renders with smart DOM updates for 10-20x performance improvement
- **Data Consistency**: Ensured all panel data structures stay synchronized without full re-renders
- **Event Handler Optimization**: Streamlined event handling for favoriting operations
- **Memory Management**: Improved cleanup and data synchronization between panels
- **Namespaced Events**: Implemented proper event namespacing to prevent duplicate event listeners
- **Spell Slot Management**: Added comprehensive spell slot system with visual feedback and real-time updates
- **Token ID System**: Migrated from actor ID-based to token ID-based selection for proper multi-token support
- **Template Condition Fixes**: Corrected Handlebars template conditions for proper conditional rendering
- **Debug Code Cleanup**: Removed verbose debug logging and debug comments for cleaner production code
- **Hook Cleanup System**: Implemented comprehensive destroy methods for all panels to prevent FoundryVTT hook accumulation
- **Module-Level Cleanup**: Added module disable hooks to clean up global hooks and prevent memory leaks
- **Panel Lifecycle Management**: Enhanced PanelManager cleanup to properly destroy all instantiated panels

### Files Modified
- `scripts/panel-favorites.js` - Complete favoriting system overhaul with performance optimizations and NPC auto-favorites
- `scripts/panel-inventory.js` - Updated to check correct favorites flag for heart icon state
- `scripts/panel-spells.js` - Updated to check correct favorites flag for heart icon state and added spell slot management
- `scripts/panel-weapons.js` - Updated to check correct favorites flag for heart icon state
- `scripts/panel-party.js` - Fixed token selection logic, monster name display, and party health bar integration
- `scripts/panel-character.js` - Removed duplicate event handlers and added destroy method for hook cleanup
- `scripts/panel-macros.js` - Removed duplicate event handlers and added destroy method for hook cleanup
- `scripts/panel-party-stats.js` - Added destroy method for hook cleanup
- `scripts/manager-panel.js` - Enhanced cleanup method to destroy all instantiated panels
- `scripts/manager-handle.js` - Removed debug code and optimized event handling
- `scripts/helpers.js` - Added missing `getHandleFavorites` Handlebars helper
- `scripts/squire.js` - Removed verbose debug logging
- `scripts/manager-hooks.js` - Removed debug comments
- `scripts/quest-pin.js` - Added module-level cleanup hooks for global hook management
- `styles/panel-favorites.css` - Added styling for handle favorite toggle icons
- `styles/panel-spells.css` - Added spell slot styling and hover effects
- `styles/tray.css` - Updated handle favorite icon colors for consistency
- `templates/partials/handle-favorites.hbs` - Updated to use handleFavorites data source and added unavailable class logic
- `templates/panel-spells.hbs` - Added spell slot template with proper visual states and order
- `templates/panel-party.hbs` - Fixed monster name display to use token names and token ID selection
- `templates/handle-player.hbs` - Fixed dice tray button display condition
- `templates/handle-codex.hbs` - Fixed dice tray button display condition
- `templates/handle-notes.hbs` - Fixed dice tray button display condition
- `templates/handle-party.hbs` - Fixed dice tray button display condition
- `templates/handle-quest.hbs` - Fixed dice tray button display condition
- `module.json` - Reorganized to follow standardized structure

### Breaking Changes
- **Favoriting System**: The way favorites work has fundamentally changed - regular favorites and handle favorites are now separate
- **Handle Display**: Items in the handle must now be explicitly handle-favorited, not just regular favorites
- **Performance**: Favoriting operations are now much faster but use different update mechanisms

## [12.0.22] - Quest Import/Export Fix & Major Code Refactoring

### Fixed
- **Quest Import/Export Field Mapping**: Fixed critical mismatch between export and import field names that prevented rich quest data from being properly restored
  - **Field Name Alignment**: Import now correctly maps `gmnotes` → `gmHint` and `tasktreasure` → `treasureUnlocks`
  - **Treasure Format Conversion**: Import converts export format `[[treasure]]` to expected format `((treasure))`
  - **Progress Preservation**: Existing quest completion status, task states, visibility settings, and scene pin positions are fully preserved during import
  - **Backward Compatibility**: Import works with both old and new export formats
  - **Files Modified**: `scripts/panel-quest.js` - Updated both `_mergeJournalContent()` and `_generateJournalContentFromImport()` methods

### Technical Improvements
- **Smart Field Mapping**: Import logic now checks for both field name formats to ensure compatibility
- **Rich Data Restoration**: GM notes and task treasure are now properly restored during import operations
- **State Preservation**: Enhanced import system maintains all existing quest progress and player states
- **Format Consistency**: Treasure format is automatically converted to match QuestParser expectations

### Added
- **New HandleManager Class**: Created dedicated `scripts/manager-handle.js` to centralize all handle-related functionality
- **Separation of Concerns**: Cleanly separated handle UI logic from overall tray management
- **Enhanced Event Handling**: Implemented `.off().on()` pattern to prevent duplicate event listeners on re-renders
- **Handle Fade Logic**: Added automatic handle overflow detection with fade effect and resize listener management

### Changed
- **Panel Manager Refactoring**: Moved all handle-related methods and event handlers from `PanelManager` to `HandleManager`
- **Event Handler Consolidation**: Centralized all handle click events, condition management, health interactions, and quest handling
- **Template Improvements**: Fixed typo in `handle-conditions.hbs` ("Condtitions" → "Conditions")
- **Party View Enhancement**: Updated `handle-party.hbs` to properly pass member context to health partials
- **Quest Data Loading**: Enhanced quest parsing with fallback data and improved error handling

### Additional Fixes
- **Initial Handle Data Loading**: Fixed issue where handle data was missing on initial client load by ensuring `HandleManager.updateHandle()` is called after tray creation
- **Duplicate Event Handlers**: Eliminated duplicate click handlers that were causing conflicts between `PanelManager` and `HandleManager`
- **Condition Click Events**: Fixed condition icon clicks (left-click for description, right-click for remove) and conditions button functionality
- **Quest Data Parsing**: Resolved NaN values and missing quest names by improving quest data fallbacks and template handling
- **Party Member Health Bar Clicks**: Fixed party member health bars loading current player's health instead of clicked member's data
- **Import/Export Issues**: Resolved module import errors for `SQUIRE`, `Dialog`, `getBlacksmith`, and other dependencies
- **Handle Fade Errors**: Fixed `TypeError` in `_updateHandleFade` by adding robust null checks and proper initialization timing

### Additional Technical Improvements
- **Code Organization**: Eliminated code duplication between `PanelManager` and `HandleManager`
- **Event Management**: Improved event listener lifecycle management with proper cleanup and reattachment
- **Error Handling**: Enhanced error handling throughout handle operations with comprehensive logging
- **Template System**: Added Handlebars `add` helper for quest objective numbering
- **Memory Management**: Added proper cleanup methods to prevent memory leaks from event listeners

### Files Modified
- `scripts/panel-quest.js` - Updated both `_mergeJournalContent()` and `_generateJournalContentFromImport()` methods
- `scripts/manager-panel.js` - Removed handle-related code, added HandleManager integration
- `scripts/manager-handle.js` - New file with all handle functionality
- `scripts/helpers.js` - Exported `getBlacksmith()` function
- `scripts/squire.js` - Added Handlebars `add` helper
- `templates/partials/handle-conditions.hbs` - Fixed typo
- `templates/handle-party.hbs` - Enhanced member context passing
- `templates/partials/handle-quest.hbs` - Improved quest data handling


## [12.0.21] - Enhanced Codex

### Added
- **Phase 1: Enhanced Add Window with Drag & Drop**
  - Drag & drop functionality for tokens, items, and journal entries to auto-populate form fields
  - Smart auto-population: Name, Category, Tags, and Image fields automatically filled based on dropped entity
  - Category detection: Auto-suggests "Characters" for actors, "Items" for items, and extracts categories from journal content
  - Tag generation: Auto-generates relevant tags based on entity properties (actor type/race/class, item type/rarity)
  - Image handling: Automatically sets entity images and provides preview with remove functionality
  - Enhanced form layout with organized sections and improved visual hierarchy

### Changed
- **Complete UI Redesign**: Modernized codex form with card-based layout, better spacing, and visual hierarchy
- **Form Structure**: Reorganized into logical sections (Basic Information, Content, Tags) with clear headings
- **Label Positioning**: Moved all form labels above their respective form elements for better readability
- **Dropdown System**: Replaced text inputs with smart dropdowns for categories and locations, including existing options and "New" options
- **Window Naming**: Renamed window ID to `codex-entry-window` for clarity and added corresponding CSS class

### Fixed
- **Critical CSS Issue**: Fixed global CSS selectors that were breaking ALL other forms in FoundryVTT by properly namespacing all styles to `.codex-form` only
- **Dropdown Visibility**: Fixed dropdown text not being visible by using FoundryVTT's proven CSS approach with `var(--color-text-light-highlight)` variables
- **Description Field**: Fixed description and plot hook fields not being properly saved by implementing robust form data handling
- **Location Formatting**: Fixed HTML entities (`&gt;`) displaying instead of actual `>` characters in location dropdowns
- **Form Submission**: Enhanced form submission with manual FormData processing to ensure all fields are captured correctly
- **Category Selection**: Fixed category dropdown not properly registering selected values
- **Tag Handling**: Improved tag processing to handle undefined/null values gracefully

### Technical Improvements
- **Proper Namespacing**: All CSS now properly scoped to avoid conflicts with other FoundryVTT modules
- **Form Data Handling**: Implemented robust FormData capture and processing for reliable form submission
- **Error Handling**: Added comprehensive debugging and error logging throughout the form submission process
- **Code Organization**: Cleaner, more maintainable code structure following FoundryVTT best practices

## [12.0.20] - Readiness

### Added
- Quest pin labels toggle functionality for both GMs and players with independent user preferences
- Auto-show quest pins feature that automatically displays pins when GMs drag quests/objectives to canvas while pins are hidden
- Enhanced quest pin visibility system with proper GM and player control

### Changed
- Renamed quest tooltip templates for better clarity: `tooltip-quest-pin.hbs` → `tooltip-pin-quests-quest.hbs`, `tooltip-quest.hbs` → `tooltip-pin-quests-objective.hbs`
- Updated quest pin tooltips to use Font Awesome icons instead of unicode characters for consistency
- Redesigned objective pins to be square with large quest type icons and improved layout
- Enhanced quest pin tooltips with better participant portrait display and improved styling
- Updated quest pin icon colors to use state-based coloring matching ring colors
- Improved quest pin title system with configurable font size, max width, vertical offset, and drop shadows
- Enhanced quest status dropdown positioning with boundary checking to prevent off-screen display
- Improved quest pin click behavior to automatically expand collapsed sections when navigating to quests

### Fixed
- Fixed deprecated `EffectsCanvasGroup#visibility` API usage in quest pins, now using `Canvas#visibility` for FoundryVTT v12+ compatibility
- Fixed settings registration timing issue that caused "excludedUsers is not a registered game setting" error by adding safety checks for unregistered settings
- Fixed error when attempting to modify actors from compendiums during auto-favorite operations for NPCs/monsters, now properly detecting compendium actors using both `actor.pack` and `actor.collection.locked` checks
- Enhanced compendium detection across all favorite management functions to prevent "You may not modify the Compendium which is currently locked" errors
- Fixed quest pin visibility toggle to work for both GMs and players (was previously restricted to players only)
- Fixed quest pin visibility logic to properly respect user preferences for all users including GMs
- Fixed quest status dropdown menu positioning and boundary issues
- Fixed quest status changes via dropdown not updating pin icons and appearance
- Fixed quest pin labels toggle to only hide/show titles while keeping quest numbers visible
- Fixed quest pin tooltip visibility reporting to use actual pin states instead of parsed journal data
- Fixed quest pin icon colors and rings for different quest statuses (Hidden, In Progress, Not Started, Failed, Completed)
- Fixed quest pin title positioning and anchoring for better text placement control
- Fixed quest pin click navigation to automatically expand collapsed sections
- Fixed quest pin title display to show actual quest names instead of "Unknown Quest/Objective"

### Cleaned Up
- Removed unnecessary debug logging from quest pin system while maintaining error trapping for actual problems
- Cleaned up console noise from constructor, state changes, click events, and loading operations
- Kept essential error logging for data fetching, persistence operations, and state management failures

## [1.0.19] - Debug Removal

### Fixed
- Debug removal

## [1.0.18] - Quest Overhaul

### Added
- Comprehensive quest management tools: clear all quest pins (scene-level and all-scenes), clear quest pins for specific quests, hide/show objective pins toggle for players.
- Pin visibility class to handle quest progress: objectives with visible pins are now visually marked.
- Player toggle button for pin visibility with icon state changes and user flag persistence.
- GM scene-level and quest-level buttons with confirmation dialogs for pin management.
- Player notifications when quests are automatically unpinned.
- Proper quest state synchronization across all components.
- Persistent window state management for macros, dice tray, and health windows, including viewport validation and error handling.
- Tools are now accessible regardless of context.

### Changed
- Unified tooltip data for quests: all tooltips now use a shared Handlebars template and QuestParser as the source of truth.
- Enhanced pin visibility updates with proper appearance refresh and automatic unpinning when quests are hidden from players.
- Quest-level visibility now properly controls all objective pin visibility for players.
- Enhanced health window update detection for real-time HP changes.
- Improved error handling and Blacksmith logging for window state restoration.

### Fixed
- Fixed syntax error in quest pin state update (panel-quest.js).
- Removed duplicate event handler setup in manager-panel.js.
- Fixed duplicate class attribute in partials/quest-entry.hbs.
- Fixed tray window click issue that caused the tray to disappear.
- Fixed squire tray disappearing on scene change.
- Fixed handle quest progress order and index mapping.
- Fixed handle quest data loading on scene change.
- Fixed tooltip data consistency between handle and pin.
- Fixed quest visibility toggle pin refresh and pin appearance for GM/players.
- Fixed excludedUsers settings issue and critical startup error.
- Fixed quest import/export and tooltip data consistency.
- Fixed most critical bugs and improved data consistency and code architecture.

## [1.0.17] - Printing Character Sheets

### Added
- New character sheet printing functionality accessible from the character panel
- Comprehensive print template with professional styling and layout
- Print button (scroll icon) in character panel header for easy access
- Detailed character information including portrait, basic info, and class details
- Complete ability scores display with modifiers and visual icons
- Skills section with dual-column layout and ability score associations
- Inventory management with item details, quantities, weights, and prices
- Spell listing with school, level, and usage information
- Features and traits section with detailed descriptions
- Print-optimized CSS with proper page breaks and A4 formatting
- Image loading timeout handling for reliable printing
- Error handling for popup blockers and invalid actor data

### Changed
- Enhanced character panel with print functionality integration
- Improved item description parsing to separate main content from additional details
- Updated template system to support comprehensive character data export
- Optimized print layout for both screen viewing and physical printing

### Fixed
- Resolved item weight display issues for various data structures
- Fixed skill icon mapping for all D&D 5e skills
- Improved error handling for missing or invalid character data
- Enhanced template rendering reliability with proper validation

## [1.0.16] - Macros and Handles

### Added
- Added empty macro slot placeholder with "Add" button when no macros are present
- Added visual feedback for macro handles during drag operations
- Added proper event handling for macro creation and updates

### Changed
- Improved macro panel rendering to always show at least one empty slot
- Enhanced macro handle functionality with proper drag and drop support
- Improved macro handle positioning and interaction areas
- Enhanced macro panel refresh logic to maintain UI state
- Improved macro panel performance with optimized rendering

### Fixed
- Fixed macro panel layout to maintain consistent spacing and alignment
- Fixed macro handle visibility and interaction states

## [1.0.15] - Drag and Drop Fix

### Fixed
- Fixed persistent issue with drag and drop functionality where subsequent drops wouldn't work until switching tabs
- Implemented proper event handler reattachment after DOM updates in the panel manager
- Ensured drag and drop handlers are explicitly removed and reattached after tray updates
- Added dedicated method for attaching drag handlers to improve code organization
- Added debug logging to track event handler reattachment

## [1.0.13] - Quests and Codex

### Added
- Visual feedback for drag and drop operations with highlighted drop targets
- CSS styling for drop targets with green borders and animations
- Improved quest journal entry handling with better section management

### Changed
- Modified tag system to only include explicit tags from quest entries
- Removed automatic inclusion of participant names and status as tags
- Improved persistence of collapsed/expanded state for quest categories
- Enhanced drag and drop functionality for actors and items
- Updated quest panel data attribute selectors for better state tracking

### Fixed
- Fixed issue with collapsed/expanded state not persisting between sessions
- Resolved problem with duplicate "Participants:" sections when dragging actors
- Fixed drag and drop functionality for adding actors as participants
- Fixed drag and drop functionality for adding items as treasure
- Improved drag handler implementation using DOM-based approach instead of regex

## [1.0.12] - Bug Fixees

### Fixed
- Fixed participant issue
- Fixed missing tasks for players

## [1.0.11] - Notes Panel & Quest Improvements

### Added
- New journal notes panel in the tray for easy access to journal entries
- Read-only journal content display with proper formatting
- Journal page selection dropdown for multi-page journals
- Custom toolbar with edit and open buttons to access Foundry's native journal editor
- Live content updates when journal entries are modified
- Visual overlay indicating when content is being edited by any user
- Proper hooks integration to refresh content when journal pages are updated
- Auto-favorite equipped weapons and prepared spells for monsters/NPCs when first selected (only if they don't already have favorites)
- Dynamic codex category icons based on category (Characters, Locations, Artifacts)
- Always-enabled clear (X) button that clears both search and tag filters and resets results
- Clicking a tag in an entry now clears all filters and filters by that tag only
- Reorganized quests by status (In Progress, Not Started, Completed, Failed) rather than by category
- Quest counts now display in section headers (e.g., "In Progress (3)")
- Pinning functionality for quests in the "In Progress" section with auto-expansion
- JSON export/import functionality for both quest and codex panels
- Added feather icon to quest cards to open the quest journal directly

### Changed
- Improved CSS organization and removed duplicate styles
- Plot Hook and other fields are now robustly parsed regardless of colon placement or HTML structure
- Improved tag/search/expand/collapse logic for all filter states
- Changed progress bar to only display when progress is greater than 0%
- Modified the border styling for expanded quest entries
- Enhanced quest import functionality to check for existing entries and update them
- Quest export now includes quests from all status groups, not just category groupings
- Cleaned up the codebase by removing unnecessary console.log debug statements

### Fixed
- Fixed scrollbar issues to ensure only one scrollbar appears in the notes panel
- Resolved content refresh issues when journal entries are edited
- Fixed critical hook function naming issue that was preventing content updates
- Improved CSS styling for better integration with Foundry's UI
- Consolidated duplicate CSS to improve maintainability
- Fixed event handler binding to prevent odd expand/collapse behavior after filtering
- Fixed quest import to properly handle UUID and preserve original category information

## [1.0.10] - Transfers and More

### Fixed
- Fixed issue where players were receiving both sender and receiver transfer messages
- Resolved permission errors when players attempted to delete or update chat messages
- Improved handling of socketlib for transfer message management
- Fixed duplicate chat messages during item transfers between characters
- Addressed transfer chat messages not being removed after acceptance/rejection
- Fixed message ordering in chat log to maintain logical conversation flow

### Changed
- Improved transfer chat messages with personalized text based on sender/receiver status
- Enhanced the chat templates to properly handle singular/plural item descriptions
- Restructured socket handlers for more reliable GM-mediated message delivery
- Improved handling of transfer request buttons to prevent double-clicking
- Updated chat message flow to ensure logical ordering of acceptance and completion messages

### Added
- Added notes in the tray... very alpha
- Added GM-mediated message deletion for transfer request cleanup
- Implemented visual feedback during transfer processing with disabled buttons
- Added replacement messages for transfer requests after processing
- Created new socket handler for GM-executed message cleanup
- Added proper error handling and fallbacks for socket communication

## [1.0.9] - Event Handler Fixes

### Fixed
- Fixed multiple click events being triggered when using weapons, spells, features, and inventory items
- Added proper event cleanup and namespacing to prevent event handler accumulation
- Improved event delegation consistency across all panels

## [1.0.8] - Bug Fixes

### Fixed
- Fixed tray behavior when switching between tokens to prevent disappearing and re-sliding
- Resolved issue with panel settings not being properly registered
- Improved tray state preservation during token switches
- Fixed animation glitches during tray updates
- Ensured proper panel instance management during token transitions

### Changed
- Refactored tray update logic to maintain consistent state
- Improved panel instance handling for better stability
- Enhanced tray element management to prevent duplicate elements
- Updated panel visibility settings handling for better reliability

## [1.0.7] - Unified cards

### Changed
- Unified all item transfer chat cards to use a single utility for consistent data and appearance.
- Updated transfer card types to: `transfer-gm` (GM/compendium/world drops), `transfer-complete` (actor-to-actor transfers), and `transfer-request` (transfer requests with accept/reject).
- Refactored `panel-party.js` and `manager-panel.js` to use the new card system for all transfer scenarios.
- Reverted transfer request chat message logic to its original, pre-card-system form for stability and compatibility.

### Fixed
- Fixed duplication of transfer request chat messages in GM and sender clients.
- Fixed "Transfer request not found" error when accepting/rejecting a transfer.
- Fixed ReferenceError for `sourceActor` in transfer request button handler by fetching all data from chat message flags.
- Ensured only the correct clients receive transfer request messages (GM and receiver get the actionable message, sender gets a confirmation).

## [1.0.6] - Transfers

### Added
- New item transfer system between characters
- Party panel for managing item transfers and player interactions
- Support for quantity selection when transferring stackable items
- Dialog confirmation for item transfer requests
- Chat message notifications for completed transfers
- Transfer history tracking with timestamps
- Flag-based transfer request system for persistent state

### Changed
- Improved drag and drop handling for items
- Enhanced user permissions checking for item transfers
- Added ability for GMs to facilitate transfers between players

## [1.0.5] - Exclude Users

### Fixed
- Fixed critical issue where excluded users would still see the tray
- Improved handling of user exclusion to prevent any tray elements from displaying

## [1.0.4] - Cleanup

### Added
- Proper cleanup of CSS variables and UI margins for excluded users

### Changed
- Improved module initialization to handle excluded users properly
- Moved CSS variable setup to after user exclusion check
- Enhanced handling of Handlebars partials for excluded users

### Fixed
- Fixed issue where excluded users would still see the tray
- Improved handling of user exclusion to prevent any tray elements from displaying

## [1.0.3] - Uswer contxt

### Changed
- Updated initialization process to better handle user context
- Improved error handling for template registration

### Fixed
- Fixed issues with user visibility and initialization
- Resolved template registration timing issues

## [1.0.2] - Improved panels

### Changed
- Updated dice tray icon to match the style of condition icons
- Enhanced dice tray icon with improved hover effects and animations
- Standardized icon sizes and visual feedback across the handle bar

### Fixed
- Fixed critical issue with panel manager initialization timing
- Improved event handling in all panels (Spells, Features, Weapons, Inventory)
- Added comprehensive debug logging for troubleshooting
- Ensured proper cleanup of event listeners

### Added
- Created CONSIDERATIONS.md with development guidelines and best practices
- Added AI development guidelines for future maintenance
- Enhanced logging system for better debugging

## [1.0.1] - Apells, weapons and Items

### Changed
- Removed "'s Squire" suffix from character names for cleaner display
- Modified tray initialization to load automatically when client connects
- Added automatic character selection based on owned tokens
- Updated UI to show "Select a Character" when no token is selected
- Improved event handling to prevent tray from closing unexpectedly
- Updated spell usage to support DnD5e 4.0+ API changes

### Fixed
- Fixed issue with tray closing when interacting with health controls
- Fixed deprecation warning for Item5e#use method
- Improved click handling within the tray content

### Added
- Enhanced tooltips for favorite items in the handle bar showing detailed information based on item type:
  - Spells: Level, school, materials, damage, and scaling information
  - Weapons: Attack type, damage, and range
  - Features: Requirements and description

## [1.0.0] - Initial Release

### Added
- Initial release
- Sliding tray interface with three panels (Spells, Weapons, Info)
- Spell management with spell slot tracking
- Weapon management with ammunition tracking
- Character info panel with HP, ability scores, and resource tracking
- Customizable settings for tray position, theme, and behavior
- Integration with Coffee Pub Blacksmith API 
