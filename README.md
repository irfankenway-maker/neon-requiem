# Neon Requiem

A neon cyberpunk survivor roguelite for phones, held upright and played with one thumb. Weapons fire on their own: move, dash, level up, evolve 16 weapons and beat four bosses in about ten minutes.

## Run it

Needs Node.js, and Python 3 for the local server. There is nothing to install.

    npm start

Then open http://localhost:8377

## Deploy to Vercel

Import this repository in Vercel and press Deploy. `vercel.json` holds all the settings.

## Install on a phone

Open the deployed site, then:

- **Android (Chrome):** Settings in the game, then Install.
- **iPhone (Safari):** Share, then Add to Home Screen.

After the first full load the game works offline. Updates download in the background and are used from the next launch.

## Layout

- `game/`: the game, in plain JavaScript and WebGL 2
- `game/sw.js`: offline support
- `build.js`: copies `game/` to `dist/` and lists the files for offline use
- `tools/make-icon.js`: draws the app icon as SVG

## Fonts

Orbitron and Rajdhani, both under the SIL Open Font License 1.1.
