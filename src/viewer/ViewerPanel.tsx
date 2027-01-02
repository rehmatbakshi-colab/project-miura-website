import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { cell, creaseAnglesDeg, extents, facetTiltDeg, projectedAreaOnBaseMm2 } from '../lib/miuraCore'
import { CAD_STATES, SHORT, VIEWABLE, design, effectiveAt, paramsOf, type DesignKey } from '../lib/designs'
import { Boundary, DesignGroup, useModel, type Mode, type Show } from './DesignScene'

// ---------- camera ----------
type Cmd = { az: number; pol: number; zoom: number; reset?: boolean; dist?: number; n: number }
const HOME_DIR = new THREE.Vector3(128, 108, 164)

function CameraRig({ cmd }: { cmd: Cmd }) {
  const { camera, controls } = useThree() as unknown as { camera: THREE.PerspectiveCamera; controls: { target: THREE.Vector3; update: () => void } | null }
  useEffect(() => {
    if (!controls || cmd.n === 0) return
    if (cmd.reset) { camera.position.copy(HOME_DIR).multiplyScalar(cmd.dist ?? 1); controls.target.set(0, 0, 0); controls.update(); return }
    const off = camera.position.clone().sub(controls.target)
    const sph = new THREE.Spherical().setFromVector3(off)
    sph.theta += cmd.az; sph.phi = Math.min(Math.PI - 0.05, Math.max(0.05, sph.phi + cmd.pol)); sph.radius = Math.min(900, Math.max(60, sph.radius * cmd.zoom))
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph)); controls.update()
  }, [cmd, camera, controls])
  return null
}

/** Distance factor that keeps the whole wing in view. */
export const frameFor = (w: number, l: number) => Math.max(1, Math.max(w, l) / 105)

// ---------- one design, loaded on demand ----------
export function DesignLoader(props: Omit<Parameters<typeof DesignGroup>[0], 'model'>) {
  const model = useModel(props.k)
  return <DesignGroup {...props} model={model} />
}

function Lights() {
  return (
    <>
      <color attach="background" args={['#0b1320']} />
      <ambientLight intensity={0.9} />
      <hemisphereLight args={['#bcd6ff', '#1a2433', 0.9]} />
      <directionalLight position={[120, 220, 160]} intensity={2.6} />
      <directionalLight position={[-160, 80, -140]} intensity={0.9} color="#9cc0ff" />
      <gridHelper args={[600, 60, '#2a3d57', '#16233a']} position={[0, -34, 0]} />
    </>
  )
}
export { Lights }

// ---------- fallback drawing ----------
function ProfileSVG({ k, theta }: { k: DesignKey; theta: number }) {
  const d = design(k), p = paramsOf(d)
  const { u, v, t } = cell(theta, p)
  const pts: [number, number][] = []
  for (let j = 0; j <= p.R; j++) pts.push([j * u, v * (j % 2)])
  const pts2: [number, number][] = pts.map(([x, z]) => [x + t, z])
  const span = p.R * p.b + 20, sx = 260 / span, x0 = 20, y0 = 120
  const path = (q: [number, number][]) => q.map(([x, z], n) => `${n ? 'L' : 'M'}${(x0 + x * sx).toFixed(1)} ${(y0 - z * sx * 2).toFixed(1)}`).join(' ')
  return (
    <svg viewBox="0 0 320 150" className="w-full h-full" role="img" aria-label={`Side profile of the ${SHORT[k]} array at fold angle ${theta.toFixed(1)} degrees`}>
      <path d={path(pts)} fill="none" stroke="#36C5E8" strokeWidth="2.5" />
      <path d={path(pts2)} fill="none" stroke="#93a4b8" strokeWidth="1.2" strokeDasharray="4 3" />
      <text x="20" y="144" fill="#93a4b8" fontSize="10">Side profile (y–z), zero-thickness model</text>
    </svg>
  )
}
export function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
}

function Scene({ k, theta, mode, show, cmd, reduced, onCadError, useMath }: { k: DesignKey; theta: number; mode: Mode; show: Show; cmd: Cmd; reduced: boolean; onCadError: () => void; useMath: boolean }) {
  const d = design(k), p = useMemo(() => paramsOf(d), [d])
  const common = { k, p, theta, mode, show, thickLimitDeg: d.theta_lim, onCadError }
  return (
    <>
      <Lights />
      <Boundary fallback={<DesignGroup {...common} model={null} useMath />} onError={onCadError}>
        <Suspense fallback={null}>{useMath ? <DesignGroup {...common} model={null} useMath /> : <DesignLoader {...common} useMath={false} />}</Suspense>
      </Boundary>
      <OrbitControls makeDefault enableDamping={!reduced} dampingFactor={0.12} minDistance={60} maxDistance={900} />
      <CameraRig cmd={cmd} />
    </>
  )
}

