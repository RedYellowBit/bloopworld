import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const cream = '#fff2cf',
  navy = '#283050',
  brown = '#984e37'
export function place(
  parent: T.Object3D,
  obj: T.Object3D,
  x: number,
  y: number,
  z: number,
) {
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}
export function part(
  p: T.Object3D,
  g: T.BufferGeometry,
  c: string,
  x: number,
  y: number,
  z: number,
) {
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: c }))
  place(p, m, x, y, z)
  return m
}
export function box(
  p: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  return part(
    p,
    r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
  )
}
export function ball(
  p: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
) {
  const m = part(p, new T.SphereGeometry(1, 12, 9), c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function tube(
  p: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  b = r,
  n = 20,
) {
  return part(p, new T.CylinderGeometry(r, b, h, n), c, x, y, z)
}
// Bake static parts into one vertex-colored draw call per interactive group.
export function bake(root: T.Group) {
  const pieces: T.BufferGeometry[] = []
  root.updateMatrixWorld()
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const g: T.BufferGeometry = o.geometry.index
      ? o.geometry.toNonIndexed()
      : o.geometry.clone()
    // Quantized GLBs cannot hold world coordinates in normalized Int16 buffers.
    for (const name of ['position', 'normal']) {
      const attr = g.getAttribute(name)
      if (!attr.normalized) continue
      const values = new Float32Array(attr.count * 3)
      for (let i = 0; i < attr.count; i++) {
        values.set([attr.getX(i), attr.getY(i), attr.getZ(i)], i * 3)
      }
      g.setAttribute(name, new T.BufferAttribute(values, 3))
    }
    g.applyMatrix4(o.matrixWorld)
    g.deleteAttribute('uv')
    const a = g.getAttribute('position')
    const colors = new Float32Array(a.count * 3)
    for (let i = 0; i < a.count; i++) o.material.color.toArray(colors, i * 3)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    pieces.push(g)
  })
  const mesh = new T.Mesh(
    mergeGeometries(pieces),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
  )
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
