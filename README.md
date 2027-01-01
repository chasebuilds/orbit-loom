# Orbit Loom

Fling planets around stars and watch their orbits weave light.

**[Open the live demo](https://chasebuilds.github.io/orbit-loom/)**

![Twenty-four planets in two counter-rotating rings weaving a lace pattern around a glowing star](docs/media/orbit-loom.webp)

Orbit Loom is a small gravity toy that runs in the browser. Each planet leaves a faint trail that fades slowly. When an orbit precesses, the trail draws a rosette. Planets on different orbits cross each other and build up a woven pattern.

## Play

- **Fling:** press anywhere, pull back like a slingshot, and let go. A dotted line shows where the planet will go before you release.
- **Tap:** a quick tap drops a planet into a near-circular orbit at that spot.
- **Star tool:** switch to Star and tap to add a star (up to 8; it lands where you let go). Orbits around two or three stars get tangled fast.
- **Mirror:** press it to step through ×3, ×4, ×6, ×8 and off. One fling then launches that many planets, turned evenly around the stars, and the dotted preview shows every path. Around a single star the weave comes out as a mandala. [Try ×6 on an empty sky](https://chasebuilds.github.io/orbit-loom/#w=v1%7C0%2C0%2C1.2%7C&m=6).
- **Presets:** Rosette, Binary, Lace, Trio and Comets. Keys `1` to `5` switch between them; `[` and `]` step to the previous or next one.
- **Trails and Speed:** the sliders set how long trails last and how fast time runs.
- **Share:** copies a link that rebuilds your exact system. Presets get a short `#p=lace` link.
- From the keyboard: `P` or Enter adds a planet in orbit around a star, Space pauses, `C` clears the sky, `S` toggles the Star tool, `M` steps Mirror, `T` flips light and dark (same as the Light/Dark button); once you pick one, share links carry it (`&light` or `&dark`), otherwise the viewer's system setting wins.
- Up to 200 planets at once; past that, the oldest makes room.

Works with mouse, pen and touch, and on phones from 375px wide.

## How it works

- `docs/js/physics.js` is the whole model, with no DOM code. Stars stay fixed. Planets feel every star but not each other. Planets move by velocity Verlet (kick, drift, kick), which keeps orbit energy steady over thousands of steps, so ellipses do not slowly spiral out.
- The force is softened (`r^2 + 900`), so close passes stay finite. As a side effect, orbits precess instead of closing, and the precession is what draws the rosettes.
- The screen is three stacked canvases: a painted sky drawn once, the loom (trails, drawn additively in dark mode and faded with `destination-out`; the fade is banked by elapsed time and applied in steps of at least 2/255, because tiny per-frame erases round to zero on an 8-bit canvas and would leave a permanent haze), and the live layer (stars, planets, aim line).
- The aim preview runs a throwaway copy of the same `step()` forward from the pull, so the dotted path uses the real physics.
- Share codes are a versioned, rounded text format (`v1|stars|planets`). Decoding rejects anything malformed or oversized.

## Run it

No build step. Serve `docs/` with any static server:

```
python -m http.server 8080 --directory docs
```

Tests use Node's built-in runner, with no dependencies:

```
node --test
```

They cover orbit stability, energy conservation, falling in, escaping, share-code round trips, rejection of bad links, mirrored launches, and that every preset keeps most of its planets.

See [LIMITATIONS.md](LIMITATIONS.md) for what it does not do.

## License

MIT, Chase Builds.
