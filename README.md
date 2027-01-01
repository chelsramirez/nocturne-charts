# Nocturne Charts

Interactive **Birth Chart**, **3D Astrocartography**, **Destiny Matrix**, and **3D Human Design BodyGraph** web app by **Chelsea Ramirez** ([Nocturne Interactive](https://chelsramirez.github.io)).

**Live app:** [https://chelsramirez.github.io/nocturne-charts/](https://chelsramirez.github.io/nocturne-charts/)

![Nocturne Charts preview](og-card.jpg)

## Features

- **Birth Chart (Tropical & Vedic):** Interactive natal wheel with Placidus (Tropical) and Whole Sign (Vedic/Lahiri) houses, retrogrades, planet close-ups, Good Days Calendar, 2027 Vision Board, and two-person compatibility comparison.
- **3D Astrocartography:** Interactive 3D globe and flat map with planetary lines, city line lookups, and relocation comparisons.
- **Destiny Matrix:** Interactive 22 Arcana octagram with clickable life-area readings and compatibility comparisons.
- **3D & 2D Human Design BodyGraph:** Interactive 64 Gates & Gate Spectrum readings, Body & 9 Organs overlay, resonant Web Audio frequency player, Plain English / Pro toggle, and two-person comparison.
- **100% Private & Client-Side:** No accounts, no backend, no uploads. Profiles are computed in-browser and stored only in `localStorage` on the visitor's own device.

## Tech Stack

- React 19, TypeScript, and `astronomy-engine`
- Custom 3D HTML5 `<canvas>` globe & BodyGraph rendering
- Self-hosted WOFF2 fonts (`Manrope` & `Fraunces`) and compressed WebP backdrop

## Build

```sh
npm ci
npm install --no-save rolldown@1.6.0
npm run build
```

Chart views and map geometry are split into separate modules and loaded when needed. The initial HTML contains a static copy of the default sample view so the layout remains stable while the app starts.

## City data

Birth-city search runs entirely on your device. The city list is built from [GeoNames](https://www.geonames.org/) `cities500`, `admin1CodesASCII`, `admin2Codes` and `countryInfo`, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It is split by first letter into `assets/cities/` and downloaded only when someone types in the birth city field. Rebuild it with `node scripts/build-city-index.mjs <folder containing the GeoNames files>`.

## License

MIT — see [LICENSE](LICENSE).
