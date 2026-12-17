import { useState } from 'react'
import { Lock, LockOpen, Shuffle } from 'lucide-react'
import { Choice, Field, Result } from '../../components/Controls'
import { parse, rgb, hsl, fromHSL, ratio } from './color'

function Color({
  label,
  value,
  set,
}: {
  label: string
  value: string
  set: (v: string) => void
}) {
  const [draft, edit] = useState(value)
  return (
    <label>
      {label}
      <span className="colorLine">
        <input
          type="color"
          aria-label={label + ' picker'}
          value={value}
          onChange={(e) => {
            edit(e.target.value)
            set(e.target.value)
          }}
        />
        <input
          aria-label={label}
          value={draft}
          aria-invalid={!parse(draft)}
          onChange={(e) => {
            const v = e.target.value
            edit(v)
            const code = parse(v)
            if (code) set(code)
          }}
        />
      </span>
      {!parse(draft) && (
        <em role="alert">Invalid color · Showing last valid value</em>
      )}
    </label>
  )
}
function Palette() {
  const [list, change] = useState([
    '#173c65',
    '#00afae',
    '#b2ebaa',
    '#ffd24d',
    '#f96762',
  ])
  const [locks, lock] = useState(list.map(() => false))
  function shuffle() {
    const hue = Math.random() * 360
    change(
      list.map((v, i) =>
        locks[i]
          ? v
          : fromHSL(
              (hue + i * 39) % 360,
              0.7 + Math.random() * 0.24,
              0.37 + 0.095 * i,
            ),
      ),
    )
  }
  return (
    <>
      <div className="swatches">
        {list.map((v, i) => (
          <div
            key={i}
            style={{
              background: v,
              color: ratio(v, '#ffffff') > 4.5 ? 'white' : '#111',
            }}
          >
            <button
              aria-label={'Lock color ' + (i + 1)}
              aria-pressed={locks[i]}
              onClick={() => lock(locks.map((b, j) => (j === i ? !b : b)))}
            >
              {locks[i] ? <Lock /> : <LockOpen />}
            </button>
            <input
              aria-label={'Color ' + (i + 1)}
              type="color"
              value={v}
              onChange={(e) =>
                change(list.map((a, j) => (i === j ? e.target.value : a)))
              }
            />
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <button
        disabled={locks.every(Boolean)}
        className="primary"
        onClick={shuffle}
      >
        <Shuffle />
        Shuffle unlocked colors
      </button>
      <Result
        name="palette.css"
        value={
          ':root {\n' +
          list
            .map((v, i) => '  --color-' + (i + 1) + ': ' + v + ';')
            .join('\n') +
          '\n}'
        }
      />
    </>
  )
}
export default function Workshop({ id }: { id: string }) {
  const [a, setA] = useState(
    id === 'contrast' || id === 'shadow' ? '#263149' : '#3863ee',
  )
  const [b, setB] = useState(id === 'contrast' ? '#fff9e6' : '#ff779f')
  const [degree, angle] = useState(125),
    [kind, type] = useState('Linear')
  const [x, left] = useState(7),
    [y, top] = useState(10),
    [blur, soft] = useState(16),
    [spread, grow] = useState(1),
    [alpha, fade] = useState(40),
    [inside, inset] = useState(false)
  if (id === 'palette') return <Palette />
  const gradient = id === 'gradient',
    shadow = id === 'shadow',
    contrast = id === 'contrast'
  const fill =
    (kind === 'Linear'
      ? 'linear-gradient(' + degree + 'deg, '
      : 'radial-gradient(circle, ') +
    a +
    ', ' +
    b +
    ')'
  const shade =
    (inside ? 'inset ' : '') +
    [x, y, blur, spread].map((v) => v + 'px').join(' ') +
    ' rgba(' +
    rgb(a).join(', ') +
    ', ' +
    alpha / 100 +
    ')'
  const r = ratio(a, b)
  const tests = [
    ['AA normal', 4.5],
    ['AAA normal', 7],
    ['AA large', 3],
    ['AAA large', 4.5],
  ] as const
  const summary = tests.map(
    ([label, min]) => label + ' · ' + (r >= min ? 'Pass' : 'Fail'),
  )
  const value = gradient
    ? 'background: ' + fill + ';'
    : shadow
      ? 'box-shadow: ' + shade + ';'
      : contrast
        ? a + ' on ' + b + ' · ' + r.toFixed(2) + ':1\n' + summary.join('\n')
        : [a.toUpperCase(), 'rgb(' + rgb(a).join(', ') + ')', hsl(a)].join('\n')
  return (
    <div className="duo">
      <div className="fields">
        <Color
          label={
            contrast
              ? 'Foreground'
              : gradient
                ? 'Start'
                : shadow
                  ? 'Shadow color'
                  : 'HEX, RGB or HSL'
          }
          value={a}
          set={setA}
        />
        {(gradient || contrast) && (
          <Color label={gradient ? 'End' : 'Background'} value={b} set={setB} />
        )}
        {id === 'color' && (
          <em>Try #29fed6, rgb(42, 21, 115) or hsl(20, 80%, 60%).</em>
        )}
        {gradient && (
          <>
            <Choice
              label="Gradient type"
              value={kind}
              set={type}
              options={['Linear', 'Radial']}
            />
            {kind === 'Linear' && (
              <Field
                slider
                label="Angle (°)"
                min={0}
                max={360}
                value={degree}
                set={angle}
              />
            )}
          </>
        )}
        {shadow && (
          <>
            <div className="pair">
              {(
                [
                  ['Horizontal', x, left, -60, 60],
                  ['Vertical', y, top, -60, 60],
                  ['Blur', blur, soft, 0, 100],
                  ['Spread', spread, grow, -30, 40],
                  ['Opacity (%)', alpha, fade, 0, 100],
                ] as const
              ).map(([label, value, set, min, max]) => (
                <Field
                  key={label}
                  slider
                  {...{ label, value, set, min, max }}
                />
              ))}
            </div>
            <label>
              <input
                type="checkbox"
                checked={inside}
                onChange={() => inset(!inside)}
              />{' '}
              Inset
            </label>
          </>
        )}
        {contrast && (
          <em>
            WCAG 2.2 · Large text starts at 18 pt regular or 14 pt bold. Pass
            and fail use the unrounded ratio.
          </em>
        )}
      </div>
      <div className="fields">
        <div
          className="visual"
          style={{
            background: gradient ? fill : shadow ? '#daeafa' : contrast ? b : a,
            color: a,
          }}
        >
          {shadow && (
            <div className="sample" style={{ boxShadow: shade }}>
              Bloop!
            </div>
          )}
          {contrast && (
            <div>
              <strong>Aa · {r.toFixed(2)}:1</strong>
              <p>Pack a picnic for the island.</p>
            </div>
          )}
        </div>
        <Result
          value={value}
          name={gradient || shadow ? 'style.css' : 'colors.txt'}
        />
      </div>
    </div>
  )
}
