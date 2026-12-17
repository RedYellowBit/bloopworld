import { useEffect, useRef, useState } from 'react'
import { Actions, Editor } from '../../components/Controls'
import { draw } from './random'
import { note } from '../../navigation'

const colors = [
  '#ff957e',
  '#ffdc59',
  '#72e2cf',
  '#bfaaff',
  '#ffaad7',
  '#a3e57f',
]
export default function Draw({ wheel }: { wheel: boolean }) {
  const [text, set] = useState(
    wheel ? 'Treasure\nWild card\nJackpot\nBonus turn\nSurprise\nMystery' : '',
  )
  const [rotation, rotate] = useState(0),
    [winner, select] = useState(''),
    [running, run] = useState(false),
    [tick, step] = useState(0)
  const timer = useRef(0),
    ticker = useRef(0)
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      clearInterval(ticker.current)
    },
    [],
  )
  const entries = text
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean)
  const n = entries.length,
    max = wheel ? 24 : 1000,
    arc = 360 / n,
    valid = n >= 2 && n <= max
  const fill =
    valid && wheel
      ? 'conic-gradient(' +
        entries
          .map(
            (_, i) =>
              colors[i % colors.length] +
              ' ' +
              i * arc +
              'deg ' +
              (i + 1) * arc +
              'deg',
          )
          .join(', ') +
        ')'
      : '#ffe8bc'
  function start() {
    if (!valid || running) return
    const index = draw(n)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    run(true)
    select('')
    note(440)
    if (wheel)
      rotate(360 * (Math.ceil(rotation / 360) + 6) - (index + 0.5) * arc)
    else if (!reduced)
      ticker.current = window.setInterval(() => step((t) => (t + 1) % n), 85)
    timer.current = window.setTimeout(
      () => {
        clearInterval(ticker.current)
        run(false)
        select(entries[index])
        note(880)
      },
      reduced ? 0 : wheel ? 3250 : 1650,
    )
  }
  return (
    <div className="duo game">
      <div className="fields">
        <fieldset disabled={running}>
          <Editor
            label={wheel ? 'Prizes, one per line' : 'Names, one per line'}
            value={text}
            set={(v) => {
              set(v)
              select('')
              rotate(0)
            }}
            limit={30000}
          />
        </fieldset>
        <em>
          {n} entries · Add 2 to {max}. Each line gets one chance.
        </em>
        <button
          disabled={!valid || running}
          className="primary"
          onClick={start}
        >
          {running ? 'Drawing…' : wheel ? 'Spin the wheel' : 'Pick a name'}
        </button>
      </div>
      <div className="stage">
        {wheel ? (
          <div className="spinner">
            <div
              className={'disc' + (running ? ' moving' : '')}
              style={{
                background: fill,
                transform: 'rotate(' + rotation + 'deg)',
              }}
            >
              {valid &&
                entries.map((v, i) => (
                  <span
                    key={i}
                    style={{
                      transform: 'rotate(' + ((i + 0.5) * arc - 90) + 'deg)',
                    }}
                  >
                    {n > 12 ? i + 1 : v}
                  </span>
                ))}
            </div>
            <b>★</b>
          </div>
        ) : (
          <div
            className={'ticket' + (running ? ' rolling' : '')}
            aria-hidden="true"
          >
            <small>★ BLOOP RAFFLE ★</small>
            <strong>{running ? entries[tick % n] : winner || '?'}</strong>
          </div>
        )}
        <output aria-live="polite">
          {winner ||
            (!valid
              ? 'Add your entries'
              : running
                ? 'Good luck!'
                : 'Ready to draw')}
        </output>
        {winner && <Actions value={winner} name="winner.txt" />}
      </div>
    </div>
  )
}
