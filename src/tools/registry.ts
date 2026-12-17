import {
  Combine,
  Scissors,
  RotateCw,
  FileDown,
  Images,
  GalleryVerticalEnd,
  Minimize2,
  Scaling,
  Crop,
  RefreshCw,
  Braces,
} from 'lucide-react'

import {
  FileJson,
  Binary,
  Fingerprint,
  Link2,
  Clock3,
  BookOpen,
  CaseSensitive,
  ScrollText,
  ListFilter,
  Columns2,
  Palette,
  Pipette,
  Blend,
  Layers,
  Contrast,
  QrCode,
  KeyRound,
  Dices,
  FerrisWheel,
  Ticket,
} from 'lucide-react'
const fileTools = [
  {
    id: 'merge-pdf',
    title: 'Merge PDF',
    hint: 'Combine files in your order',
    icon: Combine,
    category: 0,
    input: 'pdf',
    many: true,
  },
  {
    id: 'split-pdf',
    title: 'Split PDF',
    hint: 'Extract pages or ranges',
    icon: Scissors,
    category: 0,
    input: 'pdf',
    many: false,
  },
  {
    id: 'rotate-pdf',
    title: 'Rotate PDF',
    hint: 'Turn selected pages',
    icon: RotateCw,
    category: 0,
    input: 'pdf',
    many: false,
  },
  {
    id: 'compress-pdf',
    title: 'Compress PDF',
    hint: 'Reduce size by rasterizing',
    icon: FileDown,
    category: 0,
    input: 'pdf',
    many: false,
  },
  {
    id: 'images-pdf',
    title: 'Images to PDF',
    hint: 'One JPG or PNG per page',
    icon: Images,
    category: 0,
    input: 'image',
    many: true,
  },
  {
    id: 'pdf-images',
    title: 'PDF to images',
    hint: 'Export PNG or JPG pages',
    icon: GalleryVerticalEnd,
    category: 0,
    input: 'pdf',
    many: false,
  },
  {
    id: 'compress-image',
    title: 'Compress image',
    hint: 'Fine-tune JPG or WebP quality',
    icon: Minimize2,
    category: 1,
    input: 'image',
    many: false,
  },
  {
    id: 'resize-image',
    title: 'Resize image',
    hint: 'Set width and height in pixels',
    icon: Scaling,
    category: 1,
    input: 'image',
    many: false,
  },
  {
    id: 'crop-image',
    title: 'Crop image',
    hint: 'Frame, drag and zoom',
    icon: Crop,
    category: 1,
    input: 'image',
    many: false,
  },
  {
    id: 'convert-image',
    title: 'Convert image',
    hint: 'Switch PNG, JPG and WebP',
    icon: RefreshCw,
    category: 1,
    input: 'image',
    many: false,
  },
  {
    id: 'base64',
    title: 'Image to Base64',
    hint: 'Get an embeddable data URL',
    icon: Braces,
    category: 1,
    input: 'image',
    many: false,
  },
] as const
export type Tool = (typeof fileTools)[number]
export const utilities = [
  {
    id: 'json',
    title: 'JSON studio',
    hint: 'Format, minify and validate JSON',
    icon: FileJson,
    category: 2,
    input: 'live',
  },
  {
    id: 'base64-text',
    title: 'Base64 codec',
    hint: 'Encode or decode Unicode text',
    icon: Binary,
    category: 2,
    input: 'live',
  },
  {
    id: 'uuid',
    title: 'UUID generator',
    hint: 'Create unique IDs in bulk',
    icon: Fingerprint,
    category: 2,
    input: 'live',
  },
  {
    id: 'url',
    title: 'URL codec',
    hint: 'Encode or decode a component',
    icon: Link2,
    category: 2,
    input: 'live',
  },
  {
    id: 'timestamp',
    title: 'Unix timestamp',
    hint: 'Convert dates and time zones',
    icon: Clock3,
    category: 2,
    input: 'live',
  },
  {
    id: 'counter',
    title: 'Word counter',
    hint: 'Characters, sentences and reading time',
    icon: BookOpen,
    category: 3,
    input: 'live',
  },
  {
    id: 'case',
    title: 'Case converter',
    hint: 'Title, sentence, camel and snake',
    icon: CaseSensitive,
    category: 3,
    input: 'live',
  },
  {
    id: 'lorem',
    title: 'Lorem Ipsum',
    hint: 'Generate filler paragraphs',
    icon: ScrollText,
    category: 3,
    input: 'live',
  },
  {
    id: 'dedupe',
    title: 'Duplicate lines',
    hint: 'Remove repeats and sort text',
    icon: ListFilter,
    category: 3,
    input: 'live',
  },
  {
    id: 'compare',
    title: 'Compare text',
    hint: 'Highlight changes side by side',
    icon: Columns2,
    category: 3,
    input: 'live',
  },
  {
    id: 'palette',
    title: 'Color palette',
    hint: 'Shuffle and lock colors',
    icon: Palette,
    category: 4,
    input: 'live',
  },
  {
    id: 'color',
    title: 'Color converter',
    hint: 'HEX, RGB and HSL',
    icon: Pipette,
    category: 4,
    input: 'live',
  },
  {
    id: 'gradient',
    title: 'CSS gradient',
    hint: 'Blend two colors live',
    icon: Blend,
    category: 4,
    input: 'live',
  },
  {
    id: 'shadow',
    title: 'Box shadow',
    hint: 'Tune depth and softness',
    icon: Layers,
    category: 4,
    input: 'live',
  },
  {
    id: 'contrast',
    title: 'Contrast checker',
    hint: 'Check WCAG AA and AAA',
    icon: Contrast,
    category: 4,
    input: 'live',
  },
  {
    id: 'qr',
    title: 'QR code',
    hint: 'Generate PNG and SVG codes',
    icon: QrCode,
    category: 5,
    input: 'live',
  },
  {
    id: 'password',
    title: 'Password generator',
    hint: 'Secure random passwords',
    icon: KeyRound,
    category: 5,
    input: 'live',
  },
  {
    id: 'random',
    title: 'Random numbers',
    hint: 'Draw integers within a range',
    icon: Dices,
    category: 5,
    input: 'live',
  },
  {
    id: 'wheel',
    title: 'Spin the wheel',
    hint: 'Customize a prize wheel',
    icon: FerrisWheel,
    category: 5,
    input: 'live',
  },
  {
    id: 'picker',
    title: 'Name picker',
    hint: 'Draw a name from your list',
    icon: Ticket,
    category: 5,
    input: 'live',
  },
] as const
export type Utility = (typeof utilities)[number]
export const registry = [...fileTools, ...utilities] as const
export type Entry = (typeof registry)[number]
export type ToolId = Tool['id']
export type Item = {
  file: File
  preview: string
  width: number
  height: number
  pages: number
}
export type Options = {
  ranges: string
  angle: number
  quality: number
  format: string
  width: number
  height: number
  locked: boolean
  scale: number
  crop?: { x: number; y: number; width: number; height: number }
}
export type Result = { blob: Blob; name: string }
export const limits = {
  bytes: 50 * 1024 ** 2,
  count: 30,
  pages: 300,
  pixels: 24000000,
}
export function dimensions(w: number, h: number) {
  if (
    !Number.isSafeInteger(w) ||
    !Number.isSafeInteger(h) ||
    w < 1 ||
    h < 1 ||
    w > 12000 ||
    h > 12000 ||
    w * h > limits.pixels
  )
    throw Error(
      'Use dimensions between 1 and 12,000 pixels and at most 24 megapixels.',
    )
}
export function size(bytes: number) {
  return bytes < 1024
    ? bytes + ' B'
    : bytes < 1048576
      ? (bytes / 1024).toFixed(2) + ' KB'
      : (bytes / 1048576).toFixed(2) + ' MB'
}
export function ranges(text: string, count: number) {
  if (!text.trim()) return [Array.from({ length: count }, (_, i) => i)]
  let total = 0
  return text.split(',').map((s) => {
    const m = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(s)
    const start = Number(m?.[1]),
      end = Number(m?.[2] ?? start)
    if (!m || start < 1 || end > count || start > end)
      throw Error(
        'Enter valid page numbers from 1 to ' + count + ', for example 1, 2-3.',
      )
    total += end - start + 1
    if (total > limits.pages) throw Error('Select at most 300 pages.')
    return Array.from({ length: end - start + 1 }, (_, i) => start - 1 + i)
  })
}
