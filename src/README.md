# src/

The game's source. `game/` is built output: do not edit `game/index.html` by hand,
edit `src/main.js` and run the build.

    node tools/build-game.mjs           # rebuild game/index.html
    node tools/build-game.mjs --check   # fail if game/index.html is stale

Step 1 of the split: the inline game script moved here verbatim as `main.js`, and
`index.html` is the page template with a single `<!--BUILD:MAIN_JS-->` marker.
The build output is byte-identical to what shipped before, so nothing on device
changes. The next steps are to split `main.js` along the section seams, then add
cell streaming for the city, each landing with a working build.
