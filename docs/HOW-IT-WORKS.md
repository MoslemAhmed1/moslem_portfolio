# How this portfolio is built

A pixel-art page that travels from a Cairo rooftop down to the core of a chip. Every section is one floor, and a character runs, falls and climbs between them.

To change text, projects or links, read [EDITING.md](EDITING.md) instead.

## Stack

| Part | Used for |
|---|---|
| Next.js 16 (App Router) | Builds the site as one static page |
| React 19 | Page structure, popups and buttons |
| TypeScript (strict) | All code and content |
| Tailwind CSS 3 | Styling; the colours are in `tailwind.config.ts` |
| Canvas 2D | Draws the backgrounds and objects in code, with no image files |
| `next/font` | Silkscreen for headings, Nunito for text |

There is no database, no server code, no game engine and no animation library.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000, updates as you edit
npm run lint     # finds mistakes
npm run build    # makes the version to publish
npm start        # runs the published version
```

## Folders

```
public/assets/game/player.webp   the character's drawings, in one image
src/
  app/                 page title, fonts and global styles
  data/                ALL THE CONTENT: profile, experience, skills, projects
  components/game/     what React renders
    Journey.tsx        header, menu and popup; picks the laptop or phone layout
    Floors.tsx         laptop layout: seven full-screen floors
    Phone.tsx          phone layout: the same floors, one object at a time
    content.tsx        section list, object labels and what each object opens
    SceneCanvas.tsx    paints one floor
    SpotButton.tsx     the clickable label and frame around an object
    PlayerSprite.tsx   draws the character and reads the keyboard
    usePageScroll.ts   one wheel turn or swipe = one floor
    SoundButton.tsx    turns sound on and off
    useSceneSound.ts   plays the current floor's sounds in time with its picture
    PongDemo.tsx, PathfindingDemo.tsx   the two playable demos
  game/                the drawing and movement, without React
    world.ts           sizes and positions of floors, holes and objects
    player.ts          movement: walking, jumping, falling, climbing
    sprite.ts          address of the character image, fetched as soon as the page opens
    scenes.ts          art for the rooftop and the room
    depths.ts          art for the metro, workshop, servers, board and core
    pixels.ts          small drawing helpers
    sounds.ts          every sound except his voice, calculated in code
    voice.ts           list of the recordings of his voice
    audio.ts           plays them; volume, on and off
    soundscape.ts      what each floor sounds like, and when
```

## Sound

- **Made in code.** `sounds.ts` calculates every sound except his voice, the first time it is needed.
- **Off at first.** Browsers block sound until the visitor clicks, and many people browse in quiet places. The choice is remembered for the next visit.
- **His voice** is 12 short recordings of one man, 43 KB in total, in `public/assets/game/voice/`. They are downloaded a second after the page has loaded, so they never delay it. They come from [Voice Clip Pack - Male Adventurer RPG](https://opengameart.org/content/voice-clip-pack-male-adventurer-rpg) by 2DPIXX, released under CC0 (free to use for anything). They were trimmed, and the shouts slowed a little to make them deeper.
- **His movements** report moments such as `step`, `jump` and `crash` (`player.ts`). `hear` in `PlayerSprite.tsx` decides what each one sounds like. Nothing is heard while he is off the screen.
- **Floors** each have a quiet background and timed sounds. Pictures and sounds share one clock, `sceneTime`, so the metro is heard exactly when it is seen.

## How it works

**Units.** Scenes are drawn in "art pixels" and enlarged by a whole number (`scale`). `viewFor` in `world.ts` works out the scale from the window size.

**One object, three places.** Each clickable object has an id, such as `fawry`. The same id is used in:

1. `src/game/world.ts`: where it stands and how big it is
2. `src/components/game/content.tsx`: its label and what it opens
3. `src/game/depths.ts` or `scenes.ts`: how it looks

**Drawing.** Every floor has two canvases. `draw…` paints the still picture once. `live…` repaints only the moving parts about 12 times a second, and only while the floor is on screen.

**Scrolling and the character are separate.** The page only tells him which floor the visitor is on. He gets there by himself with simple physics and never moves the page. If he falls far behind, he re-enters through the ceiling or the hole.

There is one exception: when the visitor steers him onto another floor, the page follows.

**Controls (laptop)**

| Input | What it does |
|---|---|
| Wheel, trackpad, menu, Page Up / Page Down, Home / End | Changes section |
| ← → or A D | Runs |
| Space, ↑ or W | Jumps; ↑ or W also climbs a ladder |
| ↓ or S | Ducks; climbs down a ladder |
| E | Opens the object he is standing next to |

Falling through a hole or climbing a ladder also changes the section. If the visitor's device asks for less motion, he stands still and ↑, ↓ and Space move between sections instead.

**Layouts.** Windows at least 900 px wide and 500 px high get the laptop layout. Smaller ones get the phone layout. The size check is `ROOMY` in `Journey.tsx`.

**Phones.** Floors are wider than the screen, so objects stay large, and the view follows him sideways. Swiping up or down changes the floor. The arrows or a sideways swipe move to the next object, and he walks there. "See all" slides up everything in the section. With the phone held sideways, the text sits beside him instead of above him.

## Saved versions

- **Branch `phone-options`:** the three phone layouts that were compared (A one by one, B menu, C sheet). To see them, run `git switch phone-options`, then `npm run dev`, and open http://localhost:3000/phone-options. Return with `git switch main`.
- **Tag `savepoint-1`:** the first complete version.

## Publishing

The site is on GitHub Pages. Every push to `main` publishes it again, in a couple of minutes. `.github/workflows/deploy.yml` does this: it installs, checks and builds the site, then hands the files to Pages. If a check fails, the live site stays as it was. The result of each run is on the repository's **Actions** page.

- **First time:** the repository must be public (on a free GitHub plan). Then open Settings > Pages, set Source to **GitHub Actions**, and run "Publish site" from the Actions page.
- **Address:** it follows the repository's name. After renaming the repository, run "Publish site" again.
- **`next.config.ts`** makes plain files in `out/` only when `PAGES_BASE_PATH` is set, which the workflow does. On your own computer nothing changes.
- **Files in `public/`** need `process.env.NEXT_PUBLIC_BASE_PATH` in front of their address, as in `src/game/sprite.ts`.
