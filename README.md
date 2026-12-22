# One More Signature: Tales
An original, full-screen 3D pixel-campus adventure created for LARPathon. Fictional campus, characters and procedures.

## Play locally
Serve the static dist folder: `python3 -m http.server 8080 --directory dist`; open http://localhost:8080.
WASD/arrows or click/tap ground or buildings to walk. E/Talk at a nearby character or building. J opens the quest book, M switches between follow camera and map view. Camera rotation, zoom, mobile D-pad and browser fullscreen supported.

## Five stories
- The Refund Run: contradictory faculty/HOD loop.
- Present, Technically: signed roster and incorrect absence dates.
- The Missing Zero: exact ID matching and wrong choices.
- The Ghost Book: trace the missing book instead of paying a pointless fee.
- The Demo That Almost Wasn't: identify a transposed kit ID and fix inventory.

Walking distance and conversations advance simulated time. Discover the current rule, follow evidence and compare route efficiency. Progress, XP and best scores are stored locally on the device. Actual office rules differ; this is fictional.

## Art and rendering
Original Blender 4.3.2 models, GLB prefabs, live Three.js ortho camera, animated characters, cutaway offices and pixel-style rendering. All textures/materials/models authored procedurally, not copied from commercial games. Open source Three.js and Pixelify Sans are vendored with licenses. A live CPU 3D renderer works in browsers where WebGL is unavailable (lighter models used).
Regenerate assets using Blender:
- `blender -b --python art/build_prefabs.py`
- `blender -b --python art/build_landmarks.py`
- `blender -b --python art/build_interiors.py`
- `blender -b --python art/simplify_prefabs.py`

## Tests
`npm test` checks 18 cases: all five stories, the HOD loop, contradictory advice, roster, corrected IDs, book custody, expired deadlines, and collision-aware routes.

## Devpost description
College students waste precious hours chasing contradictory approvals because useful procedural knowledge lives with experienced peers. One More Signature turns five everyday campus problems into a pixel-styled walkable 3D RPG, rewarding asking the right people, verifying evidence and planning before navigating bureaucracy.

### Character and portrait art
The modular chibi player and NPC character meshes are now Blender originals too, including distinct outfits, hair, backpacks, glasses, and articulated limb joints. `blender -b --python art/build_avatars.py` generates GLB avatars; `SIG_AVATARS_ONLY=1 blender -b --python art/simplify_prefabs.py` generates compatibility meshes; `blender -b --python art/render_portraits.py` creates the dialogue portraits. Terrain, fountain droplets and real-time animation are Three.js code. The five tales have unique victory badges and an optional original synthesized music loop.

### Immersive update
The normal world is intentionally HUD-free. Select a tale to enter full screen (where supported). WASD/arrows or click ground to move; click a building/character for automatic pathfinding and dialogue on arrival; E interacts when nearby. A gold diamond and directional edge arrow indicate the next evidence-dependent lead. J reveals the quest book; M shows the campus map; Esc pauses; Q waits 10 minutes. The pause screen offers crisp or pixel graphics, music/SFX, and fullscreen. Touch controls appear on small screens. Progress autosaves locally.

The modern campus buildings, physical signage, lecture hall, student union, sports bleachers, stage, shuttle and bins are original Blender models. Generate the detailed architecture with `blender -b --python art/build_campus_architecture.py`; optimize WebGL batches with `blender -b --python art/batch_architecture.py`; generate exact low-poly compatibility meshes with `SIG_SOFT_ARCH=1 blender -b --python art/build_campus_architecture.py`; generate added props with `blender -b --python art/build_campus_extras.py`. Real-time effects include moving shuttle, strolling students, football, fountain droplets, greetings, synthesized footsteps and campus chirps, optional music. There are now 21 tests, including every tale's route against the actual Blender model bounds.

### Campus life update
Original Blender sky and atmosphere meshes: `blender -b --python art/build_atmosphere.py` creates drifting faceted cloud puffs, articulated flapping birds, and cloth flags. The live scene includes student greetings, seated classmates, a moving campus shuttle, football drills and fountain particles. Time changes daylight, and campus bell cues, synthesized wind, bird chirps, footsteps, subtle music and paper/interaction sounds play after the player starts a story. Sound can be muted in the Esc pause menu.

### Campus life and navigation (v8)
Drag the world to pan freely without moving the player. Scroll to zoom; WASD or selecting a destination resumes camera tracking. Building façades and contextual interaction labels identify campus destinations. Original Blender avatars have distinct hair, clothing, shoes, bags, and jointed heads; campus vignettes feature couples, conversation, reel filming, and outdoor study. Three tree variants and pedestrian paving make the campus feel like a real college. `npm test` runs both mission/path tests and the CPU/GPU vignette tests.

### Campus sim visual overhaul (v10)
New original beveled Blender buildings have distinctive roof motifs and integrated facade typography rather than tall signboards. Rounded character rigs and portraits, rounded trees, courtyard mosaic, garden beds, tea kiosk and scooters are modeled or procedurally generated. The CPU fallback now rasterizes mesh triangles into a true depth buffer with interpolated lighting, shared static/dynamic occlusion, transparent effects, and cached static geometry. The UI uses clean rounded campus-themed panels; the game remains HUD-free while exploring.

### Campus banter (v11)
Each tale begins with its own distractible friend conversation: a club-night disaster, a viral fest reel, a chai bill, a missing charger, or a LinkedIn group-project flex. Gossip consumes simulated time (6 then 8 minutes) without unlocking a quest clue. The player can always redirect the conversation to the actual problem, and the end-of-run summary records time spent on gossip. All existing clue paths work with or without the optional chatter.

### Conversation cinematics and opening film (v12)
Players can chat naturally with campus personalities before asking about their paperwork. Optional small talk takes two simulated minutes and does not grant evidence. Conversations use real-time camera framing, animated expressions and body language, plus distinctive original Blender interiors for five offices. A separate 15-second original Muse-generated opening cinematic with audio plays at launch, is always skippable and can be replayed from the title screen.

### Campus and conversation polish (v13)
Following independent review of actual renderer output, the campus now has flowering trees, planted lawn pockets, a study pergola, an entrance shelter, roof gardens and services, and building-specific details. Characters have smaller heads, subdued eyes, contact shadows, partner-directed gaze, nodding and conversational weight shifts. During encounters the camera exposes the decorated office cutaway, bystanders step out of frame, and the player holds a real paperwork folder.
