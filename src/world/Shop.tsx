import { useMemo } from 'react'
import * as T from 'three'
import { useNav, stops, visit } from '../navigation'
import { bake, box, ball, tube, part, cream, navy, brown } from './shapes'

function shop(i: number) {
  const g = new T.Group(),
    c = stops[i].color
  const wall = [
    '#ffc36b',
    '#60deca',
    '#50448c',
    '#ffcc77',
    '#f9b834',
    '#ed86b3',
  ][i]
  const trim = i === 2 ? '#53ffe8' : cream
  box(g, brown, 0, 0.15, 0, 5, 0.32, 3.8, 0.14)
  box(g, wall, 0, 1.53, 0, 4.6, 2.85, 3.35, 0.29)
  box(g, c, 0, 0.46, 0, 4.72, 0.4, 3.45, 0.12)
  box(g, trim, 0, 1.13, 1.7, 1.21, 2.24, 0.2, 0.1)
  box(g, c, 0, 1.06, 1.82, 1.02, 2.08, 0.12, 0.06)
  box(g, navy, 0, 1.45, 1.9, 0.72, 0.79, 0.05, 0.025)
  ball(g, '#ffcc34', 0.32, 0.86, 1.94, 0.09)
  box(g, cream, 0, 0.13, 2, 1.6, 0.24, 0.65, 0.08)
  for (const side of [-1, 1]) {
    for (const x of [1.44 * side]) {
      box(g, trim, x, 1.43, 1.68, 1.23, 1.35, 0.15, 0.07)
      box(g, navy, x, 1.43, 1.78, 1.02, 1.13, 0.08)
      box(g, '#5ca4bd', x, 1.22, 1.832, 1, 0.65, 0.03)
      box(g, trim, x, 1.43, 1.85, 0.07, 1.2, 0.07)
      box(g, trim, x, 0.8, 1.86, 1.37, 0.13, 0.42, 0.05)
    }
    for (const z of [-0.7, 0.65]) {
      box(g, trim, side * 2.3, 1.45, z, 0.14, 1.48, 1, 0.06)
      box(g, navy, side * 2.38, 1.45, z, 0.08, 1.23, 0.8)
    }
  }
  box(g, trim, 0, 2.88, 0, 4.99, 0.36, 3.78, 0.15)
  if (i === 0 || i === 4) {
    for (const a of [-1, 1]) {
      box(g, c, 1.29 * a, 3.55, 0, 3.14, 0.37, 4.12, 0.15).rotation.z =
        -a * 0.49
      for (let j = -2; j <= 2; j++)
        box(g, c, 1.29 * a, 3.67, j * 0.86, 3.09, 0.21, 0.14, 0.07).rotation.z =
          -a * 0.49
    }
    if (i === 0) {
      box(g, brown, 1.55, 3.98, -0.5, 0.63, 1.65, 0.72, 0.07)
      box(g, c, 1.55, 4.81, -0.5, 0.82, 0.22, 0.92)
      box(g, cream, 0, 4.24, 1.36, 2.38, 1.41, 0.36, 0.14)
      for (const a of [-1, 1])
        box(g, c, a * 0.53, 4.45, 1.56, 1.33, 0.1, 0.06).rotation.z = a * 0.56
      ball(g, c, 0, 4.07, 1.59, 0.19, 0.19, 0.07)
      box(g, c, -2.5, 0.66, 2, 0.62, 1.28, 0.61, 0.19)
      box(g, navy, -2.5, 0.93, 2.31, 0.44, 0.11, 0.05)
    } else {
      for (let k = -1; k <= 1; k++) {
        const x = k * 0.7,
          h = 4.63 - Math.abs(k) * 0.44
        tube(
          g,
          ['#ff6047', '#ffc521', '#23cfac'][k + 1],
          x,
          h - 0.74,
          0,
          0.36,
          1.58,
          0.36,
          6,
        )
        tube(g, cream, x, h + 0.32, 0, 0.085, 0.64, 0.36, 6)
        tube(g, navy, x, h + 0.72, 0, 0.01, 0.22, 0.1, 6)
      }
    }
  } else if (i === 1) {
    box(g, navy, 0, 3.52, 0, 4.52, 1.6, 3.35, 0.3)
    box(g, c, 0, 4.37, 0, 2, 0.68, 2, 0.21)
    box(g, '#ff7652', 1.55, 4.43, 0.42, 0.72, 0.26, 0.75, 0.12)
    for (const [k, col] of [cream, navy, '#369dbc', navy].entries())
      tube(g, col, 0, 3.96, 1.32 + k * 0.21, 1.03 - k * 0.16, 0.43).rotation.x =
        Math.PI / 2
    ball(g, cream, -0.21, 4.18, 2.19, 0.15, 0.15, 0.05)
    box(g, '#ffdf60', -1.55, 3.83, 1.7, 0.78, 0.43, 0.12, 0.06)
  } else if (i === 2) {
    for (let j = 0; j < 3; j++)
      box(
        g,
        [c, '#ff64bd', navy][j],
        0,
        3.1 + j * 0.27,
        0,
        5.2 - j * 0.32,
        0.35,
        3.85 - j * 0.3,
        0.12,
      )
    tube(g, navy, -0.7, 4, 0, 0.65, 0.36, 0.84)
    tube(g, cream, -0.7, 4.55, 0, 0.16, 1.15)
    ball(g, '#ff3454', -0.7, 5.13, 0, 0.69)
    for (let j = 0; j < 2; j++)
      tube(g, j ? '#f64a99' : '#ffd23b', 0.76 + j * 0.79, 4, 0.35, 0.36, 0.36)
    for (const a of [-1, 1])
      box(g, '#ff68da', a * 2.11, 1.5, 1.67, 0.13, 2.28, 0.18)
  } else if (i === 3) {
    box(g, brown, 0, 3.17, 0, 5.17, 0.49, 3.98, 0.22)
    tube(g, cream, 0, 3.51, 0, 1.48, 0.17, 1.23)
    tube(g, cream, 0, 4.09, 0, 1.08, 1.19, 0.67)
    tube(g, '#6e382f', 0, 4.7, 0, 0.94, 0.04)
    part(g, new T.TorusGeometry(0.51, 0.145, 8, 20), cream, 1.08, 4.19, 0)
    for (let j = -4; j <= 4; j++) {
      const col = j % 2 ? cream : c
      box(g, col, j * 0.53, 2.41, 2, 0.54, 0.17, 1.04).rotation.x = 0.39
      ball(g, col, j * 0.53, 2.16, 2.48, 0.27, 0.19, 0.13)
    }
  } else {
    for (const side of [-1, 1]) {
      const h = side === 1 ? 2.45 : 1.6
      tube(g, c, side * 1.38, 3 + h / 2, -0.6, 0.44, h, 0.58)
      for (let k = 1; k < 4; k++)
        tube(
          g,
          cream,
          side * 1.38,
          3 + (h * k) / 4,
          -0.6,
          0.58 - 0.035 * k,
          0.23,
        )
      tube(g, navy, side * 1.38, 3 + h, -0.6, 0.62, 0.31)
    }
    ball(g, c, 0, 3, 0.44, 1.74, 1.76, 1.55)
    tube(g, '#ffcb33', 0, 4.8, 0.44, 0.14, 0.73, 0.59)
    ball(g, '#ffe665', 0, 5.24, 0.44, 0.27)
    for (let j = 0; j < 4; j++)
      box(g, '#ffe553', 0, 3.85, 1.86, 0.21, 1.35, 0.19, 0.09).rotation.z =
        (j * Math.PI) / 4
  }
  return bake(g)
}

