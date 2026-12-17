import * as T from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { preloadModels, useModels } from './models'
import { bake, part, box, ball, tube, brown, cream, navy } from './shapes'
import { stops } from '../navigation'

export function radius(t: number) {
  return (
    1 +
    0.043 * Math.cos(5 * t + 0.6) +
    0.025 * Math.sin(8 * t) +
    0.016 * Math.cos(13 * t)
  )
}
export function inland(x: number, z: number) {
  return (
    Math.hypot(x / 18.6, z / 13.5) <
    radius(Math.atan2(z / 13.5, x / 18.6)) - 0.068
  )
}
const stream = -6.3
export const crossings = [-1, 6.8]
export const hills = [
  [-10, -9.4, 3, 1.3],
  [-1, -10.8, 4, 1.6],
  [5, -9.7, 3, 1.25],
  [14, -4, 2.7, 1.4],
  [-15, -3, 2, 1.4],
  [15, 1, 2, 1],
  [-1, 10.7, 2.8, 0.65],
]
export const trees = [
  [-14, -4, 3.4],
  [-15, -2, 4],
  [-13, -7, 3.7],
  [-11, -9, 4],
  [-8, -9, 2.9],
  [-4.5, -9, 4.4],
  [-3.3, -10.6, 3],
  [3.2, -10.2, 4.6],
  [4.7, -9, 3.2],
  [6.5, -9.6, 4.1],
  [12.8, -7, 4.3],
  [14, -5, 3.3],
  [15.6, -3, 4.4],
  [16.6, -1, 2.7],
  [-16, 1, 3.3],
  [-15.8, 4, 2.7],
  [-13.7, 6.5, 2],
  [-10, 8, 2.8],
  [-4, 9.4, 2.4],
  [-2.9, 10.4, 1.8],
  [3.6, 10, 2.6],
  [5, 10.6, 1.8],
  [11, 8, 2.3],
  [14, 6, 2.5],
  [15.9, 3, 3.6],
  [16.4, 1.5, 2.8],
  [4.5, -4.4, 2.4],
  [-3.7, -4.5, 2.6],
  [4.2, 3.7, 2.1],
  [-7.15, 3.4, 1.9],
]
export const lamps = [
  [-9, -2.7],
  [-4, -2.6],
  [3, -2.7],
  [9, -2.7],
  [-8.9, 5],
  [9.1, 5],
  [-3.8, 7],
  [4, 7.3],
]
function randomizer() {
  let seed = 378
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
function terrain() {
  const g = new T.Group(),
    rand = randomizer()
  const shape = new T.Shape()
  for (let j = 0; j <= 128; j++) {
    const t = (j * Math.PI) / 64,
      r = radius(t)
    const x = 18.6 * r * Math.cos(t),
      y = -13.5 * r * Math.sin(t)
    if (j) shape.lineTo(x, y)
    else shape.moveTo(x, y)
  }
  function layer(color: string, y: number, bevel: number) {
    const geo = new T.ExtrudeGeometry(shape, {
      depth: 0.55,
      bevelSize: bevel,
      bevelThickness: 0.16,
      bevelSegments: 3,
    })
    geo.rotateX(-Math.PI / 2)
    part(g, geo, color, 0, y - 0.71, 0)
  }
  layer('#8aeee1', -0.86, 1.75)
  layer('#ccfff3', -0.83, 1.03)
  layer('#ffc779', -0.41, 0.65)
  layer('#93d552', 0, 0.1)
  for (const [x, z, w, h] of hills)
    ball(g, '#75c748', x, -0.25, z, w, h, w * 0.67)
  // Sand shoulders, asphalt and short painted lane dividers follow the same spline.
  const path = new T.CatmullRomCurve3(
    [
      [-8.35, -0.8],
      [-6.3, -1],
      [-3, -0.85],
      [0, 0],
      [4, -1],
      [8.1, -0.85],
      [9.15, 1],
      [7.5, 5],
      [5.4, 8.8],
      [0, 9.25],
      [-4, 6.85],
      [-6.3, 6.8],
      [-8.25, 6.15],
      [-8.65, 3],
      [-9, 0.8],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
    true,
  )
  for (const [x, z, n] of [
    [-9.5, -3.35, 2],
    [0, -4.25, 5],
    [9.5, -3.35, 2],
    [-12, 5.65, 2],
    [12, 5.65, 2],
  ]) {
    for (let j = 0; j < n; j++)
      box(g, '#ffe09a', x, 0.032, z + j * 0.62, 1.27, 0.056, 0.48, 0.025)
  }
  for (const [width, y, col] of [
    [2.96, 0.019, '#efcf89'],
    [2.52, 0.035, '#918182'],
  ] as const) {
    const verts: number[] = [],
      idx: number[] = []
    for (let j = 0; j <= 220; j++) {
      const t = j / 220,
        p = path.getPointAt(t),
        dir = path.getTangentAt(t)
      for (const a of [-1, 1])
        verts.push(
          p.x + dir.z * width * 0.5 * a,
          y,
          p.z - dir.x * width * 0.5 * a,
        )
      const k = j * 2
      if (j) idx.push(k - 2, k, k - 1, k - 1, k, k + 1)
      if (j % 5 === 0 && j < 220 && y > 0.03)
        box(g, cream, p.x, 0.05, p.z, 0.102, 0.02, 0.65).rotation.y =
          Math.atan2(dir.x, dir.z)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    part(g, geo, col, 0, 0, 0)
  }
  box(g, '#38c8d5', stream, 0.037, -0.1, 1.94, 0.07, 26.6)
  for (let j = 0; j < 32; j++)
    box(
      g,
      '#afffee',
      stream + rand() * 1.35 - 0.7,
      0.08,
      rand() * 24 - 12,
      0.07,
      0.012,
      0.15 + rand() * 0.45,
    )
  for (const z of crossings) {
    for (let j = -5; j <= 5; j++)
      box(
        g,
        j % 2 ? '#dc8953' : '#f5ac68',
        stream + j * 0.28,
        0.104,
        z,
        0.267,
        0.105,
        2.95,
        0.025,
      )
    for (const a of [-1, 1]) {
      box(g, brown, stream, 0.56, z + a * 1.4, 3.4, 0.13, 0.14)
      for (let j = -1; j <= 1; j++)
        tube(g, brown, stream + j * 1.46, 0.34, z + a * 1.4, 0.13, 0.73)
    }
  }
  for (const [x, z] of lamps) {
    tube(g, navy, x, 1.1, z, 0.062, 2.16, 0.095)
    tube(g, navy, x, 0.23, z, 0.13, 0.46, 0.19)
    tube(g, '#ffdb75', x, 2.22, z, 0.22, 0.43, 0.16, 6)
    tube(g, navy, x, 2.55, z, 0.04, 0.26, 0.34, 6)
    ball(g, '#ffb932', x, 2.71, z, 0.065)
  }
  for (const [x, z] of [
    [-12, 6.4],
    [12, 6.7],
    [-2, 11.45],
    [7, -3.6],
    [-14, -2.6],
  ]) {
    for (let j = -2; j <= 2; j++)
      box(g, cream, x + j * 0.76, 0.36, z, 0.16, 0.77, 0.17, 0.05)
    for (const y of [0.23, 0.53]) box(g, cream, x, y, z, 3.5, 0.11, 0.12)
  }
  for (let j = 0; j < 460; j++) {
    const x = rand() * 36 - 18,
      z = rand() * 26 - 13
    if (!inland(x, z)) continue
    ball(
      g,
      j % 3 ? '#c4ea62' : '#65b64b',
      x,
      0.004,
      z,
      0.04 + rand() * 0.14,
      0.009,
      0.062,
    )
  }
  return bake(g)
}
const assets = [
  'tree_oak',
  'tree_pine',
  'rock_large',
  'flower_red',
  'mushroom_red',
]
const paths = assets.map((n) => '/models/' + n + '.glb')
preloadModels(paths)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
function Nature() {
  const models = useModels(paths)
  const obj = useMemo(() => {
    const g = new T.Group(),
      rand = randomizer()
    function add(i: number, x: number, z: number, h: number, y = 0) {
      const m = models[i].scene.clone()
      const bounds = new T.Box3().setFromObject(m)
      const s = h / (bounds.max.y - bounds.min.y)
      m.scale.multiplyScalar(s)
      m.rotation.y = rand() * 6.28
      m.position.set(x, y - bounds.min.y * s, z)
      m.traverse((o) => {
        if (!(o instanceof T.Mesh)) return
        const col: Record<string, string> = {
          leafsGreen: rand() > 0.5 ? '#52af55' : '#8bc232',
          leafsDark: '#238963',
          woodBark: brown,
          woodBarkDark: brown,
          dirt: '#96888b',
          grass: i === 2 ? '#bbb2a4' : '#499e34',
          colorRed: i === 3 && rand() > 0.4 ? cream : '#ff4735',
        }
        o.material = new T.MeshStandardMaterial({
          color: col[o.material.name] ?? cream,
        })
        if (!o.geometry.attributes.normal) {
          o.geometry = o.geometry.clone()
          o.geometry.computeVertexNormals()
        }
      })
      g.add(m)
    }
    trees.forEach(([x, z, h], j) => add(j % 3 === 0 ? 1 : 0, x, z, h))
    for (let j = 0; j < 38; j++) {
      const t = rand() * Math.PI * 2,
        r = radius(t) + rand() * 0.06
      add(
        2,
        Math.cos(t) * 18.6 * r,
        Math.sin(t) * 13.5 * r,
        0.39 + rand() * 0.58,
        -0.71,
      )
    }
    for (const [x, z] of [
      ...trees,
      ...lamps,
      ...stops.map((s) => [s.x + 2, s.z + 2.4]),
    ]) {
      for (let k = 0; k < 5; k++)
        add(
          k === 0 ? 4 : 3,
          x + rand() * 1.5 - 0.75,
          z + rand() * 0.84,
          0.26 + rand() * 0.3,
        )
    }
    return bake(g)
  }, [models[0].scene])
  return <primitive object={obj} />
}
function Sea() {
  const foam = useRef<T.Mesh>(null!),
    clouds = useRef<T.Group>(null!)
  const [ripples, puffs] = useMemo(() => {
    const rand = randomizer(),
      g = new T.Group(),
      sky = new T.Group()
    for (let j = 0; j < 480; j++) {
      const x = rand() * 64 - 32,
        z = rand() * 54 - 27
      if (!inland(x, z))
        ball(
          g,
          j % 3 ? '#a1f6f0' : '#6ee0e9',
          x,
          0,
          z,
          0.12 + rand() * 0.52,
          0.024,
          0.04 + rand() * 0.05,
        )
    }
    for (let k = 0; k < 5; k++) {
      const cloud = new T.Group()
      for (let j = -2; j <= 2; j++)
        ball(
          cloud,
          '#fffafa',
          j * 0.88,
          j === 0 ? 0.45 : 0,
          rand(),
          1.24,
          1.3 - Math.abs(j) * 0.37,
          1,
        )
      cloud.position.set(
        [-18, 17, -10, 10, 0][k],
        3,
        [-11, -12, -17, -18, -21][k],
      )
      sky.add(cloud)
    }
    return [bake(g), bake(sky)]
  }, [])
  useFrame(({ clock }) => {
    const t = reduced.matches ? 0 : clock.elapsedTime
    foam.current.position.set(
      Math.sin(t * 0.65) * 0.42,
      -0.81 + Math.sin(t * 1.6) * 0.045,
      Math.cos(t * 0.51) * 0.24,
    )
    clouds.current.position.x = Math.sin(t * 0.09) * 3
  })
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.9} receiveShadow>
        <planeGeometry args={[250, 250]} />
        <meshStandardMaterial color="#3bcbdc" />
      </mesh>
      <primitive ref={foam} object={ripples} castShadow={false} />
      <group ref={clouds}>
        <primitive object={puffs} castShadow={false} />
      </group>
    </>
  )
}
function Sailboat({ x, z, color }: { x: number; z: number; color: string }) {
  const boat = useRef<T.Group>(null!)
  const hull = useMemo(() => {
    const g = new T.Group()
    tube(g, color, 0, 0, 0, 1.75, 0.57, 1.24, 10).scale.z = 0.46
    tube(g, cream, 0, 0.33, 0, 1.79, 0.15, 1.75, 10).scale.z = 0.46
    tube(g, brown, 0, 1.99, 0, 0.055, 3.2)
    for (const side of [-1, 1]) {
      const shape = new T.Shape()
      shape.moveTo(0.12, 0.63)
      shape.lineTo(1.54, 0.63)
      shape.lineTo(0.12, side === 1 ? 3.21 : 2.68)
      const sail = part(
        g,
        new T.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false }),
        side > 0 ? cream : color,
        0,
        0,
        0,
      )
      sail.scale.x = side
    }
    box(g, color, -0.36, 3.49, 0, 0.72, 0.39, 0.08)
    return bake(g)
  }, [color])
  useFrame(({ clock }) => {
    const t = reduced.matches ? 0 : clock.elapsedTime
    boat.current.rotation.z = 0.074 * Math.sin(t * 1.4 + x)
    boat.current.position.y = -0.83 + 0.07 * Math.cos(t * 1.4 + x)
    boat.current.position.x = x + Math.sin(t * 0.17) * 1.18
  })
  return (
    <group ref={boat} position={[x, -0.83, z]} rotation-y={x * 0.034}>
      <primitive object={hull} />
    </group>
  )
}
export function Island() {
  const land = useMemo(terrain, [])
  const flag = useRef<T.Group>(null!)
  useFrame(({ clock }) => {
    flag.current.rotation.y = reduced.matches
      ? 0
      : 0.32 * Math.sin(clock.elapsedTime * 3)
  })
  return (
    <>
      <Sea />
      <primitive object={land} />
      <Nature />
      <Sailboat x={-16.6} z={13} color="#ff5740" />
      <Sailboat x={16.4} z={12} color="#ffad24" />
      <Sailboat x={8} z={-22} color="#ff5740" />
      <Sailboat x={-8} z={24} color="#ffb625" />
      <mesh position={[-7.9, 4, -6]}>
        <cylinderGeometry args={[0.04, 0.05, 3.5]} />
        <meshStandardMaterial color={navy} />
      </mesh>
      <group position={[-7.9, 5.28, -6]} ref={flag}>
        <mesh position-x={0.58}>
          <boxGeometry args={[1.16, 0.68, 0.05]} />
          <meshStandardMaterial color="#ff463b" />
        </mesh>
      </group>
    </>
  )
}
