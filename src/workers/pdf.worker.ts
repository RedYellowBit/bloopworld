import { PDFDocument, degrees } from 'pdf-lib'
import {
  ranges,
  type Options,
  type ToolId,
  type Result,
} from '../tools/registry'

async function save(doc: PDFDocument) {
  return new Blob([new Uint8Array(await doc.save())], {
    type: 'application/pdf',
  })
}
async function process(
  id: ToolId,
  files: File[],
  options: Options,
): Promise<Result> {
  const pdf = await PDFDocument.create()
  const base = files[0].name.replace(/\.pdf$/i, '')
  if (id === 'merge-pdf' || id === 'images-pdf') {
    for (const [i, file] of files.entries()) {
      self.postMessage({
        status: 'Adding file ' + (i + 1) + ' of ' + files.length,
      })
      const bytes = await file.arrayBuffer()
      if (id === 'merge-pdf') {
        const input = await PDFDocument.load(bytes)
        const pages = await pdf.copyPages(input, input.getPageIndices())
        pages.forEach((p) => pdf.addPage(p))
      } else {
        const image =
          file.type === 'image/jpeg'
            ? await pdf.embedJpg(bytes)
            : await pdf.embedPng(bytes)
        const scale = Math.min(0.75, 842 / Math.max(image.width, image.height))
        const { width, height } = image.scale(scale)
        pdf
          .addPage([width, height])
          .drawImage(image, { x: 0, y: 0, width, height })
      }
    }
    return {
      blob: await save(pdf),
      name: id === 'merge-pdf' ? 'merged.pdf' : 'images.pdf',
    }
  }
  const source = await PDFDocument.load(await files[0].arrayBuffer())
  const groups = ranges(options.ranges, source.getPageCount())
  if (id === 'rotate-pdf') {
    for (const n of new Set(groups.flat())) {
      const page = source.getPage(n)
      page.setRotation(
        degrees((page.getRotation().angle + options.angle) % 360),
      )
    }
    return { blob: await save(source), name: base + '-rotated.pdf' }
  }
  const zip = groups.length > 1 ? new (await import('jszip')).default() : null
  let total = 0
  for (const [i, indices] of groups.entries()) {
    self.postMessage({
      status: 'Extracting range ' + (i + 1) + ' of ' + groups.length,
    })
    const part = await PDFDocument.create()
    const pages = await part.copyPages(source, indices)
    pages.forEach((p) => part.addPage(p))
    const blob = await save(part)
    const name = 'part-' + String(i + 1).padStart(3, '0') + '.pdf'
    if (!zip) return { blob, name }
    total += blob.size
    if (total > 150 * 1024 ** 2)
      throw Error('Split output exceeds 150 MB. Choose fewer ranges.')
    zip.file(name, blob)
  }
  return {
    blob: await zip!.generateAsync({ type: 'blob' }),
    name: base + '-split.zip',
  }
}
self.onmessage = async ({ data }) => {
  try {
    self.postMessage({
      result: await process(data.id, data.files, data.options),
    })
  } catch (e) {
    self.postMessage({
      error: e instanceof Error ? e.message : 'Processing failed.',
    })
  }
}
