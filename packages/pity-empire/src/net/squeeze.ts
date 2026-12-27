/**
 * A war in one message. Sixty to a hundred and fifty kilobytes of JSON is a
 * tenth of that gzipped, and the room's transport counts bytes. Where there is
 * no compressor it goes as it is: `z` or `j` in front says which.
 */
export async function squeeze(text: string): Promise<string> {
  if (typeof CompressionStream === 'undefined') return `j${text}`
  const bytes = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())
  let binary = ''
  for (let at = 0; at < bytes.length; at += 8192) binary += String.fromCharCode(...bytes.subarray(at, at + 8192))
  return `z${btoa(binary)}`
}

/** Nobody's war is this big. A message that unpacks to more is not a war. */
const MOST = 4_000_000

export async function unsqueeze(packed: string): Promise<string> {
  if (packed.startsWith('j')) return packed.slice(1)
  const bytes = Uint8Array.from(atob(packed.slice(1)), (letter) => letter.charCodeAt(0))
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  const decoder = new TextDecoder()
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return text + decoder.decode()
    text += decoder.decode(value, { stream: true })
    if (text.length > MOST) throw new Error('too big to be a war')
  }
}
