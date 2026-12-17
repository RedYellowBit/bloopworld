import { useEffect, useRef, useState } from 'react'
import { X, CloudUpload, FileText, ArrowRight } from 'lucide-react'
import {
  registry,
  size,
  limits,
  type Item,
  type Entry,
} from '../tools/registry'
import { inspect } from '../tools/process'
import { note } from '../navigation'

export type Delivery = { id: string; files: File[]; texts: string[] }
type Checked = { file: File; kind: string; item?: Item; text?: string }
const extensions: Record<string, string> = {
  pdf: 'pdf',
  jpg: 'jpeg',
  jpeg: 'jpeg',
  png: 'png',
  webp: 'webp',
  txt: 'text',
  json: 'json',
  md: 'text',
  csv: 'text',
}
const mimes: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp',
  'text/plain': 'text',
  'application/json': 'json',
  'text/markdown': 'text',
  'text/csv': 'text',
}
async function check(file: File, signal: AbortSignal): Promise<Checked> {
  const ext = extensions[file.name.split('.').pop()?.toLowerCase() ?? '']
  const type = mimes[file.type.toLowerCase()]
  const kind = type === 'text' && ext === 'json' ? 'json' : type || ext
  if (!kind || !file.size) throw Error('Empty or unsupported file.')
  if (kind === 'text' || kind === 'json') {
    if (file.size > 400000)
      throw Error('Text files can contain up to 100,000 characters.')
    const text = new TextDecoder('utf-8', { fatal: true }).decode(
      await file.arrayBuffer(),
    )
    if (text.includes('\0') || text.length > 100000 || text.startsWith('%PDF-'))
      throw Error('Choose UTF-8 text up to 100,000 characters.')
    return { kind, file, text }
  }
  const target = registry.find(
    (t) => t.id === (kind === 'pdf' ? 'rotate-pdf' : 'resize-image'),
  )!
  if (target.input === 'live') throw Error('Unsupported file')
  const item = await inspect(target, file, signal)
  if (signal.aborted) {
    URL.revokeObjectURL(item.preview)
    signal.throwIfAborted()
  }
  return { file, kind: item.pages ? 'pdf' : item.file.type.split('/')[1], item }
}
function suggest(rows: Checked[]) {
  if (!rows.length) return []
  const n = rows.length
  const ids: string[] = []
  if (rows.every((r) => r.kind === 'pdf')) {
    if (rows.reduce((s, r) => s + r.item!.pages, 0) > limits.pages) return []
    if (n === 1)
      ids.push('split-pdf', 'rotate-pdf', 'compress-pdf', 'pdf-images')
    ids.push('merge-pdf')
  } else if (rows.every((r) => ['jpeg', 'png', 'webp'].includes(r.kind))) {
    if (n === 1)
      ids.push(
        'resize-image',
        'compress-image',
        'crop-image',
        'convert-image',
        'base64',
      )
    if (!rows.some((r) => r.kind === 'webp')) ids.push('images-pdf')
  } else if (rows.every((r) => r.text !== undefined)) {
    if (n === 1) {
      if (rows[0].kind === 'json' || /^\s*[[{]/.test(rows[0].text!))
        ids.push('json')
      ids.push('counter', 'case', 'dedupe', 'base64-text', 'url')
    }
    if (n === 2 && rows.every((r) => r.text!.length <= 30000))
      ids.push('compare')
  }
  return ids.map((id) => registry.find((t) => t.id === id)!)
}

export default function MagicDrop({
  files,
  cancel,
  choose,
}: {
  files: File[]
  cancel: () => void
  choose: (batch: Delivery) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [batch, replace] = useState(files)
  const [rows, setRows] = useState<Checked[]>([])
  const [status, setStatus] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    const good: Checked[] = [],
      errors: string[] = []
    setRows([])
    setErrors([])
    setStatus('')
    async function validate() {
      if (
        batch.length > limits.count ||
        batch.reduce((s, f) => s + f.size, 0) > limits.bytes
      ) {
        setErrors(['Choose up to 30 files and 50 MB total.'])
        return
      }
      for (const [i, file] of batch.entries()) {
        setStatus('Checking ' + (i + 1) + ' of ' + batch.length + '…')
        try {
          const row = await check(file, controller.signal)
          if (controller.signal.aborted) {
            if (row.item) URL.revokeObjectURL(row.item.preview)
            return
          }
          good.push(row)
        } catch (e) {
          if (controller.signal.aborted) return
          errors.push(
            file.name +
              ' · ' +
              (e instanceof Error &&
              /^(Choose|Empty|Text files|Use dimensions)/.test(e.message)
                ? e.message
                : 'Unreadable, locked or unsupported file.'),
          )
        }
      }
      if (!controller.signal.aborted) {
        setStatus('')
        setRows(good)
        setErrors(errors)
      }
    }
    void validate()
    return () => {
      controller.abort()
      good.forEach((r) => {
        if (r.item) URL.revokeObjectURL(r.item.preview)
      })
    }
  }, [batch])
  const options = suggest(rows)
  function launch(t: Entry) {
    note(820)
    choose({
      id: t.id,
      files: rows.map((r) => r.file),
      texts: rows.map((r) => r.text ?? ''),
    })
  }
  return (
    <dialog
      className="magic"
      ref={dialog}
      onCancel={cancel}
      aria-labelledby="drop-title"
      onDrop={(e) => {
        e.preventDefault()
        e.stopPropagation()
        if (e.dataTransfer.files.length) replace([...e.dataTransfer.files])
      }}
    >
      <div className="heading">
        <h2 id="drop-title">Magic Drop</h2>
        <button aria-label="Close Magic Drop" onClick={cancel}>
          <X />
        </button>
      </div>
      <input
        hidden
        multiple
        type="file"
        ref={input}
        onChange={(e) => {
          if (e.target.files?.length) replace([...e.target.files])
          e.target.value = ''
        }}
      />
      <button className="landing" onClick={() => input.current?.click()}>
        <CloudUpload />
        {batch.length
          ? 'Choose different files'
          : 'Choose files or drop them here'}
      </button>
      <p>PDF · JPG · PNG · WebP · TXT · CSV · MD · JSON</p>
      <small>Checked locally · 50 MB total</small>
      {status && <p role="status">{status}</p>}
      {errors.length > 0 && (
        <div role="alert">
          {errors.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
        </div>
      )}
      {rows.map((r, i) => (
        <div className="dropRow" key={i}>
          {r.item ? <img src={r.item.preview} alt="" /> : <FileText />}
          <span>
            {r.file.name}
            <small>
              {r.kind.toUpperCase()} · {size(r.file.size)}
              {r.item
                ? r.item.pages
                  ? ' · ' +
                    r.item.pages +
                    (r.item.pages === 1 ? ' page' : ' pages')
                  : ' · ' + r.item.width + ' × ' + r.item.height + ' px'
                : ' · ' + r.text?.length + ' characters'}
            </small>
          </span>
          <button
            aria-label={'Remove ' + r.file.name}
            onClick={() => replace(batch.filter((f) => f !== r.file))}
          >
            <X />
          </button>
        </div>
      ))}
      {rows.length > 0 &&
        (options.length ? (
          <>
            <h3>Open with</h3>
            <div className="suggestions">
              {options.map((t) => (
                <button
                  className={'c' + t.category}
                  key={t.id}
                  onClick={() => launch(t)}
                >
                  <t.icon />
                  {t.title}
                  <ArrowRight />
                </button>
              ))}
            </div>
          </>
        ) : (
          <p role="alert">
            No tool takes this combination. Remove files to use one image, up to
            300 PDF pages, a JPG/PNG set or two short texts.
          </p>
        ))}
    </dialog>
  )
}
