import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Choice, Editor, download } from '../../components/Controls'

export default function QR() {
  const [text, set] = useState(''),
    [level, change] = useState('M'),
    [size, resize] = useState('512')
  const [files, show] = useState<{ url: string; svg: string; key: string }>()
  const [error, fail] = useState('')
  const key = JSON.stringify([text, level, size])
  useEffect(() => {
    let current = true
    fail('')
    if (!text) return
    const options = {
      width: +size,
      margin: 4,
      errorCorrectionLevel: level as QRCode.QRCodeErrorCorrectionLevel,
    }
    const timer = setTimeout(async () => {
      try {
        const [url, svg] = await Promise.all([
          QRCode.toDataURL(text, options),
          QRCode.toString(text, { ...options, type: 'svg' }),
        ])
        if (current) show({ url, svg, key })
      } catch {
        if (current)
          fail('Too much data. Shorten the content or lower error correction.')
      }
    }, 100)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [key, text, level, size])
  return (
    <div className="duo">
      <div className="fields">
        <Editor label="Text or URL" value={text} set={set} limit={3000} />
        <div className="pair">
          <Choice
            label="Size (px)"
            options={['512', '1024', '2048']}
            value={size}
            set={resize}
          />
          <Choice
            label="Error correction"
            options={['L', 'M', 'Q', 'H']}
            value={level}
            set={change}
          />
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
      <div className="fields">
        {files?.key === key ? (
          <>
            <img className="qr" src={files.url} alt="Generated QR code" />
            <div className="row">
              <a className="primary" download="bloop.png" href={files.url}>
                Download PNG
              </a>
              <button
                onClick={() =>
                  download(
                    new Blob([files.svg], { type: 'image/svg+xml' }),
                    'bloop.svg',
                  )
                }
              >
                Download SVG
              </button>
            </div>
          </>
        ) : (
          <div className="visual">
            {text ? error || 'Encoding…' : 'Enter content to create a QR code'}
          </div>
        )}
      </div>
    </div>
  )
}
