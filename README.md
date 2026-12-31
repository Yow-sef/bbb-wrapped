# BuiltByBit Wrapped

Your year as a BuiltByBit creator, built out of blocks and mildly insulting.

![A few slides from the demo](docs/preview.jpg)

It shows your sales, what you kept, your best day, the product nobody bought, your most loyal buyer (no name), the fees, your longest dry spell, your reviews and your creator personality. At the end you get an image to share.

## Run it

You need [Node.js](https://nodejs.org) 18.17 or newer. Then run:

```
npx github:Yow-sef/bbb-wrapped
```

Or without npx:

1. Download this repository (**Code > Download ZIP**) and unzip it, or clone it.
2. Open a terminal in the folder and run:

   ```
   npm start
   ```

3. Your browser opens. Paste your private API key from your [BuiltByBit API settings](https://builtbybit.com/account/api) and press **Roast my year**.

API access needs an active BuiltByBit Ultimate subscription. No key? `npm run demo` uses made-up data.

BuiltByBit's API can be slow, so a big shop may take a few minutes. If it fails halfway, try again without closing the app and it continues from where it stopped.

## Privacy

- The app runs on your computer and talks only to `api.builtbybit.com`.
- Your key is kept in memory and never written to disk. It's gone when you close the app.
- Buyer and reviewer names are never requested. Buyers are turned into plain numbers before the page sees them.
- The share image hides your earnings unless you tick the box. It does include your username and bestseller.

## Good to know

- "What you kept" is the sale price minus BuiltByBit's platform and ad fees. Payment processor fees and tax aren't included.
- The API doesn't say which sales were refunded, so refunded sales may be counted.
- If you sell in several currencies, money totals use the one you sell in most.
- Days and hours use your computer's time zone.

## Controls

Click, `Space` or `→` for next, `←` for back, `M` for sound. Autoplay is handy for screen recordings.

Options: `--port <n>`, `--no-open`, `--demo`. With npm, put `--` first: `npm start -- --port 5000`.

## Change it

There's no build step and no dependencies to install. `npm test` runs the tests.

- `public/js/slides.js`: the slides and every joke
- `public/js/worlds.js`: the islands
- `public/js/characters.js`: the host and the creator personalities
- `public/js/stage.js`: camera, light and animation
- `public/js/stats.js`: the math
- `lib/collect.js`: everything that touches the BuiltByBit API

New roasts are very welcome.

## License

[MIT](LICENSE). Not affiliated with BuiltByBit. Includes [three.js](https://threejs.org) (MIT) and the font Archivo (OFL).
