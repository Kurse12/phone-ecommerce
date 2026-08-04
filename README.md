# Tienda — distribuidor multimarca de telefonía

A full storefront for a phone distributor: twelve brands, fifty SKUs,
faceted catalogue, product pages, cart, checkout and order tracking — built
around the same persistent 3D stage the project started with. React 19 +
Vite, React Router 7, Tailwind v4, three.js / react-three-fiber for the model,
Motion for UI transitions, GSAP ScrollTrigger for the one section that pins.

```bash
npm install
npm run dev
```

## Routes

| Path | Page |
| --- | --- |
| `/` | Home. The only route that mounts WebGL. |
| `/catalogo` | Faceted catalogue. All state lives in the query string. |
| `/telefono/:slug` | Product page: finishes, storage ladder, specs, related. |
| `/marcas` | The twelve brands. |
| `/plan-canje` | Trade-in quoter. Locked devices (iCloud / FRP) are refused, not discounted. |
| `/carrito`, `/checkout`, `/pedido/:code` | Buy flow. |
| `/favoritos`, `/cuenta`, `/seguimiento` | Saved items, local profile, order lookup. |
| `/ayuda/:topic`, `/nosotros`, `/guia`, `/contacto` | Content pages, one template. |

Header links like `iPhone` and `Plegables` are not routes of their own — they
are `/catalogo` with parameters, so there is exactly one listing implementation.

## The structural idea

There is **one WebGL canvas**, fixed behind the home page
(`src/three/GlobalStage.tsx`). It is never mounted per section and never
re-introduced. Sections *direct* it:

```tsx
const { ref, isActive } = useStageScene({ yaw, pitch, x, y, zoom })
```

`useStageScene` registers the section with an IntersectionObserver. Whichever
section holds most of the viewport owns the phone, and the rig damps the model
toward that section's pose while document scroll adds a continuous turn on top.
Poses are normalised (`x: 0.34` = a third of the way to the right edge), so one
authored pose holds at any viewport size.

The payoff is the Apple lineup: scrolling it swaps the GLB on the canvas,
resizes it to that model's frame, and points the call to action at that model's
product page. The list and the 3D object are the same control.

**One product, one GLB.** The lineup used to be eight iPhones sharing a single
file, recoloured per entry — which meant the section showed the same phone eight
times under eight names. A product now earns its slot by having its own model:
`model3d` in `src/data/phones.ts` names a file in `src/lib/models3d.ts`, and
`STAGE_MODELS` in `src/lib/shop.ts` is just the products that carry one. A
product without a model stays out rather than being impersonated by another, and
adding a Galaxy still cannot land it in a scene that would draw it as an iPhone.

The five GLBs come from five authors and agree on nothing — material names,
facing, and whether the finish is paintable at all differ per file — so
`models3d.ts` carries that per-asset difference (which materials are the
chassis, which node to keep when the file holds two phones, how far to turn it
so every model presents the same way) and `PhoneModel.tsx` stays generic.

Two of them bake their colour into the textures. The finish picker hides itself
while one of those holds the stage, rather than offering swatches that visibly
do nothing.

### The stage stops at the home page

Every other route is plain HTML and SVG. A fixed WebGL canvas behind a filter
panel adds nothing and costs battery on every scroll. On the home page itself,
only the hero and the pinned lineup are transparent; every other section carries
`.page-surface` and hides the canvas outright. Forty-eight product cards
floating over a live rotating object is noise, not depth.

## Product imagery, said out loud

**The store has no product photography, and the catalogue is drawn rather than
photographed.** `src/components/shop/DeviceShot.tsx` composes each device in SVG
from data that is already in the catalogue — chassis colour, rail colour, screen
tint, silhouette and camera module. A new finish appears in the grid the moment
it is added to `phones.ts`, with no photographer involved.

It is an honest schematic, not a faithful render, and the product page says so
in as many words. The camera modules *are* drawn with intent: the rear module is
the only thing that tells a Pixel from a Galaxy at a glance in a grid of rounded
rectangles, so each design family has its own path. When real photography
arrives, this component becomes an `<img>` and nothing else in the store
changes.

## Data and queries

- `src/lib/catalog.ts` — types, brands, storage ladders, price formatting.
- `src/data/phones.ts` — the fifty products. Array order is the default
  "relevance" order and is curated by hand.
- `src/lib/shop.ts` — everything the store asks the catalogue: search, filter,
  sort, facet counts, home-page lists. Split from `catalog.ts` to break the
  import cycle (the product data needs the types).

