import { useState, useMemo } from 'react'
import { diffWordsWithSpace } from 'diff'
import {
  Actions,
  Choice,
  Field,
  Editor,
  Result,
  valid,
} from '../../components/Controls'

const words = new Intl.Segmenter(undefined, { granularity: 'word' })
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
const sentences = new Intl.Segmenter(undefined, { granularity: 'sentence' })
function count(text: string) {
  let word = 0,
    chars = 0,
    sentence = 0
  for (const part of words.segment(text)) if (part.isWordLike) word++
  for (const _ of graphemes.segment(text)) chars++
  for (const part of sentences.segment(text))
    if (part.segment.trim()) sentence++
  return [
    [word, 'Words'],
    [chars, 'Characters'],
    [sentence, 'Sentences'],
    [Math.ceil(word / 200), 'Minutes at 200 wpm'],
  ]
}
const cases = [
  'Uppercase',
  'Lowercase',
  'Title case',
  'Sentence case',
  'camelCase',
  'snake_case',
]
const capitalize = (s: string) => s.replace(/\p{L}/u, (l) => l.toUpperCase())
function convert(s: string, mode: string) {
  const lower = s.toLowerCase()
  switch (mode) {
    case cases[0]:
      return s.toUpperCase()
    case cases[1]:
      return lower
    case cases[2]:
      return lower.replace(
        /[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu,
        capitalize,
      )
    case cases[3]:
      return lower.replace(/(^|[.!?。！？\n]+)[^\p{L}]*\p{L}/gu, capitalize)
    default: {
      const tokens =
        s
          .replace(/\b[a-z][A-Z]{2,}\b/g, (word) => word.toLowerCase())
          .replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2')
          .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
          .toLowerCase()
          .match(/[\p{L}\p{M}\p{N}]+/gu) ?? []
      return mode === 'camelCase'
        ? tokens.map((t, i) => (i ? capitalize(t) : t)).join('')
        : tokens.join('_')
    }
  }
}
function Compare({ texts }: { texts?: string[] }) {
  const [a, left] = useState(texts?.[0] ?? ''),
    [b, right] = useState(texts?.[1] ?? '')
  const parts = useMemo(
    () => diffWordsWithSpace(a, b, { maxEditLength: 1500, timeout: 100 }),
    [a, b],
  )
  return (
    <>
      <div className="compare">
        {[false, true].map((isRight) => (
          <div key={String(isRight)}>
            <Editor
              label={isRight ? 'Revised' : 'Original'}
              value={isRight ? b : a}
              set={isRight ? right : left}
              limit={30000}
            />
            <pre className="output">
              {parts
                ?.filter((p) => (isRight ? !p.removed : !p.added))
                .map((p, i) =>
                  p.added ? (
                    <ins key={i}>{p.value}</ins>
                  ) : p.removed ? (
                    <del key={i}>{p.value}</del>
                  ) : (
                    p.value
                  ),
                )}
            </pre>
          </div>
        ))}
      </div>
      {!parts ? (
        <p role="alert">
          Too many changes for a live comparison. Compare smaller sections.
        </p>
      ) : (
        <>
          <p role="status">
            {a === b
              ? 'No differences'
              : 'Red shows deletions · Green shows additions'}
          </p>
          <Actions
            name="comparison.txt"
            value={parts
              .map((p) =>
                p.added
                  ? '[+ ' + p.value + ']'
                  : p.removed
                    ? '[- ' + p.value + ']'
                    : p.value,
              )
              .join('')}
          />
        </>
      )}
    </>
  )
}
const vocab =
  'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim laborum praesent tincidunt mi vitae laoreet facilisis varius tempus viverra maximus volutpat posuere dapibus arcu augue nunc eget nibh'.split(
    ' ',
  )
function Lorem() {
  const [n, set] = useState(3),
    [type, change] = useState('Paragraphs'),
    [value, show] = useState('')
  const max = type === 'Paragraphs' ? 50 : 1000
  function generate() {
    let i = 0
    const word = () =>
      i++ < 8 ? vocab[i - 1] : vocab[Math.floor(Math.random() * vocab.length)]
    const line = () =>
      capitalize(
        Array.from({ length: 8 + Math.floor(Math.random() * 9) }, word).join(
          ' ',
        ),
      ) + '.'
    const paragraph = () => Array.from({ length: 4 }, line).join(' ')
    show(
      Array.from(
        { length: n },
        type === 'Words' ? word : type === 'Sentences' ? line : paragraph,
      ).join(type === 'Paragraphs' ? '\n\n' : ' '),
    )
  }
  return (
    <div className="duo">
      <div className="fields">
        <Choice
          label="Generate by"
          value={type}
          set={change}
          options={['Words', 'Sentences', 'Paragraphs']}
        />
        <Field label="Count" min={1} max={max} value={n} set={set} />
        <em>1 to {max}</em>
        <button
          className="primary"
          onClick={generate}
          disabled={!valid(n, 1, max)}
        >
          Generate text
        </button>
      </div>
      <Result value={value} name="lorem.txt" />
    </div>
  )
}
export default function Cafe({ id, texts }: { id: string; texts?: string[] }) {
  const [input, set] = useState(texts?.[0] ?? ''),
    [mode, change] = useState(id === 'case' ? cases[0] : 'Original order')
  const [ignore, toggle] = useState(false)
  if (id === 'compare') return <Compare texts={texts} />
  if (id === 'lorem') return <Lorem />
  const stats = id === 'counter' ? count(input) : null
  const lines = input.split('\n'),
    seen = new Set<string>()
  const unique = lines.filter((s) => {
    const key = ignore ? s.toLowerCase() : s
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  if (mode !== 'Original order' && id === 'dedupe')
    unique.sort((a, b) => a.localeCompare(b) * (mode === 'A to Z' ? 1 : -1))
  return (
    <div className="duo">
      <div className="fields">
        <Editor label="Text" value={input} set={set} />
        {id === 'case' && (
          <Choice label="Style" options={cases} value={mode} set={change} />
        )}
        {id === 'dedupe' && (
          <>
            <Choice
              label="Sort"
              options={['Original order', 'A to Z', 'Z to A']}
              value={mode}
              set={change}
            />
            <label>
              <input
                type="checkbox"
                checked={ignore}
                onChange={() => toggle(!ignore)}
              />{' '}
              Ignore case
            </label>
            <p>{lines.length - unique.length} repeated lines removed</p>
          </>
        )}
      </div>
      {stats ? (
        <div>
          <div className="stats">
            {stats.map(([n, label]) => (
              <div key={label}>
                <b>{n}</b>
                {label}
              </div>
            ))}
          </div>
          <Actions
            value={stats.map(([n, label]) => label + ' ' + n).join('\n')}
          />
        </div>
      ) : (
        <Result
          value={id === 'case' ? convert(input, mode) : unique.join('\n')}
        />
      )}
    </div>
  )
}
