import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { preloadModels, useModels } from './models'
import { move } from './collision'
import { Bloops } from './Bloops'
import { collect, hunt, treasures } from '../hunt'
import * as T from 'three'
import { fail, keys, note, stops, useNav } from '../navigation'
import { Island } from './Island'
import { Shop } from './Shop'

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const taxi = ['/models/taxi.glb']
preloadModels(taxi)

function Driver() {
  const paint = useMemo(() => ({ value: false }), [])
  paint.value = hunt((s) => s.found.length === treasures.length)
  const car = useRef<T.Group>(null!)
  const [{ scene }] = useModels(taxi)
  const model = useMemo(() => {
    const m = scene.clone()
    const bounds = new T.Box3().setFromObject(m)
    const scale = 2.16 / (bounds.max.z - bounds.min.z)
    m.scale.multiplyScalar(scale)
    m.position.y = -bounds.min.y * scale
    m.traverse((o) => {
      o.castShadow = true
      if (o instanceof T.Mesh) {
        const mat = o.material.clone() as T.MeshStandardMaterial
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.mint = paint
          shader.fragmentShader =
            'uniform bool mint;\n' +
            shader.fragmentShader.replace(
              '#include <map_fragment>',
              `#include <map_fragment>
            if(mint && diffuseColor.r > 0.45 && diffuseColor.g > 0.15 && diffuseColor.b < 0.18)
              diffuseColor.rgb = vec3(.015,.89,.65);
          `,
            )
        }
        o.material = mat
      }
    })
    return m
  }, [scene, paint])
  const { camera, size } = useThree()
  const { selected, reset, list } = useNav()
  const state = useRef({
    x: -3.25,
    z: -0.9,
    angle: -Math.PI / 2,
    speed: 0,
    follow: false,
    init: true,
  })
  const target = useMemo(() => new T.Vector3(), [])
  useEffect(() => {
    Object.assign(state.current, {
      angle: -Math.PI / 2,
      speed: 0,
      follow: false,
    })
    state.current.x = -3.25
    state.current.z = -0.9
    useNav.setState({ ready: true, near: -1 })
  }, [reset])
  useFrame(({ gl }, delta) => {
    if (!car.current) return
    const dt = Math.min(0.05, delta),
      s = state.current
    const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    const throttle = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown')
    const turn = held('KeyA', 'ArrowLeft') - held('KeyD', 'ArrowRight')
    if ((throttle || turn) && !s.follow) {
      s.follow = true
      useNav.setState({ driving: true })
    }
    const stop = selected >= 0 || list || keys.has('Space')
    s.speed = T.MathUtils.damp(
      s.speed,
      stop ? 0 : throttle * 6.5,
      stop ? 16 : throttle ? 2.5 : 4.4,
      dt,
    )
    s.angle += turn * dt * 2.45 * (s.speed < -0.2 ? -1 : 1)
    const p = s
    // Reuse the stationary shadow map until the taxi moves or turns.
    gl.shadowMap.autoUpdate = false
    if (
      s.init ||
      turn ||
      Math.abs(s.speed) > 0.001 ||
      car.current.position.x !== p.x ||
      car.current.position.z !== p.z
    )
      gl.shadowMap.needsUpdate = true
    if (Math.abs(s.speed) > 0.001)
      move(
        p,
        -Math.sin(s.angle) * s.speed * dt,
        -Math.cos(s.angle) * s.speed * dt,
      )
    if (!stop)
      for (const t of treasures)
        if (Math.hypot(p.x - t.x, p.z - t.z) < 1.36) collect(t.id)
    car.current.position.x = p.x
    car.current.position.z = p.z
    car.current.rotation.y = s.angle + Math.PI
    car.current.rotation.z = turn * s.speed * 0.011
    car.current.position.y = 0.06 + (Math.abs(p.x + 6.3) < 1.61 ? 0.11 : 0)
    const near = stops.findIndex((b) => Math.hypot(b.x - p.x, b.z - p.z) < 4.65)
    if (near !== useNav.getState().near) {
      useNav.setState({ near })
      if (near >= 0) note(510)
    }
    const shop = stops[selected],
      aspect = size.width / size.height
    const span = shop
      ? Math.max(11.5, 9 / aspect)
      : s.follow
        ? Math.max(15, 12 / aspect)
        : Math.max(24.5, 43 / aspect)
    const k = s.init || reduced.matches ? 1 : 1 - Math.exp(-dt * 5)
    target.set(
      shop ? shop.x : s.follow ? p.x : 0,
      shop ? 2 : 1.1,
      shop ? shop.z : s.follow ? p.z : 0,
    )
    const old = -camera.rotation.x
    const tilt = T.MathUtils.lerp(
      old,
      shop ? 0.56 : s.follow ? 1.04 : aspect < 0.8 ? 0.89 : 0.71,
      k,
    )
    camera.position.y -= 55 * Math.sin(old)
    camera.position.z -= 55 * Math.cos(old)
    camera.position.lerp(target, k)
    camera.position.y += 55 * Math.sin(tilt)
    camera.position.z += 55 * Math.cos(tilt)
    camera.rotation.set(-tilt, 0, 0)
    camera.zoom = T.MathUtils.lerp(camera.zoom, size.height / span, k)
    camera.updateProjectionMatrix()
    s.init = false
  })
  return (
    <group ref={car}>
      <primitive object={model} />
    </group>
  )
}
export default function World() {
  const { hover, list } = useNav()
  const shadowSize = window.innerWidth < 750 ? 1024 : 2048
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 37, 42], near: 0.1, far: 130 }}
      style={{
        cursor: hover >= 0 ? 'pointer' : 'default',
        visibility: list ? 'hidden' : 'visible',
      }}
      frameloop={list ? 'never' : 'always'}
      shadows="percentage"
      dpr={[
        1,
        window.innerWidth < 750
          ? 1.15
          : Math.min(
              1.45,
              Math.max(
                1,
                Math.sqrt(1900000 / (window.innerWidth * window.innerHeight)),
              ),
            ),
      ]}
      gl={{ antialias: true, toneMapping: T.NoToneMapping }}
      onCreated={({ gl }) =>
        gl.domElement.addEventListener('webglcontextlost', fail)
      }
    >
      <color attach="background" args={['#72dded']} />
      <hemisphereLight intensity={1.78} color="#fffaff" groundColor="#ffdec9" />
      <directionalLight
        castShadow
        position={[-16, 28, 12]}
        intensity={2.05}
        color="#fff0ce"
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-23}
        shadow-camera-right={23}
        shadow-camera-top={21}
        shadow-camera-bottom={-21}
        shadow-camera-far={70}
        shadow-normalBias={0.035}
        shadow-bias={-0.00015}
      />
      <Suspense fallback={null}>
        <Bloops />
        <Island />
        {stops.map((_, i) => (
          <Shop index={i} key={i} />
        ))}
        <Driver />
      </Suspense>
    </Canvas>
  )
}
