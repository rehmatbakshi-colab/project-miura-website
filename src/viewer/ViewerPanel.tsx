import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { R1P, cell, creaseAnglesDeg, extents, facetTiltDeg, facets, idealPowerNormalW, projectedAreaOnBaseMm2, thickFacetTriangles, thickLimit } from '../lib/miuraCore'

const LIMIT = thickLimit().limitDeg
const STOW = LIMIT - 0.5
const IDEAL_MAX = 55.9
type Mode = 'thick' | 'ideal'

// ---------- geometry ----------
function buildSolid(theta: number) {
  const top: number[] = [], rest: number[] = []
  for (const f of facets(theta)) {
    const t = thickFacetTriangles(f)
    top.push(...t.top); rest.push(...t.side, ...t.back)
  }
  const mk = (a: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g }
  return { top: mk(top), rest: mk(rest) }
}
function buildIdeal(theta: number) {
  const pos: number[] = [], edge: number[] = []
  for (const f of facets(theta)) {
    const [q0, q1, q2, q3] = f.q
    const tri = (a: number[], b: number[], c: number[]) => {
      const n = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c), new THREE.Vector3(...a)))
      if (n.dot(new THREE.Vector3(...f.n)) >= 0) pos.push(...a, ...b, ...c); else pos.push(...a, ...c, ...b)
    }
    tri(q0, q1, q2); tri(q0, q2, q3)
    for (let k = 0; k < 4; k++) edge.push(...f.q[k], ...f.q[(k + 1) % 4])
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals()
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(edge, 3))
  return { surf: g, edges: e }
}

// ---------- scene ----------
type Cmd = { az: number; pol: number; zoom: number; reset?: boolean }
const HOME_POS = new THREE.Vector3(128, 108, 164)

function CameraRig({ cmd }: { cmd: Cmd & { n: number } }) {
  const { camera, controls } = useThree() as unknown as { camera: THREE.PerspectiveCamera; controls: { target: THREE.Vector3; update: () => void } | null }
  useEffect(() => {
    if (!controls || cmd.n === 0) return
    if (cmd.reset) { camera.position.copy(HOME_POS); controls.target.set(0, 0, 0); controls.update(); return }
    const off = camera.position.clone().sub(controls.target)
    const sph = new THREE.Spherical().setFromVector3(off)
    sph.theta += cmd.az; sph.phi = Math.min(Math.PI - 0.05, Math.max(0.05, sph.phi + cmd.pol)); sph.radius = Math.min(700, Math.max(60, sph.radius * cmd.zoom))
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph)); controls.update()
  }, [cmd, camera, controls])
  return null
}