Facet counts are computed **as if that dimension were unfiltered**, which is the
difference between a filter panel you can use and one that closes on itself. A
selected option is never hidden even at zero results, or it would be impossible
to untick.

## Design decisions worth knowing

- **Dark theme is locked site-wide**, not `prefers-color-scheme`. The studio
  lighting on the model is art-directed for a dark backdrop; a light mode would
  need its own environment rig, not a token flip.
- **One accent** (`#E85D2F`) across the whole site, and only the `oferta` badge
  and interactive affordances carry it. Primary buttons use near-black text: the
  accent is 6.0:1 against `#0A0705` but only 3.5:1 against white, so
  white-on-orange fails AA.
- **Motion is budgeted.** Springs stay critically damped (`bounce: 0`) unless
  the gesture carried momentum. Under `prefers-reduced-motion` the lineup stops
  pinning and becomes a flat list, the brand marquee becomes a scrollable row,
  and scroll no longer turns the phone.
- **State that belongs in the URL is in the URL.** The catalogue keeps nothing
  in React, so a filtered link is shareable, reload keeps the selection, and
  Back undoes a filter instead of leaving the page.

## The model

Everything in `public/models/` is generated, not authored. The sources live in
`model-source/` (git-ignored) and the pipeline is:

```bash
npm run model:optimize          # all five: 22.9 MB -> 1.86 MB
npm run model:optimize 16-pro   # or just one
```

Five opt-outs in that command are load-bearing. Two are about how it looks:

- `--prune-solid-textures false` — the pass misreads the camera glass base
  colour as a single colour and replaces the lens and logo detail with its
  average.
- `--simplify false` — simplification facets the rounded silhouette, which is
  the first thing the eye reads on a phone.

The other three are what keep the model addressable from code, since
`models3d.ts` finds its pieces by material name and, in the two-phone file, by
node name:

- `--palette false` — folds flat-colour materials into an atlas and renames them
  `PaletteMaterial001`, which cost the 13 Pro Max its `Body`, `Frame` and `Logo`
  and with them any chance of repainting it.
- `--flatten false` — collapses the hierarchy, and with it the node that
  separates the front-facing phone from the back-facing one in a product-sheet
  GLB.
- `--join false` — goes further and merges both phones' meshes into one, after
  which there is nothing left to isolate.

The result is Draco-compressed, so `public/draco/` must ship with it. Without
the decoder the loader fails with an unrelated-looking parse error.

Finishes are driven onto three materials by name — `Material.004` (back),
`Material.002` and `Rim_Buttons` (rails). `Rim_Buttons` is textured, so its
material colour multiplies the map rather than replacing it; see
`TEXTURED_RAIL_ALBEDO` in `src/three/PhoneModel.tsx`.

## Verification

```bash
npm run shot -- http://localhost:5177/ ./shots 1440 900
npm run shot -- http://localhost:5177/catalogo ./shots 390 844
npm run shot -- http://localhost:5177/ ./shots 1440 900 --reduced-motion
npm run a11y -- http://localhost:5177/telefono/galaxy-s25-ultra
```

`shot` also reports horizontal overflow and names the offending elements, which
a screenshot cannot show you. `a11y` checks unnamed controls, tap targets,
heading order and whether anything still animates under reduced motion.

Note that `a11y` flags every product-card title as a small tap target. That is a
false positive: the title carries a stretched link (`after:absolute after:inset-0`)
so the real hit area is the whole card, and the check measures the `<a>` box.

## Still needed before this is real

- **Product photography.** See above. `DeviceShot` is a stand-in with a clean
  seam, not a final answer.
- **The rest of the lineup's geometry.** Six Apple products have their own GLB;
  the 17, 16, 16e and 15 are in the catalogue but out of the 3D section until
  someone models them. Drop a file in `model-source/`, add an entry to
  `src/lib/models3d.ts` and point the product's `model3d` at it.
- **Real prices, stock and copy.** Everything in `src/data/phones.ts` is
  demonstration copy modelled on each maker's published lineup.
- **A payment gateway and a backend.** Orders are created in the browser and
  stored in `localStorage` (`src/lib/orders.ts`), which is why the checkout asks
  for no card details and says so on the page. `placeOrder` is the only function
  that has to change.
- **Accounts.** `/cuenta` deliberately has no sign-up: without a server, a
  password field could only store the password in plain text in the browser, and
  a screen that asks for one and then does that is worse than not having it. The
  parts that work without an account — saved shipping details and this
  browser's order history — are there.
