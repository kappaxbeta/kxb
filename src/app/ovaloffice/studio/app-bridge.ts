'use client'

import type { StudioAppMessage } from '@kxb/api'

/**
 * Getting an export out of the studio when it is running inside the app.
 *
 * In a browser a finished file is a download: a link, clicked. Inside the
 * app's WebView there is nowhere for a download to go - the click does nothing,
 * or opens a blank page - so the file is sent across the WebView's bridge
 * instead, and the app puts it in Photos or the Gallery. One function decides,
 * so every export in the studio behaves the same way in both places.
 *
 * The messages are `StudioAppMessage` from the app contract: the file in
 * base64 pieces, then a closing `studio-kept`. See its note for the pieces.
 */

interface Bridge {
  postMessage: (message: string) => void
}

function bridge(): Bridge | null {
  if (typeof window === 'undefined') return null
  const candidate = (window as unknown as { ReactNativeWebView?: Bridge }).ReactNativeWebView
  return candidate && typeof candidate.postMessage === 'function' ? candidate : null
}

/** Is this page running inside the kxb app? */
export function inApp(): boolean {
  return bridge() !== null
}

/** A multiple of four, so each piece of base64 decodes on its own. */
const PIECE = 256 * 1024

function send(target: Bridge, base64: string, name: string, mime: string): void {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const pieces = Math.max(1, Math.ceil(base64.length / PIECE))
  for (let index = 0; index < pieces; index += 1) {
    const message: StudioAppMessage = {
      kind: 'studio-piece',
      id,
      index,
      data: base64.slice(index * PIECE, (index + 1) * PIECE),
    }
    target.postMessage(JSON.stringify(message))
  }
  const done: StudioAppMessage = { kind: 'studio-kept', id, pieces, name, mime }
  target.postMessage(JSON.stringify(done))
}

function blobBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const url = String(reader.result)
      resolve(url.slice(url.indexOf(',') + 1))
    }
    reader.onerror = () => reject(new Error('The file could not be read back.'))
    reader.readAsDataURL(blob)
  })
}

function clickDownload(href: string, filename: string): void {
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  link.click()
}

/**
 * Hand a finished file to whoever is holding the studio: the app, if there is
 * one, otherwise the browser's downloads.
 */
export async function deliver(blob: Blob, filename: string): Promise<'app' | 'download'> {
  const target = bridge()
  if (target) {
    send(target, await blobBase64(blob), filename, blob.type)
    return 'app'
  }
  const url = URL.createObjectURL(blob)
  clickDownload(url, filename)
  // Revoked on a timer: the click is handled asynchronously, and pulling the
  // blob out from under it cancels the save on some builds.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'download'
}

/**
 * Text, handed on: the app's share sheet when inside it, otherwise the
 * clipboard. Says which happened, so the note under the button can.
 */
export async function copyText(text: string): Promise<'copied' | 'shared'> {
  const target = bridge()
  if (target) {
    const message: StudioAppMessage = { kind: 'studio-share', text }
    target.postMessage(JSON.stringify(message))
    return 'shared'
  }
  await navigator.clipboard.writeText(text)
  return 'copied'
}

/** A text file for the app's share sheet. Only meaningful inside the app. */
export function shareTextFile(text: string, filename: string): boolean {
  const target = bridge()
  if (!target) return false
  const message: StudioAppMessage = { kind: 'studio-share', text, name: filename }
  target.postMessage(JSON.stringify(message))
  return true
}

/** The same, for a picture that is already a data URL. */
export function deliverDataUrl(dataUrl: string, filename: string): 'app' | 'download' {
  const target = bridge()
  if (target) {
    const comma = dataUrl.indexOf(',')
    const mime = dataUrl.slice(5, dataUrl.indexOf(';')) || 'image/png'
    send(target, dataUrl.slice(comma + 1), filename, mime)
    return 'app'
  }
  clickDownload(dataUrl, filename)
  return 'download'
}
