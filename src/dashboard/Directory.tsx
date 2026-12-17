import { useState, useRef, useEffect } from 'react'
import { library, Favorite, matches } from './library'
import { stops, useNav, visit, keys, note } from '../navigation'
import { registry, type Entry } from '../tools/registry'
import {
  ArrowUpRight,
  Search,
  X,
  Gamepad2,
  Coffee,
  PencilRuler,
  WandSparkles,
  LayoutGrid,
  Mailbox,
  Camera,
  Star,
  History,
} from 'lucide-react'

const symbols = [Mailbox, Camera, Gamepad2, Coffee, PencilRuler, WandSparkles]
export function Badge({ index }: { index: number }) {
  return (
    <svg
      className="badge"
      viewBox="0 0 100 80"
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinejoin="round"
      fill="none"
    >
      <path d="M3 34h13M6 47h12M83 10v13M76 17h14" strokeLinecap="round" />
      <g transform="rotate(-9 50 40)">
        {index === 0 ? (
          <>
            <rect x="21" y="17" width="64" height="48" rx="8" fill="#ff7c5e" />
            <path d="M22 23l31 25 31-25" fill="ivory" />
            <circle cx="53" cy="46" r="8" fill="#ffcd44" />
          </>
        ) : index === 2 ? (
          <>
            <rect x="17" y="35" width="69" height="30" rx="10" fill="#bc9aff" />
            <path d="M36 43V24" />
            <circle cx="36" cy="19" r="11" fill="#ff618a" />
            <circle cx="68" cy="47" r="6" fill="#ffe85e" />
          </>
        ) : index === 3 ? (
          <>
            <circle cx="77" cy="40" r="12" fill="ivory" />
            <path d="M19 28H72Q70 67 46 67T19 28" fill="#ffa75c" />
            <path d="M32 18q8-5 1-12m15 12q8-5 1-12M37 42v4m17-4v4" />
          </>
        ) : index === 4 ? (
          <>
            <path d="M24 12h22v40L35 69 24 52Z" fill="#83caff" />
            <path d="M54 22h22v30L65 69 54 52Z" fill="#ffb736" />
            <path d="M24 48h22m8 0h22M24 24h22m8 10h22" />
          </>
        ) : index === 5 ? (
          <>
            <path
              d="M45 14h15v20l20 25q4 10-7 10H25q-8 0-4-10l24-25Z"
              fill="#ff9bd0"
            />
            <path d="M38 14h29M33 46q8-7 18 0t17 0" />
            <circle cx="40" cy="55" r="3" fill="ivory" />
            <circle cx="63" cy="58" r="3" fill="ivory" />
          </>
        ) : (
          <>
            <path d="M30 30l10-16h19l8 16" fill="#ffca47" />
            <rect x="20" y="25" width="66" height="43" rx="9" fill="#57ddcd" />
            <circle cx="52" cy="46" r="16" fill="ivory" />
            <circle cx="52" cy="46" r="9" fill="#5982c6" />
            <path d="M72 34h7" />
          </>
        )}
      </g>
    </svg>
  )
}
function Tile({ tool: t, world = false }: { tool: Entry; world?: boolean }) {
  const link = (
    <a
      className={'tile c' + t.category}
      data-tool={t.id}
      href={'#/tools/' + t.id + (world ? '?from=island' : '')}
    >
      <span className="stamp">
        <t.icon />
      </span>
      <span>
        {t.title}
        {!world && <em>{t.hint}</em>}
      </span>
      {world && <ArrowUpRight />}
    </a>
  )
  return world ? (
    link
  ) : (
    <div className="slot">
      {link}
      <Favorite tool={t} />
    </div>
  )
}
export function Collection({ index }: { index: number }) {
  const items = registry.filter((t) => t.category === index)
  return (
    <aside className="collection" aria-label={stops[index].name}>
      <button autoFocus aria-label="Close collection" onClick={() => visit(-1)}>
        <X />
      </button>
      <h2>{stops[index].name}</h2>
      <div className="tiles">
        {items.map((t) => (
          <Tile key={t.id} tool={t} world />
        ))}
      </div>
    </aside>
  )
}
export function Directory({ drop }: { drop: () => void }) {
  const { active, query, favorites, recent } = library()
  const [preview, setPreview] = useState<Entry>()
  function peek(target: EventTarget) {
    if (!(target instanceof Element)) return
    const id = target.closest<HTMLElement>('[data-tool]')?.dataset.tool
    if (id) setPreview(registry.find((t) => t.id === id))
  }
  function setActive(active: number) {
    note(460)
    setPreview(undefined)
    library.setState({ active, query: '' })
  }
  const failed = useNav((s) => s.failed)
  const visible = registry.filter(
    (t) =>
      (active === -1 ||
        active === t.category ||
        (active === -2 && favorites.includes(t.id)) ||
        (active === -3 && recent.includes(t.id))) &&
      matches(t, query, stops[t.category].name),
  )
  return (
    <div className="desk">
      <div
        className="layout"
        onPointerOver={(e) => peek(e.target)}
        onFocus={(e) => peek(e.target)}
      >
        <div className="rail">
          <button aria-pressed={active === -1} onClick={() => setActive(-1)}>
            <LayoutGrid />
            Everything <b>{registry.length}</b>
          </button>
          <button aria-pressed={active === -2} onClick={() => setActive(-2)}>
            <Star />
            Favorites<b>{favorites.length}</b>
          </button>
          <button aria-pressed={active === -3} onClick={() => setActive(-3)}>
            <History />
            Recent<b>{recent.length}</b>
          </button>
          {stops.map((s, i) => {
            const Icon = symbols[i]
            return (
              <button
                key={s.name}
                aria-pressed={active === i}
                onClick={() => setActive(i)}
              >
                <Icon style={{ color: s.color }} />
                {s.name}
                <b>{registry.filter((t) => t.category === i).length}</b>
              </button>
            )
          })}
          <a className="aboutLink" href="/about/">
            About · Privacy · Credits
          </a>
          {preview && visible.includes(preview) && (
            <aside className={'peek c' + preview.category} key={preview.id}>
              <Badge index={preview.category} />
              <strong>{preview.title}</strong>
              <p>{examples[preview.id]}</p>
            </aside>
          )}
        </div>
        <section>
          <div className="heading">
            <h1>Toolbox</h1>
            <label className="search">
              <Search />
              <input
                type="search"
                aria-label="Search tools"
                placeholder="Find a tool…"
                value={query}
                onChange={(e) => library.setState({ query: e.target.value })}
              />
            </label>
          </div>
          {failed && <p>3D is unavailable. All tools work here.</p>}
          <button aria-label="Magic Drop" className="dropStrip" onClick={drop}>
            <svg
              viewBox="0 0 114 78"
              aria-hidden="true"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeLinejoin="round"
              fill="none"
            >
              <path
                d="M8 37h18m-10-8v17M88 14h16m-8-8v16"
                strokeLinecap="round"
              />
              <g transform="rotate(8 55 41)">
                <rect
                  x="30"
                  y="8"
                  width="48"
                  height="55"
                  rx="7"
                  fill="#fff9e6"
                />
                <path d="M40 21h28M40 31h18" />
              </g>
              <path d="M20 39h23l6 9h17l6-9h23l-5 30H25Z" fill="#ff8669" />
              <path d="M42 51v6m30-6v6m-20 0q6 8 11 0" strokeLinecap="round" />
            </svg>
            <span>
              Magic Drop
              <em>Drop a PDF, image or text file to find matching tools.</em>
            </span>
            <b>Choose files</b>
          </button>
          {active === -3 ? (
            <section className="shelf">
              <h2>Recently used</h2>
              <div className="tiles">
                {visible
                  .sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id))
                  .map((t) => (
                    <Tile key={t.id} tool={t} />
                  ))}
              </div>
            </section>
          ) : (
            stops
              .map((_, i) => i)
              .map(
                (i) =>
                  visible.some((t) => t.category === i) && (
                    <section key={i} className="shelf">
                      <h2>
                        <Badge index={i} />
                        {stops[i].name}
                      </h2>
                      <div className="tiles">
                        {visible
                          .filter((t) => t.category === i)
                          .map((t) => (
                            <Tile key={t.id} tool={t} />
                          ))}
                      </div>
                    </section>
                  ),
              )
          )}
          {!visible.length && (
            <p className="empty">
              {active === -2 && !favorites.length
                ? 'Star a tool to save it here.'
                : active === -3 && !recent.length
                  ? 'Open a tool to start your history.'
                  : 'No matching tools. Try another search or category.'}
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
export function QuickSearch() {
  const ref = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [opened, show] = useState(false)
  const found = opened
    ? registry.filter((t) => matches(t, query, stops[t.category].name))
    : []
  function open() {
    keys.clear()
    show(true)
    setQuery('')
    ref.current?.showModal()
    ref.current?.querySelector('input')?.focus()
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault()
        open()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  return (
    <>
      <button
        aria-label="Find any tool"
        title="Find any tool (Ctrl K)"
        onClick={open}
      >
        <Search />
      </button>
      <dialog
        ref={ref}
        aria-label="Global search"
        onClose={() => {
          setQuery('')
          show(false)
        }}
      >
        <div className="heading">
          <label className="search">
            <Search />
            <input
              aria-label="Search all tools"
              placeholder="Search all tools"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.nativeEvent.isComposing || !found.length) return
                e.preventDefault()
                location.hash = '/tools/' + found[0].id
                ref.current?.close()
              }}
            />
          </label>
          <button
            aria-label="Close search"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </div>
        {found.map((t) => (
          <a
            className={'c' + t.category}
            key={t.id}
            href={'#/tools/' + t.id}
            onClick={() => ref.current?.close()}
          >
            <t.icon />
            {t.title}
          </a>
        ))}
        {!found.length && <p>No matches</p>}
      </dialog>
    </>
  )
}

