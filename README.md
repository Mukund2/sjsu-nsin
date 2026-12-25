# Astro Starter Kit: Minimal

```sh
npm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).

## Security

This site has a documented security posture. Before changing
`astro.config.mjs`, `public/_headers`, or anything under `.github/workflows/`,
read [`docs/SECURITY-HARDENING.md`](./docs/SECURITY-HARDENING.md). To report a
vulnerability, see [`SECURITY.md`](./SECURITY.md).

## Draft pages

`/draft1` (`public/draft1/`) is a draft of a new home page that tells the club's story on scroll. About 130,000 dots form one shape per scene and travel to the next shape as you scroll. It has no build step and no dependencies, is not linked from the live site, and is marked `noindex`.

- `shapes.js` describes each shape, `dots.js` draws them (WebGL2), `main.js` ties them to scroll. Change the words in `index.html`.
- `data/` holds real building outlines around campus (OpenStreetMap) and the world's coastlines (NASA Blue Marble), made by the scripts in `tools/draft1-map/`.
- The first version, a 3D map, is in commit 930a556.
