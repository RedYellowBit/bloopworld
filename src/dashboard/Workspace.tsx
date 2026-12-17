import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowLeft,
  Download,
  Trash2,
  RotateCcw,
} from 'lucide-react'
import { closeTool, stops } from '../navigation'
import { Upload } from '../components/Upload'
import { checkBatch, inspect, processFiles } from '../tools/process'
import {
  limits,
  size,
  type Item,
  type Tool,
  type Options,
  type Result,
} from '../tools/registry'
import { Settings } from './Settings'

function Output({
  result,
  original,
  compress,
}: {
  result: Result
  original: number
  compress: boolean
}) {
  const [url, setUrl] = useState('')
  const [text, setText] = useState('')
  useEffect(() => {
    const u = URL.createObjectURL(result.blob)
    setUrl(u)
    if (result.blob.type === 'text/plain')
      void result.blob.slice(0, 65536).text().then(setText)
    return () => URL.revokeObjectURL(u)
  }, [result])
  const bytes = result.blob.size
  return (
    <div className="result" role="status">
      <h2>Ready to download</h2>
      {result.blob.type.startsWith('image/') && url && (
        <img src={url} alt="Processed image" />
      )}
      {text && (
        <>
          <textarea readOnly aria-label="Base64 data URL" value={text} />
          {bytes > 65536 && (
            <em>Preview truncated. Download for the complete data URL.</em>
          )}
        </>
      )}
      <p>
        Original {size(original)} → Output {size(bytes)}
      </p>
      {compress && (
        <p>
          {((Math.abs(original - bytes) * 100) / original).toFixed(2)}%{' '}
          {bytes > original
            ? 'larger'
            : bytes === original
              ? 'change'
              : 'smaller'}
        </p>
      )}
      {url && (
        <a className="primary" download={result.name} href={url}>
          <Download />
          Download {result.name.split('.').pop()?.toUpperCase()}
        </a>
      )}
    </div>
  )
}

