# Faster loading: lighter character images

The site uses the **original** image. The character's image is the largest file on the site, so a lighter one makes him appear sooner on slow connections.

| File | Resolution | Size | Extra wait on a slow connection |
|---|---|---|---|
| `player-original.webp` (in use) | 2400 × 2112 | 300 KB | about 1 s |
| `player-medium.webp` | 1800 × 1584 | 191 KB | about 0.3 s |
| `player-small.webp` | 1200 × 1056 | 124 KB | none; he appears with the background |

The wait is compared with the small image, on a connection of 1.6 Mbps. The small image was measured on the live site; the medium one is an estimate. On a fast connection the difference is small.

The lighter images can look a little softer on phones and other sharp screens, mostly in the face and the blazer.

## Switch

Run these in PowerShell, from the project folder.

1. Copy the image you want over the one in use. For the small one:

   ```powershell
   Copy-Item docs/faster-loading/player-small.webp public/assets/game/player.webp
   ```

   For the medium one, use `player-medium.webp` instead.

2. Look at him on your own computer at http://localhost:3000. Refresh with Ctrl + F5.

   ```powershell
   npm run dev
   ```

3. Publish it. The live site changes a few minutes later.

   ```powershell
   git add public/assets/game/player.webp
   git commit -m "Use a lighter character image"
   git push
   ```

No code has to change: every version has the same 20 drawings in the same places.

## Go back to the original

Do the same steps, copying `player-original.webp` in step 1:

```powershell
Copy-Item docs/faster-loading/player-original.webp public/assets/game/player.webp
```

## Already in place

These speed-ups do not affect quality and are on with every version:

- The image starts downloading with the page, at the same time as the code (`preload` in `src/app/page.tsx`).
- The sunset colours show until the rooftop is drawn (`sunset` in `tailwind.config.ts`).
- The floor on screen is drawn before the others (`SceneCanvas.tsx`).
