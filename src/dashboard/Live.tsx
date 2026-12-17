import { lazy, Suspense, useState } from 'react'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import { closeTool, stops } from '../navigation'
import { Favorite } from './library'
import { Badge } from './Directory'
import type { Utility } from '../tools/registry'

const sections = {
  2: lazy(() => import('../tools/developer/Arcade')),
  3: lazy(() => import('../tools/text/Cafe')),
  4: lazy(() => import('../tools/design/Workshop')),
  5: lazy(() => import('../tools/magic/Factory')),
}
export default function Live({
  tool,
  texts,
}: {
  tool: Utility
  texts?: string[]
}) {
  const [reset, set] = useState(0)
  const Section = sections[tool.category]
  return (
    <div className="desk">
      <section className={'live work c' + tool.category}>
        <div className="crumb">
          <button autoFocus onClick={closeTool}>
            <ArrowLeft />
            {location.hash.endsWith('?from=island')
              ? stops[tool.category].name
              : 'Back to tools'}
          </button>
          <Favorite tool={tool} />
          <button onClick={() => set((x) => x + 1)}>
            <RotateCcw />
            Reset
          </button>
        </div>
        <h1>
          <Badge index={tool.category} />
          {tool.title}
        </h1>
        <Suspense fallback={<p>Opening tool…</p>}>
          <Section key={reset} id={tool.id} texts={reset ? undefined : texts} />
        </Suspense>
      </section>
    </div>
  )
}
