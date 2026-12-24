# Editing guide

Run `npm run dev` and open http://localhost:3000 while you edit. The page updates when you save.

After any change, run `npm run lint` and `npm run build`. If both finish without errors, the site is safe to publish.

## Change text and links

Everything you say about yourself is in `src/data/`.

| To change | Open |
|---|---|
| Name, role, email, LinkedIn, GitHub, CV link, interests, languages | `src/data/profile.ts` |
| Jobs, education, contests | `src/data/experience.ts` |
| Skills | `src/data/skills.ts` |
| Projects | `src/data/projects.ts` |
| The "About me" sentence | `ABOUT` in `src/components/game/content.tsx` |
| The longer "About me" popup | `laptop` under `PAGES` in `src/components/game/content.tsx` |
| The short text in each laptop panel, and the speech bubble | `panels` and "Hi, I'm Moslem!" in `src/components/game/Floors.tsx` |
| The phone welcome and contact text | `content` in `src/components/game/Reader.tsx` |
| Browser tab title and search description | `src/app/layout.tsx` |
| Section names and object labels | `SECTIONS` in `src/components/game/content.tsx` |

Keep each `id` as it is. The ids connect the text to the objects on the floors.

## Projects

### Add one

1. **Write it.** In `src/data/projects.ts`, copy a project in `softwareProjects` or `hardwareProjects` and change it. Give it a new `id`:

   ```ts
   {
     id: "my-project",
     title: "My Project",
     period: "Jan 2027",
     tech: ["Go", "Redis"],
     summary: "One or two sentences.",
     points: ["A detail", "Another detail"],
     repoUrl: "https://github.com/…", // leave out if there is no public link
     demoUrl: "https://…",            // leave out if there is no live site
   },
   ```

   It now appears in "See all projects" and on phones.

2. **Place it.** In `src/game/world.ts`, find the `row([...])` for that floor and add `["my-project", 38, 58]`. The numbers are the width and height; use the same ones as its neighbours. Everything on the floor moves over to make room.

3. **Label it.** In `src/components/game/content.tsx`, add it to `spots` of the same section:

   ```ts
   "my-project": { label: "My Project" },
   ```

New software projects get a server rack with a maze on its screen, and new hardware projects get a blue board. To draw something of its own, see "Change how an object looks".

Five objects on a floor is a comfortable maximum. Beyond that, leave out steps 2 and 3; the project is still in the list.

### Remove one

Delete it from the same three files. If it has a demo, also delete its line in `DEMOS` (`content.tsx`) and in `PLAY` (`Reader.tsx`).

Always change `world.ts` and `content.tsx` together. A label without a place stops the page from loading, and a place without a label is an object nobody can click.

## Jobs

The same three steps, with `experiences` in `src/data/experience.ts` and the metro row in `world.ts` (`["my-job", 28, 44]`).

A new job gets a plain briefcase sign. To give it its own, add it to `STOPS` in `src/game/depths.ts`.

## Skills

- **Add or remove a skill:** edit the `items` of a group in `src/data/skills.ts`.
- **Add a group:** add it to `skills.ts`, then add its `id` to one of the `skillPage(...)` lines in `content.tsx`.

The three workbenches are drawn one by one, so removing one also means deleting its drawing in `drawWorkshop` and `liveWorkshop` (`src/game/depths.ts`).

## Contact links

1. Add the address to `src/data/profile.ts`.
2. Add an object to the last `row([...])` in `world.ts`.
3. Add it to `spots` of the `contact` section in `content.tsx`, with an `href`.
4. Add a button in the `contact` part of `Reader.tsx` for phones.

Its picture is a plain dot until you add one to `CONTACT` in `depths.ts`.

## Replace the CV

The button opens a Google Drive folder, so uploading a new file there is enough. To use another address, change `cv` in `src/data/profile.ts`.

## Change how an object looks

Small pictures are written as text, where `#` is a pixel and `.` is empty:

```ts
icon: ["########", "#......#", "########"],
```

- Job signs: `STOPS` in `src/game/depths.ts`
- Contact pictures: `CONTACT` in `src/game/depths.ts`
- Project objects: look for the project's `id` in `drawServers`, `liveServers`, `drawBoard` and `liveBoard`

`rect(c, x, y, width, height, color)` draws a block. `g` is the height of the ground, so `g - 20` is 20 art pixels above it.

## Colours and fonts

Page colours are in `tailwind.config.ts`, and fonts are in `src/app/layout.tsx`. Scene colours are written inside each drawing.

## Sections

### Remove one

1. Delete it from `SECTIONS` in `content.tsx`.
2. Delete its line in `contents` in `floorsFor` (`world.ts`). The two lists must have the same order.
3. In `Reader.tsx`, check `onGo(4)` and `onGo(6)`. They are the positions of Software and Contact, counting from 0.

Holes and ladders arrange themselves. Keep the rooftop first and the core last.

With an even number of sections, the last ladder is on the right and covers a contact object. In the last `row([...])` in `world.ts`, change `W - 30` to `to`. Change it back if the number becomes odd again.

### Add one

1. Write a `drawSomething` and a `liveSomething` in `depths.ts`; copying `drawServers` and `liveServers` is the easiest start.
2. Add a line to `contents` in `world.ts`, at the position you want.
3. Add the section to `SECTIONS` in `content.tsx`, at the same position.
4. Add its text to `panels` in `Floors.tsx` and to `content` in `Reader.tsx`.
5. Check `onGo(4)` and `onGo(6)` as above.

## The character

His speed and jump are at the top of `src/game/player.ts` (`WALK`, `JUMP`, `CLIMB`). His drawings are in `public/assets/game/player.webp`: 20 drawings in a grid of 6 by 4, in the order listed in `FRAMES`.

## If something breaks

- **The page is blank after adding or removing an object:** the `id` is missing or spelled differently in `world.ts` or `content.tsx`.
- **An object opens nothing:** its `id` does not match one in `src/data/`.
- **"Next.js package not found" when starting:** delete the `.next` folder and try again.
- **To undo changes to a file you have not committed:** `git restore path/to/file` brings back the last committed version of that file.
