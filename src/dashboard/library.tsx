import { create } from 'zustand'
import { Star } from 'lucide-react'
import { registry, type Entry } from '../tools/registry'

function read(key: string): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem('bloop.' + key) || '[]')
    return [
      ...new Set<string>(
        ids.filter((id: unknown) => registry.some((t) => t.id === id)),
      ),
    ]
  } catch {
    return []
  }
}
export const library = create(() => ({
  favorites: read('favorites'),
  recent: read('recent'),
  query: '',
  active: -1,
}))
function save(key: 'favorites' | 'recent', ids: string[]) {
  library.setState({ [key]: ids })
  try {
    localStorage.setItem('bloop.' + key, JSON.stringify(ids))
  } catch {
    /* In-memory mode for restricted storage. */
  }
}
export function remember(id: string) {
  save(
    'recent',
    [id, ...library.getState().recent.filter((x) => x !== id)].slice(0, 12),
  )
}
export function Favorite({ tool }: { tool: Entry }) {
  const favorites = library((s) => s.favorites)
  const saved = favorites.includes(tool.id)
  return (
    <button
      className="star"
      aria-label={'Favorite ' + tool.title}
      aria-pressed={saved}
      onClick={() =>
        save(
          'favorites',
          saved
            ? favorites.filter((x) => x !== tool.id)
            : [tool.id, ...favorites],
        )
      }
    >
      <Star fill={saved ? '#ffc32c' : 'none'} />
    </button>
  )
}
export function matches(t: Entry, q: string, category: string) {
  const text = [t.id, t.title, t.hint, category].join(' ').toLowerCase()
  return q
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => text.includes(word))
}