// ---------- panel ----------
const SHOW0: Show = { hinges: false, plate: false, envelope: true, body: false, dims: true }

export default function ViewerPanel({ height = 460, variant = 'full', initial = 'R2', choices }: { height?: number; variant?: 'full' | 'hero'; initial?: DesignKey; choices?: DesignKey[] }) {
  const keys = choices ?? (variant === 'hero' ? (['R1p', 'R2'] as DesignKey[]) : VIEWABLE)
  const [k, setK] = useState<DesignKey>(initial)
  const d = design(k), p = useMemo(() => paramsOf(d), [d])
  const LIMIT = d.theta_lim, STOW = d.theta_stow, IDEAL_MAX = d.alpha - 0.1
  const [theta, setTheta] = useState(STOW)
  const [mode, setMode] = useState<Mode>('cad')
  const [show, setShow] = useState<Show>(variant === 'hero' ? { ...SHOW0, dims: false } : SHOW0)
  const [playing, setPlaying] = useState(false)
  const [cmd, setCmd] = useState<Cmd>({ az: 0, pol: 0, zoom: 1, n: 0 })
  const [gl, setGl] = useState<boolean | null>(null)
  const [cadFailed, setCadFailed] = useState(false)
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const dir = useRef(-1)
  useEffect(() => { setGl(hasWebGL()) }, [])

  const max = mode === 'cad' ? LIMIT : IDEAL_MAX
  const set = useCallback((v: number) => setTheta(Math.min(max, Math.max(0, v))), [max])
  useEffect(() => { if (theta > max) setTheta(mode === 'cad' ? STOW : max) }, [mode, max, theta, STOW])
  const reframe = useCallback((th: number, key: DesignKey) => { const dd = design(key), e = extents(th, paramsOf(dd)); setCmd((c) => ({ az: 0, pol: 0, zoom: 1, reset: true, dist: frameFor(e.W, e.L), n: c.n + 1 })) }, [])
  const pick = (key: DesignKey) => { const dd = design(key); setPlaying(false); setK(key); setCadFailed(false); setTheta(dd.theta_stow); reframe(dd.theta_stow, key) }

  useEffect(() => {
    if (!playing) return
    let raf = 0, last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000; last = now
      setTheta((th) => {
        let n = th + dir.current * 12 * dt
        const hi = mode === 'cad' ? STOW : max
        if (n <= 0) { n = 0; dir.current = 1 } else if (n >= hi) { n = hi; dir.current = -1 }
        return n
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, mode, max, STOW])

  const ext = extents(theta, p), ang = creaseAnglesDeg(theta, p)
  const proj = projectedAreaOnBaseMm2(theta, p)
  const eff = effectiveAt(k, theta)
  const beyond = theta > LIMIT + 1e-9
  const nudge = (az: number, pol: number, zoom: number) => setCmd((c) => ({ az, pol, zoom, n: c.n + 1 }))
  const onKey = (e: React.KeyboardEvent) => {
    const key = e.key
    if (key === 'ArrowLeft') nudge(-0.12, 0, 1); else if (key === 'ArrowRight') nudge(0.12, 0, 1)
    else if (key === 'ArrowUp') nudge(0, -0.1, 1); else if (key === 'ArrowDown') nudge(0, 0.1, 1)
    else if (key === '+' || key === '=') nudge(0, 0, 0.88); else if (key === '-') nudge(0, 0, 1.14)
    else if (key === 'r' || key === 'R' || key === '0') reframe(theta, k)
    else return
    e.preventDefault()
  }
  const preset = (v: number) => { setPlaying(false); set(v); reframe(v, k) }
  const pctw = (v: number) => `${(v / IDEAL_MAX) * 100}%`
  const tog = (name: keyof Show) => setShow((s) => ({ ...s, [name]: !s[name] }))
  const badge = mode === 'ideal' ? 'Idealised zero-thickness surface' : cadFailed ? 'Panels built in the browser (CAD model file not loaded)' : `${SHORT[k]}: CAD facet solids`
  const home = HOME_DIR.clone().multiplyScalar(frameFor(ext.W, ext.L))

  return (
    <section aria-label={`Interactive 3D model of the ${SHORT[k]} Miura-ori array`} className={`viewer ${variant}`}>
      {keys.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Design">
          {keys.map((x) => <button key={x} type="button" className="btn" aria-pressed={k === x} onClick={() => pick(x)}>{SHORT[x]}</button>)}
        </div>
      )}
      <div className="viewport" style={{ height }} tabIndex={0} onKeyDown={onKey} aria-describedby="viewer-help" role="group" aria-roledescription="3D viewport">
        {gl === null ? null : gl ? (
          <Boundary fallback={<div className="p-4 h-full"><ProfileSVG k={k} theta={theta} /></div>}>
            <Canvas camera={{ position: home.toArray(), fov: 34, near: 1, far: 4000 }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }}>
              <Scene k={k} theta={theta} mode={mode} show={show} cmd={cmd} reduced={reduced} onCadError={() => setCadFailed(true)} useMath={cadFailed} />
            </Canvas>
          </Boundary>
        ) : (
          <div className="p-4 h-full overflow-auto flex flex-col justify-center gap-2">
            <p className="text-mute text-[.95rem]" role="status">WebGL is not available in this browser, so the 3D view cannot be drawn. The numbers and the side profile still follow the slider; the picture is a fixed render of the CAD model.</p>
            <div className="grid sm:grid-cols-2 gap-3 items-center">
              {(k === 'R1p' || k === 'R2') && (() => { const state = theta >= LIMIT / 2 ? 'stowed' : 'deployed'; return (
                <figure>
                  <img src={`${import.meta.env.BASE_URL}img/viewer/${k}_${state}.webp`} width={1000} height={465} alt={`Fixed render of the ${SHORT[k]} CAD model, ${state}`} className="w-full h-auto max-h-44 object-contain" />
                  <figcaption className="text-[.8rem] text-mute font-mono">Fixed render, {state} (does not follow the slider)</figcaption>
                </figure>) })()}
              <div className="h-36 sm:h-44"><ProfileSVG k={k} theta={theta} /></div>
            </div>
          </div>
        )}
        <div className="badge-overlay" aria-hidden="true">{badge}</div>
      </div>
      <p id="viewer-help" className="text-[.82rem] text-mute mt-2 mb-3 font-mono">Drag to rotate · scroll or pinch to zoom · right-drag to pan. Keyboard: focus the viewport, then arrow keys orbit, + and − zoom, R resets.</p>

      {!d.fits_envelope && (
        <p className="text-[.9rem] mb-3" role="alert" style={{ color: '#F0B45A' }}>{SHORT[k]} does not fit the 100 × 100 × 30 mm envelope: even at its thick-panel limit the pack is {d.W.toFixed(1)} × {d.L.toFixed(1)} mm. It is shown as the original reference.</p>
      )}

      <div className="controls">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Fold presets (CAD states)">
          {CAD_STATES.map((s) => {
            const v = s.f * STOW
            return <button key={s.id} type="button" className="btn" aria-pressed={Math.abs(theta - v) < 0.05} onClick={() => preset(v)}>{s.label} {v.toFixed(s.f === 0 ? 0 : 2)}°</button>
          })}
          <button type="button" className="btn" onClick={() => reframe(theta, k)}>Reset camera</button>
          {!reduced && <button type="button" className="btn" aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? 'Pause sweep' : 'Sweep fold'}</button>}
        </div>
        <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label="Model options">
          <button type="button" className="btn" aria-pressed={mode === 'cad'} onClick={() => setMode('cad')}>Thick panels (CAD)</button>
          <button type="button" className="btn" aria-pressed={mode === 'ideal'} onClick={() => setMode('ideal')}>Idealised surface</button>
        </div>
        {variant === 'full' && (
          <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label="Show or hide parts">
            <button type="button" className="btn" aria-pressed={show.envelope} onClick={() => tog('envelope')}>Envelope 100 × 100 × 30 mm</button>
            <button type="button" className="btn" aria-pressed={show.dims} onClick={() => tog('dims')}>Dimensions</button>
            <button type="button" className="btn" aria-pressed={show.hinges} disabled={mode !== 'cad'} onClick={() => tog('hinges')}>Hinge axes</button>
            <button type="button" className="btn" aria-pressed={show.plate} onClick={() => tog('plate')}>Mounting plate (reference)</button>
            <button type="button" className="btn" aria-pressed={show.body} onClick={() => tog('body')}>CubeSat body (reference)</button>
          </div>
        )}
        {variant === 'hero' && (
          <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label="Show or hide parts">
            <button type="button" className="btn" aria-pressed={show.envelope} onClick={() => tog('envelope')}>Envelope 100 × 100 × 30 mm</button>
            <button type="button" className="btn" aria-pressed={show.dims} onClick={() => tog('dims')}>Dimensions</button>
          </div>
        )}

        <label htmlFor="theta" className="block mt-4 font-display text-[1rem]">Fold angle θ <span className="font-mono text-cyan">{theta.toFixed(2)}°</span></label>
        <input id="theta" type="range" min={0} max={max} step={0.05} value={theta} onChange={(e) => { setPlaying(false); set(parseFloat(e.target.value)) }} aria-valuetext={`${theta.toFixed(2)} degrees`} />
        <div className="zone" aria-hidden="true">
          <div className="zone-ok" style={{ width: pctw(LIMIT) }} />
          <div className="zone-no" style={{ left: pctw(LIMIT), right: 0 }} />
          <span className="tick" style={{ left: pctw(STOW) }} />
        </div>
        <div className="zone-labels" aria-hidden="true">
          <span style={{ left: 0 }}>0° flat</span>
          <span style={{ left: pctw(STOW), transform: 'translateX(-60%)' }}>stow {STOW.toFixed(2)}°</span>
          <span style={{ right: 0 }}>{mode === 'ideal' ? `${IDEAL_MAX.toFixed(1)}°` : ''}</span>
        </div>
        {mode === 'cad' ? (
          <p className="text-[.85rem] text-mute mt-1">The slider stops at the thick-panel limit of {LIMIT.toFixed(2)}°. Beyond it the panels would collide (the CAD interference check agrees). The stowed preset keeps a 0.5° margin below the limit.</p>
        ) : beyond ? (
          <p className="text-[.9rem] mt-1" role="alert" style={{ color: '#F0B45A' }}>θ = {theta.toFixed(1)}° is above the {LIMIT.toFixed(2)}° limit. The idealised surface can reach it; the {d.T} mm panels cannot.</p>
        ) : (
          <p className="text-[.85rem] text-mute mt-1">Idealised surface: zero-thickness facets, creases drawn in cyan. It is a geometry reference, not a buildable part. The slider runs to {IDEAL_MAX.toFixed(1)}° (the zero-thickness limit is {d.alpha}°). Above {LIMIT.toFixed(2)}° the surface turns amber.</p>
        )}
      </div>

      <dl className="readout" aria-label="Geometry at the current fold angle">
        <div><dt>Design</dt><dd>{SHORT[k]}</dd></div>
        <div><dt>Fold angle θ</dt><dd>{theta.toFixed(2)}°</dd></div>
        <div><dt>Facets</dt><dd>{d.facets} ({d.R} rows × {d.C} columns)</dd></div>
        <div><dt>Width × length × height</dt><dd>{ext.W.toFixed(1)} × {ext.L.toFixed(1)} × {(ext.H + p.T).toFixed(1)} mm</dd></div>
        <div><dt>Physical area (pattern)</dt><dd>{d.A.toFixed(0)} mm²</dd></div>
        {variant === 'full' && <div><dt>Facet tilt φ</dt><dd>{facetTiltDeg(theta, p).toFixed(2)}°</dd></div>}
        {variant === 'full' && <div><dt>Crease fold ρₐ / ρ_b</dt><dd>{ang.rhoA.toFixed(1)}° / {ang.rhoB.toFixed(1)}°</dd></div>}
        {variant === 'full' && <div><dt>Projected area (base plane)</dt><dd>{proj.toFixed(0)} mm²</dd></div>}
        {variant === 'full' && <div><dt>Solar-active area</dt><dd>{d.A_active.toFixed(0)} mm²</dd></div>}
        {variant === 'full' && <div><dt>Effective illuminated active area</dt><dd>{eff == null ? 'not computed at this angle' : `${eff.toFixed(0)} mm² (sun normal to base)`}</dd></div>}
        {variant === 'full' && <div><dt>Section</dt><dd>T {d.T} mm, gap {d.g} mm, land {d.ell} mm, bevel {d.beta}°</dd></div>}
      </dl>
      {variant === 'full' && (
        <p className="text-[.85rem] text-mute mt-2 max-w-[80ch]">
          Four different areas are shown and none replaces another. Physical area is the pattern area, a fixed property of the facets. Projected area is the facet area seen from the base-plane normal at this angle, with no shading. Solar-active area is the physical area less a {2.25} mm cell margin at every edge. Effective illuminated active area is the part of the active area that is lit with the sun normal to the base, after self-shading; it was computed only at the fold angles of the power study. Height is the fold height plus the panel thickness, as in the CAD solids; the 1 mm hinge-hardware allowance counted in the stowed pack height is not drawn, and the hinge axes are visual markers, not designed hinges. Section sizes and land are placeholders{k === 'R1p' ? '' : ', and the section differs from R1′ (see the optimisation page)'}.
        </p>
      )}
    </section>
  )
}

