# Neon Requiem

A neon cyberpunk survivor roguelite for phones, held upright and played with one thumb. Weapons fire on their own: move, dash, level up, evolve and fuse weapons, and cross five living districts to five bosses in about thirteen minutes.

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

## Play on a Steam Deck

1. Hold the power button and choose **Switch to Desktop**.
2. In a browser, download [Neon-Requiem-Steam-Deck.zip](https://github.com/irfankenway-maker/neon-requiem/releases/download/steam-deck/Neon-Requiem-Steam-Deck.zip).
3. Right-click the zip and extract it. Move the `Neon Requiem` folder somewhere permanent, such as Home.
4. Open the folder, right-click `NeonRequiem` and choose **Add to Steam**.
5. Return to Gaming Mode. The game is in the library under Non-Steam.

The game updates itself: when it starts online it downloads the newest version in the background and uses it from the next launch. GitHub rebuilds the download after every change to the game.

## Layout

- `game/`: the game, in plain JavaScript and WebGL 2
- `steam/`, `tools/steam-deck.sh`: the Steam Deck version
- `game/sw.js`: offline support
- `build.js`: copies `game/` to `dist/` and lists the files for offline use
- `tools/make-icon.js`: draws the app icon as SVG

## Fonts

Orbitron and Rajdhani, both under the SIL Open Font License 1.1.
