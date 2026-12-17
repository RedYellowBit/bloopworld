import { create } from 'zustand'
import { note } from './navigation'

export const treasures = [
  { id: 'post', x: -6.3, z: -1, clue: 'Cross the bridge by the post office.' },
  {
    id: 'camera',
    x: 2.1,
    z: -1.45,
    clue: 'Check the grass beside the studio path.',
  },
  { id: 'cafe', x: -11.3, z: 5.85, clue: 'Look behind the café fence.' },
  {
    id: 'pencil',
    x: 1.7,
    z: 9.6,
    clue: 'Take the bend south of the workshop.',
  },
  {
    id: 'magic',
    x: 8.4,
    z: 1.7,
    clue: 'Look between the arcade and the factory.',
  },
]
const key = 'bloop.hunt.v1'
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '[]')
    return treasures
      .map((t) => t.id)
      .filter((id) => Array.isArray(data) && data.includes(id))
  } catch {
    return []
  }
}
export const hunt = create(() => ({ found: read(), message: '' }))
let timer = 0
function save(found: string[], message: string) {
  try {
    localStorage.setItem(key, JSON.stringify(found))
  } catch {
    message += ' · Session only'
  }
  hunt.setState({ found, message })
  clearTimeout(timer)
  timer = window.setTimeout(() => hunt.setState({ message: '' }), 2600)
}
export function collect(id: string) {
  const { found } = hunt.getState()
  if (found.includes(id)) return
  const complete = found.length + 1 === treasures.length
  save([...found, id], complete ? 'Mint taxi unlocked!' : 'Bloop found!')
  const hz = 520 + found.length * 65
  note(hz)
  window.setTimeout(() => note(hz * 1.5), 95)
  if (complete) window.setTimeout(() => note(hz * 2), 220)
}
export function resetHunt() {
  save([], 'New hunt started')
}
