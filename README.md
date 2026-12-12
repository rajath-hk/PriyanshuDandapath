# PriyansArt portfolio

Portfolio of Priyanshu Dandapath, video editor, motion designer and AI filmmaker.
Live at https://rajath-hk.github.io/PriyanshuDandapath/

A scroll-driven 3D film: the camera travels around, then through, a cine lens and into a hall where the work is playing.
Built with TypeScript, Three.js, Lenis and Vite.

## Run it

```
npm install
npm run dev
npm run build
```

Every push to `main` is built and published by GitHub Actions.

## Change it

| What | Where |
| --- | --- |
| Films: titles, links, order, which are featured | `src/config.ts` |
| Tools on the timeline | `tools` in `src/config.ts`, icons in `public/tools/` |
| Words: intro, about, craft, contact | `index.html` |
| Camera moves and lens | `buildShots` in `src/world.ts` |
| Colours, type, spacing | `src/style.css` |
| Looping previews on the big screens | `public/clips/`, named in `src/config.ts` |

Keep source footage and client files out of this folder. Short, compressed clips only.
