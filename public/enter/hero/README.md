# The summon on the landing page

`summon.<hash>.webp` is the sprite sheet `SummonScene` walks a playhead across —
a 4x4 grid, one cell per frame, drawn by `background-position`. It is the only
file here the site loads. The `source-NN.webp` frames beside it are what it was
built from, kept so the sheet can be rebuilt without going back to the studio.

The frames were shot in `/ovaloffice/studio` and exported in **rendered** order:
`source-28` is the assembled scene and `source-42` is the ring closed to
nothing. The sheet is laid out in **playing** order, which is the other way
round, plus an empty cell first:

    empty, 42, 41, 40, ..., 29, 28

So cell zero is nothing and cell fifteen is the finished picture. That ordering
is load-bearing in two places: the component renders cell fifteen from the
server so the section is never a blank rectangle, and the animation runs
forwards, small to big.

## Rebuilding it

```bash
# 1. decode, in playing order, with an empty frame first
mkdir -p /tmp/sheet
ffmpeg -f lavfi -i color=c=black@0.0:s=1280x720,format=rgba -frames:v 1 /tmp/sheet/00.png
i=0; for n in 42 41 40 39 38 37 36 35 34 33 32 31 30 29 28; do
  i=$((i+1)); dwebp "public/enter/hero/source-$n.webp" -o "/tmp/sheet/$(printf %02d $i).png"
done

# 2. tile 4x4 at 640x360 a cell
ffmpeg -pattern_type glob -i '/tmp/sheet/*.png' \
  -filter_complex "scale=640:360,tile=4x4:padding=0:color=0x00000000,format=rgba" \
  -frames:v 1 /tmp/sheet.png
cwebp -q 86 -alpha_q 100 /tmp/sheet.png -o /tmp/summon.webp
```

Then **rename it to its own md5 prefix** and point `.summon-frame` in
`globals.css` at the new name. That step is not optional. The sheet was
overwritten under one fixed filename while its order was being settled, and
every browser that had already cached it kept playing the previous cut — which
looks exactly like the animation running backwards. A name derived from the
bytes makes that impossible.

```bash
h=$(md5 -q /tmp/summon.webp | cut -c1-8)
mv /tmp/summon.webp "public/enter/hero/summon.$h.webp"
```
