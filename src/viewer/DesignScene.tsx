// Three.js scene for one design. The panels are the CAD facet solids (public/models/<key>_facet_t*.glb, exported from the OpenCascade model),
// instanced once per facet and posed by the TypeScript kinematics, which scripts/check-cad.mjs compares with the poses exported from CAD.
// If a model file cannot be loaded, the panels fall back to solids built in the browser from the same section (thickFacetTriangles).
import { Component, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useLoader } from '@react-three/fiber'
import { Html, Line } from '@react-three/drei'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as THREE from 'three'
import { extents, facetFrames, facets, thickFacetTriangles, vertices, type Params } from '../lib/miuraCore'
import type { DesignKey } from '../lib/designs'

export type Mode = 'cad' | 'ideal'
export type Show = { hinges: boolean; plate: boolean; envelope: boolean; body: boolean; dims: boolean }
export type ModelFile = {
  name: string; theta_stow: number; theta_lim: number
  types: { id: number; glb: string; poly: [number, number][] }[]
  facets: { i: number; j: number; t: number }[]
  hinges: { kind: string; v0: [number, number]; v1: [number, number] }[]
  pin_radius: number; pin_end_gap: number
}
const BASE = import.meta.env.BASE_URL

// ---------- suspense-style loader for the design file ----------
type Entry = { status: 'pending' | 'done' | 'error'; value: unknown; promise: Promise<void> }
const cache = new Map<string, Entry>()
export function useModel(key: DesignKey): ModelFile {
  let e = cache.get(key)
  if (!e) {
    const en: Entry = { status: 'pending', value: null, promise: Promise.resolve() }
    en.promise = fetch(`${BASE}models/${key}.json`).then((r) => { if (!r.ok) throw new Error(`model ${key}: HTTP ${r.status}`); return r.json() })
      .then((v) => { en.status = 'done'; en.value = v }, (err) => { en.status = 'error'; en.value = err })
    cache.set(key, en); e = en
  }
  if (e.status === 'pending') throw e.promise
  if (e.status === 'error') { cache.delete(key); throw e.value }
  return e.value as ModelFile
}

/** Error boundary used inside and outside the canvas. */
export class Boundary extends Component<{ fallback: ReactNode; onError?: () => void; children: ReactNode }, { err: boolean }> {
  state = { err: false }
  static getDerivedStateFromError() { return { err: true } }
  componentDidCatch() { this.props.onError?.() }
  render() { return this.state.err ? this.props.fallback : this.props.children }
}

// ---------- colours ----------
const CELL = '#1d4f7a', CELL_EMISSIVE = '#0a2a45', METAL = '#b4c0cd', PIN = '#F0B45A', CYAN = '#36C5E8'

// ---------- geometry helpers ----------
/** Splits a CAD facet solid into the top face (cell side, z = 0 in the facet frame) and the rest (land, bevel, back). */
function splitFacet(gltf: GLTF) {
  let mesh: THREE.Mesh | null = null
  gltf.scene.traverse((o) => { if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh })
  if (!mesh) throw new Error('facet model has no mesh')
  const g = (mesh as THREE.Mesh).geometry.toNonIndexed(); const pos = g.getAttribute('position')
  const top: number[] = [], rest: number[] = []
  for (let t = 0; t < pos.count; t += 3) {
    const zs = [pos.getZ(t), pos.getZ(t + 1), pos.getZ(t + 2)]
    const dst = Math.max(Math.abs(zs[0]), Math.abs(zs[1]), Math.abs(zs[2])) < 1e-4 ? top : rest
    for (let k = 0; k < 3; k++) dst.push(pos.getX(t + k), pos.getY(t + k), pos.getZ(t + k))
  }
  const mk = (a: number[]) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); b.computeVertexNormals(); return b }
  g.dispose()
  return { top: mk(top), rest: mk(rest) }
}
const vec = (v: [number, number, number]) => new THREE.Vector3(v[0], v[1], v[2])

