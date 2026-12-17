import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { HuntPanel } from './components/HuntPanel'
import type { Delivery } from './dashboard/MagicDrop'
import { createRoot } from 'react-dom/client'
import {
  Compass,
  Grid2X2,
  RotateCcw,
  Volume2,
  VolumeX,
  CloudUpload,
} from 'lucide-react'
import { Directory, Collection, QuickSearch } from './dashboard/Directory'
import { remember, library } from './dashboard/library'
import './dashboard/live.css'
import {
  useNav,
  keys,
  fail,
  visit,
  home,
  note,
  stops,
  closeTool,
  route,
} from './navigation'
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/fredoka/latin-700.css'
import './style.css'
import './dashboard/dashboard.css'
import './features.css'

const MagicDrop = lazy(() => import('./dashboard/MagicDrop'))
const World = lazy(() => import('./world/World'))
const Workspace = lazy(() => import('./dashboard/Workspace'))
const Live = lazy(() => import('./dashboard/Live'))
route()
if (!useNav.getState().list) {
  const probe = document.createElement('canvas').getContext('webgl2')
  if (!probe) fail()
  else probe.getExtension('WEBGL_lose_context')?.loseContext()
}
class Boundary extends Component<{ children: ReactNode }> {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  componentDidCatch(error: Error) {
    console.error(error)
    fail()
  }
  render() {
    return this.state.error ? null : this.props.children
  }
}

function App() {
  const [drop, setDrop] = useState<File[] | null>(null)
  const [drag, setDrag] = useState(false)
  const [delivery, setDelivery] = useState<Delivery>()
  function open(files: File[] = []) {
    keys.clear()
    note(550)
    setDrop(files)
  }
  function choose(batch: Delivery) {
    setDelivery(batch)
    setDrop(null)
    location.hash = '/tools/' + batch.id
    route()
  }
  const { list, selected, sound, near, hover, ready, failed, driving, tool } =
    useNav()
  useEffect(() => {
    if (tool) {
      remember(tool.id)
      note(680)
    }
    if (tool?.id !== delivery?.id) setDelivery(undefined)
  }, [tool])
  useEffect(() => {
    function down(e: KeyboardEvent) {
      const n = useNav.getState()
      if (document.querySelector('dialog[open]')) return
      if (e.key === 'Escape') {
        if (n.tool) closeTool()
        else if (n.selected >= 0) visit(-1)
        else if (!n.failed) mode(false)
        return
      }
      if (n.list || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.code === 'KeyR') home()
      if (n.selected >= 0) return
      if (e.code === 'KeyE' && n.near >= 0) visit(n.near)
      if (
        e.code.startsWith('Arrow') ||
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(e.code)
      ) {
        if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return
        e.preventDefault()
        keys.add(e.code)
      }
    }
    const up = (e: KeyboardEvent) => keys.delete(e.code)
    const clear = () => keys.clear()
    function preventFileNavigation(e: DragEvent) {
      if (!e.dataTransfer?.types.includes('Files')) return
      e.preventDefault()
      if (useNav.getState().tool || document.querySelector('dialog[open]'))
        return
      if (e.type === 'drop') {
        setDrag(false)
        open([...e.dataTransfer.files])
      } else setDrag(true)
    }
    function leave(e: DragEvent) {
      if (!e.relatedTarget) setDrag(false)
    }
    window.addEventListener('dragleave', leave)
    window.addEventListener('dragover', preventFileNavigation)
    window.addEventListener('drop', preventFileNavigation)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      window.removeEventListener('dragover', preventFileNavigation)
      window.removeEventListener('drop', preventFileNavigation)
      window.removeEventListener('dragleave', leave)
    }
  }, [])
  function mode(list: boolean) {
    if (list) library.setState({ active: -1, query: '' })
    visit(-1)
    if (!list && location.pathname !== '/') history.pushState(null, '', '/')
    else location.hash = list ? '/tools' : ''
    route()
  }
  return (
    <main>
      {!failed && (ready || !list) && (
        <Boundary>
          <Suspense fallback={null}>
            <World />
          </Suspense>
        </Boundary>
      )}
      {list &&
        (tool ? (
          <Suspense fallback={<div className="prompt">Opening tool…</div>}>
            {tool.input === 'live' ? (
              <Live
                key={tool.id}
                tool={tool}
                texts={delivery?.id === tool.id ? delivery.texts : undefined}
              />
            ) : (
              <Workspace
                key={tool.id}
                tool={tool}
                initial={delivery?.id === tool.id ? delivery.files : undefined}
                consume={() => setDelivery(undefined)}
              />
            )}
          </Suspense>
        ) : (
          <Directory drop={() => open()} />
        ))}
      <header>
        <div className="logo">
          Bloop<span>World</span>
        </div>
        <nav>
          {!failed && (
            <button aria-pressed={!list} onClick={() => mode(false)}>
              <Compass />
              Explore
            </button>
          )}
          <button aria-pressed={list} onClick={() => mode(true)}>
            <Grid2X2 />
            All Tools
          </button>
        </nav>
        <div className="actions">
          {!list && (
            <button
              className="dropTrigger"
              aria-label="Magic Drop"
              title="Magic Drop"
              onClick={() => open()}
            >
              <CloudUpload />
              <span>Magic Drop</span>
            </button>
          )}
          <QuickSearch />
          <button
            aria-label="Sound"
            aria-pressed={sound}
            onClick={() => {
              useNav.setState({ sound: !sound })
              note()
            }}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          {!list && (
            <button
              aria-label="Reset camera and car"
              title="Reset camera and car (R)"
              onClick={home}
            >
              <RotateCcw />
            </button>
          )}
        </div>
      </header>
      {!list && ready && <HuntPanel />}
      {drag && (
        <div className="dragCover">
          <CloudUpload />
          Release for Magic Drop
        </div>
      )}
      {drop && (
        <Suspense fallback={<div className="prompt">Opening Magic Drop…</div>}>
          <MagicDrop
            files={drop}
            cancel={() => setDrop(null)}
            choose={choose}
          />
        </Suspense>
      )}
      {selected >= 0 ? (
        <Collection index={selected} />
      ) : (
        !list && (
          <>
            {!ready ? (
              <div className="prompt">Building the island…</div>
            ) : (
              <>
                {(hover >= 0 || near >= 0) && (
                  <button
                    className="prompt"
                    onClick={() => visit(hover >= 0 ? hover : near)}
                  >
                    {hover >= 0 ? 'Click' : 'E'} ·{' '}
                    {stops[hover >= 0 ? hover : near].name}
                  </button>
                )}
                <footer>
                  <kbd>WASD</kbd> or <kbd>↑ ← ↓ →</kbd> Drive <kbd>Space</kbd>{' '}
                  Brake <i /> Click a building
                </footer>
                <div className="pad">
                  {!driving && <span>Tap a building or drive</span>}
                  {['Left', 'Right', 'Down', 'Up'].map((d, i) => (
                    <button
                      key={d}
                      aria-label={d}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId)
                        keys.add('Arrow' + d)
                      }}
                      onLostPointerCapture={() => keys.delete('Arrow' + d)}
                    >
                      {'←→↓↑'[i]}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
