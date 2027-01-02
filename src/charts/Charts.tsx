import { useState, type ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS, DASHES, GRID, RAMP6, SERIES } from '../lib/palette'
import { DATA_FILES, LIMIT_DEG, STOW_DEG, drag, fea, mass, power, sweep, thick } from '../data'
import { DataTable, Figure, type Col } from '../components/ui'

// ------------------------------------------------------------------ generic line figure
type Marker = 'circle' | 'square' | 'diamond' | 'triangle'
const MARKERS: Marker[] = ['circle', 'square', 'diamond', 'triangle']
export type Ser = { key: string; name: string; color: string; dash?: string; marker?: Marker }
type Ref = { x?: number; y?: number; label: string; color?: string }

function MarkerDot({ cx, cy, shape, color }: { cx?: number; cy?: number; shape: Marker; color: string }) {
  if (cx == null || cy == null || Number.isNaN(cx) || Number.isNaN(cy)) return null
  const r = 4
  const common = { fill: '#182538', stroke: color, strokeWidth: 2 }
  if (shape === 'square') return <rect x={cx - r} y={cy - r} width={2 * r} height={2 * r} {...common} />
  if (shape === 'diamond') return <polygon points={`${cx},${cy - r - 1} ${cx + r + 1},${cy} ${cx},${cy + r + 1} ${cx - r - 1},${cy}`} {...common} />
  if (shape === 'triangle') return <polygon points={`${cx},${cy - r - 1} ${cx + r + 1},${cy + r} ${cx - r - 1},${cy + r}`} {...common} />
  return <circle cx={cx} cy={cy} r={r} {...common} />
}

const axisProps = { stroke: AXIS, tick: { fill: AXIS, fontSize: 12 }, tickLine: { stroke: AXIS } }
const tipStyle = { background: '#0e1726', border: '1px solid #3a516d', color: '#e9f0f7', fontSize: 13 }

