# MAD Viewer

A web viewer for **Make Drama** character art — Spine rigs for standing
portraits and affection scenes, with animation playback and a switch between the
two store builds for the skins whose art differs between them.

## Pages

- **Home** — what is running now: events, pickup banners, Nemesis and Infinity
  Archive, with countdowns.
- **Viewer** (`/viewer`) — every skin, live. Older `/?skin=…` links forward here.
- **Characters** — profiles, skill kits, the stat calculator and voice lines.
- **Battle formulas** — how damage, healing and status chances are worked out.
- **Artists** — each credited illustrator, their pixiv / X links, and the
  characters they drew.
- **Story** — the main, event and Nemesis story as text, or played as a scene with backgrounds and characters.
- **Events & Stages** — each event's page (story, bonus units, exchange), every
  battle mode, and the Infinity Archive season with its Game Packs.
- **Items** — every item: where it comes from, what uses it, and your Planner count.
- **Planner** — growth plans and the stages to farm for them.

Game text (names, skills, items, story, subtitles) can be shown in any of the
game's seven languages, separately from the site's own English/Korean/Japanese/Simplified Chinese labels.

## Stack

Next.js (pages router, static export) · `@altterisk/game-hub` UI kit · PixiJS v8 ·
`@esotericsoftware/spine-pixi-v8`

No game data is bundled into the build. The app fetches a JSON index and one
compressed archive per skin at runtime.

## Running it

```bash
npm install
npm run dev              # http://localhost:3000
npm run build            # static export -> out/
```

Tests:

```bash
npm test                 # unit (Vitest)
npm run test:contract    # published-data contract over public/data
npm run test:e2e:smoke   # Playwright smoke tier, after npm run build
npm run test:e2e         # full Playwright suite
```

The app needs generated content to display:

- `public/data/skin_list.json` — the gallery index
- `public/skins/<skin>.tar.br` — per-skin asset archives
- `public/data/gacha.json` and `public/gacha/*.tar.br` — the Gacha tab's scene
  (optional; without them that tab reports a failed fetch and nothing else breaks)

Both are produced by a local content toolchain that is not part of this
repository. Point the app at an alternative host with `NEXT_PUBLIC_DATA_SOURCE`,
`NEXT_PUBLIC_DATA_BASE`, and `NEXT_PUBLIC_SKIN_ARCHIVE_BASE` — see
[`.env.example`](.env.example).

## GitHub Pages

Push the `main` branch to GitHub and select **GitHub Actions** as the Pages
source in the repository settings. The included workflow builds and deploys
`out/` automatically. The site is served from the root of its custom domain,
`mad.altterisk.cc`, so it is built without a base path.

## Using the viewer

- **Body / face dropdowns** — pick animations directly. Expressions play on their
  own track over the body animation.
- **House button** — home-screen playback. The rig loops its base animation,
  plays its "bored" one after a while, and plays its touch animation when you
  click it. Rigs that offer several home variations get a variation dropdown, and
  a touch also springs the part you clicked.
- **Wand button** — the full-screen scene, for the rigs that have one: touch the
  right spots to unlock the next stage.
- **Hand button** — show the rig's touch regions.
- **Layers button** — advanced: turn the rig's individual slots on and off, one
  at a time or a whole group at once.
- **ONE / GP** — switch store build. Only appears for skins whose art actually
  differs; the gallery marks those `DIFF`.
- Mouse wheel zooms, drag pans, and the download button saves the current view as
  a PNG at the art's native resolution.

## Gacha

A second tab on the viewer page, holding the gacha result cutscene. Tap the
scene to move it on a stage; the grade picker chooses which ending plays. The
scene's particle effects and audio are not included.

## License

The code is licensed under the [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0-or-later):
copy, change and reuse it, as long as anything built from it, including a site that only runs
a modified copy, is released as open source under the same license.

The license covers the code only. Make Drama names, art, audio, text and data shown on the site
belong to their rights holders and are not covered.
