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
read [`docs/SECURITY-HARDENING.md`](./docs/SECURITY-HARDENING.md), which also has
the measured status, including post-quantum TLS. To report a
vulnerability, see [`SECURITY.md`](./SECURITY.md).

## Home page

The home page is `public/index.html`, with its files in `public/home/`. It is an artwork, not an information page: one continuous flight through 180,000 dots, where every scene and every line of type turns into the next. The only link is Instagram. It has no build step and no dependencies. `/draft1`, its address as a draft, redirects to it.

- Story: San Francisco and the club name; the inflection point (Silicon Valley grew up on defense work, turned to consumers, and is turning back); one sentence across four scenes ("What will protect us on land, at sea and in the air is being built here"), which ends on a pin in San José; the gap; the gap closing; the club mark. One red light runs through all of it.
- In the air scene, three different fighters (modelled in `shapes.js`) fly across the sky as the page scrolls. The small club-mark jets appear only between scenes and in the closing mark.
- Headlines are drawn only as dots. The real text sits underneath, transparent, for screen readers, search and copying, and shows if WebGL2 is missing.
- The dots never rest: `dots.js` adds slow currents, a pulse and a few wandering dots to every scene. `prefers-reduced-motion` turns this off.
- `index.html` has the words. `style.css` has the grid and type. `shapes.js` places the dots for each scene, `dots.js` draws them (WebGL2), and `main.js` ties the camera, dots and letters to scroll.
- `fonts/` is NSIN Facet, the club's own lettering. `tools/home-type/facet.py` cuts it from Playfair (SIL Open Font License) by turning every curve into flat facets.
- `data/` is made by `tools/home-data/bake.py` from public-domain sources only (City of San Francisco building footprints, USGS elevation), so the page needs no credits.
- Earlier versions: 3D map (930a556), photo version (`git log -- public/draft1`). The home page before this one was `src/pages/index.astro`.
