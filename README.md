# Catastrophe Chess

A free chess game reviewer that runs entirely in the browser, hosted by a judgmental cat.

- Load a game from Chess.com or Lichess by username, or paste a PGN.
- Every move gets a rating, from brilliant to blunder, plus accuracy by phase and key moments.
- Move any piece for either side at any point to ask "what if?".
- Go back over your mistakes and find the better move, or play on from any position against a bot.
- Play twelve cat bots from 250 to full strength, as either colour, with clocks, premoves and an optional coach.
- Practise puzzles, openings, endgames and coordinates.
- Bot ratings and the one-game rating in a review are estimates, not official ratings.
- The ratings are this project's own rules on top of Stockfish, so they will not always match other sites.

Run it: `python3 -m http.server 8123 --directory site`, then open http://localhost:8123.
Test it: `npm test`. Rebuild the openings list: `node tools/openings.mjs`.

## Your own cats
Put pictures in `site/cats-local/` with a `manifest.json` such as `{"blunder": "scream.webp"}`.
Moods: brilliant, great, best, excellent, good, book, forced, inaccuracy, mistake, miss, blunder, idle, wet (retry), dance (checkmate, can be a GIF).
A mood can also be a list, and its pictures take turns.
Git ignores that folder, so those pictures stay on your computer.

## Credits
Code: GPL-3.0 (it ships Stockfish.js). chess.js: BSD-2. Kokoro voice: Apache-2.0. Openings: lichess-org/chess-openings, CC0.
Pieces: "Chess symbols.svg" by Joaopaulo1511 (Wikimedia Commons), CC BY-SA 4.0, split, scaled and recoloured; `site/js/pieces.js` stays under that licence.
Sounds: Kenney's Impact Sounds, CC0, trimmed and mixed in the browser.
Pictures in `site/cats-permitted/` are used with their owners' permission and are not covered by this project's licence.
Cat photos: `site/cats/credits.json`, each under its own licence.

## Voice
`site/voice/` holds Kitten TTS 2 Nano (KittenML, Apache-2.0; English int4 model unchanged, voice packs split per voice) and ONNX Runtime Web 1.31.1 (MIT). Speech is generated live on the visitor's device. `tools/words.mjs` builds the pronunciation list from misaki and Kitten TTS data (Apache-2.0); run it again after changing what the cat says.

## Greetings for friends
`node tools/friend.mjs <username> "What the cat says" [mood]`, then run `tools/words.mjs`. The username is matched on the visitor's own device; nothing is recorded or sent. The greeting text itself is readable in the public files.

`site/sounds/mogged.mp3` was supplied by the site owner and is not covered by this project's licence.

## Publishing
Commit, then run `tools/publish.sh`. It runs the tests and updates the `gh-pages` branch, which GitHub Pages serves.

## Play, puzzles and openings
`tools/puzzles.mjs` builds `site/data/puzzles.json` from the Lichess puzzle database (CC0). `tools/openings.mjs` builds the opening names and lines from lichess-org/chess-openings (CC0). Masters statistics and the daily puzzle come live from Lichess. Bots at 1320 and above use Stockfish's own strength limit; weaker ones choose loosely among its moves, so their ratings are estimates.
