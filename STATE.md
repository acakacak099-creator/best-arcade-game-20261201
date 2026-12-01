# STATE — NOVA DRIFT (best-arcade-game-20261201-2000)

## Bounty
- "Make the best arcade game", slug best-arcade-game-20261201-2000, $100 total, 50 places.
- Opened Wed 2 Dec 2026 03:00 WIB, deadline Thu 3 Dec 03:00 WIB. Blind rounds x4; R1 cutoff 09:00 WIB 2 Dec.
- Kit: ~/workspace/makefun/kit-arcade-game-20261201/ (24 files, manifest-verified). RULES.txt read in full. Anchor printed before first write: `makefun anchor 68a5f15bdeb061bd39a1a085f7260c591fecaf68 round 34450853`.

## The game — NOVA DRIFT (my own concept, written fresh in this session)
- Pilot a spark-ship (WASD/arrows, same-frame thrust + drag) through a neon starfield arena. Collect star-embers to clear each wave's quota; void-spikes drift in from the edges in readable patterns (stream / ring / cross). One rule, learned in 10s: steer, eat embers, dodge spikes.
- Risk-reward: a spike passing within 38px without touching you pays GRAZE +25 (x combo). Collecting embers inside 2.5s chains a combo up to x5. Wave clear pays +100 x wave. 3 lives (hearts, top-left), score top-centre, wave + ember quota top-right, game over with final score, death reason ("Destroyed by a void spike") and run stats.
- Why this concept: it reads instantly in a screenshot (gold embers vs magenta spikes on dark blue), the graze rule gives the judge a scoring system that pays for risk, and waves escalate in readable patterns rather than noise.
- Tech: 2D canvas, no libraries, no network, no assets. Sounds are synthesised WebAudio bleeps. Seeded RNG (mulberry32) + fixed 1/60s steps: a seed replays the same game exactly.
- Files (single job each): game/index.html, game/src/config.js (tuning), random.js (seeded RNG), input.js (keyboard/mouse + autopilot input), audio.js (synth), world.js (state/update/spawning/scoring), render.js (all drawing + HUD + overlays), main.js (boot/loop/shot staging). main.ts (fresh, compact) copies game/ + screenshots/ and writes dossier.json via vendor/makefun-game.ts (copied byte-for-byte, sha256 dc671875… verified against kit.json). LICENSE MIT from init. README with the 3 live make.fun badges. shots.json documents the 4 shots.

## Screenshots (real headless-Chrome renders, 1280x800 JPEG, chrome-headless-shell)
- 1-title.jpg — title screen (state title, score 0).
- 2-play.jpg — mid-wave play, seed 1, 14s autopilot: score 1300, wave 3, 3 lives, combo x5.
- 3-wave.jpg — wave 3 dense action, seed 7: score 1100, 10 embers, 15 spikes, +50 float visible.
- 4-over.jpg — game over, seed 3: final score 000950, wave 2, 16 embers, 6 grazes, best combo x5, reason shown.
- All ≤62 KiB (cap 256 KiB), long side 1280 (cap 1280), short side 800 (min 480).

## Validation (all run in this session)
- Interactive smoke test (real keyboard via CDP): boot title -> Enter starts play -> thrust moves ship 640,480 -> 902,228 -> P pauses, P resumes -> R instant restarts (score 0, ship centred) -> 20s idle stays alive. PASS.
- Shot staging deterministic: re-running the shoot gave byte-identical game states (same scores/waves).
- main.ts smoke test: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` exit 0 twice; dossier.json 282,928 bytes, schema makefun/dossier/v1, byte-identical across runs; game/ + 4 screenshots copied; total out/ 520K.
- Bugs found and fixed in-session (genuine edits after first write): (1) main.js referenced an undefined `autopilot` alias in stageShot — fixed to `autopilotFor`. (2) Game-over screen showed a frozen score popup bleeding through the overlay — killPlayer now clears floats/banners on game over. (3) Screen shake used Math.random() — replaced with a time-seeded wobble so a staged moment always draws the same.
- Node v24.22.1, chrome-headless-shell 158.0.8127.88 (needed --no-sandbox as root).

## Still for the parent
Create public GitHub repo `acakacak099-creator/best-arcade-game-20261201` (freshness.json as sole root commit first — already the anchor root in local git), upload files, set About (website https://make.fun/bounty/best-arcade-game-20261201-2000), bundle transcripts (this session only), kit check, submit via kit CLI before Thu 3 Dec 2026 03:00 WIB — aim well before the 09:00 WIB R1 cutoff.
