import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
} from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import {
  limits,
  ranges,
  dimensions,
  type Options,
  type Item,
  type Result,
} from '../registry'
import { encode } from '../image/process'

GlobalWorkerOptions.workerSrc = workerUrl
async function withPDF<T>(
  file: File,
  signal: AbortSignal,
  fn: (doc: PDFDocumentProxy) => Promise<T>,
) {
  signal.throwIfAborted()
  const data = await file.arrayBuffer()
  signal.throwIfAborted()
  const task = getDocument({
    data,
    isEvalSupported: false,
    stopAtErrors: true,
    standardFontDataUrl: '/pdfjs/standard_fonts/',
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
    maxImageSize: limits.pixels,
  })
  const cancel = () => {
    void task.destroy()
  }
  signal.addEventListener('abort', cancel, { once: true })
  try {
    const doc = await task.promise
    if (!doc.numPages || doc.numPages > limits.pages)
      throw Error('Choose a PDF with 1 to 300 pages.')
    return await fn(doc)
  } finally {
    signal.removeEventListener('abort', cancel)
    await task.destroy()
  }
}
async function render(
  doc: PDFDocumentProxy,
  n: number,
  scale: number,
  format: string,
  q: number,
) {
  const page = await doc.getPage(n + 1)
  const original = page.getViewport({ scale: 1 })
  const viewport = page.getViewport({
    scale:
      scale || Math.min(1, 160 / Math.max(original.width, original.height)),
  })
  const canvas = document.createElement('canvas')
  const w = Math.ceil(viewport.width),
    h = Math.ceil(viewport.height)
  dimensions(w, h)
  canvas.width = w
  canvas.height = h
  try {
    await page.render({
      canvasContext: canvas.getContext('2d')!,
      viewport,
      background: 'white',
    }).promise
    return {
      blob: await encode(canvas, format, q),
      width: original.width,
      height: original.height,
    }
  } finally {
    canvas.width = canvas.height = 0
    page.cleanup()
  }
}
export function inspectPDF(file: File, signal: AbortSignal): Promise<Item> {
  return withPDF(file, signal, async (doc) => {
    const { width, height, blob } = await render(doc, 0, 0, 'png', 100)
    return {
      file,
      width,
      height,
      pages: doc.numPages,
      preview: URL.createObjectURL(blob),
    }
  })
}
export function rasterize(
  item: Item,
  o: Options,
  compress: boolean,
  signal: AbortSignal,
  status: (s: string) => void,
): Promise<Result> {
  const base = item.file.name.replace(/\.pdf$/i, '')
  return withPDF(item.file, signal, async (doc) => {
    const pages = ranges(compress ? '' : o.ranges, doc.numPages).flat()
    if (pages.length > 100)
      throw Error('Raster processing supports up to 100 pages per run.')
    const pdf = compress
      ? await (await import('pdf-lib')).PDFDocument.create()
      : null
    const zip =
      !pdf && pages.length > 1 ? new (await import('jszip')).default() : null
    let total = 0
    for (const [j, n] of pages.entries()) {
      signal.throwIfAborted()
      status('Rendering page ' + (j + 1) + ' of ' + pages.length)
      const { blob, width, height } = await render(
        doc,
        n,
        o.scale,
        compress ? 'jpeg' : o.format,
        o.quality,
      )
      total += blob.size
      if (total > 150 * 1024 ** 2)
        throw Error(
          'Output exceeds 150 MB. Reduce resolution or select fewer pages.',
        )
      if (pdf) {
        const image = await pdf.embedJpg(await blob.arrayBuffer())
        pdf
          .addPage([width, height])
          .drawImage(image, { width, height, x: 0, y: 0 })
      } else {
        const name =
          'page-' +
          (n + 1) +
          '-' +
          String(j + 1).padStart(3, '0') +
          (o.format === 'png' ? '.png' : '.jpg')
        if (!zip) return { blob, name }
        zip.file(name, blob)
      }
    }
    status('Packaging files…')
    if (pdf)
      return {
        blob: new Blob([new Uint8Array(await pdf.save())], {
          type: 'application/pdf',
        }),
        name: base + '-compressed.pdf',
      }
    return {
      blob: await zip!.generateAsync({ type: 'blob' }),
      name: base + '-pages.zip',
    }
  })
}
