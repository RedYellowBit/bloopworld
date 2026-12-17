import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { ball, bake, navy, cream, part } from './shapes'
import { treasures, hunt, collect } from '../hunt'

function token() {
  const g = new T.Group()
  ball(g, '#ff7048', 0, 0, 0, 0.53, 0.53, 0.24)
  ball(g, '#ffd126', 0, 0, 0.04, 0.46, 0.46, 0.26)
  for (const x of [-0.15, 0.15])
    ball(g, navy, x, 0.06, 0.29, 0.047, 0.085, 0.045)
  part(
    g,
    new T.TorusGeometry(0.112, 0.026, 5, 10, Math.PI),
    navy,
    0,
    -0.05,
    0.303,
  ).rotation.z = Math.PI
  ball(g, cream, -0.15, 0.29, 0.21, 0.095, 0.047, 0.042)
  return bake(g)
}
export function Bloops() {
  const mesh = useRef<T.InstancedMesh>(null!)
  const coin = useMemo(token, [])
  const found = hunt((s) => s.found)
  const pose = useMemo(() => new T.Object3D(), [])
  const pop = useRef<number[]>(
    treasures.map((t) => (found.includes(t.id) ? 1 : 0)),
  )
  const reduce = useMemo(
    () => matchMedia('(prefers-reduced-motion: reduce)'),
    [],
  )
  useFrame(({ clock }, dt) => {
    const inst = mesh.current
    if (!inst) return
    const time = reduce.matches ? 0 : clock.elapsedTime
    treasures.forEach(({ id, x, z }, i) => {
      const got = found.includes(id)
      const v = (pop.current[i] = !got
        ? 0
        : reduce.matches
          ? 1
          : Math.min(1, pop.current[i] + dt * 1.9))
      pose.position.set(
        x,
        0.93 + (reduce.matches ? 0 : 0.11 * Math.sin(time * 2 + i)) + 1.7 * v,
        z,
      )
      pose.rotation.set(-0.65, 0.48 * Math.sin(time * 1.5) + v * Math.PI * 2, 0)
      pose.scale.setScalar(v === 1 ? 0 : 1 - v + Math.sin(v * Math.PI) * 0.68)
      pose.updateMatrix()
      inst.setMatrixAt(i, pose.matrix)
    })
    inst.instanceMatrix.needsUpdate = true
    inst.computeBoundingSphere()
  })
  return (
    <instancedMesh
      ref={mesh}
      args={[coin.geometry, coin.material, treasures.length]}
      onClick={(e) => {
        if (e.instanceId === undefined) return
        e.stopPropagation()
        collect(treasures[e.instanceId].id)
      }}
    />
  )
}
