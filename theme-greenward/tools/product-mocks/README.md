# Product mocks generator

HTML mocks of the Greenward product, rendered in the browser and saved as the PNGs the
marketing site shows in the hero, the split sections and the CTA. How to use it,
the rules, and how to add a screen: [`docs/guides/product-mocks.md`](../../docs/guides/product-mocks.md).

```bash
pnpm mocks:build                       # → tools/product-mocks/out/index.html (git-ignored)
node tools/product-mocks/extract-icons.mjs <lucide-name>   # add an icon to icons.json
```

| File | What |
|---|---|
| `build.py` | Assembles the gallery page (fonts, Radix Sage + Grass tokens, screens, Save PNG export). Python 3 standard library only. |
| `product.py` | Product UI tokens and atoms (Inter, Radix Sage neutrals, `#297c3b` Grass primary). Used inside screens. |
| `mocks.py` | The screens, the green landscape panels (`meadow`, `moss`, `forest`), optional annotation pins, and the `GALLERY` list. |
| `dashboard.py` | The full product dashboard (hero, CTA) with the optional in-app notification. |
| `icons.json` | Lucide icon bodies used by the screens, extracted from `web/node_modules/lucide-react`. |
| `assets/` | Green landscape backdrops (`bg-meadow-light.jpg`, `bg-moss-ridge.jpg`, `bg-deep-forest.jpg`), Greenward ridge mark (`greenward-mark.svg`), three integration logos (invented vendors), editorial portrait avatar, and Inter variable font. |