// ---------- panels from CAD ----------
function PanelsCad({ model, p, theta }: { model: ModelFile; p: Params; theta: number }) {
  const gltfs = useLoader(GLTFLoader, model.types.map((t) => `${BASE}models/${t.glb}`)) as GLTF[]
  const parts = useMemo(() => gltfs.map(splitFacet), [gltfs])
  useEffect(() => () => parts.forEach((x) => { x.top.dispose(); x.rest.dispose() }), [parts])
  const idx = useMemo(() => model.types.map((t) => model.facets.filter((f) => f.t === t.id).map((f) => f.i * p.R + f.j)), [model, p.R])
  const tops = useRef<(THREE.InstancedMesh | null)[]>([]), rests = useRef<(THREE.InstancedMesh | null)[]>([])
  useLayoutEffect(() => {
    const fr = facetFrames(theta, p), m = new THREE.Matrix4()
    idx.forEach((list, k) => {
      list.forEach((fi, n) => {
        const F = fr[fi]; m.makeBasis(vec(F.f1), vec(F.f2), vec(F.n)).setPosition(F.q0[0], F.q0[1], F.q0[2])
        tops.current[k]?.setMatrixAt(n, m); rests.current[k]?.setMatrixAt(n, m)
      })
      for (const r of [tops.current[k], rests.current[k]]) if (r) r.instanceMatrix.needsUpdate = true
    })
  }, [theta, p, idx])
  return (
    <group>
      {parts.map((x, k) => (
        <group key={k}>
          <instancedMesh ref={(r) => { tops.current[k] = r }} args={[x.top, undefined, idx[k].length]} frustumCulled={false}>
            <meshStandardMaterial color={CELL} metalness={0.35} roughness={0.38} emissive={CELL_EMISSIVE} emissiveIntensity={0.55} side={THREE.DoubleSide} />
          </instancedMesh>
          <instancedMesh ref={(r) => { rests.current[k] = r }} args={[x.rest, undefined, idx[k].length]} frustumCulled={false}>
            <meshStandardMaterial color={METAL} metalness={0.55} roughness={0.5} side={THREE.DoubleSide} />
          </instancedMesh>
        </group>
      ))}
    </group>
  )
}

// ---------- fallback panels built in the browser from the same section ----------
function PanelsMath({ p, theta }: { p: Params; theta: number }) {
  const g = useMemo(() => {
    const top: number[] = [], rest: number[] = []
    for (const f of facets(theta, p)) { const t = thickFacetTriangles(f, p); top.push(...t.top); rest.push(...t.side, ...t.back) }
    const mk = (a: number[]) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); b.computeVertexNormals(); return b }
    return { top: mk(top), rest: mk(rest) }
  }, [theta, p])
  useEffect(() => () => { g.top.dispose(); g.rest.dispose() }, [g])
  return (
    <>
      <mesh geometry={g.top}><meshStandardMaterial color={CELL} metalness={0.35} roughness={0.38} emissive={CELL_EMISSIVE} emissiveIntensity={0.55} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={g.rest}><meshStandardMaterial color={METAL} metalness={0.55} roughness={0.5} side={THREE.DoubleSide} /></mesh>
    </>
  )
}

// ---------- idealised zero-thickness surface ----------
function Ideal({ p, theta, beyond }: { p: Params; theta: number; beyond: boolean }) {
  const g = useMemo(() => {
    const pos: number[] = [], edge: number[] = []
    for (const f of facets(theta, p)) {
      const [q0, q1, q2, q3] = f.q, n = new THREE.Vector3(...f.n)
      const tri = (a: number[], b: number[], c: number[]) => {
        const nn = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c), new THREE.Vector3(...a)))
        if (nn.dot(n) >= 0) pos.push(...a, ...b, ...c); else pos.push(...a, ...c, ...b)
      }
      tri(q0, q1, q2); tri(q0, q2, q3)
      for (let k = 0; k < 4; k++) edge.push(...f.q[k], ...f.q[(k + 1) % 4])
    }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.computeVertexNormals()
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(edge, 3))
    return { s, e }
  }, [theta, p])
  useEffect(() => () => { g.s.dispose(); g.e.dispose() }, [g])
  return (
    <>
      <mesh geometry={g.s}><meshStandardMaterial color={beyond ? '#8a5a2a' : CELL} metalness={0.2} roughness={0.55} emissive={beyond ? '#3a2208' : CELL_EMISSIVE} emissiveIntensity={0.6} side={THREE.DoubleSide} flatShading /></mesh>
      <lineSegments geometry={g.e}><lineBasicMaterial color={beyond ? PIN : CYAN} /></lineSegments>
    </>
  )
}

