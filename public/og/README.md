# The pictures the link previews are drawn from

Nothing in here is original art. Every file is a derivative of something else in
`public/`, cut to the size and the format the preview cards need — see
`src/app/og/` for what draws them.

Two reasons this folder exists rather than the cards reading the originals:

- **Format.** The scenes in `public/xo/scenes` are WebP, and satori — what
  `next/og` renders with — has no WebP decoder. A card pointed at one comes out
  with a hole where the picture should be, and nothing errors.
- **Weight.** The source renders are 300KB–1.3MB apiece. Each one is read off
  disk and base64'd into the markup on every card, so the originals would be
  paid for in full, per preview, forever.

## Rebuilding

`sharp` is already a dependency. From the repository root:

```bash
node -e "
const sharp = require('sharp');
const jobs = [
  ['public/bg.png',                       'public/og/sky.jpg',    { w: 1200, h: 630, jpg: true }],
  ['public/xo/scenes/crew.webp',          'public/og/crew.png',   { w: 800 }],
  ['public/xo/scenes/football-duel.webp', 'public/og/duel.png',   { w: 800 }],
  ['public/xo/scenes/summon.webp',        'public/og/summon.png', { w: 800 }],
  ['public/xo/cosmos/galaxy.png',         'public/og/galaxy.png', { w: 640 }],
];
(async () => {
  for (const [src, out, o] of jobs) {
    let p = sharp(src);
    // The cut-outs were shot with air around the subject. Trimming it here
    // rather than nudging the card's layout means every picture fills the box
    // it is given, whatever it was framed like.
    if (!o.jpg) p = p.trim({ threshold: 1 });
    p = o.h ? p.resize(o.w, o.h, { fit: 'cover' }) : p.resize({ width: o.w });
    p = o.jpg ? p.jpeg({ quality: 84, mozjpeg: true }) : p.png({ palette: true, quality: 82, effort: 10 });
    const info = await p.toFile(out);
    console.log(out, info.width + 'x' + info.height, (info.size / 1024).toFixed(0) + 'KB');
  }
})();
"
```

`golf.jpg` is not a derivative of anything in `public/`: it is a frame of pity
golf (course `SUN42`, hole 1, aiming) captured from the running game in headless
Chrome with the HUD hidden, then cut to 800 wide at JPEG quality 84. A full frame,
so JPEG like the sky. To redo it, play that course and screenshot it square.

`pinball.jpg` is the same kind of picture: a frame of pity pinball's attract
mode with the cover and HUD hidden, captured in headless Chrome and cut to 800
wide at JPEG quality 84.

`invasion.jpg` is the same kind of picture for pity invasion: a frame of the
game a second into wave one (HUD hidden, the formation over the sun, the cannon
on the grid) captured in headless Chrome, cut square and taken to 800 at JPEG
quality 84.

`king.jpg` is pity king's: a frame of the first tower (towers `KING1`) in 3D,
the climber on the floor and a ring coming, HUD hidden, captured in headless
Chrome, cut 720 square out of the middle at JPEG quality 84.

`shooter.jpg` is pity shooter's: a frame of the bots at it on island `PITY2`, a
lob going off, the cover hidden, captured in headless Chrome on the GPU at 800
square, JPEG quality 84.

`pinball.jpg` is pity pinball's: a frame of the table playing itself, box art
hidden, captured in headless Chrome, cut 720 square at JPEG quality 84.

`asteroid.jpg` is pity asteroid's: a frame of the demo behind the cover, two ships
in so the rocks have their faces, box art hidden, captured in headless Chrome,
cut 720 square at JPEG quality 84.

`deck.jpg` is pity deck's: a hand of its cards fanned over the sky and the grid,
the title and HUD hidden, captured in headless Chrome, cut 720 square at JPEG
quality 84.

`heist.jpg` is pity heist's: a frame of the museum with the crew inside and the
guards' lights on the floor, HUD hidden, captured in headless Chrome on the GPU
at 800 square, JPEG quality 84.

`huddle.jpg` is pity huddle's: number 24 in the middle of a tilt, two of them already
holding on, words hidden, captured in headless Chrome and cropped to 800 square,
JPEG quality 84.

`court.jpg` is pity court's: the judge and the gavel on the charge page, words hidden,
captured in headless Chrome at 800 square, JPEG quality 84.

`fishing.jpg` is pity fishing's: a frame of the demo behind the cover, a line in
the water under a sun that has just started down, box art hidden, captured in
headless Chrome 800 square at JPEG quality 84.

`sky.jpg` is JPEG because it is the one picture with no transparency and it
covers the whole card — as a PNG it is the largest file here by a factor of ten.
The other four are palette PNGs because they are cut-outs, and the alpha channel
is the entire reason they can sit on the sky at all.

Keep them under about 150KB each. Above that the base64 in the markup starts to
be the slowest part of rendering a card, and a crawler that waits is a crawler
that shows no picture.

## What each one is for

| File         | Drawn on                                  |
| ------------ | ----------------------------------------- |
| `sky.jpg`    | every card, full bleed                    |
| `summon.png` | the front page, `/` and `/de`             |
| `golf.jpg`   | `/experiment/pity-golf` — a frame of the game itself, not a scene |
| `invasion.jpg` | `/experiment/pity-invasion` — likewise, a frame of the game |
| `asteroid.jpg` | `/experiment/pity-asteroid` — likewise, a frame of the demo |
| `pinball.jpg` | `/experiment/pity-pinball` — a frame of the machine, not a scene |
| `king.jpg`   | `/experiment/pity-king` — a frame of the tower, not a scene |
| `racer.jpg`  | `/experiment/pity-racer` — a frame of a race, not a scene |
| `shooter.jpg` | `/experiment/pity-shooter` — a frame of the fight, not a scene |
| `empire.jpg` | `/experiment/pity-empire` — a frame of a city in the game, not a scene |
| `deck.jpg`   | `/experiment/pity-deck` — a hand of its cards over its sky |
| `huddle.jpg` | `/experiment/pity-huddle` — one of its rooms, not a scene |
| `court.jpg`  | `/experiment/pity-court` — the judge of the game, not a scene |
| `heist.jpg`  | `/experiment/pity-heist` — a frame of the museum, not a scene |
| `fishing.jpg` | `/experiment/pity-fishing` — a frame of the demo, not a scene |
| `kappa.jpg`  | `/experiment/kappa-jungle-run` — four of the dragons posed in the game's own jungle, not a scene |
| `village.jpg` | `/experiment/kappa-digital` — a frame of the village in the game, not a scene |
| `galaxy.png` | the XO Universe channel and its chapters  |
| `duel.png`   | an invitation into a match                |
| `crew.png`   | an invitation into a room or a space      |

`tower.jpg` is pity tower's: a frame of the cover's demo night (`?road=001K8`,
a minute and a half in, cover hidden), captured square in headless Chrome at
800 and saved at JPEG quality 84.

`dungeon.jpg` is pity dungeon's: a room of the head office with all nine ghosts
in it, screens hidden, captured square in headless Chrome at 800 and saved at
JPEG quality 84.
