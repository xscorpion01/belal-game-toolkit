# Belal asset pack - free, low-poly, mobile-ready

204 files, 15.6 MB total. Everything is glTF 2.0 (`.glb`) or JPG, everything is free for
commercial use in a game, and almost all of it is CC0 (no credit needed).

Built for a hand-written WebGL1 game running inside an Android WebView, so the bar was:
small files, low triangle counts, no PBR texture sets, nothing over 2048 px.

Full per-file detail (tris, size in units, licence, source URL): `manifest.csv` / `manifest.json`.
Credit lines that must appear in your game: `ATTRIBUTION.txt` (only 2 items need it).

---

## Layout

```
models/cars/            sedan, taxi, police, van, truck, ambulance, firetruck, SUV, delivery ...
models/pedestrians/     animated humans (see below)
models/buildings/       apartment blocks, shopfronts, towers, walls, balconies, roofs
models/street/          road tiles, kerbs, barriers, traffic lights, poles, wires, dumpster, signs
models/nature/          palms, trees, bushes, rocks, grass
models/props/           AC units, satellite dishes, roof water tanks, helicopter
models/indoor/          bench, chairs, table, potted plants
models/landmarks/       mosque (built for this pack)
textures/               asphalt, sand, paving, plaster, concrete + a sky (all tileable/ready)
previews/               what a few of these look like
```

Every `.glb` here is self-contained: textures are embedded in the file (Kenney ships them as
separate PNGs, they were converted to 512 px JPEGs and packed in). So a `.glb` can be moved,
renamed or loaded on its own without dragging a texture folder along.

---

## The one thing that will bite you: scale

Kenney's kits were each built at their own scale, so do not drop them in raw. Pick a world
scale of **1 unit = 1 metre**, then multiply each source by its factor:

| Source | Factor | Why |
|---|---|---|
| `models/buildings/*` (Kenney city kits) | **x8** | a road tile is exactly 1.0 unit square = an 8 m street |
| `models/street/city-kit-roads` tiles | **x8** | 1 tile = 1 unit = 8 m road width |
| `models/street/racing-kit`, `survival-kit`, `fantasy-town-kit` | **x8** | same Kenney city scale |
| `models/cars/*` | **x1.8** | the sedan is 2.55 units long = 4.6 m |
| `models/pedestrians/kenney-*` | **x2.3** | mini characters are 0.77 units tall = 1.75 m |
| `models/pedestrians/poly-pizza/animated-human.glb` | **x100** | modelled in centimetres |
| `models/pedestrians/poly-pizza/character-animated.glb` | **x100** | modelled in centimetres |
| `models/nature/*` (Kenney) | **x8** | matches the city kits |
| `models/landmarks/mosque.glb` | **x1** | already modelled in metres (30 x 18 m footprint) |
| `models/props/poly-pizza/*` | check `size_xyz_m` | mixed sources, mixed scale |

Every file's real size in units is in `manifest.csv` (`size_xyz_m`), so you can compute the
factor yourself instead of trusting the table.

---

## Characters (the hard one)

Three options, cheapest first:

1. **`kenney-mini-characters/character-male-a..f`, `character-female-a..f`** - about 800 tris,
   32 animation clips each: `idle`, `walk`, `sprint`, `jump`, `fall`, `crouch`, `sit`,
   **`drive`** (sits at a wheel), `die`, `pick-up`, `attack-kick-left/right`, `holding-right`
   and `holding-both` (pistol poses), plus emotes. One shared 512 px colormap. This is the set
   to use for a city full of people: it has a driving pose, a shooting pose and a death clip,
   which is exactly what a GTA-style game needs.
2. **`poly-pizza/animated-human.glb`** (Quaternius, CC0) - 1,578 tris, adult proportions,
   clips: `Idle`, `Walk`, `Run`, `Jump`, `Death`, `Punch`. Use it when a pedestrian is close
   to the camera and the chunky Kenney proportions look wrong.
3. **`kenney-protagonists/pedestrian-*.glb`** - 1.5-1.8 k tris, four body types, with
   `idle`, `walk`, `run`, `jump` merged into one file. These are stylised (big head); use
   them if you want a consistent cartoon look.

All of them are skinned and animated in the GLB itself - no separate animation files to wire up.

## Loading one (three.js, WebGL1-safe)

```js
const loader = new THREE.GLTFLoader();
loader.load('models/pedestrians/kenney-mini-characters/character-male-a.glb', (gltf) => {
  const ped = gltf.scene;
  ped.scale.setScalar(2.3);            // Kenney mini scale -> metres
  scene.add(ped);

  const mixer = new THREE.AnimationMixer(ped);
  const clips = {};
  gltf.animations.forEach(c => clips[c.name] = mixer.clipAction(c));
  clips.walk.play();
  // later: clips.drive.play() when he gets in a car
});
```

