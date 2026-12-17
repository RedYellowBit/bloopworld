import { useState } from 'react'
import { DateTime } from 'luxon'
import { Choice, Result } from '../../components/Controls'

const local = Intl.DateTimeFormat().resolvedOptions().timeZone
const zones = [
  ...new Set([
    'UTC',
    local,
    'Asia/Kolkata',
    'America/New_York',
    'Europe/London',
    ...Intl.supportedValuesOf('timeZone'),
  ]),
]
export default function Timestamp() {
  const [zone, setZone] = useState(local),
    [unit, setUnit] = useState('Seconds')
  const [epoch, setEpoch] = useState(String(Math.floor(Date.now() / 1000))),
    [wall, setWall] = useState('')
  const [source, setSource] = useState('Unix time')
  const unix = source === 'Unix time'
  const factor = unit === 'Seconds' ? 1000 : 1
  const time = unix
    ? DateTime.fromMillis(
        /^-?\d+(\.\d+)?$/.test(epoch) ? Number(epoch) * factor : NaN,
        { zone },
      )
    : DateTime.fromISO(wall, { zone })
  const valid =
    time.isValid &&
    (unix || time.toFormat("yyyy-MM-dd'T'HH:mm") === wall.slice(0, 16))
  const result = valid
    ? (unix ? [time] : time.getPossibleOffsets())
        .map((t) =>
          [
            'Seconds  ' + t.toMillis() / 1000,
            'Milliseconds  ' + t.toMillis(),
            zone + '  ' + t.toISO(),
            'UTC  ' + t.toUTC().toISO(),
          ].join('\n'),
        )
        .join('\n\n')
    : ''
  return (
    <div className="duo">
      <div className="fields">
        <Choice
          label="Convert from"
          options={['Unix time', 'Calendar date']}
          value={source}
          set={(s) => {
            if (valid) {
              setEpoch(String(time.toMillis() / factor))
              setWall(time.toFormat("yyyy-MM-dd'T'HH:mm:ss.SSS"))
            }
            setSource(s)
          }}
        />
        {unix ? (
          <>
            <Choice
              label="Unit"
              value={unit}
              set={setUnit}
              options={['Seconds', 'Milliseconds']}
            />
            <label>
              Timestamp
              <input value={epoch} onChange={(e) => setEpoch(e.target.value)} />
            </label>
          </>
        ) : (
          <label>
            Local date and time
            <input
              type="datetime-local"
              step=".001"
              value={wall}
              onChange={(e) => setWall(e.target.value)}
            />
          </label>
        )}
        <Choice label="Time zone" options={zones} value={zone} set={setZone} />
        <button
          onClick={() => {
            setEpoch(String(Math.floor(Date.now() / factor)))
            setSource('Unix time')
          }}
        >
          Use current time
        </button>
        {!valid && (
          <p role="alert">Enter a valid time that exists in this zone.</p>
        )}
      </div>
      <Result value={result} />
    </div>
  )
}
