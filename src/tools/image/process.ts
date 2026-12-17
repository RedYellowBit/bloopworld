import {
  dimensions,
  type Item,
  type Options,
  type ToolId,
  type Result,
} from '../registry'

export async function openImage(file: File) {
  const url = URL.createObjectURL(file)
  const img = new Image()
  try {
    img.src = url
    await img.decode()
    dimensions(img.naturalWidth, img.naturalHeight)
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}
export function encode(
  canvas: HTMLCanvasElement,
  format: string,
  quality: number,
) {
  const mime = 'image/' + format
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => {
        if (b?.type === mime) resolve(b)
        else
          reject(
            Error(
              'This browser cannot encode that image. Try PNG or smaller dimensions.',
            ),
          )
      },
      mime,
      quality / 100,
    ),
  )
}
export async function draw(
  file: File,
  format: string,
  quality: number,
  options?: Partial<Options>,
) {
  const image = await openImage(file)
  const crop = options?.crop ?? {
    x: 0,
    y: 0,
    width: image.naturalWidth,
    height: image.naturalHeight,
  }
  const w = options?.width ?? crop.width,
    h = options?.height ?? crop.height
  dimensions(w, h)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  try {
    const ctx = canvas.getContext('2d')!
    if (format === 'jpeg') {
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, w, h)
    }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, w, h)
    return await encode(canvas, format, quality)
  } finally {
    canvas.width = canvas.height = 0
    image.src = ''
  }
}
export async function inspectImage(file: File): Promise<Item> {
  const image = await openImage(file)
  const width = image.naturalWidth,
    height = image.naturalHeight
  image.src = ''
  return { file, width, height, pages: 0, preview: URL.createObjectURL(file) }
}
export async function processImage(
  id: ToolId,
  { file }: Item,
  o: Options,
): Promise<Result> {
  const base = file.name.replace(/\.[^.]+$/, '')
  if (id === 'base64') {
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(Error('Could not read the image.'))
      reader.readAsDataURL(file)
    })
    return {
      blob: new Blob(
        [o.format === 'raw' ? data.slice(data.indexOf(',') + 1) : data],
        { type: 'text/plain' },
      ),
      name: base + '-base64.txt',
    }
  }
  if (id === 'crop-image' && !o.crop)
    throw Error('Wait for the crop area to load.')
  const blob = await draw(
    file,
    o.format,
    o.quality,
    id === 'resize-image'
      ? { width: o.width, height: o.height }
      : id === 'crop-image'
        ? { crop: o.crop }
        : undefined,
  )
  return {
    blob,
    name:
      base +
      '-' +
      id.split('-')[0] +
      '.' +
      (o.format === 'jpeg' ? 'jpg' : o.format),
  }
}