const examples: Record<Entry['id'], string> = {
  'merge-pdf': 'Join up to 30 PDFs. Reorder pages by file before saving.',
  'split-pdf': 'Try 1–3, 5 to get two PDFs in a ZIP.',
  'rotate-pdf': 'Turn just pages 2 and 5 by 90°, 180° or 270°.',
  'compress-pdf': 'Rebuild pages as JPEGs. Text will no longer be selectable.',
  'images-pdf': 'Make one PDF page per JPG or PNG.',
  'pdf-images': 'Export pages as PNG or JPG at 72–216 dpi.',
  'compress-image':
    'Tune JPG or WebP quality and compare the resulting file size.',
  'resize-image': 'Lock proportions to resize 1200 × 800 to 600 × 400.',
  'crop-image': 'Drag and zoom into a square, wide or portrait frame.',
  'convert-image': 'Choose PNG or WebP to keep transparency.',
  base64: 'Save raw Base64 or a data URL with its MIME prefix.',
  json: 'Validate first, then format with two spaces or minify.',
  'base64-text': 'Bloop → Qmxvb3A=',
  uuid: 'Generate up to 1,000 version 4 IDs in one batch.',
  url: 'hello world → hello%20world',
  timestamp: 'Unix 0 → 1 Jan 1970, 00:00 UTC',
  counter: 'A 600-word article takes about 3 minutes at 200 wpm.',
  case: 'Ice cream → iceCream or ice_cream',
  lorem: 'Generate an exact word count or up to 50 paragraphs.',
  dedupe: 'Keep one copy of each line, optionally ignoring case.',
  compare: 'Drop two short text files to highlight additions and deletions.',
  palette: 'Lock your brand color and shuffle the other four.',
  color: '#FF6600 → rgb(255, 102, 0)',
  gradient: 'Mix two colors with a linear or radial CSS gradient.',
  shadow: 'Adjust blur, spread and offsets. Copy the resulting CSS.',
  contrast: 'Check normal and large text against WCAG AA and AAA.',
  qr: 'Turn a link into a PNG or scalable SVG code.',
  password: 'Choose 8–256 characters and the groups to include.',
  random: 'Draw up to 1,000 integers with both endpoints included.',
  wheel: 'Spin for one of 2–24 prizes. Each line gets a chance.',
  picker: 'Pick one name from up to 1,000 entries.',
}
