# SATORI — 鹿よ、悟るな。

**[▶ Play in your browser](https://tsurumakishunta.github.io/satori-deer/)** · [Watch the 13-second preview (includes one ending)](https://github.com/tsurumakishunta/satori-deer/raw/refs/heads/main/preview.mp4) · [日本語](README.md)

[![A deer gazes up at the stars over Nara Park, framed by a golden halo](docs/preview.jpg)](https://tsurumakishunta.github.io/satori-deer/)

Three deer in Nara Park are about to discover the truth of the universe. You have 30 seconds and a handful of rice crackers to keep them distracted.

## How to play

1. [Open the game](https://tsurumakishunta.github.io/satori-deer/) in a WebGL 2 browser such as Chrome or Edge. Select **はじめる** to start. The game interface is in Japanese.
2. When a halo appears, click or tap the deer or its thought bubble. You can also use **1, 2, 3** from left to right. In portrait mode these correspond to the lower left, upper center and lower right deer.
3. Interrupt all 21 thoughts before the meters fill. If any deer reaches enlightenment, the round ends.

You can hold four crackers, and one replenishes every 1.08 seconds. Each interruption earns 100 points. A streak adds up to 100 points per throw. Waiting until the meter reaches 74% earns another 50. The game checks your timing when you throw.

Pause with the button at the top right, P or Esc. The game also pauses when you switch tabs. Your best score and sound preference stay in your browser if local storage is available.

## Meet the deer

[View Mikasa, Kasuga and Wakakusa in 3D](https://tsurumakishunta.github.io/satori-deer/#characters) or choose **遊び方** on the title screen. On smaller screens, select **登場キャラクター**. Use the side buttons to switch deer. Drag to rotate and tilt, then pinch, scroll or use the zoom buttons to get closer. With the viewer focused, use the arrow keys, + and −, or Home to reset.

The names and thoughts are fictional. The guide also introduces [the national natural monument designation](https://online.bunka.go.jp/heritages/detail/162848) and [Kasuga Taisha’s account of the white deer](https://www.kasugataisha.or.jp/about/).

## Files

- Download [docs/index.html](docs/index.html) to play offline. It contains the whole game.
- [preview.mp4](preview.mp4) shows 13.4 seconds of gameplay, including one possible ending. [docs/preview.jpg](docs/preview.jpg) shows the title screen.
- `src/round.js` controls timing, scoring and thoughts.
- `src/body.js`, `src/mesh.js` and `src/face.js` model the sika deer’s body, legs, head and ears. `src/deer.js` builds the antlers and controls breathing, ear movements, blinking and chewing.
- `src/pelt.js` and `src/fur.js` handle coat textures, individual hairs and lighting. `src/world.js` handles the camera and the flight of the crackers. `src/meadow.js` and `src/sky.js` draw the grass and celestial effects.
- `src/thought.js` animates the equations and connected stars as each thought progresses. `src/guide.js` handles the interactive deer viewer.
- `src/main.js` and `src/audio.js` handle input, state and sound. The interface is in `src/template.html` and `src/style.css`.

## Build and test

Run these commands with Node.js and npm in the repository root. The build writes the same game to `docs/index.html` for GitHub Pages and `index.html` for local testing.

```sh
npm ci
npm run build
npm test
npm run check
npm run check:mobile
npm run check:guide
```

The browser tests use Chrome or Edge. Set the `CHROME` environment variable to the browser executable if needed. The portrait test emulates touch input at 390 × 844. Run `npm run preview` to regenerate the video.

## Assets

The game generates the deer and effects in code. The [Nara backdrop](assets/nara.webp) and textures for the [summer coat](assets/sika-coat.webp) and [head and ears](assets/sika-head.webp) were created with imagegen. The original instrumental track was generated with Sound, faded and encoded as MP3. The game uses Web Audio for sound effects.

The licenses for Three.js, Shippori Mincho and Zen Kaku Gothic New are included at the top of `docs/index.html`.
