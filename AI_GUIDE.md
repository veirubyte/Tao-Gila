# TAO-GILA — Technical Guide for AI Assistants

> **⚠️ IMPORTANT FOR AI ASSISTANTS:** This file is the single source of truth for the project's design system, architecture, game logic, and development roadmap. **Read this file in full before making any code changes.** After every development session, update the [Development Progress](#development-progress) section to reflect the current state. Do NOT deviate from the established color scheme, font choices, or architectural patterns without explicit user approval.

---

## Table of Contents
- [Design System](#design-system)
- [Architecture](#architecture)
- [File Structure](#file-structure)
- [Game Flow & Screens](#game-flow--screens)
- [Game Logic & State Machine](#game-logic--state-machine)
- [3D Scene Details](#3d-scene-details)
- [Monsters & Battle System](#monsters--battle-system)
- [Sari-Sari Store](#sari-sari-store)
- [Controls](#controls)
- [Development Progress](#development-progress)
- [Planned Features (TODO)](#planned-features-todo)
- [Known Issues](#known-issues)

---

## Design System

### Theme
**Filipino Colonial Horror** — The visual identity draws from the dark, wooden interiors of old Filipino houses (bahay kubo/bahay na bato), Spanish-colonial era typography, and the eerie atmosphere of provincial nights. Everything should feel aged, weathered, and unsettling.

### Color Palette (STRICT — Do NOT use colors outside this palette)

| CSS Variable | Hex | Usage | Description |
|:-------------|:----|:------|:------------|
| `--cyan` | `#ffaa33` | UI prompts, interaction highlights, battle HIT result | Golden orange (replaces cyan) |
| `--purple` | `#8b4513` | Monster frames, monster HP, monster names, battle borders | Saddle brown / mahogany |
| `--red` | `#5c1a06` | Danger states, damage indicators | Deep dried-blood brown |
| `--amber` | `#d4a373` | Store NPC labels, key counter, warm accents | Light tan/amber |
| `--bone` | `#e8dcc8` | Store button text, paper-like surfaces | Aged bone/parchment |
| `--gold` | `#ffcc00` | Title accents, keyboard hints, sign arrows, coin glow | Bright gold |

**Hard rules:**
- NO cyan/blue (`#00f0ff`) — this was replaced with golden orange
- NO purple/violet (`#9b30ff`) — this was replaced with saddle brown
- NO neon colors. All accent colors must feel warm, earthy, or metallic
- Background/shadow colors: deep blacks and dark browns only (`#000`, `#08060a`, `#050810`, `#0a0806`)
- Text on dark backgrounds: `#fff`, `#ccc`, or `var(--bone)`
- The door glow is the one exception: uses `#88ff88` / `#aaffaa` (eerie green light under the bedroom door)

### Typography (Google Fonts)

| CSS Variable | Font | Usage |
|:-------------|:-----|:------|
| `--title` | **Pirata One** | Monster names, credits title, "Item Acquired" headings. Gothic/colonial feel. |
| `--mono` | **IM Fell English** | Dialogue text, note content, store text, ending narration. Aged serif manuscript style. |
| `--pixel` | **Special Elite** | HUD elements, prompts, button labels, keyboard hints. Gritty typewriter style. |

**Hard rules:**
- NEVER use default browser fonts (`sans-serif`, `Arial`, etc.) for visible game text
- The loading/onboarding screens use a different font set (`Creepster`, `Orbitron`, `Share Tech Mono`) — these are separate from the game

### Visual Effects
- **Vignette:** Radial gradient overlay darkening edges (CSS `#vignette`, z-index 90)
- **Film Grain:** SVG fractal noise overlay with stepping animation (CSS `#film-grain`, z-index 91)
- **Fog:** `THREE.FogExp2` in all 3D scenes (density varies: bedroom 0.025, town 0.022, battle 0.06)
- **Shadows:** `PCFSoftShadowMap`, 1024×1024 shadow maps
- **Tone Mapping:** `THREE.ACESFilmicToneMapping` + `THREE.sRGBEncoding`

### Animation Conventions
- `floatY` — gentle up/down hover (3s, ease-in-out) for prompts and signs
- `pulseA` — opacity/position pulse (1s, alternate) for arrows
- `bounceD` — downward bounce (1s) for interaction arrows
- `blink` — cursor blink (1s, step-end)
- Camera transitions: cubic easing `t < 0.5 ? 4*t³ : 1 - (-2t+2)³/2`
- Fade transitions via `#fade-overlay` toggling `.active` class

---

## Architecture

### Rendering
- **Architecture**: Single-page engine (`game.html`) managing multiple `THREE.Scene` objects. State is globally managed via `window.TG`.
- **Mobile Support**: Detected via `G.isMobile`. Uses `mobile.js` for virtual joystick and touch-look controls. Performance is optimized on mobile by capping `pixelRatio` to 1 and reducing render resolution to 70%.

### Code Pattern
All game JS uses **IIFEs** (Immediately Invoked Function Expressions) that attach to `window.TG` (the global game object). The engine exposes state via getters/setters.

```
window.TG = {
  S: { BED_WALK:0, BED_NEAR_T:1, ... },  // State enum
  MON: { tikbalang:{...}, ... },           // Monster data
  BLDGS: [ {id:'home',...}, ... ],         // Building data
  // + all state variables, DOM refs, scene refs, utility functions
}
```

### Script Load Order (game.html)
```html
<script src="three.min.js"></script>            <!-- Three.js r128 CDN -->
<script src="js/game/engine.js"></script>         <!-- Config, state, save/load, audio, textures, HUD -->
<script src="js/game/scenes_bedroom.js"></script>  <!-- Bedroom 3D scene builder (sawali, moonlight shaft) -->
<script src="js/game/scenes_town.js"></script>     <!-- Non-linear Barangay Town, Gasera Rig, Light Pool, Battle, Store, Ending -->
<script src="js/game/scenes_battle.js"></script>   <!-- Placeholder (battle built in scenes_town.js) -->
<script src="js/game/horror_director.js"></script> <!-- Jumpscares, zone scares, 3D fog stalkers, lightning, heartbeat -->
<script src="js/game/game_logic.js"></script>      <!-- Movement, input, transitions, tactical battle, store, journal, map, endings -->
<script src="js/game/mobile.js"></script>          <!-- Touch joystick, look, Gasera/Journal mobile buttons -->
```

---

## File Structure

```
Tao-Gila/
├── index.html              # Prologue: phone on the ground scene
├── loading.html            # Onboarding: title screen with 3D coin + "Are you ready?"
├── game.html               # Main game: 3D engine + all gameplay
├── css/
│   ├── prologue.css        # Styles for index.html (phone pickup scene)
│   ├── onboarding.css      # Styles for loading.html (title screen)
│   └── game.css            # Styles for game.html (3D game UI overlays)
├── js/
│   ├── prologue.js         # Phone interaction logic, typed messages, transition
│   ├── onboarding.js       # Title screen: 3D coin, particles, glitch effects, audio
│   └── game/
│       ├── engine.js       # Core: config, state machine, audio synth, textures, HUD, monsters, buildings
│       ├── scenes_bedroom.js  # Bedroom 3D scene (20 objects: bed, table, note, coin, etc.)
│       ├── scenes_town.js     # Town road + Battle Room + Store + Ending scenes
│       ├── scenes_battle.js   # Sculpted 3D monsters, 3D Aling Nena, 3D Spirit NPCs & 3D jumpscare stage
│       ├── horror_director.js # Jumpscare engine, zone signature scares, 3D fog stalkers, lightning, heartbeat
│       ├── game_logic.js      # Movement, camera, input, dynamic light pool, tactical battle, store, journal, map, endings
│       └── mobile.js          # Touch controls, mobile HUD overrides, resolution scaling
├── assets/
│   ├── coin_front.png      # Coin face texture (heads)
│   ├── coin_back.png       # Coin back texture (tails)
│   ├── barangay_background.png
│   ├── barren_ground.png
│   ├── clean_phone.png
│   ├── crack_mask.png
│   ├── cracked_phone.png
│   ├── Video Project 4.m4a # Whisper ambient audio
│   ├── monsters/
│   │   ├── tikbalang.png
│   │   ├── tiyanak.png
│   │   ├── manananggal.png
│   │   ├── kapre.png
│   │   └── diwata.png
│   └── ui/
└── README.md               # THIS FILE
```

---

## Game Flow & Screens

```
index.html (Prologue)
  └─ Player finds phone on ground → picks it up → reads cryptic messages
       └─ Click to proceed → loading.html

loading.html (Onboarding / Title Screen)
  └─ 3D spinning coin, title "TAO-GILA", typed subtitle
       └─ Click "Are you ready?" → glitch effect → game.html

game.html (Main Game)
  └─ Awakening Sequence (cinematic: eye-open blink, sit up in bed)
       └─ Bedroom (free walk)
            ├─ Walk to TABLE → Press X → Read note → Move paper aside → Pick up coin
            │    └─ "Item Acquired: Barya ng Tadhana" screen → return to bedroom
            └─ Walk to DOOR → Press X → Fade to Town
                 └─ Town Road (free walk)
                      ├─ Building: Bahay ni Mang Teban → Battle: Tikbalang (2 HP) → Key 1
                      ├─ Building: Sari-Sari Store → Heal / Buy Charm → Leave
                      ├─ Building: Abandoned School → Battle: Tiyanak (2 HP) → Key 2
                      ├─ Building: Old Chapel → Battle: Manananggal (2 HP) → Key 3
                      ├─ Building: Fisherman's Shack → Battle: Kapre (2 HP) → Key 4
                      └─ Building: The Stick Mansion (needs 4 keys)
                           └─ Boss Battle: Diwata ng Dilim (5 HP, edge mechanic)
                                └─ Victory → Ending (chest opens, light, credits)
```

---

## Game Logic & State Machine

### States (`S` enum in engine.js)

| State | Value | Description |
|:------|:------|:------------|
| `BED_WALK` | 0 | Walking freely in bedroom |
| `BED_NEAR_T` | 1 | Near the table, [X] prompt visible |
| `BED_NEAR_D` | 2 | Near the door, door prompt visible |
| `ANIM` | 3 | Camera transition in progress (locked input) |
| `TABLE` | 4 | Sitting at table, reading note |
| `TOWN_WALK` | 5 | Walking freely in town |
| `TOWN_NEAR` | 6 | Near a building, building prompt visible |
| `BATTLE` | 7 | In coin-toss battle |
| `STORE` | 8 | In sari-sari store |
| `ENDING` | 9 | Ending sequence |
| `DEAD` | 10 | Death/respawn |

### Key Mechanics

**Awakening Sequence:**
- Screen starts black. Camera is positioned lying in bed (looking at ceiling).
- Quick blink (fade out 0.2s → fade in 0.2s), then slow sit-up animation (camera lerps to standing, 2s ease-out-cubic).
- Uses `G.camAnim.type = 'wake'` to avoid conflict with the table animation.

**Note & Coin Pickup Flow:**
1. Walk to table → press X → camera animates down to table view
2. Note UI appears with instant text (no typewriter for notes)
3. Click "[X] Move paper aside" → 3D paper slides off the coin → coin revealed
4. Click "[X] Pick up the coin" → coin removed from scene → "Item Acquired" screen
5. Click "[X] Continue" → return to bedroom walking

**Battle System:**
- Player picks HEADS or TAILS. Coin flips in 3D.
- Correct guess = HIT (monster loses 1 HP). Wrong = MISS (player loses 1 HP).
- Boss (Diwata) has 15% chance of EDGE result (no damage, re-flip).
- Lucky Charm: saves player from one fatal hit (consumed on use).
- On death: respawn in town with full HP, monster HP resets.

---

## 3D Scene Details

### Bedroom (scenes_bedroom.js) — 20 Objects
1. Floor (dark wood procedural texture)
2. Walls (4, with window cutout on left)
3. Ceiling + 3 exposed beams
4. Wainscoting panels (lower wall trim)
5. Window (frame, glass, curtains, outside diorama with moon + trees)
6. Moonlight (SpotLight, casts shadows)
7. Door (paneled, brass knob, green glow crack underneath)
8. Table (wood top, aprons, 4 legs)
9. Chair
10. Note (old tattered paper with canvas texture showing text + dirt stains)
11. Coin (CylinderGeometry, metallic material, lies flat under paper)
12. Oil lamp (brass base, glass chimney, flickering PointLight)
13. Stacked books (4, varying colors)
14. Bed — **Papag with Kulambo** (raised frame, 4 posts, top rails, banig mattress, pillow, translucent mosquito net)
15. Banig floor mat (woven texture)
16. Trunk/Baul (wood body, metal bands, arched lid)
17. Bolo/Machete (wall-mounted)
18. Dried herbs (hanging from ceiling beam)
19. Palayok (clay pot)
20. Candle cluster + cobwebs + wall cracks

### Town (scenes_town.js) — Key Elements & Dark Lighting Calibration
- **4-layer eclipse night sky**: smooth `1024x512` nebula sky dome with faint Milky Way wash (`sRGBEncoding`), `320` + `55` soft twinkling 3D `Points` stars (`sc.userData.twinkleStars`), cratered 1995 total lunar eclipse with wispy filigree blood-amber corona & diamond-ring flare (`sc.userData.eclipseCorona`), and slow drifting storm clouds (`sc.userData.skyClouds`) above pitch-dark `0x000102` ground/fog (`0.072` desktop / `0.062` mobile), very low hemisphere (`0.025` / `0.042`) and moon (`0.030` / `0.048`) lights, exposure `0.84` / `0.94`.
- **Earned Map & Town NPCs**: Player no longer starts with *Mapa ng Tao-Gila*. Navigate via overhead wires, compass, signposts, and 3 interactive 3D Spirit NPCs (**Mang Berto**, **Titser Elena**, **Lola Ising's Echo**), then claim Aling Nena's hand-drawn map on the first Sari-Sari Store visit (`#btn-claim-map` or automatic safety-net handoff).
- **Overworld 3D Monsters & Characters**: Sculpted 3D rigs replace static 2D posters (`scenes_battle.js`): perched Kapre in the Balete, rooftop Manananggal at Lumang Kapilya, Bamboo Tikbalang apparition, 3D Aling Nena behind the store *rehas*, 3D battle monsters, and zero-extra-context 3D jumpscares (`clearDepth()`).
- Non-linear barangay road network (Central Spine + West Bamboo Loop + East Chapel/Creek Loop) with gravel speckles and cart-ruts so paths read inside the *Gasera* pool but stay black outside it
- **Streetlights**: only 2 working lamps (Central Plaza Signpost + dying sputtering Northern Crossroads lamp)
- **Poste & wires**: 18 weathered utility poles (2 lit + 16 unlit, `sc.userData.poleCount`) connected by sagging catenary power lines (one merged `cableMesh`, dual lines per span), service drops into 5 houses, rusty pole transformers, three snapped dangling cables, and a spark at the Northern Crossroads pole (`G.snd('spark')`)
- **Trees (merged `Batch` meshes, few draw calls)**: Acacia/Narra shade trees (buttress fins, forked limbs, leafy canopy clusters, hanging vines), curved Niyog coconut palms (ringed trunk, drooping fronds that sway), twisted dead strangler trees, 10 swaying Kawayan bamboo clumps, and an upgraded giant Balete (buttress fins, 5 layered canopies, 26 aerial roots)
- **Decor**: mossy boulder clusters (`rockCount`), broken bamboo fences, abandoned *kariton* carts, bangko benches, rusty drums, tapayan jars, a crooked "SITIO TAO-GILA / OCT 1995" sign, fiesta *banderitas* across the plaza, and *talahib* grass tufts. Trees, big rocks, poles, carts and bamboo are solid (`sc.userData.solidObstacles`, pushed out in `move()`); the spawn lane `(0,12.5)->(0,-15)` is kept clear
- First-person held 3D *Gasera* (stepped brass fount, guard struts, bail, flickering teardrop flame, sway when turning) with PointLight + SpotLight (`[F]` / `🏮` flare pushes back fog), calibrated across desktop, portrait mobile (`fov <= 84°`, safe lower-right offsets), and landscape mobile via `G.calibrateViewport()`
- Dynamic 6-PointLight pool snapping to nearest active landmarks, 14 sparse *Alitaptap* fireflies, 7 *Talaarawan* lore crates, 4 candle shrines, 4 Stick Mansion ritual braziers
- **Sitsit (whistle)**: `assets/Video Project 4.m4a` is a 24.8s clip of repeated "psst" calls and no longer loops. `toggleWhisper()` only arms it; the Horror Director fires exactly one call (first ~4.4s) every 300s via `G.playSingleSitsit()`

### Battle Room (in scenes_town.js)
- Simple dark box room (10×10×6)
- Two colored PointLights (color changes per monster)
- 3D coin for flip animation (CylinderGeometry with front/back textures)
- Heavy fog (density 0.06)

### Store (in scenes_town.js)
- Small room (8×8×5) with wooden walls
- Counter (wood textured BoxGeometry)
- 3 shelf tiers with item cylinders
- Hanging bulb (SphereGeometry + PointLight)

### Ending (in scenes_town.js)
- Small dark room (6×6×4)
- Central chest (box body + arched lid + metal bands + brass lock)
- PointLight that ramps up intensity during ending sequence

---

## Monsters & Battle System

| Monster | ID | Location | HP | Theme Color | Key Dialogue |
|:--------|:---|:---------|:---|:------------|:-------------|
| **Tikbalang** | `tikbalang` | Bahay ni Mang Teban | 2 | `0x8b0000` | "Ha! Another lost soul..." |
| **Tiyanak** | `tiyanak` | Abandoned School | 2 | `0x336633` | "...help me... Will you hold me?" |
| **Manananggal** | `manananggal` | Old Chapel | 2 | `0x660033` | "Such warm blood..." |
| **Kapre** | `kapre` | Fisherman's Shack | 2 | `0x334400` | "You woke me from a good smoke." |
| **Diwata ng Dilim** | `diwata` | The Stick Mansion | 5 | `0x220044` | "You collect keys as if doors lead somewhere." |

The Diwata is the **final boss**. She has:
- 5 HP (vs 2 for regular monsters)
- 15% chance of EDGE result per flip (coin lands on edge, no damage dealt)
- Unique curse/edge dialogue lines
- Defeating her triggers the ending sequence

### Battle Flow
1. Enter building → fade → battle room loads with monster's theme color
2. Monster opening dialogue (typewriter)
3. Player picks [1] HEADS or [2] TAILS
4. 3D coin flips with physics-like animation
5. Result: HIT (correct) / MISS (wrong) / EDGE (boss only)
6. Loop until monster HP = 0 or player HP = 0
7. Victory: key collected, return to town. Death: respawn in town, full HP.

---

## Sari-Sari Store

**Location:** Building index 2 (x:6, z:-14) in the town  
**NPC:** Aling Nena  
**One-time use** (`storeUsed` flag)

| Option | Effect | Cost |
|:-------|:-------|:-----|
| Healing Water | Restore +4 HP | Free |
| Lucky Charm | One-time death prevention in battle | 2 HP |
| Leave | Exit store, cannot return | — |

---

## Controls

| Key | Action |
|:----|:-------|
| WASD / Arrow Keys | Move (walk) |
| Mouse Click + Drag | Look around (yaw/pitch) |
| X | Interact (table, door, buildings, lore pages, candle shrines) |
| F | Raise *Gasera* (5s intense lantern flare, 10s cooldown) |
| M | Toggle *Mapa ng Tao-Gila* (non-linear parchment map) |
| J | Open *Talaarawan* (7-page story journal) |
| ESC | Stand up from table / close modal / flee battle |
| 1 / 2 | Choose HEADS / TAILS (battle) or Ending choice |
| W | Toggle Soul Wager (2× damage dealt/taken) |
| 3 / 4 | Use *Asin at Bawang* / *Tabako* in battle |

---

## Development Progress

> **Update this section after every development session.**

### ✅ Completed
- [x] **Prologue Scene** (index.html) — Phone on ground, pick up, 1995 Sitio Tao-Gila hook, typed messages, sub-bass transition
- [x] **Loading/Onboarding** (loading.html) — Unified Colonial Gold & Crimson palette, 3D 1995 Piso coin, particles, ambient drone, whisper audio
- [x] **3D Engine Core** (engine.js) — State machine, `localStorage` checkpoints (`taoGilaSave_v2`), Web Audio synthesis (jumpscare, heartbeat, thunder, baby cry, lantern, shrine, crickets), procedural textures (`woodTex`, `sawaliTex`, `plasterTex`, `yeroTex`, `barkTex`, `glowTex`)
- [x] **Bedroom Scene** (scenes_bedroom.js) — Sawali walls, volumetric moonlight shaft + dust motes, hidden window scare figure, *Gasera* + Coin + Map acquisition
- [x] **Non-Linear Barangay Town** (scenes_town.js) — Central Plaza (wishing well & 4-way signpost), West Bamboo Grove, East Chapel & Graveyard, NW Barrio School (creaking swing), NE Creek & Giant Balete Tree, 4 Mansion Ritual Braziers, 7 *Talaarawan* Lore Pages, 4 Candle Shrines
- [x] **Narrative, Earned Map & Full 3D Overhaul** — Rewrote storyline around "Ang Utang ng 1995" (Lola Ising voicemail, handwritten note, guardian human tragedies, 3 endings); removed free bedroom map in favor of 3 Town Spirit NPCs + Aling Nena's Sari-Sari handoff; upgraded 4-layer eclipse night sky (nebula dome, twinkling `Points` stars, cratered filigree corona, drifting clouds); built sculpted 3D monster rigs, 3D Aling Nena, 3D Spirit NPCs, and zero-extra-context 3D jumpscares in `scenes_battle.js`
- [x] **Eclipse Darkness, Props & Sitsit Fix** — Darker 1995-eclipse atmosphere (`0x000102`, fog `0.072`/`0.062`), non-looping sitsit (one call per 300s), rebuilt Filipino trees, 18 connected utility poles with sagging wires and a sparking snapped cable, boulders, bamboo fences, carts and yard props, with trees/rocks/poles as solid obstacles

- [x] **Dark Atmosphere & Mobile Calibration** — Restored pitch-dark night baseline (`0x010204`), cut streetlamps by ~90% (18 → 2 sparse working lamps + 10 unlit dead utility poles), added bedroom *Gasera* pickup light, and calibrated `G.isMobile` startup detection, portrait/landscape FOV + held *Gasera* frustum framing (`calibrateViewport`), and mobile battle/store/Gasera touch layouts
- [x] **Horror Director** (horror_director.js) — Anticipation-dipped lunge/peek jumpscares with SVG claw marks, bedroom door scare, zone approach scares, 3D fog stalkers, lightning & thunder, low-HP heartbeat
- [x] **Tactical Battle System** (game_logic.js) — 3D coin flip, `[W]` Soul Wager (2×), `[3]` Blessed Salt, `[4]` Tabako, creature-specific dodge curses (scramble, skull decoy, blood drain, Balete smoke), Diwata Phase 2 Blood Eclipse
- [x] **Revisitable Sari-Sari Store** — Aling Nena stays open; buy Healing Water, Asin at Bawang, Tabako, Anting-Anting Charm, or ask barangay lore
- [x] **Dual Endings** — Shatter the 1995 Coin (True Dawn Ending) or Pocket the Coin (Dark Twist Ending) + Play Again reset

### 🔲 In Progress
- [ ] Live browser playtest verification across desktop & mobile viewports

### 📋 Not Started
- See [Planned Features](#planned-features-todo) below

---

## Planned Features (TODO)

### High Priority
1. **Bed Visual Improvement** — Current papag/kulambo is functional but could use more detail (woven texture on banig, pillow softness, sheet draping)

### Medium Priority
5. **Sound Design Polish** — Different ambient drones for bedroom vs town vs battle. Creature-specific sounds on battle entry
6. **Monster Entry Animation** — Screen shake or flash when monster appears
7. **Coin Flip Visual Feedback** — Trail particles during flip, landing sound variation
8. **Store NPC Sprite/Model** — Currently just text, could add a simple 3D figure behind counter
9. **Town Atmosphere** — Crickets, distant dog barking (Web Audio synthesis)

### Low Priority / Future
10. **Save System** — LocalStorage checkpoint after each monster defeated
11. **Mobile Touch Controls** — Virtual joystick + tap-to-interact for mobile play
12. **Additional Lore Notes** — Scattered notes in town buildings with backstory
13. **Dynamic Weather** — Occasional rain particles in town scene
14. **Post-Game Content** — New Game+ with harder monster HP values

---

## Known Issues

1. **None** — All identified critical bugs and color inconsistencies have been resolved.

---

## Development Rules

1. **Color discipline:** Only use colors from the [Color Palette](#color-palette-strict--do-not-use-colors-outside-this-palette) table
2. **Font discipline:** Only use the three declared Google Fonts for game UI text
3. **No new dependencies:** Do not add npm packages, frameworks, or additional CDN libraries without user approval
4. **Procedural 3D only:** All 3D objects are built from Three.js primitives (Box, Cylinder, Sphere, Plane). No external .glTF/.obj models unless user provides them
5. **Audio is synthesized:** All sounds use Web Audio API oscillators and noise buffers. No external audio files except the whisper m4a on loading screen
6. **AI Implementation Plans:** For any significant architectural changes or large feature implementations, the AI assistant MUST create an `implementation_plan.md` and obtain user approval before proceeding to execution.
7. **Update this README** after every development session with what changed.