Kenney's `character-male-*` files have two skins; the texture is embedded, so they load on
their own.

---

## What is in each category

- **Cars (17 files, 2.0-3.1 k tris each)**: sedan, sports sedan, hatchback, taxi, police,
  van, delivery, box truck, flatbed, SUV, luxury SUV, ambulance, firetruck, garbage truck,
  race car, plus a traffic cone and a spare wheel. They all use the same 512 px colormap; each file carries its own copy, so if you want a
  single texture bind across 17 cars, load one atlas and point every car's material at it.
  Wheels are separate nodes inside each car, so you can spin and steer them.
- **Buildings (82 files)**: three families. `city-kit-suburban` = apartment blocks with
  driveways, fences, planters. `city-kit-commercial` = shopfronts with awnings, parasols and
  overhangs, plus four tower shapes. `retro-urban-kit` = the dense old-city one: painted
  walls, balconies with ladders, roof details, cables strung between buildings, dumpsters,
  traffic lights, worn asphalt tiles. `building-kit` is modular walls/roofs/floors if you want
  to build your own blocks.
- **Street (50 files)**: road tiles that snap on a 1-unit grid (straight, bend, crossing,
  crossroad, intersection, end, driveway, with sidewalk and kerb variants), construction
  barriers/cones/fences/lights, electricity poles with wires, street lamps, a billboard,
  a dumpster, barrels, crates, a signpost, and a market cart with shop banners and a lantern.
- **Nature (20 files)**: six palm variants (short, tall, bent, detailed), broadleaf trees,
  bushes, rocks, grass patches, a red flower.
- **Props (5 files)**: roof AC unit (924 tris), satellite dish (390), two roof water tanks
  (872 / 396), helicopter (2,372). The AC units, dishes and tanks are what make an Egyptian
  roofline read as Egyptian - they are cheap enough to spam.
- **Landmarks (1 file)**: a mosque, 1,196 tris - prayer hall with arched windows, drum and
  dome, two minarets with gold crescents, courtyard wall and gate. Flat-colour materials, no
  texture, built for this pack (CC0). It is a clean placeholder, not a hero asset.
- **Textures (6 files)**: asphalt, sand, paving stones, plaster, concrete (512 px tileable
  JPGs, 18-72 KB each) and a 2048x1024 equirectangular sky (94 KB).

---

## Mobile budget notes

- Everything here is under 3.2 k tris per model and every texture is 512 px or smaller,
  except the sky. Total scene cost is dominated by draw calls, not triangles: merge static
  buildings/props into one buffer per texture, and use `InstancedMesh`-style batching (or a
  vertex-shader offset) for repeated palms, poles, barriers and pedestrians.
- No normal maps, no PBR sets, no 4K anything. The Kenney colormaps are tiny palette atlases.
- The two `poly-pizza` props with CC-BY are the only ones that need a credit line in-game.

---

## Licences

| Licence | Items | What you must do |
|---|---|---|
| CC0 1.0 | everything except the two below | nothing (credit is optional) |
| CC-BY 3.0 | `helicopter.glb`, `water-tank-2.glb` | keep the credit line from `ATTRIBUTION.txt` in the game or its credits |

Verified per source: Kenney packs each ship a `License.txt` saying CC0; Poly Pizza model pages
state the licence per model; ambientCG and Poly Haven state CC0 on the asset page. Source URLs
for every single file are in `manifest.csv`.

---

## Safe to ship vs prototype-only

- **Safe to ship as is**: every model and texture in this pack. All of it is CC0 except the two
  CC-BY props, and CC-BY only asks you to keep a credit line (`ATTRIBUTION.txt`).
- **Prototype-only quality (still legally fine)**: `models/landmarks/mosque.glb` is a clean
  flat-colour placeholder I built for this pack, not a hero asset - it reads as a mosque at
  distance and in a city skyline, and it is the one thing here worth replacing if the game gets
  close-ups of it. `kenney-protagonists/` are stylised (big head); use `kenney-mini-characters`
  or `poly-pizza/animated-human.glb` if the look should be less cartoonish.
- **Nothing here needs a paid upgrade to be usable.** If a piece is missing, it is missing
  because no free version existed, not because a paid one would be better.

## Corniche add-on for v107

Five original [GLB models](models/corniche/) are available in addition to the original collection described above. These use metre scale, vertex colours and the toolkit's MIT licence. Their measurements and triangle counts are listed separately in [models.json](models/corniche/models.json).
