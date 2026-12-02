# One-Stroke Sketchbook

A one-stroke drawing puzzle game: trace every line of a picture exactly once without lifting the pencil.
Plain HTML/CSS/JS with no build step or dependencies. Open `index.html` in a browser.

## Collections
- **Word Sketchbook** (16 levels): the puzzles from `One_Stroke_Sketchbook.pdf`. Start at the circled dot and collect the gold letters in order to spell the word.
- **Free Draw** (17 levels): original shapes with no letters and no fixed start. The player works out where to begin.

Both are grouped Easy → Medium → Hard and unlock in order (Settings has an "Unlock every puzzle" switch).

## Controls
Drag from dot to dot (or tap the next dot). Drag back along the last line to take it back.
Keys: `U` / `Ctrl+Z` undo · `R` reset · `H` hint · `Esc` back.
Hints show the next line, or warn about a dead end (press Hint again to rewind) or a start dot that can't work.
Stars: 3 with no hints, 2 with up to two hints, 1 otherwise. Progress is saved in `localStorage`.

## Look and feel
Home has a demo board that draws itself, illustrated how-to-play cards and colour-coded sketchbooks.
While playing, a pencil follows the pointer, rings show which dots you can reach next, each dot you reach
bursts, and the star counter drops when you use hints. A solve ends with a "Solved!" stamp, confetti and a
results card. Headings use the Fredoka and Nunito web fonts, with rounded system fonts as the offline fallback.

## Files
- `js/puzzles-word.js`, `js/puzzles-free.js`: level data (dots, lines with optional curve points and letters, colour fills)
- `js/model.js`: compiles level data into a graph · `js/solver.js`: Euler-trail search used for hints
- `js/game.js`: UI, input, animations · `css/style.css`

## Adding a level
Add an entry to either puzzle file, then run `node tools/validate.js`. It checks that every level is connected,
can be drawn in one stroke, has a valid start, and (for word levels) that the letters spell the word.
