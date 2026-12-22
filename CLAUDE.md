# Deck Library: notes for Claude

A static GitHub Pages site: a Magic: The Gathering reference first (rules, keywords, card lookup, life counter), and the decks
built for Matthew's self-hosted **Playmat** server (a browser client for the XMage rules engine). It is an installable, offline web app. Each deck is a `.dck` file. The page reads those files and pulls
card data and images live from the Scryfall API, so there is no build step and no art to commit.

## Layout

- `index.html`: home (search and card lookup), the deck list and the deck pages.
- `cheatsheet.html`: life counter, rules, keywords, deck building, print. `binders.html`: binder plans.
- `app.css`: shared fonts, navigation, safe areas. `app.js`: service worker, quiet updates, current nav link.
- `ref.js`: the reference data (`KW`, `RULES`, `MIX`, `BR`, `GC`), read by both the home search and `cheatsheet.html`.
- `sw.js`, `manifest.webmanifest`, `icons/`, `fonts/`: the installable app (see "App and small screens").
- `decks/manifest.json`: one entry per deck, in the order they were added.
- `decks/<id>.dck`: the deck itself, in XMage's .dck format.
- `decks/guides/<id>.json`: the deck's "How to play" notes.
- `tools/validate.py`: deck-rule and printing checks. Run it before every commit.
- `tools/import_list.py`: turns a plain list (`4 Lightning Bolt`, or `4x ...`, `SB:` / `Sideboard` sections) into a
  `.dck` with Playmat printings: `python tools/import_list.py list.txt --playmat <playmat> --name "Title" [--prefer SET] -o decks/<id>.dck`.
  It picks the preferred set, else the newest released regular printing. Review its choices (swap in themed art) afterwards.

## Adding a deck

1. **Build the list** for the format asked for (Standard, Modern, Commander and so on).
   - Constructed: 60+ main, at most 15 sideboard, max 4 of a card except basic lands.
   - Commander: exactly 100 including the commander(s), singleton except basic lands, every card within the
     commander's color identity. Commander-only sets (TRC, 40K, WHO, M3C and similar) are not Modern or Standard legal.
   - Check current ban lists and recent results on the web when legality or strength matters.
2. **Choose printings Playmat knows.** Each line is `QTY [SET:NUM] Card Name`, where SET and NUM come from a live
   (uncommented) `SetCardInfo` line in Playmat's `Mage.Sets/src/mage/sets/*.java`. Playmat's code is at
   https://github.com/arcanite24/playmat (shallow, sparse clone `Mage.Sets/src/mage/sets` to search it).
   Cards commented out there are not implemented yet: don't use them. Prefer printings with themed or premium art
   (extended art, borderless, showcase, Star Trek LCARS lands and so on) when the deck has a theme.
3. **Write `decks/<id>.dck`:** first line `NAME:<Title>`, then the main deck. Sideboard lines start with `SB: `.
   In Commander decks the commander goes on an `SB:` line.
4. **Add the manifest entry** to `decks/manifest.json`:
   ```json
   {
     "id": "kebab-case-id",
     "title": "Deck Title",
     "format": "Modern",
     "pitch": "One sentence on how the deck wins.",
     "file": "kebab-case-id.dck",
     "colors": "WR",
     "power": 3,
     "face": {"set": "TRK", "num": "7"},
     "tags": ["mytodayforever"],
     "added": "YYYY-MM-DD",
     "updated": "YYYY-MM-DD"
   }
   ```
   `colors` is the deck's color identity in WUBRG order. `face` is the printing whose art shows on the deck's box:
   the commander, or the deck's signature card. `tags` are lowercase words (letters, digits, hyphens) that group decks
   on the library page; each tag gets a filter chip. Current tags: `mytodayforever` (the original decks), `terrafirma` and `flowerbear`.
   Ask which tag a new deck belongs under if the request doesn't say. `power` rates the deck within its own format:
   1 Starter, 2 Casual, 3 Solid (FNM / upper casual), 4 Competitive (posts results), 5 Top tier (a current format staple).
   Judge it against recent results found on the web, not from memory. When a deck changes, update its `.dck` and its `updated` date.
5. **Write the play guide** at `decks/guides/<id>.json`, shown on the deck page under "How to play":
   ```json
   {
     "rating": {"verdict": "Is it good, and against what?", "strengths": ["..."], "weaknesses": ["..."],
                "bracket": 2, "rated": "YYYY-MM-DD"},
     "wins": "One or two sentences on how the deck wins.",
     "plan": [["Turns 1–2", "What to do"], ["Turn 3", "..."], ["Win", "..."]],
     "keys": [["Exact Card Name", "Why it matters"]],
     "tips": ["Rules reminders and play tips"],
     "mulligan": "What a keepable hand looks like.",
     "sideboard": [["Opponent type", "Cards to bring in"]]
   }
   ```
   Names in `keys` become click-to-zoom links when they match a card in the deck (a short name before a comma,
   like "Captain Jean-Luc Picard", is fine). `rating` shows on the deck page under "Is it good?"; `bracket` (Commander only) follows the official Commander
   Brackets: 1–2 have no Game Changers, 3 allows up to three. Re-rate when the list or the format changes. `sideboard` only for decks that have one. Update the guide when the
   list changes.
6. **Add the deck to the README table:** a row linking the title to `https://mkolakowski.github.io/deck-library/#<id>`,
   with its format, power, tags and a link to the `.dck`.
