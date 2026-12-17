import { lazy, Suspense, useState } from 'react'
import type { Item, Options, ToolId } from '../tools/registry'
const Cropper = lazy(() => import('react-easy-crop'))

export function Settings({
  id,
  item,
  o,
  update,
}: {
  id: ToolId
  item: Item
  o: Options
  update: (patch: Partial<Options>) => void
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [aspect, setAspect] = useState(1)
  function resize(value: number, width: boolean) {
    const ratio = item.width / item.height
    update(
      width
        ? {
            width: value,
            ...(o.locked && { height: Math.round(value / ratio) }),
          }
        : {
            height: value,
            ...(o.locked && { width: Math.round(value * ratio) }),
          },
    )
  }
  const formats =
    id === 'pdf-images'
      ? ['png', 'jpeg']
      : id === 'compress-image'
        ? ['jpeg', 'webp']
        : ['png', 'jpeg', 'webp']
  return (
    <div className="options">
      {['split-pdf', 'rotate-pdf', 'pdf-images'].includes(id) && (
        <label>
          Page ranges
          <input
            value={o.ranges}
            onChange={(e) => update({ ranges: e.target.value })}
            placeholder={id === 'split-pdf' ? '1-2, 3' : 'All pages'}
          />
          <em>
            {id === 'split-pdf'
              ? 'One PDF per comma-separated range. Multiple files download as a ZIP.'
              : 'For example 1, 3-5. Leave blank for all pages.'}
          </em>
        </label>
      )}
      {id === 'rotate-pdf' && (
        <label>
          Clockwise rotation
          <select
            value={o.angle}
            onChange={(e) => update({ angle: +e.target.value })}
          >
            {[90, 180, 270].map((a) => (
              <option value={a} key={a}>
                {a}°
              </option>
            ))}
          </select>
        </label>
      )}
      {id === 'compress-pdf' && (
        <p className="warning">
          Lossy compression replaces each page with a JPEG. Selectable text,
          links, forms and vector detail are lost. Small PDFs can grow.
        </p>
      )}
      {['pdf-images', 'compress-pdf'].includes(id) && (
        <label>
          Resolution
          <select
            value={o.scale}
            onChange={(e) => update({ scale: +e.target.value })}
          >
            {[1, 1.5, 2, 3].map((s) => (
              <option key={s} value={s}>
                {s * 72} dpi
              </option>
            ))}
          </select>
          <em>
            Up to 100 pages · 24 MP per page
            {id === 'pdf-images' ? ' · Multiple images download as a ZIP.' : ''}
          </em>
        </label>
      )}
      {id === 'resize-image' && (
        <>
          <div className="pair">
            {(['width', 'height'] as const).map((k) => (
              <label key={k}>
                {k === 'width' ? 'Width' : 'Height'} (px)
                <input
                  type="number"
                  min="1"
                  max="12000"
                  value={o[k] || ''}
                  onChange={(e) => resize(+e.target.value, k === 'width')}
                />
              </label>
            ))}
          </div>
          <label>
            <input
              type="checkbox"
              checked={o.locked}
              onChange={(e) =>
                update({
                  locked: e.target.checked,
                  ...(e.target.checked && {
                    height: Math.round((o.width * item.height) / item.width),
                  }),
                })
              }
            />{' '}
            Lock aspect ratio
          </label>
        </>
      )}
      {id === 'crop-image' && (
        <>
          <label>
            Frame
            <select
              value={aspect}
              onChange={(e) => {
                update({ crop: undefined })
                setAspect(+e.target.value)
              }}
            >
              {[
                [1, 'Square'],
                [4 / 3, '4:3'],
                [16 / 9, '16:9'],
                [3 / 4, '3:4'],
                [item.width / item.height, 'Original'],
              ].map(([v, t]) => (
                <option key={t} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <div className="cropbox">
            <Suspense fallback="Loading frame…">
              <Cropper
                image={item.preview}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, pixels) => update({ crop: pixels })}
              />
            </Suspense>
          </div>
          <label>
            Zoom · {zoom.toFixed(1)}×
            <input
              type="range"
              min="1"
              max="3"
              step=".01"
              value={zoom}
              onChange={(e) => setZoom(+e.target.value)}
            />
          </label>
          <em>
            Drag to reposition · {o.crop?.width} × {o.crop?.height} px
          </em>
        </>
      )}
      {[
        'pdf-images',
        'compress-image',
        'convert-image',
        'resize-image',
        'crop-image',
      ].includes(id) && (
        <label>
          Output format
          <select
            value={o.format}
            onChange={(e) => update({ format: e.target.value })}
          >
            {formats.map((f) => (
              <option key={f} value={f}>
                {f === 'jpeg' ? 'JPG' : f.toUpperCase()}
              </option>
            ))}
          </select>
          {o.format === 'jpeg' && <em>Transparent areas become white.</em>}
        </label>
      )}
      {(id === 'compress-pdf' ||
        (o.format !== 'png' &&
          [
            'compress-image',
            'convert-image',
            'resize-image',
            'crop-image',
            'pdf-images',
          ].includes(id))) && (
        <label>
          Quality · {o.quality}%
          <input
            type="range"
            min="10"
            max="100"
            value={o.quality}
            onChange={(e) => update({ quality: +e.target.value })}
          />
        </label>
      )}
      {id === 'base64' && (
        <label>
          Text format
          <select
            value={o.format === 'raw' ? 'raw' : 'url'}
            onChange={(e) => update({ format: e.target.value })}
          >
            <option value="url">Data URL with MIME prefix</option>
            <option value="raw">Raw Base64</option>
          </select>
        </label>
      )}
    </div>
  )
}
