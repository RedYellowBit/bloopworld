import { create } from 'zustand'
import { registry } from './tools/registry'

export const stops = [
  {
    name: 'PDF Post Office',
    sign: 'PDF POST',
    x: -10,
    z: -6,
    color: '#ee4935',
  },
  {
    name: 'Image Studio',
    sign: 'IMAGE STUDIO',
    x: 0,
    z: -7,
    color: '#008d99',
  },
  {
    name: 'Developer Arcade',
    sign: 'DEV ARCADE',
    x: 10,
    z: -6,
    color: '#6944bd',
  },
  {
    name: 'Text Cafe',
    sign: 'TEXT CAFE',
    x: -12.5,
    z: 3,
    color: '#df6230',
  },
  {
    name: 'Design Workshop',
    sign: 'DESIGN',
    x: 0,
    z: 5.35,
    color: '#286aca',
  },
  {
    name: 'Magic Factory',
    sign: 'MAGIC',
    x: 12.5,
    z: 3,
    color: '#bd367c',
  },
]
export const keys = new Set<string>()
export const useNav = create(() => ({
  list: location.hash.startsWith('#/tools'),
  tool: registry.find((t) => location.hash.split('?')[0] === '#/tools/' + t.id),
  selected: -1,
  hover: -1,
  near: -1,
  reset: 0,
  sound: false,
  ready: false,
  failed: false,
  driving: false,
}))
let audio: AudioContext | undefined
export function note(freq = 620) {
  if (!useNav.getState().sound || !window.AudioContext) return
  audio ??= new AudioContext()
  void audio.resume()
  const o = audio.createOscillator(),
    gain = audio.createGain()
  o.frequency.value = freq
  gain.gain.setValueAtTime(0.08, audio.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.32)
  o.connect(gain).connect(audio.destination)
  o.start()
  o.stop(audio.currentTime + 0.33)
}
export function visit(selected: number) {
  keys.clear()
  if (
    !useNav.getState().list &&
    (selected >= 0 || location.hash.startsWith('#/island/'))
  )
    history.replaceState(
      null,
      '',
      location.pathname +
        location.search +
        (selected < 0 ? '' : '#/island/' + selected),
    )
  useNav.setState({ selected, hover: -1 })
  note(selected < 0 ? 400 : 680 + selected * 45)
}
export function route() {
  keys.clear()
  // Static entry pages are shareable. Retain the existing in-app hash routes.
  if (location.hash.startsWith('#/') && location.pathname !== '/') {
    history.replaceState(null, '', '/' + location.hash)
  }
  const path = (location.hash || '#' + location.pathname)
    .split('?')[0]
    .replace(/\/$/, '')
  const tool = registry.find((t) => path === '#/tools/' + t.id)
  const list = useNav.getState().failed || path.startsWith('#/tools')
  document.title = tool
    ? tool.title + ' · BloopWorld'
    : list
      ? 'All 31 tools · BloopWorld'
      : 'BloopWorld · 31 free browser tools'
  const description = document.querySelector<HTMLMetaElement>(
    'meta[name=description]',
  )
  if (description)
    description.content = tool
      ? tool.hint + '. Work locally in your browser with BloopWorld.'
      : 'Explore a miniature island or open 31 free tools for PDFs, images, code, text, design and more. Your files stay on your device.'
  useNav.setState({
    list,
    tool,
    hover: -1,
    selected:
      !list && location.hash.startsWith('#/island/')
        ? stops.findIndex((_, i) => location.hash === '#/island/' + i)
        : -1,
  })
}
window.addEventListener('hashchange', route)
window.addEventListener('popstate', route)
export function closeTool() {
  const { tool, failed } = useNav.getState()
  location.hash =
    tool && !failed && location.hash.endsWith('?from=island')
      ? '/island/' + tool.category
      : '/tools'
}
export function home() {
  visit(-1)
  useNav.setState((s) => ({ reset: s.reset + 1, near: -1, driving: false }))
}
export function fail() {
  useNav.setState({ failed: true, list: true, selected: -1 })
}
