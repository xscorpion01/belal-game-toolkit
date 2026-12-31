# src/

The game's source. `game/` is built output: do not edit `game/index.html` by hand,
edit the parts under `src/main/` and run the build.

    node tools/build-game.mjs           # rebuild game/index.html
    node tools/build-game.mjs --check   # fail if game/index.html is stale

`src/index.html` is the page template with one `<!--BUILD:MAIN_JS-->` marker.
`src/main/` is the game script split along its own section seams, in filename
order; the build concatenates them into the single script the page runs, so the
output is byte-identical to what shipped before the split.

Editing a system now means editing one small file instead of splicing a 16k-line
one. Next steps: cell streaming for the city geometry, then activation radii for
traffic and peds, then the bigger map - each landing with a working build.