function Scene({ theta, mode, envelope, cmd, reduced }: { theta: number; mode: Mode; envelope: boolean; cmd: Cmd & { n: number }; reduced: boolean }) {
  const solid = useMemo(() => (mode === 'thick' ? buildSolid(theta) : null), [theta, mode])
  const ideal = useMemo(() => (mode === 'ideal' ? buildIdeal(theta) : null), [theta, mode])
  useEffect(() => () => { solid?.top.dispose(); solid?.rest.dispose() }, [solid])
  useEffect(() => () => { ideal?.surf.dispose(); ideal?.edges.dispose() }, [ideal])
  const { W, L, H } = extents(theta)
  const env = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(100, 30, 100)), [])
  const beyond = mode === 'ideal' && theta > LIMIT
  return (
    <>
      <color attach="background" args={['#0b1320']} />
      <ambientLight intensity={0.9} />
      <hemisphereLight args={['#bcd6ff', '#1a2433', 0.9]} />
      <directionalLight position={[120, 220, 160]} intensity={2.6} />
      <directionalLight position={[-160, 80, -140]} intensity={0.9} color="#9cc0ff" />
      <gridHelper args={[360, 36, '#2a3d57', '#16233a']} position={[0, -34, 0]} />
      <group rotation={[-Math.PI / 2, 0, 0]}>
        <group position={[-W / 2, -L / 2, -H / 2]}>
          {solid && (
            <>
              <mesh geometry={solid.top}><meshStandardMaterial color="#1d4f7a" metalness={0.35} roughness={0.38} emissive="#0a2a45" emissiveIntensity={0.55} side={THREE.DoubleSide} /></mesh>
              <mesh geometry={solid.rest}><meshStandardMaterial color="#b4c0cd" metalness={0.55} roughness={0.5} side={THREE.DoubleSide} /></mesh>
            </>
          )}
          {ideal && (
            <>
              <mesh geometry={ideal.surf}><meshStandardMaterial color={beyond ? '#8a5a2a' : '#1d4f7a'} metalness={0.2} roughness={0.55} emissive={beyond ? '#3a2208' : '#0a2a45'} emissiveIntensity={0.6} side={THREE.DoubleSide} flatShading /></mesh>
              <lineSegments geometry={ideal.edges}><lineBasicMaterial color={beyond ? '#F0B45A' : '#36C5E8'} /></lineSegments>
            </>
          )}
        </group>
      </group>
      {envelope && (
        <lineSegments geometry={env} position={[0, -H / 2 + 15, 0]}><lineBasicMaterial color="#F0B45A" transparent opacity={0.75} /></lineSegments>
      )}
      <OrbitControls makeDefault enableDamping={!reduced} dampingFactor={0.12} minDistance={60} maxDistance={700} />
      <CameraRig cmd={cmd} />
    </>
  )
}

// ---------- fallback + error boundary ----------
function ProfileSVG({ theta }: { theta: number }) {
  const { u, v, t } = cell(theta)
  const pts: [number, number][] = []
  for (let j = 0; j <= R1P.R; j++) pts.push([j * u, v * (j % 2)])
  const pts2: [number, number][] = pts.map(([x, z]) => [x + t, z])
  const sx = 260 / (R1P.R * 30 + 20), x0 = 20, y0 = 120
  const path = (p: [number, number][]) => p.map(([x, z], k) => `${k ? 'L' : 'M'}${(x0 + x * sx).toFixed(1)} ${(y0 - z * sx * 2).toFixed(1)}`).join(' ')
  return (
    <svg viewBox="0 0 320 150" className="w-full h-full" role="img" aria-label={`Side profile of the folded array at fold angle ${theta.toFixed(1)} degrees`}>
      <path d={path(pts)} fill="none" stroke="#36C5E8" strokeWidth="2.5" />
      <path d={path(pts2)} fill="none" stroke="#93a4b8" strokeWidth="1.2" strokeDasharray="4 3" />
      <text x="20" y="144" fill="#93a4b8" fontSize="10">Side profile (y–z), zero-thickness model</text>
    </svg>
  )
}
class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { err: boolean }> {
  state = { err: false }
  static getDerivedStateFromError() { return { err: true } }
  render() { return this.state.err ? this.props.fallback : this.props.children }
}
function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
}