type LineProps = {
  data: Record<string, number | null>[]; xKey: string; xLabel: string; yLabel: string; unit: string; series: Ser[]
  xDomain?: [number | 'auto', number | 'auto']; xLog?: boolean; yDomain?: [number | 'auto', number | 'auto']; yLog?: boolean; xTicks?: number[]
  vRefs?: Ref[]; hRefs?: Ref[]; area?: { x1: number; x2: number; label: string }; markers?: boolean; dec?: number; height?: number; xDec?: number; connect?: boolean
}
export function LineChartBase(p: LineProps) {
  const dec = p.dec ?? 2
  return (
    <ResponsiveContainer width="100%" height={p.height ?? 340}>
      <LineChart data={p.data} margin={{ top: 12, right: 24, bottom: 28, left: 8 }}>
        <CartesianGrid stroke={GRID} strokeDasharray="2 4" />
        {p.area && <ReferenceArea x1={p.area.x1} x2={p.area.x2} fill="#6b4a1c" fillOpacity={0.35} stroke="none" label={{ value: p.area.label, fill: '#F0B45A', fontSize: 11, position: 'insideTop' }} />}
        <XAxis type="number" scale={p.xLog ? 'log' : 'linear'} allowDataOverflow={!!p.xLog} dataKey={p.xKey} domain={p.xDomain ?? ['auto', 'auto']} ticks={p.xTicks} {...axisProps} label={{ value: p.xLabel, position: 'insideBottom', offset: -16, fill: AXIS, fontSize: 12 }} />
        <YAxis type="number" scale={p.yLog ? 'log' : 'linear'} domain={p.yDomain ?? ['auto', 'auto']} allowDataOverflow={!!p.yLog} width={64} {...axisProps} label={{ value: p.yLabel, angle: -90, position: 'insideLeft', offset: 4, fill: AXIS, fontSize: 12, style: { textAnchor: 'middle' } }} />
        <Tooltip contentStyle={tipStyle} labelStyle={{ color: '#93a4b8' }} labelFormatter={(l) => `${p.xLabel}: ${typeof l === 'number' ? +l.toFixed(p.xDec ?? 2) : l}`} formatter={(v, n) => [v == null ? 'missing' : `${Number(v).toFixed(dec)} ${p.unit}`, n]} />
        <Legend verticalAlign="top" height={30} iconType="plainline" wrapperStyle={{ fontSize: 13 }} />
        {(p.vRefs ?? []).map((r) => <ReferenceLine key={r.label} x={r.x} stroke={r.color ?? '#F0B45A'} strokeDasharray="3 3" label={{ value: r.label, fill: r.color ?? '#F0B45A', fontSize: 11, position: 'insideTopLeft', offset: 6 }} />)}
        {(p.hRefs ?? []).map((r) => <ReferenceLine key={r.label} y={r.y} stroke={r.color ?? '#93a4b8'} strokeDasharray="3 3" label={{ value: r.label, fill: r.color ?? '#93a4b8', fontSize: 11, position: 'insideBottomRight' }} />)}
        {p.series.map((s, i) => (
          <Line key={s.key} type="linear" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2.2} strokeDasharray={s.dash ?? DASHES[i % 4]} connectNulls={!!p.connect} isAnimationActive={false}
            dot={p.markers ? (d: { cx?: number; cy?: number; index?: number }) => <MarkerDot key={d.index} cx={d.cx} cy={d.cy} shape={s.marker ?? MARKERS[i % 4]} color={s.color} /> : false}
            activeDot={{ r: 5, stroke: '#e9f0f7', strokeWidth: 1.5, fill: s.color }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}

function tableOf(data: Record<string, number | null>[], xKey: string, xHead: string, series: Ser[], dec = 3) {
  const cols: Col<Record<string, number | null>>[] = [{ key: xKey, head: xHead, num: true, fmt: (v) => (v == null ? 'missing' : (+v).toFixed(2)) }, ...series.map((s) => ({ key: s.key, head: s.name, num: true, fmt: (v: number | null | undefined) => (v == null ? 'missing' : (+v).toFixed(dec)) }) as Col<Record<string, number | null>>)]
  return <div className="max-h-80 overflow-auto"><DataTable caption="Plotted values" cols={cols} rows={data} dense /></div>
}

function Fig({ id, title, caption, source, file, children, data, xKey, xHead, series, dec }: { id: string; title: string; caption: ReactNode; source: string; file: string; children: ReactNode; data: Record<string, number | null>[]; xKey: string; xHead: string; series: Ser[]; dec?: number }) {
  return <Figure id={id} title={title} caption={caption} source={source} file={file} table={tableOf(data, xKey, xHead, series, dec)}>{children}</Figure>
}

// ------------------------------------------------------------------ geometry
const sweepData = sweep.map((r) => ({ ...r })) as unknown as Record<string, number | null>[]
export function GeometryExtentsFigure() {
  const series: Ser[] = [{ key: 'W', name: 'Width W (x)', color: SERIES[0] }, { key: 'L', name: 'Length L (y)', color: SERIES[1] }, { key: 'H', name: 'Height H (z)', color: SERIES[2] }]
  return (
    <Fig id="fig-extents" title="Array size against fold angle" data={sweepData} xKey="theta" xHead="θ (deg)" series={series} dec={2} source="data/geometry_sweep.json (data-pipeline/build_geometry.py)" file={DATA_FILES.sweep}
      caption={<>Width, length and kinematic height of the 4 × 8 array from the vertex equations (zero-thickness model). The shaded band is above the {LIMIT_DEG.toFixed(2)}° thick-panel limit: the idealised surface continues there but the 1 mm panels do not.</>}>
      <LineChartBase data={sweepData} xKey="theta" xLabel="Fold angle θ (deg)" yLabel="Extent (mm)" unit="mm" series={series} xDomain={[0, 56]} xTicks={[0, 10, 20, 30, 40, 50, 56]} yDomain={[0, 180]}
        vRefs={[{ x: STOW_DEG, label: `stow ${STOW_DEG.toFixed(2)}°`, color: '#e9f0f7' }]} area={{ x1: LIMIT_DEG, x2: 56, label: 'idealised only' }} />
    </Fig>
  )
}
export function GeometryAnglesFigure() {
  const series: Ser[] = [{ key: 'tilt', name: 'Facet tilt φ', color: SERIES[0] }, { key: 'rho_a', name: 'Zigzag crease fold ρₐ', color: SERIES[1] }, { key: 'rho_b', name: 'Straight crease fold ρ_b', color: SERIES[2] }]
  return (
    <Fig id="fig-angles" title="Facet tilt and crease fold angles against fold angle" data={sweepData} xKey="theta" xHead="θ (deg)" series={series} dec={2} source="data/geometry_sweep.json (data-pipeline/build_geometry.py)" file={DATA_FILES.sweep}
      caption="The two crease families fold by different amounts. At the stow angle the zigzag creases are folded about 135° and the straight creases about 107° (ρ is the fold angle from flat, so 180° would be fully closed).">
      <LineChartBase data={sweepData} xKey="theta" xLabel="Fold angle θ (deg)" yLabel="Angle (deg)" unit="deg" series={series} xDomain={[0, 56]} xTicks={[0, 10, 20, 30, 40, 50, 56]} yDomain={[0, 180]}
        vRefs={[{ x: LIMIT_DEG, label: `thick-panel limit ${LIMIT_DEG.toFixed(2)}°` }]} area={{ x1: LIMIT_DEG, x2: 56, label: 'idealised only' }} />
    </Fig>
  )
}

// ------------------------------------------------------------------ thick-panel
export function LandGapFigure() {
  const lands = ['0.0', '0.05', '0.1', '0.15', '0.2']
  const gaps = ['0.5', '0.75', '1.0']
  const tbl = thick.land_gap_table as Record<string, Record<string, number>>
  const data = gaps.map((g) => ({ gap: +g, ...Object.fromEntries(lands.map((l) => [`l${l}`, tbl[l][g]])) })) as Record<string, number | null>[]
  const series: Ser[] = lands.map((l, i) => ({ key: `l${l}`, name: `land ${l} mm`, color: RAMP6[i + 1], dash: undefined, marker: MARKERS[i % 4] }))
  return (
    <Fig id="fig-landgap" title="Thick-panel fold limit against hinge gap, for several land widths" data={data} xKey="gap" xHead="gap g (mm)" series={series} dec={2} source="data/thick_limit.json (land_gap_table; data-pipeline/build_geometry.py)" file={DATA_FILES.thick}
      caption="Closed-form limit for T = 1 mm and a 70° back bevel. A land of 0 mm is the sharp-edge ideal; every 0.05 mm of land costs several degrees. R1′ sits at gap 0.5 mm and land 0.10 mm (50.33°). Lines join only the three gap values computed; nothing is interpolated between them.">
      <LineChartBase data={data} xKey="gap" xLabel="Hinge gap g (mm)" yLabel="Fold limit θ (deg)" unit="deg" series={series} xDomain={[0.5, 1]} xTicks={[0.5, 0.75, 1]} yDomain={[36, 58]} markers
        hRefs={[{ y: 56, label: 'zero-thickness limit 56°' }]} />
    </Fig>
  )
}

// ------------------------------------------------------------------ power
type FS = { theta: number; [k: string]: unknown }
const fold = power.fold_sweep as unknown as FS[]
function sunData(keys: [string, string, string]) {
  return fold.map((r) => ({ theta: r.theta, a: (r[keys[0]] as { shaded: number }).shaded, b: (r[keys[1]] as { shaded: number }).shaded, c: (r[keys[2]] as { shaded: number }).shaded, flatA: (r[keys[0]] as { flat: number }).flat, flatB: (r[keys[1]] as { flat: number }).flat, flatC: (r[keys[2]] as { flat: number }).flat })) as Record<string, number | null>[]
}
export function PowerSunFigure() {
  const [plane, setPlane] = useState<'x' | 'y'>('x')
  const data = sunData(plane === 'x' ? ['normal', 'x30', 'x60'] : ['normal', 'y30', 'y60'])
  const series: Ser[] = [{ key: 'a', name: 'sun 0° off normal', color: SERIES[0] }, { key: 'b', name: 'sun 30° off normal', color: SERIES[1] }, { key: 'c', name: 'sun 60° off normal', color: SERIES[2] }]
  const f0 = data[0]
  return (
    <>
      <div role="group" aria-label="Sun tilt plane" className="flex gap-2 mb-2">
        <button type="button" className="btn" aria-pressed={plane === 'x'} onClick={() => setPlane('x')}>Sun tilted toward x</button>
        <button type="button" className="btn" aria-pressed={plane === 'y'} onClick={() => setPlane('y')}>Sun tilted toward y</button>
      </div>
      <Fig id="fig-power-fold" title="Ideal array power against fold angle, three sun directions" data={data} xKey="theta" xHead="θ (deg)" series={series} dec={3} source="data/power.json (fold_sweep.shaded; data-pipeline/build_power.py)" file={DATA_FILES.power}
        caption={<>Ideal power (1361 W/m², 28% efficiency, no packing or wiring loss) including self-shading from a ray-cast. At these three sun angles folding lowers power at every fold angle: the flat array gives {f0.flatA!.toFixed(2)} W, {f0.flatB!.toFixed(2)} W and {f0.flatC!.toFixed(2)} W, and no folded point exceeds those. Folding only wins for sun far from the normal (see the hemisphere figure).</>}>
        <LineChartBase data={data} xKey="theta" xLabel="Fold angle θ (deg)" yLabel="Ideal power (W)" unit="W" series={series} xDomain={[0, 50]} xTicks={[0, 10, 20, 30, 40, 50]} yDomain={[0, 8]} vRefs={[{ x: STOW_DEG, label: 'stow', color: '#e9f0f7' }]} />
      </Fig>
    </>
  )
}
export function PowerHemisphereFigure() {
  const h = power.hemisphere as Record<string, { ratio: number; frac_folded_gt_flat: number; mean_folded: number; mean_flat: number }>
  const data = [{ theta: 0, ratio: 1 }, ...Object.entries(h).map(([k, v]) => ({ theta: +k, ratio: v.ratio }))] as Record<string, number | null>[]
  const series: Ser[] = [{ key: 'ratio', name: 'mean folded ÷ mean flat', color: SERIES[0] }]
  return (
    <Fig id="fig-hemisphere" title="Direction-averaged power of the folded array relative to the flat array" data={data} xKey="theta" xHead="θ (deg)" series={series} dec={3} source="data/power.json (hemisphere; 200 sun directions; data-pipeline/build_power.py)" file={DATA_FILES.power}
      caption="Mean over 200 sun directions spread evenly over the illuminated hemisphere, shaded. The point at 0° is 1 by definition (folded = flat). Anything below 1 means the folded array collects less on average than the same facets laid flat.">
      <LineChartBase data={data} xKey="theta" xLabel="Fold angle θ (deg)" yLabel="Mean ratio folded ÷ flat" unit="" series={series} xDomain={[0, 50]} xTicks={[0, 10, 20, 30, 40, 50]} yDomain={[0, 1.1]} dec={3} markers hRefs={[{ y: 1, label: 'flat array = 1' }]} />
    </Fig>
  )
}
export function PowerPolarFigure() {
  const [az, setAz] = useState<'0' | '90'>('0')
  const pm = power.polar_matrix as unknown as Record<string, Record<string, { polar: number; shaded: number }[]>>
  const ths = Object.keys(pm)
  const polars = pm[ths[0]][az].map((r) => r.polar)
  const data = polars.map((pol, i) => ({ polar: pol, ...Object.fromEntries(ths.map((t) => [`t${t}`, pm[t][az][i].shaded])) })) as Record<string, number | null>[]
  const series: Ser[] = ths.map((t, i) => ({ key: `t${t}`, name: `θ = ${(+t).toFixed(1)}°`, color: RAMP6[i], marker: MARKERS[i % 4] }))
  return (
    <>
      <div role="group" aria-label="Sun azimuth plane" className="flex gap-2 mb-2">
        <button type="button" className="btn" aria-pressed={az === '0'} onClick={() => setAz('0')}>Sun in the x–z plane</button>
        <button type="button" className="btn" aria-pressed={az === '90'} onClick={() => setAz('90')}>Sun in the y–z plane</button>
      </div>
      <Fig id="fig-polar" title="Array power against sun angle, at six fold angles" data={data} xKey="polar" xHead="sun angle (deg)" series={series} dec={3} source="data/power.json (polar_matrix.shaded; data-pipeline/build_power.py)" file={DATA_FILES.power}
        caption="Sun angle is measured from the normal to the base plane. Darker lines are less folded; the lightest is the stow angle. Where a line stops at 0 W the array is not lit from that side in this model.">
        <LineChartBase data={data} xKey="polar" xLabel="Sun angle from base-plane normal (deg)" yLabel="Ideal power (W)" unit="W" series={series} xDomain={[0, 90]} xTicks={[0, 15, 30, 45, 60, 75, 90]} yDomain={[0, 8]} height={380} />
      </Fig>
    </>
  )
}

// ------------------------------------------------------------------ drag
export function DragAreaFigure() {
  const tv = drag.tumble_vs_theta as Record<string, number>
  const at = drag.attitude_area_m2 as Record<string, Record<string, number>>
  const data = Object.keys(tv).map((k) => ({ theta: +k, tumble: tv[k], nose: at['nose_on_+Z'][k], broad: at['broadside_+Y'][k], edge: at['edge_on_+X'][k] })) as Record<string, number | null>[]
  const series: Ser[] = [{ key: 'tumble', name: 'tumbling mean', color: SERIES[0] }, { key: 'nose', name: 'nose-on (+Z ram)', color: SERIES[1] }, { key: 'broad', name: 'broadside (+Y ram)', color: SERIES[2] }, { key: 'edge', name: 'edge-on (+X ram)', color: SERIES[3] }]
  return (
    <Fig id="fig-dragarea" title="Drag area of bus plus array against fold angle" data={data} xKey="theta" xHead="θ (deg)" series={series} dec={5} source="data/drag.json (tumble_vs_theta, attitude_area_m2; data-pipeline/build_drag.py)" file={DATA_FILES.drag}
      caption={<>Projected area for a random tumble (300 directions) and for three fixed attitudes. The bare bus tumbles at {drag.A_body_tumble_m2.toFixed(5)} m². Six fold angles were computed; lines join them without interpolating a curve between.</>}>
      <LineChartBase data={data} xKey="theta" xLabel="Fold angle θ (deg)" yLabel="Projected area (m²)" unit="m²" series={series} xDomain={[0, 50]} xTicks={[0, 10, 20, 30, 40, 50]} yDomain={[0, 0.07]} dec={5} markers
        hRefs={[{ y: drag.A_body_tumble_m2, label: 'bare bus, tumbling' }]} />
    </Fig>
  )
}
export function DragLifeFigure() {
  const names = Object.keys(drag.life) as (keyof typeof drag.life)[]
  const f = ['70', '100', '150', '200']
  const data = f.map((x) => ({ f107: +x, ...Object.fromEntries(names.map((n, i) => [`s${i}`, (drag.life[n].const as Record<string, number>)[x]])) })) as Record<string, number | null>[]
  const series: Ser[] = names.map((n, i) => ({ key: `s${i}`, name: n.replace('bus + ', '').replace(' (3.7 kg, no array)', ''), color: SERIES[i] }))
  return (
    <Fig id="fig-life" title="Orbital lifetime from 500 km against solar activity" data={data} xKey="f107" xHead="F10.7 (sfu)" series={series} dec={2} source="data/drag.json (life.*.const; data-pipeline/build_drag.py)" file={DATA_FILES.drag}
      caption="Years to decay from a circular 500 km orbit to 150 km at constant F10.7, with NRLMSIS density, Cd 2.2 and tumbling-mean area. Log scale. At each activity level the four configurations differ by 13% or less (bare bus to array fully open), which is small beside the factor of about 10 caused by solar activity, or by the attitude assumed.">
      <LineChartBase data={data} xKey="f107" xLabel="Solar flux F10.7 (sfu), constant" yLabel="Lifetime (years, log scale)" unit="yr" series={series} xDomain={[70, 200]} xTicks={[70, 100, 150, 200]} yLog yDomain={[1, 20]} markers />
    </Fig>
  )
}

// ------------------------------------------------------------------ mass
export function MassFigure() {
  const rows = [
    { name: 'Allowances (release, actuator, spring)', g: mass.allowances_g, status: 'placeholder' },
    { name: 'Panels (aluminium 6061)', g: mass.panels_Al_g, status: 'calculated' },
    { name: 'Crease hardware', g: mass.hinge_hardware_g, status: 'placeholder' },
    { name: 'Solar cells and cover', g: mass.cells_g, status: 'unverified' },
    { name: 'Wiring', g: mass.wiring_g, status: 'unverified' },
  ]
  const col: Record<string, string> = { calculated: SERIES[0], placeholder: SERIES[1], unverified: SERIES[2] }
  return (
    <Figure id="fig-mass" title="Array mass by item, aluminium-panel baseline" source="data/mass.json (data-pipeline/build_master.py)" file={DATA_FILES.mass}
      caption={<>Total {mass.total_Al_g.toFixed(1)} g against a 300 g budget. Only the panel mass follows from the geometry; the other items are placeholders or unverified, and together they are {(((mass.total_Al_g - mass.panels_Al_g) / mass.total_Al_g) * 100).toFixed(0)}% of the total. With FR4 panels the total would be {mass.total_FR4_g.toFixed(1)} g.</>}
      table={<DataTable caption="Plotted values" dense rows={rows} cols={[{ key: 'name', head: 'Item' }, { key: 'g', head: 'Mass (g)', num: true, fmt: (v) => (+(v as number)).toFixed(1) }, { key: 'status', head: 'Status' }]} />}>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 36, bottom: 28, left: 8 }}>
          <CartesianGrid stroke={GRID} strokeDasharray="2 4" horizontal={false} />
          <XAxis type="number" domain={[0, 60]} {...axisProps} label={{ value: 'Mass (g)', position: 'insideBottom', offset: -14, fill: AXIS, fontSize: 12 }} />
          <YAxis type="category" dataKey="name" width={230} {...axisProps} />
          <Tooltip contentStyle={tipStyle} formatter={(v) => [`${Number(v).toFixed(1)} g`, 'mass']} cursor={{ fill: '#1d2e45' }} />
          <Bar dataKey="g" isAnimationActive={false} radius={[0, 3, 3, 0]} label={{ position: 'right', fill: '#e9f0f7', fontSize: 12, formatter: (v: unknown) => `${Number(v).toFixed(1)} g` }}>
            {rows.map((r) => <Cell key={r.name} fill={col[r.status]} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="text-[.82rem] text-mute px-2 pb-1 flex flex-wrap gap-x-5 gap-y-1">
        {Object.entries(col).map(([k, c]) => <span key={k}><span aria-hidden="true" style={{ display: 'inline-block', width: 10, height: 10, background: c, marginRight: 6 }} />{k}</span>)}
      </p>
    </Figure>
  )
}

// ------------------------------------------------------------------ FEA (R0 reference)
type HS = { k: number; f1_tip_held_coarse_Hz: number; f1_root_only_Hz: number; strip_stress_MPa: Record<string, number>; hinge_force_N: Record<string, number> }
export function FeaFreqFigure() {
  const hs = fea.hinge_sensitivity as unknown as HS[]
  const data = hs.map((h) => ({ k: h.k, tip: h.f1_tip_held_coarse_Hz, root: h.f1_root_only_Hz })) as Record<string, number | null>[]
  const series: Ser[] = [{ key: 'tip', name: 'tip held (coarse mesh)', color: SERIES[0] }, { key: 'root', name: 'root only', color: SERIES[1] }]
  return (
    <Fig id="fig-fea-freq" title="R0 reference: first mode against hinge stiffness" data={data} xKey="k" xHead="stiffness factor k" series={series} dec={1} source="data/fea_r0.json (hinge_sensitivity); R0 reference model, not R1′" file={DATA_FILES.fea}
      caption="First natural frequency of the R0 reference model (8 × 8 facets, T 2 mm) as the bonded hinge strips are made softer. k = 1 is the nominal strip. The two series are two boundary conditions: tip held (an upper bound) and root only (the realistic cantilever). This is not the R1′ array.">
      <LineChartBase data={data} xKey="k" xLabel="Hinge stiffness factor k (log scale)" yLabel="First mode (Hz)" unit="Hz" series={series} xDomain={[0.001, 1]} xTicks={[0.001, 0.01, 0.1, 1]} xLog yDomain={[0, 200]} dec={1} markers />
    </Fig>
  )
}