function sign(i: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 160
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = navy
  ctx.beginPath()
  ctx.roundRect(0, 0, 768, 160, 32)
  ctx.fill()
  ctx.fillStyle = i === 2 ? '#63ffdf' : cream
  ctx.font = '700 108px Fredoka, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(stops[i].sign, 384, 116, 720)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
export function Shop({ index: i }: { index: number }) {
  const { x, z } = stops[i]
  const model = useMemo(() => shop(i), [i])
  const label = useMemo(() => sign(i), [i])
  const hover = useNav((s) => s.hover === i)
  return (
    <group
      position={[x, 0, z]}
      rotation-y={-x * 0.021}
      onPointerOver={(e) => {
        e.stopPropagation()
        useNav.setState({ hover: i })
      }}
      onPointerOut={() => {
        if (useNav.getState().hover === i) useNav.setState({ hover: -1 })
      }}
      onClick={(e) => {
        e.stopPropagation()
        if (!useNav.getState().list) visit(i)
      }}
    >
      <primitive object={model} />
      <mesh
        position={[0, i === 3 ? 3.08 : 2.74, i === 3 ? 2.29 : 2.18]}
        rotation-x={-0.48}
        scale={hover ? 1.1 : 1}
      >
        <planeGeometry args={[4.42, 0.92]} />
        <meshBasicMaterial map={label} transparent toneMapped={false} />
      </mesh>
    </group>
  )
}