// ---------- panel ----------
export default function ViewerPanel({ height = 460, variant = 'full' }: { height?: number; variant?: 'full' | 'hero' }) {
  const [theta, setTheta] = useState(STOW)
  const [mode, setMode] = useState<Mode>('thick')
  const [envelope, setEnvelope] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [cmd, setCmd] = useState<Cmd & { n: number }>({ az: 0, pol: 0, zoom: 1, n: 0 })
  const [gl, setGl] = useState<boolean | null>(null)
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const dir = useRef(-1)
  useEffect(() => { setGl(hasWebGL()) }, [])

  const max = mode === 'thick' ? LIMIT : IDEAL_MAX
  const set = useCallback((v: number) => setTheta(Math.min(max, Math.max(0, v))), [max])
  useEffect(() => { if (theta > max) setTheta(mode === 'thick' ? STOW : max) }, [mode, max, theta])

  // optional sweep animation (user-triggered)
  useEffect(() => {
    if (!playing) return
    let raf = 0, last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000; last = now
      setTheta((th) => {
        let n = th + dir.current * 12 * dt
        const hi = mode === 'thick' ? STOW : max
        if (n <= 0) { n = 0; dir.current = 1 } else if (n >= hi) { n = hi; dir.current = -1 }
        return n
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, mode, max])

  const ext = extents(theta), ang = creaseAnglesDeg(theta)
  const areaMm2 = projectedAreaOnBaseMm2(theta), power = idealPowerNormalW(theta)
  const beyond = theta > LIMIT + 1e-9
  const nudge = (az: number, pol: number, zoom: number) => setCmd((c) => ({ az, pol, zoom, n: c.n + 1 }))
  const onKey = (e: React.KeyboardEvent) => {
    const k = e.key
    if (k === 'ArrowLeft') nudge(-0.12, 0, 1); else if (k === 'ArrowRight') nudge(0.12, 0, 1)
    else if (k === 'ArrowUp') nudge(0, -0.1, 1); else if (k === 'ArrowDown') nudge(0, 0.1, 1)
    else if (k === '+' || k === '=') nudge(0, 0, 0.88); else if (k === '-') nudge(0, 0, 1.14)
    else if (k === 'r' || k === 'R' || k === '0') setCmd((c) => ({ az: 0, pol: 0, zoom: 1, reset: true, n: c.n + 1 }))
    else return
    e.preventDefault()
  }
  const preset = (v: number) => { setPlaying(false); set(v) }
  const pct = (v: number) => `${(v / IDEAL_MAX) * 100}%`

  return (
    <section aria-label="Interactive 3D model of the R1′ Miura-ori array" className={`viewer ${variant}`}>
      <div className="viewport" style={{ height }} tabIndex={0} onKeyDown={onKey} aria-describedby="viewer-help" role="group" aria-roledescription="3D viewport">
        {gl === null ? null : gl ? (
          <Boundary fallback={<div className="p-4"><ProfileSVG theta={theta} /></div>}>
            <Canvas camera={{ position: HOME_POS.toArray(), fov: 34, near: 1, far: 3000 }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }}>
              <Scene theta={theta} mode={mode} envelope={envelope} cmd={cmd} reduced={reduced} />
            </Canvas>
          </Boundary>
        ) : (
          <div className="p-4 h-full flex flex-col justify-center" role="status">
            <p className="text-mute text-[.95rem] mb-2">WebGL is not available in this browser, so the 3D view cannot be drawn. The numbers and the side profile below still follow the slider.</p>
            <div className="h-44"><ProfileSVG theta={theta} /></div>
          </div>
        )}
        <div className="badge-overlay" aria-hidden="true">{mode === 'thick' ? 'Thick-panel model (placeholder section)' : 'Idealised zero-thickness surface'}</div>
      </div>
      <p id="viewer-help" className="text-[.82rem] text-mute mt-2 mb-3 font-mono">Drag to rotate · scroll or pinch to zoom · right-drag to pan. Keyboard: focus the viewport, then arrow keys orbit, + and − zoom, R resets.</p>

      <div className="controls">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Fold presets">
          <button type="button" className="btn" aria-pressed={Math.abs(theta - STOW) < 0.05} onClick={() => preset(STOW)}>Stowed {STOW.toFixed(2)}°</button>
          <button type="button" className="btn" aria-pressed={Math.abs(theta - 25) < 0.05} onClick={() => preset(25)}>Intermediate 25°</button>
          <button type="button" className="btn" aria-pressed={theta < 0.05} onClick={() => preset(0)}>Deployed 0°</button>
          <button type="button" className="btn" onClick={() => setCmd((c) => ({ az: 0, pol: 0, zoom: 1, reset: true, n: c.n + 1 }))}>Reset camera</button>
          {!reduced && <button type="button" className="btn" aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? 'Pause sweep' : 'Sweep fold'}</button>}
        </div>
        <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label="Model options">
          <button type="button" className="btn" aria-pressed={mode === 'thick'} onClick={() => setMode('thick')}>Thick panels</button>
          <button type="button" className="btn" aria-pressed={mode === 'ideal'} onClick={() => setMode('ideal')}>Idealised surface</button>
          <button type="button" className="btn" aria-pressed={envelope} onClick={() => setEnvelope(!envelope)}>Show 100 × 100 × 30 mm envelope</button>
        </div>

        <label htmlFor="theta" className="block mt-4 font-display text-[1rem]">Fold angle θ <span className="font-mono text-cyan">{theta.toFixed(2)}°</span></label>
        <input id="theta" type="range" min={0} max={max} step={0.05} value={theta} onChange={(e) => { setPlaying(false); set(parseFloat(e.target.value)) }} aria-valuetext={`${theta.toFixed(2)} degrees`} />
        <div className="zone" aria-hidden="true">
          <div className="zone-ok" style={{ width: pct(LIMIT) }} />
          <div className="zone-no" style={{ left: pct(LIMIT), right: 0 }} />
          <span className="tick" style={{ left: pct(STOW) }} />
        </div>
        <div className="zone-labels" aria-hidden="true">
          <span style={{ left: 0 }}>0° flat</span>
          <span style={{ left: pct(STOW), transform: 'translateX(-60%)' }}>stow {STOW.toFixed(2)}°</span>
          <span style={{ right: 0 }}>{mode === 'ideal' ? '55.9°' : ''}</span>
        </div>
        {mode === 'thick' ? (
          <p className="text-[.85rem] text-mute mt-1">The slider stops at the thick-panel limit of {LIMIT.toFixed(2)}°. Beyond it the panels would collide. The stowed preset keeps a 0.5° margin below the limit.</p>
        ) : beyond ? (
          <p className="text-[.9rem] mt-1" role="alert" style={{ color: '#F0B45A' }}>θ = {theta.toFixed(1)}° is above the {LIMIT.toFixed(2)}° limit. The idealised surface can reach it; the 1 mm R1′ panels cannot.</p>
        ) : (
          <p className="text-[.85rem] text-mute mt-1">Idealised surface: zero-thickness facets, creases drawn in cyan. It is a geometry reference, not a buildable part. The slider runs to 55.9° (the zero-thickness limit is 56°). Above {LIMIT.toFixed(2)}° the surface turns amber.</p>
        )}
      </div>

      <dl className="readout" aria-label="Geometry at the current fold angle">
        <div><dt>Fold angle θ</dt><dd>{theta.toFixed(2)}°</dd></div>
        <div><dt>Facet tilt φ</dt><dd>{facetTiltDeg(theta).toFixed(2)}°</dd></div>
        <div><dt>Crease fold ρₐ / ρ_b</dt><dd>{ang.rhoA.toFixed(1)}° / {ang.rhoB.toFixed(1)}°</dd></div>
        <div><dt>Width × length × height</dt><dd>{ext.W.toFixed(1)} × {ext.L.toFixed(1)} × {ext.H.toFixed(1)} mm</dd></div>
        {variant === 'full' && <div><dt>Projected area (base plane)</dt><dd>{areaMm2.toFixed(0)} mm² ({(areaMm2 / 100).toFixed(1)} cm²)</dd></div>}
        {variant === 'full' && <div><dt>Ideal power, sun normal to base</dt><dd>{power.toFixed(2)} W</dd></div>}
        {variant === 'full' && <div><dt>Model</dt><dd>{mode === 'thick' ? 'T 1 mm, gap 0.5 mm, land 0.1 mm, bevel 70°' : 'zero thickness'}</dd></div>}
      </dl>
      {variant === 'full' && (
        <p className="text-[.85rem] text-mute mt-2 max-w-[80ch]">
          Height is the kinematic fold height; the hinge-hardware allowance (1 mm) is not drawn. Projected area is the sum of facet area × |cos| of the facet tilt, with no shading. Ideal power uses 1361 W/m² and 28% cell efficiency (unverified), with no packing or wiring losses. Section sizes and land are placeholders, so the thick-panel drawing is illustrative of the limit mechanism, not a manufacturing model.
        </p>
      )}
    </section>
  )
}

