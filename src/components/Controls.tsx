import { useState, type ReactNode } from 'react'
import { Copy, Download } from 'lucide-react'

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
export function Actions({
  value,
  name = 'bloop.txt',
  secret = false,
}: {
  value: string
  name?: string
  secret?: boolean
}) {
  const [status, set] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      set('Copied!')
    } catch {
      set('Select and copy the result manually.')
    }
    setTimeout(() => set(''), 2000)
  }
  return (
    <div className="row actionsOut">
      <button disabled={!value} onClick={copy}>
        <Copy />
        Copy
      </button>
      {!secret && (
        <button
          disabled={!value}
          onClick={() =>
            download(
              new Blob([value], { type: 'text/plain;charset=utf-8' }),
              name,
            )
          }
        >
          <Download />
          Download
        </button>
      )}
      <span role="status">{status}</span>
    </div>
  )
}
export function Result({
  value,
  children,
  name,
  secret,
}: {
  value: string
  children?: ReactNode
  name?: string
  secret?: boolean
}) {
  return (
    <section className="paper">
      <pre tabIndex={0} className="output">
        {children ?? (value || 'Your result will appear here.')}
      </pre>
      <Actions value={value} name={name} secret={secret} />
    </section>
  )
}
export function Field({
  label,
  value,
  set,
  min,
  max,
  step = 1,
  slider = false,
}: {
  label: string
  value: number
  set: (n: number) => void
  min: number
  max: number
  step?: number
  slider?: boolean
}) {
  return (
    <label>
      {label}
      {slider ? ' · ' + value : ''}
      <input
        aria-label={label}
        type={slider ? 'range' : 'number'}
        min={min}
        max={max}
        step={step}
        value={Number.isFinite(value) ? value : ''}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  )
}
export function Choice({
  label,
  options,
  value,
  set,
}: {
  label: string
  options: readonly string[]
  value: string
  set: (s: string) => void
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {options.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
    </label>
  )
}
export function Editor({
  label,
  value,
  set,
  limit = 100000,
}: {
  label: string
  value: string
  set: (s: string) => void
  limit?: number
}) {
  return (
    <label>
      {label}
      <textarea
        spellCheck={false}
        maxLength={limit}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}
export function valid(n: number, min: number, max: number) {
  return Number.isSafeInteger(n) && n >= min && n <= max
}
