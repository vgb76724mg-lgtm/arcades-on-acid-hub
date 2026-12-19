# Arcades on Acid — Game Tile Hub Tester v1

Local arcade cabinet launcher combining all **Arcades on Acid** games on one tile screen for Phone, Desktop (`/`), and Living-Room TV (`/tv`).

## Run locally
```bash
cd /workspace/arcades_on_acid_hub
npm start
```
- Phone / Desktop hub: `http://localhost:3080/`
- Living-Room TV hub (with big offline QR code): `http://localhost:3080/tv`
- Change port: `PORT=3090 npm start`
- Change Owner PIN (default `4444`): `HUB_OWNER_PIN=1234 npm start`

## Add or configure games
Edit `games.json` — each game is one object with `id`, `title`, `tagline`, `status` (`playable` | `coming_soon` | `hidden`), `links` (`play`, `tv`, `hand`, `ticket`), artwork, and teaser copy.

## Owner PIN Switchboard
Tap **⚙️ Owner** in the header and enter the Owner PIN (default `4444`) to flip any tile between **PLAYABLE**, **COMING SOON**, or **HIDDEN** in 1 tap (persisted to `hub-overrides.json`).

## Run Playwright verification
```bash
npm test
```