// ---------- hinge axes (visual markers only; no hinge hardware is designed) ----------
function Pins({ model, p, theta }: { model: ModelFile; p: Params; theta: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 8), [])
  useEffect(() => () => geo.dispose(), [geo])
  useLayoutEffect(() => {
    const P = vertices(theta, p), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
    model.hinges.forEach((h, n) => {
      const a = vec(P[h.v0[0]][h.v0[1]]), b = vec(P[h.v1[0]][h.v1[1]]), d = new THREE.Vector3().subVectors(b, a), len = d.length() - 2 * model.pin_end_gap
      d.normalize(); q.setFromUnitVectors(up, d)
      m.compose(a.add(b).multiplyScalar(0.5), q, new THREE.Vector3(model.pin_radius, Math.max(0.1, len), model.pin_radius)); ref.current?.setMatrixAt(n, m)
    })
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true
  }, [theta, p, model])
  return <instancedMesh ref={ref} args={[geo, undefined, model.hinges.length]} frustumCulled={false}><meshStandardMaterial color={PIN} metalness={0.4} roughness={0.45} emissive="#4a3210" emissiveIntensity={0.5} /></instancedMesh>
}

// ---------- reference parts and annotations ----------
function Dim({ a, b, label }: { a: [number, number, number]; b: [number, number, number]; label: string }) {
  return (
    <>
      <Line points={[a, b]} color="#e9f0f7" lineWidth={1.2} />
      <Html position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}><span className="dimlabel">{label}</span></Html>
    </>
  )
}

export function DesignGroup({ k, p, theta, mode, show, model, thickLimitDeg, useMath, onCadError, label, x = 0 }: {
  k: DesignKey; p: Params; theta: number; mode: Mode; show: Show; model: ModelFile | null; thickLimitDeg: number; useMath: boolean; onCadError?: () => void; label?: string; x?: number
}) {
  const { W, L, H } = extents(theta, p)
  const beyond = mode === 'ideal' && theta > thickLimitDeg
  const env = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(100, 100, 30)), [])
  const body = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(100, 100, 340.5)), [])
  useEffect(() => () => { env.dispose(); body.dispose() }, [env, body])
  return (
    <group position={[x, 0, 0]} userData={{ design: k }}>
      <group rotation={[-Math.PI / 2, 0, 0]}>
        <group position={[-W / 2, -L / 2, -H / 2]}>
          {mode === 'ideal' ? <Ideal p={p} theta={theta} beyond={beyond} /> : useMath || !model ? <PanelsMath p={p} theta={theta} /> : (
            <Boundary fallback={<PanelsMath p={p} theta={theta} />} onError={onCadError}><PanelsCad model={model} p={p} theta={theta} /></Boundary>
          )}
          {show.hinges && model && mode === 'cad' && <Pins model={model} p={p} theta={theta} />}
          {show.plate && (
            <mesh position={[W / 2, L / 2, -p.T - 1]}><boxGeometry args={[100, 100, 2]} /><meshStandardMaterial color="#404d61" metalness={0.3} roughness={0.6} /></mesh>
          )}
          {show.dims && (
            <>
              <Dim a={[0, -9, 0]} b={[W, -9, 0]} label={`${W.toFixed(1)} mm`} />
              <Dim a={[W + 9, 0, 0]} b={[W + 9, L, 0]} label={`${L.toFixed(1)} mm`} />
              <Dim a={[W + 9, -9, -p.T]} b={[W + 9, -9, H]} label={`${(H + p.T).toFixed(1)} mm`} />
            </>
          )}
        </group>
        {show.envelope && <lineSegments geometry={env} position={[0, 0, 15 - H / 2 - p.T]}><lineBasicMaterial color={PIN} transparent opacity={0.75} /></lineSegments>}
        {show.body && <lineSegments geometry={body} position={[0, 0, -p.T - 2 - 170.25 - H / 2]}><lineBasicMaterial color="#5b728f" transparent opacity={0.8} /></lineSegments>}
      </group>
      {label && <Html position={[0, Math.max(60, H) , 0]} center style={{ pointerEvents: 'none' }}><span className="dimlabel strong">{label}</span></Html>}
    </group>
  )
}
