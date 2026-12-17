import {
  dimensions,
  limits,
  ranges,
  type Item,
  type Options,
  type Result,
  type Tool,
} from './registry'
import { draw, inspectImage, processImage } from './image/process'
import PdfWorker from '../workers/pdf.worker?worker'

export function accepted(tool: Tool) {
  return tool.input === 'pdf'
    ? '.pdf'
    : tool.category === 0
      ? '.jpg,.jpeg,.png'
      : '.jpg,.jpeg,.png,.webp'
}
export function checkBatch(tool: Tool, files: File[]) {
  if (
    !files.length ||
    (!tool.many && files.length !== 1) ||
    files.length > limits.count
  )
    throw Error(
      tool.many ? 'Choose up to 30 files.' : 'Choose one file at a time.',
    )
  if (files.some((f) => !f.size))
    throw Error('Empty files cannot be processed.')
  if (files.reduce((sum, file) => sum + file.size, 0) > limits.bytes)
    throw Error('Files exceed the 50 MB total limit.')
}
export async function inspect(tool: Tool, file: File, signal: AbortSignal) {
  const data = new Uint8Array(await file.slice(0, 32).arrayBuffer())
  const sig = String.fromCharCode(...data)
  if (tool.input === 'pdf') {
    if (!sig.startsWith('%PDF-')) throw Error('Choose a valid PDF file.')
    return (await import('./pdf/render')).inspectPDF(file, signal)
  }
  const type =
    data[0] === 255 && data[1] === 216 && data[2] === 255
      ? 'jpeg'
      : sig.startsWith('\x89PNG\r\n\x1a\n')
        ? 'png'
        : sig.startsWith('RIFF') && sig.slice(8, 12) === 'WEBP'
          ? 'webp'
          : ''
  if (!type || (type === 'webp' && !tool.category))
    throw Error('Unsupported image. Choose ' + accepted(tool) + '.')
  // Reject large canvases before asking the browser to allocate decoded pixels.
  const view = new DataView(data.buffer)
  if (type === 'png') dimensions(view.getUint32(16), view.getUint32(20))
  if (type === 'webp' && sig.slice(12, 16) === 'VP8X') {
    if (data[20] & 2) throw Error('Choose a still WebP image.')
    dimensions(
      (view.getUint32(24, true) & 0xffffff) + 1,
      (view.getUint32(27, true) & 0xffffff) + 1,
    )
  }
  if (type === 'jpeg') {
    const header = new DataView(await file.slice(0, 1024 * 1024).arrayBuffer())
    for (
      let offset = 2;
      offset + 9 < header.byteLength && header.getUint8(offset) === 255;

    ) {
      const marker = header.getUint8(offset + 1)
      if (marker === 255) {
        offset++
        continue
      }
      if (marker === 218 || marker === 217) break
      if (marker >= 192 && marker <= 207 && ![196, 200, 204].includes(marker)) {
        dimensions(header.getUint16(offset + 7), header.getUint16(offset + 5))
        break
      }
      offset += 2 + header.getUint16(offset + 2)
    }
  }
  return inspectImage(new File([file], file.name, { type: 'image/' + type }))
}
export async function processFiles(
  tool: Tool,
  items: Item[],
  options: Options,
  signal: AbortSignal,
  status: (s: string) => void,
): Promise<Result> {
  const id = tool.id
  if (tool.category === 1) return processImage(id, items[0], options)
  if (id === 'split-pdf' && !options.ranges.trim())
    throw Error('Enter page ranges to extract.')
  if (tool.input === 'pdf') ranges(options.ranges, items[0].pages)
  if (id === 'pdf-images' || id === 'compress-pdf')
    return (await import('./pdf/render')).rasterize(
      items[0],
      options,
      id === 'compress-pdf',
      signal,
      status,
    )
  const files: File[] = []
  let bytes = 0
  for (const [i, item] of items.entries()) {
    signal.throwIfAborted()
    if (id === 'images-pdf') {
      status('Preparing image ' + (i + 1) + ' of ' + items.length)
      const image = await draw(
        item.file,
        item.file.type === 'image/jpeg' ? 'jpeg' : 'png',
        95,
      )
      bytes += image.size
      if (bytes > 100 * 1024 ** 2)
        throw Error(
          'Decoded images are too large. Resize them or use a smaller batch.',
        )
      files.push(new File([image], item.file.name, { type: image.type }))
    } else files.push(item.file)
  }
  signal.throwIfAborted()
  const worker = new PdfWorker()
  try {
    return await new Promise<Result>((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), {
        once: true,
      })
      worker.onmessage = ({ data }) => {
        if (data.status) status(data.status)
        else if (data.error) reject(Error(data.error))
        else resolve(data.result)
      }
      worker.onerror = () =>
        reject(Error('The PDF worker stopped. Try fewer or smaller files.'))
      worker.postMessage({ id, files, options })
    })
  } finally {
    worker.terminate()
  }
}
