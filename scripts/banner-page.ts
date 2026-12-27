/**
 * The browser half of `render-banners.ts`.
 *
 * Not a route and not imported by any page - it exists so the render script has
 * something to bundle. It puts the painter on `window` and nothing else, so the
 * script and the backoffice draw through exactly the same code: one template,
 * one config, two ways of asking for a picture.
 */
import { paintBanner } from '@/app/ovaloffice/banners/paint'
import { PANELS, TAGLINE } from '@/domain/banners/panels'
import { slotRects } from '@/domain/banners/devices'
import { bannerSeed } from '@/domain/banners/seed'
import type { BannerSpec, CaptureFit, DeviceKey, SlotRect } from '@/domain/banners/spec'
import type { Locale } from '@/domain/i18n/locale'

/**
 * How a capture from disk sits in its frame.
 *
 * Edge to edge, unless the picture and the frame point different ways. One file
 * in `marketing/captures/` feeds every canvas, so a phone screenshot cropped for
 * the tall iPhone frame also lands in the wide iPad one, where `cover` keeps a
 * thin band across its middle - the skins panel lost the parrot's head that way.
 * A portrait shot in a landscape frame (or the reverse) is shown whole instead,
 * and the painter shrinks the frame onto it.
 */
async function fitFor(src: string, frame: SlotRect): Promise<CaptureFit> {
  const img = new Image()
  img.src = src
  await img.decode()
  const tall = img.naturalHeight > img.naturalWidth
  return tall === frame.h > frame.w ? 'cover' : 'contain'
}

declare global {
  interface Window {
    paint: (
      panelId: string, locale: Locale, device: DeviceKey, captures: (string | null)[],
    ) => Promise<string>

  }
}

window.paint = async (panelId, locale, device, captures) => {
  const p = PANELS.find((x) => x.id === panelId)
  if (!p) throw new Error(`no panel ${panelId}`)
  const slotLayout = p.slotLayout ?? 'rows'
  const rects = slotRects(device, p.slots, [], slotLayout)
  const spec: BannerSpec = {
    device,
    locale,
    copy: p.copy[locale],
    character: p.character,
    hero: p.hero,
    band: p.band,
    slots: p.slots,
    slotLayout,
    slotLabels: p.slotLabels ? p.slotLabels[locale].slice(0, p.slots) : [],
    captures: await Promise.all(
      rects.map(async (rect, i) => {
        const src = captures[i]
        return src ? { src, fit: await fitFor(src, rect) } : null
      }),
    ),
    // The script draws the set as it ships. A word on the picture and a
    // different colour for it are compositional choices somebody makes one
    // panel at a time, which is what the page is for.
    slotTexts: Array.from({ length: p.slots }, () => null),
    slotTextColor: '#5ce8e0',
    slotTextPlace: 'over' as const,
    jaunty: false,
    sparkles: true,
    tagline: TAGLINE[locale],
    seed: bannerSeed(p.id),
  }
  const canvas = document.createElement('canvas')
  await paintBanner(canvas, spec)
  return canvas.toDataURL('image/png')
}
