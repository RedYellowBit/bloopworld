import { lazy, Suspense, useState } from 'react'
import { Choice, Editor, Field, Result, valid } from '../../components/Controls'
const Timestamp = lazy(() => import('./Timestamp'))

// Keep original JSON tokens so integers beyond Number.MAX_SAFE_INTEGER survive.
function json(input: string, mode: string) {
  JSON.parse(input)
  const parts = input.match(/"(?:\\.|[^"\\])*"|[^\s"{}\[\],:]+|[{}\[\],:]/g)!
  let depth = 0
  const newline = () => '\n' + '  '.repeat(depth)
  let size = 0
  const nodes = parts.map((part, i) => {
    let prefix = '',
      suffix = ''
    const open = part === '[' || part === '{',
      close = part === ']' || part === '}'
    if (mode === 'Format') {
      if (close) {
        depth--
        if (!['[', '{'].includes(parts[i - 1])) prefix = newline()
      }
      if (open) {
        if (++depth > 128)
          throw Error('JSON nesting exceeds the formatting limit.')
        if (![']', '}'].includes(parts[i + 1])) suffix = newline()
      }
      if (part === ',') suffix = newline()
      if (part === ':') suffix = ' '
    }
    const kind = part.startsWith('"')
      ? parts[i + 1] === ':'
        ? 'key'
        : 'str'
      : /^[\d-]/.test(part)
        ? 'num'
        : /^[a-z]/.test(part)
          ? 'bool'
          : 'mark'
    size += prefix.length + suffix.length + part.length
    if (size > 2000000)
      throw Error('Formatted JSON would exceed 2 million characters.')
    return { text: prefix + part + suffix, kind }
  })
  return {
    value: mode === 'Validate' ? input : nodes.map((n) => n.text).join(''),
    nodes,
  }
}
function codec(input: string, decode: boolean, url: boolean) {
  if (url) return decode ? decodeURIComponent(input) : encodeURIComponent(input)
  if (decode) {
    const raw = atob(input.replace(/\s/g, ''))
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
      Uint8Array.from(raw, (c) => c.charCodeAt(0)),
    )
  }
  let raw = ''
  for (const b of new TextEncoder().encode(input)) raw += String.fromCharCode(b)
  return btoa(raw)
}
function Ids() {
  const [count, set] = useState(5),
    [out, show] = useState('')
  return (
    <div className="duo">
      <div className="fields">
        <Field label="UUIDs" min={1} max={1000} value={count} set={set} />
        <em>Version 4 · 1 to 1,000 per batch</em>
        <button
          className="primary"
          disabled={!valid(count, 1, 1000)}
          onClick={() =>
            show(
              Array.from({ length: count }, () => crypto.randomUUID()).join(
                '\n',
              ),
            )
          }
        >
          Generate UUIDs
        </button>
      </div>
      <Result value={out} name="uuids.txt" />
    </div>
  )
}
export default function Arcade({
  id,
  texts,
}: {
  id: string
  texts?: string[]
}) {
  const isJson = id === 'json'
  const [input, set] = useState(texts?.[0] ?? ''),
    [mode, change] = useState(isJson ? 'Format' : 'Encode')
  if (id === 'timestamp')
    return (
      <Suspense fallback="Reading time zones…">
        <Timestamp />
      </Suspense>
    )
  if (id === 'uuid') return <Ids />
  let result = '',
    error = '',
    tokens: ReturnType<typeof json>['nodes'] = []
  try {
    if (input && isJson) {
      const data = json(input, mode)
      result = data.value
      tokens = data.nodes
    } else if (input) result = codec(input, mode === 'Decode', id === 'url')
  } catch (e) {
    error = isJson
      ? 'Invalid or unsupported JSON · ' + (e as Error).message
      : 'Cannot ' +
        mode.toLowerCase() +
        ' this ' +
        (id === 'url' ? 'URL component.' : 'UTF-8 Base64 value.')
  }
  return (
    <div className="duo">
      <div className="fields">
        <Choice
          label="Operation"
          value={mode}
          set={change}
          options={
            isJson ? ['Format', 'Minify', 'Validate'] : ['Encode', 'Decode']
          }
        />
        <Editor
          label={isJson ? 'JSON input' : 'Input'}
          value={input}
          set={set}
        />
        {!isJson && (
          <button
            disabled={!result}
            onClick={() => {
              set(result)
              change(mode === 'Encode' ? 'Decode' : 'Encode')
            }}
          >
            Swap direction
          </button>
        )}
        {error ? (
          <p role="alert">{error}</p>
        ) : input && isJson ? (
          <p role="status">Valid JSON</p>
        ) : null}
      </div>
      <Result value={result} name={isJson ? 'data.json' : 'output.txt'}>
        {tokens.length && mode !== 'Validate'
          ? tokens.map((t, i) => (
              <span className={'tok-' + t.kind} key={i}>
                {t.text}
              </span>
            ))
          : undefined}
      </Result>
    </div>
  )
}
