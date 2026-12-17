import { lazy, Suspense, useState } from 'react'
import { Field, Result, valid } from '../../components/Controls'
import { draw, password } from './random'
import Draw from './Draw'
const QR = lazy(() => import('./QR'))
const sets = {
  Lowercase: 'abcdefghijklmnopqrstuvwxyz',
  Uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  Digits: '0123456789',
  Symbols: '!@#$%^&*_-+=?~:;.',
}
function Password() {
  const [length, set] = useState(20),
    [selected, change] = useState(Object.keys(sets)),
    [out, show] = useState('')
  return (
    <div className="duo">
      <div className="fields">
        <Field
          label="Length"
          min={8}
          max={256}
          value={length}
          set={(v) => {
            set(v)
            show('')
          }}
        />
        <em>8–256 characters · Generated with Web Crypto</em>
        <div className="pair">
          {Object.keys(sets).map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={selected.includes(k)}
                onChange={(e) => {
                  show('')
                  change(
                    e.target.checked
                      ? [...selected, k]
                      : selected.filter((x) => x !== k),
                  )
                }}
              />{' '}
              {k}
            </label>
          ))}
        </div>
        <button
          className="primary"
          disabled={!valid(length, 8, 256) || !selected.length}
          onClick={() =>
            show(
              password(
                selected.map((k) => sets[k as keyof typeof sets]),
                length,
              ),
            )
          }
        >
          Generate password
        </button>
      </div>
      <Result value={out} secret />
    </div>
  )
}
function Numbers() {
  const [low, min] = useState(1),
    [high, max] = useState(100),
    [count, set] = useState(1),
    [out, show] = useState('')
  const ready =
    [low, high].every((n) => valid(n, -1e9, 1e9)) &&
    low <= high &&
    valid(count, 1, 1000)
  return (
    <div className="duo">
      <div className="fields">
        <div className="pair">
          <Field label="Minimum" value={low} set={min} min={-1e9} max={1e9} />
          <Field label="Maximum" value={high} set={max} min={-1e9} max={1e9} />
        </div>
        <Field label="Count" value={count} set={set} min={1} max={1000} />
        <em>
          Inclusive integers from −1 billion to 1 billion · 1–1,000 draws with
          replacement
        </em>
        {!ready && <p role="alert">Check the bounds and count.</p>}
        <button
          disabled={!ready}
          className="primary"
          onClick={() =>
            show(
              Array.from(
                { length: count },
                () => low + draw(high - low + 1),
              ).join('\n'),
            )
          }
        >
          Draw numbers
        </button>
      </div>
      <Result value={out} name="numbers.txt" />
    </div>
  )
}
export default function Factory({ id }: { id: string }) {
  if (id === 'qr')
    return (
      <Suspense fallback="Opening QR encoder…">
        <QR />
      </Suspense>
    )
  if (id === 'password') return <Password />
  if (id === 'random') return <Numbers />
  return <Draw wheel={id === 'wheel'} />
}
