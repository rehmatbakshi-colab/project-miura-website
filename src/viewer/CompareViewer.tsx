// Baseline R1′ and optimised R2 in one scene, folded together. One slider sets the fold as a fraction of each design's own stow angle
// (0 = deployed, 1 = stowed), so both panels pass through the same four CAD states.
import { Suspense, useEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { extents } from '../lib/miuraCore'
import { BASELINE, CAD_STATES, SELECTED, SHORT, paramsOf } from '../lib/designs'
import { Boundary, type Show } from './DesignScene'
import { DesignLoader, Lights, hasWebGL } from './ViewerPanel'

const DX = 105
const pa = paramsOf(BASELINE), pb = paramsOf(SELECTED)
const HOME = new THREE.Vector3(128, 150, 460)

function ResetRig({ n }: { n: number }) {
  const { camera, controls } = useThree() as unknown as { camera: THREE.PerspectiveCamera; controls: { target: THREE.Vector3; update: () => void } | null }
  useEffect(() => { if (!controls || n === 0) return; camera.position.copy(HOME); controls.target.set(0, 0, 0); controls.update() }, [n, camera, controls])
  return null
}

export default function CompareViewer({ height = 460 }: { height?: number }) {
  const [f, setF] = useState(1)
  const [show, setShow] = useState<Show>({ hinges: false, plate: false, envelope: true, body: false, dims: true })
  const [gl, setGl] = useState<boolean | null>(null)
  const [reset, setReset] = useState(0)
  const [failed, setFailed] = useState(false)
  useEffect(() => { setGl(hasWebGL()) }, [])
  const ta = f * BASELINE.theta_stow, tb = f * SELECTED.theta_stow
  const ea = extents(ta, pa), eb = extents(tb, pb)
  const tog = (n: keyof Show) => setShow((s) => ({ ...s, [n]: !s[n] }))
  const common = { mode: 'cad' as const, show, useMath: failed, onCadError: () => setFailed(true) }
  return (
    <section aria-label="Baseline R1′ and optimised R2 side by side" className="viewer full">
      <div className="viewport" style={{ height }} tabIndex={0} role="group" aria-roledescription="3D viewport" aria-describedby="compare-help">
        {gl === null ? null : gl ? (
          <Boundary fallback={<div className="p-4 text-mute" role="status">The 3D view could not start. The table below has the same numbers.</div>}>
            <Canvas camera={{ position: HOME.toArray(), fov: 34, near: 1, far: 5000 }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }}>
              <Lights />
              <Suspense fallback={null}>
                <DesignLoader k="R1p" p={pa} theta={ta} thickLimitDeg={BASELINE.theta_lim} x={-DX} label={SHORT.R1p} {...common} />
                <DesignLoader k="R2" p={pb} theta={tb} thickLimitDeg={SELECTED.theta_lim} x={DX} label={SHORT.R2} {...common} />
              </Suspense>
              <OrbitControls makeDefault enableDamping minDistance={80} maxDistance={1200} />
              <ResetRig n={reset} />
            </Canvas>
          </Boundary>
        ) : (
          <div className="p-4 h-full flex flex-col justify-center" role="status"><p className="text-mute">WebGL is not available in this browser, so the 3D view cannot be drawn. The table below has the same numbers.</p></div>
        )}
        <div className="badge-overlay" aria-hidden="true">Thick-panel CAD solids, both designs at the same fold fraction</div>
      </div>
      <p id="compare-help" className="text-[.82rem] text-mute mt-2 mb-3 font-mono">Drag to rotate · scroll or pinch to zoom · right-drag to pan.</p>
      <div className="controls">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Fold presets (CAD states)">
          {CAD_STATES.map((s) => <button key={s.id} type="button" className="btn" aria-pressed={Math.abs(f - s.f) < 1e-6} onClick={() => setF(s.f)}>{s.label}</button>)}
          <button type="button" className="btn" onClick={() => setReset((n) => n + 1)}>Reset camera</button>
        </div>
        <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label="Show or hide parts">
          <button type="button" className="btn" aria-pressed={show.envelope} onClick={() => tog('envelope')}>Envelope 100 × 100 × 30 mm</button>
          <button type="button" className="btn" aria-pressed={show.dims} onClick={() => tog('dims')}>Dimensions</button>
          <button type="button" className="btn" aria-pressed={show.hinges} onClick={() => tog('hinges')}>Hinge axes</button>
          <button type="button" className="btn" aria-pressed={show.plate} onClick={() => tog('plate')}>Mounting plate (reference)</button>
        </div>
        <label htmlFor="fold-frac" className="block mt-4 font-display text-[1rem]">Fold fraction <span className="font-mono text-cyan">{(f * 100).toFixed(0)}%</span> <span className="text-mute text-[.9rem]">(0% deployed, 100% stowed)</span></label>
        <input id="fold-frac" type="range" min={0} max={1} step={0.005} value={f} onChange={(e) => setF(parseFloat(e.target.value))} aria-valuetext={`${(f * 100).toFixed(0)} percent folded`} />
      </div>
      <dl className="readout" aria-label="Both designs at the current fold fraction">
        <div><dt>R1′ fold angle</dt><dd>{ta.toFixed(2)}° of {BASELINE.theta_stow.toFixed(2)}°</dd></div>
        <div><dt>R1′ width × length × height</dt><dd>{ea.W.toFixed(1)} × {ea.L.toFixed(1)} × {(ea.H + pa.T).toFixed(1)} mm</dd></div>
        <div><dt>R2 fold angle</dt><dd>{tb.toFixed(2)}° of {SELECTED.theta_stow.toFixed(2)}°</dd></div>
        <div><dt>R2 width × length × height</dt><dd>{eb.W.toFixed(1)} × {eb.L.toFixed(1)} × {(eb.H + pb.T).toFixed(1)} mm</dd></div>
      </dl>
    </section>
  )
}
