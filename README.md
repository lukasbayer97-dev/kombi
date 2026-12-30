# Kombi

Outfits from the clothes you already own. Choose a season and a type of clothing, look around an endless grid of your pieces, pick one, and Kombi shows whole outfits with it, chosen by color, style, warmth and pattern. You can also combine pieces yourself.

Everything stays in the browser: there is no login and no server. Clothes, photos and outfits are stored in IndexedDB, and "My closet" exports them to one file.

## Run it

```bash
npm install
npm run dev
```

`npm test`, `npm run typecheck` and `npm run lint` check the code. It deploys to Vercel without extra settings.

## Where things are

- `lib/data`: the only way to read or write the closet
- `lib/engine`: suggestions; all rules and weights are in `config.ts`
- `lib/photo`: background removal, placing on the canvas, color detection
- `components/closet/clothes-grid.tsx`, `lib/pieces`: the endless grid
- `components/closet/outfit-ideas.tsx`, `lib/engine/outfits.ts`: the outfits next to an open piece
- `lib/skies.ts`, `components/sky`: the four season skies and the color of every page
- `lib/runway.ts`, `components/outfit`: the outfit builder and the outfit ring
- `styles/tokens.css`: colors, type sizes, spacing and motion

## Sample photos

The sample clothes in `public/samples` are photos from [Unsplash](https://unsplash.com), cut out and in places retouched. They are free to use under the [Unsplash License](https://unsplash.com/license), not under the license of the code. [CREDITS.md](public/samples/CREDITS.md) names every photographer.

## License

AGPL-3.0-only, because the background removal (`@imgly/background-removal`) is.
