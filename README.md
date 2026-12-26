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

`/draft1` (`public/draft1/`) is a draft of a new home page. It is an artwork, not an information page: one continuous flight through 180,000 dots, where every scene and every line of type turns into the next. The only link is Instagram. It has no build step and no dependencies, is not linked from the live site, and is marked `noindex`.

- Scenes: Golden Gate and San Francisco, the Bay Area map with a pin in San José, the inflection point, land, sea, air, the gap, the gap closing, the club mark. One red light runs through all of them.
- `index.html` has the words. `style.css` has the grid and type. `shapes.js` places the dots for each scene, `dots.js` draws them (WebGL2), and `main.js` ties the camera, dots and letters to scroll.
- `fonts/` is NSIN Facet, the club's own lettering. `tools/draft1-type/facet.py` cuts it from Playfair (SIL Open Font License) by turning every curve into flat facets.
- `data/` is made by `tools/draft1-data/bake.py` from public-domain sources only (City of San Francisco building footprints, USGS elevation), so the page needs no credits.
- Earlier versions: 3D map (930a556), photo version (`git log -- public/draft1`).