7. **Validate:** `python tools/validate.py --playmat <path to playmat checkout>` must report 0 errors.
8. **Commit and push to `main`.** GitHub Pages publishes within a minute or two.

## Binders page

- `binders.html` shows collection binder plans spread by spread (one file, same look and Scryfall cache as `index.html`).
- Each plan is a JSON file in `binders/`: `binders` lists each binder (`id`, `title`, `short`, `holder` sleeve or
  toploader, `cols`, `rows`, `sides`, `product`, `note`); `cards` rows follow `fields`
  (binder, side, pocket, Scryfall set code, collector number, label shown as "#label", name, section, group, finish).
  Sides count from 1 (page 1 front); pockets run left to right, top to bottom.
- `star-trek.json` is the three-binder plan, `star-trek-xxl.json` the one-binder plan; both are listed in `PLANS` in
  `binders.html`. When a plan changes, regenerate its JSON and keep every (binder, side, pocket) unique.

## Reference pages

- `index.html` routes: `#home` (`?q=` is a search), `#card/<set>/<number>`, `#library`, `#<deck-id>`. An unknown hash shows home.
  Deck links in the README use `#<deck-id>`, so keep them working.
- Home search is local and instant. Scryfall is asked only when someone presses Enter or taps "Look up".
- `cheatsheet.html` sections: `#track`, `#rules`, `#words`, `#build`, `#print`. `#rules/<id>` opens one rule, `#build/brackets` and
  `#build/gamechangers` a panel, `#words/<text>` a search.
- The life counter has two modes, two separate games: **Whole table** (`decklib_tracker`) and **Just me** (`decklib_me`: player 0 is
  you, the others are opponents kept for commander damage; your counters sit on the board as compact tiles, three across on the
  cover screen, tap a half for −1 or +1. Every type shows by default, the two named counters too: 4 rows of 3 with 3 opponents. A hidden one rejoins once named or not 0).
  `decklib_mode` says which is open; `#track/me` and `#track/table` switch. Both save in cookies, by Matthew's choice (not
  localStorage), as a packed JSON array (`pack()` / `unpack()`, now version 2; version 1 still loads; `gameLine()` in `index.html`
  reads them too). `decklib_undo` holds the open mode's undo steps, `decklib_cheat_tab` the last section. Keep each cookie under
  4 KB and all of them together well under 8 KB, since every request to the site sends them. Raise the version in both functions
  if the shape changes; an unreadable cookie falls back to a new game.
  `decklib_undo` (also by Matthew's choice, over session or local storage) keeps undo across reloads: `[1, sig, steps]`, the newest packed
  steps that fit under 3.9 KB (about 10 with 4 players, 6 with 6), and `sig()` of the game they lead to. It is read only when that
  matches the game in `decklib_tracker`; in memory undo still goes back 60 steps.
- `KW` rows are `[name, group, meaning, label, common]`, sorted by name. Groups: C counters, P paying, G graveyard, A combat,
  T tokens and cards, S status and timing. `RULES` entries are described at the top of that array. Everything is a short
  paraphrase of the official rules, never copied text.
- `cheatsheets/` holds the printable PDFs and their `.webp` previews. They are exported from a separate design, so a rules
  change (brackets, Game Changers, keywords) must be made in both `ref.js` and the PDFs. Check the current bracket
  announcement on the web first.

## App and small screens

- The design target is the iPhone Duo's cover display. Safari gives a page 382 × 580 there (594 × 368 on its side), 669 × 867 on
  the inner display (951 × 585 on its side) and 385 × 571 in split view. The life board, turn controls included, must fit 382 × 580
  without scrolling, with up to 6 players. Also check 320 wide and a desktop size, in light and dark.
- `app.css` keeps one nav across the top at every size, by Matthew's choice: five tabs with the icon over the label (phones), one slim
  row (short and wide), or brand plus tabs (roomy). `--nt` is the space it takes; `--nb` and `--nl` stay 0 but are kept for the pages that read them.
  When the top safe area is tall (over 20px: the Duo's status bar keeps only time and Wi-Fi in the top-right corner), the nav moves up
  into it (`--stt` 0), keeps 120px clear on the right (`--rs`) and is `--nh` tall to clear the status icons; `--nt` is worked out so
  `calc(var(--nt) + var(--st))` still marks where the nav ends. Use `--st`, `--sr`, `--sb`, `--sl` for safe areas, each side on its own: the Duo's left and right differ.
- `sw.js` needs no version bump. Pages and scripts load from the cache and refresh in the background. When a file's content
  changed (compared byte for byte: GitHub Pages gives every file a new ETag on every publish, so ETags alone would also fire
  after a deck-only publish), `app.js` reloads the page by itself the next time it's hidden or shown again. There is no banner.
  Decks and binder plans are network first. Add any new page, script, style or font to `FILES` in `sw.js`.
- The `<header class="shell">` markup is the same in all three pages. Change it in all three.

## Things to keep

- The site must keep working with no build step: plain HTML, CSS and JavaScript, no frameworks, no other hosts than Scryfall.
- Card data comes from `https://api.scryfall.com/cards/collection` (batches of 75, by set and collector number,
  falling back to name), images from `cards.scryfall.io`. Respect Scryfall's guidance: keep the page's request rate
  low (it batches and caches in localStorage for 14 days), and keep the footer credit.
- XMage set codes are Scryfall's codes in upper case (`40K` is Scryfall's `40k`).
- Values from Scryfall and the .dck files are text, never markup: they go through `esc()` before joining HTML.