const defaults: Options = {
  ranges: '',
  angle: 90,
  quality: 76,
  format: 'png',
  width: 0,
  height: 0,
  locked: true,
  scale: 1,
}
export default function Workspace({
  tool,
  initial,
  consume,
}: {
  tool: Tool
  initial?: File[]
  consume: () => void
}) {
  const [items, setItems] = useState<Item[]>([])
  const [o, setOptions] = useState(defaults)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [result, setResult] = useState<Result>()
  const job = useRef<AbortController | null>(null)
  const urls = useRef(new Set<string>())
  function release(url: string) {
    URL.revokeObjectURL(url)
    urls.current.delete(url)
  }
  function clear() {
    job.current?.abort()
    job.current = null
    urls.current.forEach(release)
  }
  useEffect(() => {
    if (initial?.length) {
      void run(initial)
      consume()
    }
    return clear
  }, [])
  function reset() {
    clear()
    setItems([])
    setError('')
    setStatus('')
    setResult(undefined)
    setOptions(defaults)
  }
  function update(patch: Partial<Options>) {
    setOptions((old) => ({ ...old, ...patch }))
    setResult(undefined)
    setError('')
  }
  function change(next: Item[]) {
    setItems(next)
    setResult(undefined)
    setError('')
  }
  async function run(files?: File[]) {
    if (job.current) return
    const controller = new AbortController()
    job.current = controller
    const signal = controller.signal
    setError('')
    setResult(undefined)
    const pending: Item[] = []
    try {
      if (files) {
        const previous = tool.many ? items : []
        checkBatch(tool, [...previous.map((i) => i.file), ...files])
        for (const [i, file] of files.entries()) {
          setStatus('Checking file ' + (i + 1) + ' of ' + files.length)
          const item = await inspect(tool, file, signal)
          pending.push(item)
          urls.current.add(item.preview)
          signal.throwIfAborted()
        }
        const next = [...previous, ...pending]
        if (next.reduce((s, i) => s + i.pages, 0) > limits.pages)
          throw Error('Choose up to 300 PDF pages in total.')
        if (!tool.many) items.forEach((i) => release(i.preview))
        const { file, width, height } = next[0]
        const format =
          tool.id === 'compress-image'
            ? file.type === 'image/jpeg'
              ? 'jpeg'
              : 'webp'
            : tool.id === 'convert-image' && file.type === 'image/png'
              ? 'jpeg'
              : 'png'
        setOptions({ ...defaults, width, height, format })
        setItems(next)
      } else {
        setStatus('Processing…')
        const output = await processFiles(tool, items, o, signal, (s) => {
          if (!signal.aborted) setStatus(s)
        })
        if (!signal.aborted) setResult(output)
      }
    } catch (e) {
      pending.forEach((i) => release(i.preview))
      if (!signal.aborted) {
        const message = e instanceof Error ? e.message : ''
        setError(
          /password|encrypt/i.test(message)
            ? 'Password-protected PDFs are unsupported. Choose an unlocked PDF.'
            : /^(Choose|Use |Enter |Select |Empty|Unsupported|Files |Decoded |Output |Split |Raster |Wait |This browser|The PDF)/.test(
                  message,
                )
              ? message
              : 'Cannot read or process this file. Check for damage, unsupported content or excessive dimensions.',
        )
      }
    } finally {
      if (!signal.aborted) {
        setStatus('')
        job.current = null
      }
    }
  }
  const needsMore = tool.id === 'merge-pdf' && items.length < 2
  return (
    <div className="desk">
      <section className={'work c' + tool.category}>
        <div className="crumb">
          <button onClick={closeTool}>
            <ArrowLeft />
            {location.hash.endsWith('?from=island')
              ? stops[tool.category].name
              : 'Back to tools'}
          </button>
          <button onClick={reset}>
            <RotateCcw />
            {status ? 'Cancel & reset' : 'Reset'}
          </button>
        </div>
        <h1>
          <span className="stamp">
            <tool.icon />
          </span>
          {tool.title}
        </h1>
        <p>{tool.hint} · Files stay on your device</p>
        <div className="bench">
          <div>
            <Upload tool={tool} disabled={!!status} onFiles={run} />
            <ol>
              {items.map(({ file, preview, pages, width, height }, i) => (
                <li key={preview}>
                  <img
                    src={preview}
                    alt={pages ? 'First page' : 'Input preview'}
                  />
                  <div>
                    <strong>{file.name}</strong>
                    <em>
                      {size(file.size)} ·{' '}
                      {pages
                        ? pages + ' pages'
                        : width + ' × ' + height + ' px'}
                    </em>
                  </div>
                  {tool.many &&
                    [-1, 1].map((d) => (
                      <button
                        key={d}
                        aria-label={
                          (d < 0 ? 'Move up ' : 'Move down ') + file.name
                        }
                        disabled={!!status || !items[i + d]}
                        onClick={() => {
                          const copy = [...items]
                          copy.splice(i, 1)
                          copy.splice(i + d, 0, items[i])
                          change(copy)
                        }}
                      >
                        {d < 0 ? <ArrowUp /> : <ArrowDown />}
                      </button>
                    ))}
                  <button
                    aria-label={'Remove ' + file.name}
                    disabled={!!status}
                    onClick={() => {
                      release(preview)
                      change(items.filter((_, k) => k !== i))
                    }}
                  >
                    <Trash2 />
                  </button>
                </li>
              ))}
            </ol>
            {items.length === 1 &&
              tool.input === 'image' &&
              tool.id !== 'crop-image' && (
                <img
                  className="largePreview"
                  src={items[0].preview}
                  alt="Original image"
                />
              )}
          </div>
          <div>
            {items.length > 0 && (
              <fieldset disabled={!!status} aria-busy={!!status}>
                <Settings
                  key={items[0].preview}
                  id={tool.id}
                  item={items[0]}
                  o={o}
                  update={update}
                />
                {needsMore && <p>Add at least two PDFs to merge.</p>}
                <button
                  className="primary"
                  disabled={needsMore || !!status}
                  onClick={() => run()}
                >
                  {tool.title}
                </button>
              </fieldset>
            )}
            {status && <p role="status">{status}</p>}
            {error && (
              <p role="alert" className="warning">
                {error}
              </p>
            )}
            {result && (
              <Output
                result={result}
                original={items.reduce((s, i) => s + i.file.size, 0)}
                compress={tool.id.startsWith('compress')}
              />
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
