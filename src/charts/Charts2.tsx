// Figures for the 2.0 design study. Every series is read from the data files; nothing is drawn by hand.
import { useMemo, useState, type ReactNode } from 'react'
import { CartesianGrid, Legend, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import { AXIS, GRID, SERIES } from '../lib/palette'
import { DATA_FILES, perf2, type OptData } from '../data'
import { BASELINE, SELECTED, design, perfOf } from '../lib/designs'
import { DataTable, Figure, type Col } from '../components/ui'
import { LineChartBase, type Ser } from './Charts'

type Row = Record<string, number | null>
const tipStyle = { background: '#0e1726', border: '1px solid #3a516d', color: '#e9f0f7', fontSize: 13 }
const axisProps = { stroke: AXIS, tick: { fill: AXIS, fontSize: 12 }, tickLine: { stroke: AXIS } }
const fmtK = (v: number) => `${(v / 1000).toFixed(0)}k`

function tbl(data: Row[], cols: { key: string; head: string; d?: number }[]) {
  const c: Col<Row>[] = cols.map((x) => ({ key: x.key, head: x.head, num: true, fmt: (v) => (v == null ? 'none' : (+v).toFixed(x.d ?? 1)) }))
  return <div className="max-h-80 overflow-auto"><DataTable caption="Plotted values" cols={c} rows={data} dense /></div>
}

// ---------------------------------------------------------------- best area against one parameter
const SET_NOTE = 'Each point is the best design over every other parameter, inside the stated set. Sets: "revised section" = hinge gap 0.5, 0.75 or 1.0 mm with bevel up to 75°; "baseline section" = gap 0.5 mm, bevel 70° (the R1′ section). Both: T ≥ 1 mm, at most 64 facets, at least 1 mm margin in the 100 × 100 × 30 mm envelope, mass ≤ 300 g; the revised set also keeps the Miura regime (x-compaction ≥ 0.30).'
export function ParamFigure({ opt, param }: { opt: OptData; param: 'alpha' | 'a' | 'b' }) {
  const name = { alpha: 'sector angle α (deg)', a: 'facet edge a (mm)', b: 'facet edge b (mm)' }[param]
  const rev = opt.by_param.miura_T1_le64[param], base = opt.by_param.stage1_le64[param]
  const xs = [...new Set([...rev, ...base].map((r) => r.value))].sort((x, y) => x - y)
  const at = (arr: typeof rev, x: number) => arr.find((r) => r.value === x)
  const data: Row[] = xs.map((x) => ({ x, ra: at(rev, x)?.best_area ?? null, rc: at(rev, x)?.best_active ?? null, ba: at(base, x)?.best_area ?? null, bc: at(base, x)?.best_active ?? null }))
  const series: Ser[] = [
    { key: 'ra', name: 'area, revised section', color: SERIES[0] }, { key: 'ba', name: 'area, baseline section', color: SERIES[1] },
    { key: 'rc', name: 'active area, revised section', color: SERIES[2] }, { key: 'bc', name: 'active area, baseline section', color: SERIES[3] },
  ]
  return (
    <Figure id={`fig-opt-${param}`} title={`Best area against ${name}`} source="data/site_optimisation.json (by_param; data-pipeline/v2_sweep.py)" file={DATA_FILES.optimisation}
      table={tbl(data, [{ key: 'x', head: name, d: 1 }, { key: 'ra', head: 'area revised', d: 0 }, { key: 'ba', head: 'area baseline', d: 0 }, { key: 'rc', head: 'active revised', d: 0 }, { key: 'bc', head: 'active baseline', d: 0 }])}
      caption={<>{SET_NOTE} Lines join computed values only. The dashed lines are R1′ ({BASELINE.A.toFixed(0)} mm² physical, {BASELINE.A_active.toFixed(0)} mm² active).</>}>
      <LineChartBase data={data} xKey="x" xLabel={name} yLabel="Area (mm²)" unit="mm²" series={series} dec={0} markers connect xDec={1} xDomain={param === 'alpha' ? [45, 70] : ['auto', 'auto']}
        hRefs={[{ y: BASELINE.A, label: 'R1′ physical area' }, { y: BASELINE.A_active, label: 'R1′ active area', color: '#9C86E8' }]} />
    </Figure>
  )
}

// ---------------------------------------------------------------- Pareto scatter
type P = { A: number; Aact: number; name?: string }
export function ParetoFigure({ opt }: { opt: OptData }) {
  const rev: P[] = opt.pareto_revised_section.map((r) => ({ A: r.A, Aact: r.A_active })), base: P[] = opt.pareto_baseline_section.map((r) => ({ A: r.A, Aact: r.A_active }))
  const named: P[] = (['R1p', 'RA', 'R2', 'RC'] as const).map((k) => { const d = design(k); return { A: d.A, Aact: d.A_active, name: d.label } })
  const table = <div className="max-h-80 overflow-auto"><DataTable caption="Named designs" dense cols={[{ key: 'name', head: 'Design' }, { key: 'A', head: 'Physical area (mm²)', num: true, fmt: (v) => Number(v ?? 0).toFixed(0) }, { key: 'Aact', head: 'Active area (mm²)', num: true, fmt: (v) => Number(v ?? 0).toFixed(0) }] as Col<P>[]} rows={named} /></div>
  return (
    <Figure id="fig-pareto" title="Designs not beaten on area, active area, mass and facet count at once" source="data/site_optimisation.json (pareto_baseline_section, pareto_revised_section)" file={DATA_FILES.optimisation} table={table}
      caption={<>The Pareto set keeps every design that no other design beats on all four of physical area, solar-active area, mass and facet count, so it is plotted here on only two of the four axes and is not a frontier in this plane. {opt.pareto_baseline_section.length} designs sit in the baseline-section set and {opt.pareto_revised_section.length} in the revised-section set. Squares mark the named designs. No weighting or score is applied; the choice of R2 is a stated rule, explained in the text.</>}>
      <div aria-hidden="true">
      <ResponsiveContainer width="100%" height={380}>
        <ScatterChart margin={{ top: 12, right: 24, bottom: 34, left: 8 }}>
          <CartesianGrid stroke={GRID} strokeDasharray="2 4" />
          <XAxis type="number" dataKey="A" name="Physical area" unit=" mm²" domain={[10000, 32000]} tickFormatter={fmtK} {...axisProps} label={{ value: 'Physical (pattern) area (mm²)', position: 'insideBottom', offset: -20, fill: AXIS, fontSize: 12 }} />
          <YAxis type="number" dataKey="Aact" name="Active area" unit=" mm²" domain={[4000, 22000]} tickFormatter={fmtK} width={56} {...axisProps} label={{ value: 'Solar-active area (mm²)', angle: -90, position: 'insideLeft', offset: 4, fill: AXIS, fontSize: 12, style: { textAnchor: 'middle' } }} />
          <ZAxis range={[26, 26]} />
          <Tooltip contentStyle={tipStyle} cursor={{ strokeDasharray: '3 3' }} formatter={(v) => `${Math.round(Number(v)).toLocaleString('en-US')}`} />
          <Legend verticalAlign="top" height={30} wrapperStyle={{ fontSize: 13 }} />
          <ReferenceLine x={BASELINE.A} stroke="#93a4b8" strokeDasharray="3 3" label={{ value: 'R1′ area', fill: '#93a4b8', fontSize: 11, position: 'insideTopRight' }} />
          <ReferenceLine y={BASELINE.A_active} stroke="#93a4b8" strokeDasharray="3 3" label={{ value: 'R1′ active', fill: '#93a4b8', fontSize: 11, position: 'insideBottomRight' }} />
          <Scatter name="baseline hinge section" data={base} fill={SERIES[1]} shape="circle" isAnimationActive={false} />
          <Scatter name="revised hinge section" data={rev} fill={SERIES[0]} shape="diamond" isAnimationActive={false} />
          <Scatter name="named designs (R1′, A, R2, C)" data={named} fill="#e9f0f7" shape="square" isAnimationActive={false} />
        </ScatterChart>
      </ResponsiveContainer>
      </div>
    </Figure>
  )
}

// ---------------------------------------------------------------- cost of area: mass and stowed volume
export function CostFigure({ opt, what }: { opt: OptData; what: 'mass' | 'volume' }) {
  const data: Row[] = opt.area_bins.map((b) => ({ A: (b.A_lo + b.A_hi) / 2, mass: b.min_mass_g, vol: b.min_volume_cm3, n: b.n }))
  const isMass = what === 'mass'
  const series: Ser[] = [{ key: isMass ? 'mass' : 'vol', name: isMass ? 'lightest design in the bin' : 'smallest stowed pack in the bin', color: SERIES[isMass ? 0 : 1] }]
  return (
    <Figure id={`fig-cost-${what}`} title={isMass ? 'Lightest array for a given physical area' : 'Smallest stowed pack for a given physical area'} source="data/site_optimisation.json (area_bins)" file={DATA_FILES.optimisation}
      table={tbl(data, [{ key: 'A', head: 'bin centre (mm²)', d: 0 }, { key: 'mass', head: 'min mass (g)', d: 1 }, { key: 'vol', head: 'min pack volume (cm³)', d: 1 }, { key: 'n', head: 'designs in bin', d: 0 }])}
      caption={isMass ? <>Designs in the Miura regime with T ≥ 1 mm that fit the envelope, grouped in 2,000 mm² bins of physical area; each point is the lowest mass in its bin ({opt.counts.miura_T1.toLocaleString('en-US')} designs in all). Mass uses the placeholder hinge and allowance terms, so the offset is not a prediction; the slope is what the geometry gives. The 300 g budget is not reached below 32,000 mm².</> : <>Same designs and bins. Pack volume is stowed width × length × height (kinematic, with the 1 mm hinge allowance). It cannot exceed 300 cm³ because of the envelope; a bin near the top of the range has very few designs.</>}>
      <LineChartBase data={data} xKey="A" xLabel="Physical area (mm², bin centre)" yLabel={isMass ? 'Mass (g)' : 'Pack volume (cm³)'} unit={isMass ? 'g' : 'cm³'} series={series} dec={1} markers connect xDec={0}
        hRefs={isMass ? [{ y: 300, label: '300 g budget' }] : [{ y: 300, label: '100 × 100 × 30 mm envelope = 300 cm³' }]} yDomain={[0, 320]} xDomain={[0, 34000]} />
    </Figure>
  )
}

// ---------------------------------------------------------------- rows x columns heat table
export function ConfigTable({ opt }: { opt: OptData }) {
  const [which, setWhich] = useState<'rev' | 'base'>('rev')
  const tab = which === 'rev' ? opt.by_config_revised : opt.by_config_baseline_section
  const map = useMemo(() => new Map(tab.map((r) => [`${r.R},${r.C}`, r])), [tab])
  const rows = Array.from({ length: 11 }, (_, k) => k + 2), cols = Array.from({ length: 15 }, (_, k) => k + 2)
  const lo = 5000, hi = 34000
  // Cell fill is cyan over the panel colour (#101927) at an alpha that rises with area. The alpha stops at 0.50 so that the light text (#e9f0f7)
  // keeps a contrast above 6:1 on every cell (it is 6.1:1 at 0.50); at 0.65 it fell to about 4.5:1, which the accessibility test rejected.
  const fill = (A: number) => { const t = Math.min(1, Math.max(0, (A - lo) / (hi - lo))); return `rgba(37,168,207,${(0.08 + 0.42 * t).toFixed(2)})` }
  return (
    <figure id="fig-config" className="my-8">
      <figcaption className="font-display text-[1.02rem] text-ink mb-2">Best physical area for every rows × columns layout</figcaption>
      <div className="flex gap-2 mb-2" role="group" aria-label="Hinge section">
        <button type="button" className="btn" aria-pressed={which === 'rev'} onClick={() => setWhich('rev')}>Revised hinge section</button>
        <button type="button" className="btn" aria-pressed={which === 'base'} onClick={() => setWhich('base')}>Baseline hinge section</button>
      </div>
      <div className="scroll-x bg-bg2 border border-rule p-2" tabIndex={0} role="region" aria-label="Best area by rows and columns, in thousands of square millimetres">
        <table className="data dense" style={{ fontVariantNumeric: 'tabular-nums' }}>
          <caption className="sr-only">Best physical area in thousands of mm², rows down, columns across</caption>
          <thead><tr><th scope="col">rows \ columns</th>{cols.map((c) => <th key={c} scope="col" className="num">{c}</th>)}</tr></thead>
          <tbody>
            {rows.map((R) => (
              <tr key={R}>
                <th scope="row" className="num">{R}</th>
                {cols.map((C) => {
                  const r = map.get(`${R},${C}`)
                  if (!r) return <td key={C} className="num text-mute">–</td>
                  const sel = which === 'rev' && R === SELECTED.R && C === SELECTED.C, base = which === 'base' && R === BASELINE.R && C === BASELINE.C
                  const over = R * C > 64
                  return <td key={C} className="num" title={`${R} × ${C} = ${R * C} facets; a ${r.a}, b ${r.b}, α ${r.alpha}°, g ${r.g}, β ${r.beta}°`} style={{ background: fill(r.A), outline: sel || base ? '2px solid #F0B45A' : undefined, textDecoration: over ? 'underline dotted' : undefined, fontWeight: sel || base ? 700 : undefined }}>{(r.A / 1000).toFixed(1)}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[0.92rem] text-mute max-w-[80ch]">Thousands of mm². Each cell is the best design with that many rows and columns (hover for its a, b, α and section). Underlined cells have more than 64 facets. The amber outline marks {which === 'rev' ? 'R2 (7 × 9)' : 'the R1′ layout (4 × 8, whose own area is 19.9)'}. The shading is a scale of the printed number, so the number carries the value. Revised set: Miura regime, T ≥ 1 mm. Baseline set: gap 0.5 mm, bevel 70°, T ≥ 1 mm, no facet cap.</p>
      <p className="mt-1 text-[0.82rem] text-mute font-mono">Source: data/site_optimisation.json (by_config_revised, by_config_baseline_section) · <a href={`${import.meta.env.BASE_URL}${DATA_FILES.optimisation}`} download>download data (JSON)</a></p>
    </figure>
  )
}

// ---------------------------------------------------------------- what the land and the gap cost
export function RelaxFigure({ opt }: { opt: OptData }) {
  const gaps = [...new Set(opt.relax_land_gap.map((r) => r.g))].sort((a, b) => a - b)
  const lands = [...new Set(opt.relax_land_gap.map((r) => r.ell))].sort((a, b) => a - b)
  const data: Row[] = lands.map((l) => ({ ell: l, ...Object.fromEntries(gaps.map((g) => [`g${g}`, opt.relax_land_gap.find((r) => r.g === g && r.ell === l)?.A ?? null])) }))
  const series: Ser[] = gaps.map((g, i) => ({ key: `g${g}`, name: `gap ${g} mm`, color: ['#1D6F8C', '#2C8DB0', '#46AACF', '#A0DAF3', '#DDF4FD'][i % 5] }))
  return (
    <Figure id="fig-relax" title="Best area against land width, for several hinge gaps" source="data/site_optimisation.json (relax_land_gap)" file={DATA_FILES.optimisation}
      table={tbl(data, [{ key: 'ell', head: 'land (mm)', d: 2 }, ...gaps.map((g) => ({ key: `g${g}`, head: `gap ${g} mm`, d: 0 }))])}
      caption={<>Best physical area (mm²) inside the constrained set (Miura regime, T ≥ 1 mm, at most 64 facets, bevel up to 75°) at each land width and gap. A land of 0.10 mm with a 0.5 mm gap gives the R1′-section result; the same 0.10 mm land with a 0.75 mm gap gives R2. Area rises steeply as the land shrinks or the gap opens, which is why the land tolerance matters more than any other number in this study. Not every combination was computed; lines join computed points only.</>}>
      <LineChartBase data={data} xKey="ell" xLabel="Land ℓ (mm)" yLabel="Best physical area (mm²)" unit="mm²" series={series} dec={0} markers connect xDec={2} xDomain={[0.02, 0.2]} xTicks={[0.02, 0.05, 0.1, 0.15, 0.2]}
        vRefs={[{ x: 0.1, label: 'land 0.10 mm (placeholder)' }]} />
    </Figure>
  )
}

// ---------------------------------------------------------------- projected area and illuminated area against fold angle
export function ProjectedFigure() {
  const a = BASELINE.vs_theta, b = SELECTED.vs_theta
  const xs = [...new Set([...a.map((r) => r.theta), ...b.map((r) => r.theta)])].sort((x, y) => x - y)
  const data: Row[] = xs.map((x) => ({ theta: x, r1: a.find((r) => Math.abs(r.theta - x) < 1e-6)?.A_proj_normal ?? null, r2: b.find((r) => Math.abs(r.theta - x) < 1e-6)?.A_proj_normal ?? null }))
  const series: Ser[] = [{ key: 'r1', name: 'R1′ baseline', color: SERIES[1] }, { key: 'r2', name: 'R2 optimised', color: SERIES[0] }]
  return (
    <Figure id="fig-projected" title="Projected area against fold angle, R1′ and R2" source="data/site_designs.json (vs_theta; data-pipeline/v2_select.py)" file={DATA_FILES.designs}
      table={tbl(data, [{ key: 'theta', head: 'θ (deg)', d: 2 }, { key: 'r1', head: 'R1′ (mm²)', d: 0 }, { key: 'r2', head: 'R2 (mm²)', d: 0 }])}
      caption={<>Sum of facet area × |cos tilt|, seen along the base-plane normal, with no shading. Each curve ends at its own thick-panel limit ({BASELINE.theta_lim.toFixed(2)}° and {SELECTED.theta_lim.toFixed(2)}°). R2 starts higher, and at each design's stow angle its projected area is {(SELECTED.vs_theta[SELECTED.vs_theta.length - 1].A_proj_normal).toFixed(0)} mm² at the limit against {(BASELINE.vs_theta[BASELINE.vs_theta.length - 1].A_proj_normal).toFixed(0)} mm² for R1′. This is projected area, not lit area.</>}>
      <LineChartBase data={data} xKey="theta" xLabel="Fold angle θ (deg)" yLabel="Projected area (mm²)" unit="mm²" series={series} dec={0} connect xDomain={[0, 66]} xTicks={[0, 10, 20, 30, 40, 50, 60]} yDomain={[0, 30000]} />
    </Figure>
  )
}

export function EffectiveFigure() {
  const mk = (k: 'R1p' | 'R2') => perfOf(k)!.fold_sweep.map((r) => ({ theta: r.theta, v: r.normal.effective_illuminated_active_mm2 }))
  const a = mk('R1p'), b = mk('R2'), xs = [...new Set([...a, ...b].map((r) => r.theta))].sort((x, y) => x - y)
  const data: Row[] = xs.map((x) => ({ theta: x, r1: a.find((r) => r.theta === x)?.v ?? null, r2: b.find((r) => r.theta === x)?.v ?? null }))
  const series: Ser[] = [{ key: 'r1', name: 'R1′ baseline', color: SERIES[1] }, { key: 'r2', name: 'R2 optimised', color: SERIES[0] }]
  return (
    <Figure id="fig-effective" title="Effective illuminated active area against fold angle, sun normal to the wing base" source="data/site_perf.json (fold_sweep; data-pipeline/v2_perf.py)" file={DATA_FILES.perf2}
      table={tbl(data, [{ key: 'theta', head: 'θ (deg)', d: 2 }, { key: 'r1', head: 'R1′ (mm²)', d: 0 }, { key: 'r2', head: 'R2 (mm²)', d: 0 }])}
      caption="Active area that is lit and not shadowed, from a 0.5 mm z-buffer of the facets (cells face +z, sun along −z). Computed only at the angles shown; lines join them. Flat, R2 offers about 39% more than R1′. Folded, both collapse, because the facets tilt away from the sun and shade each other.">
      <LineChartBase data={data} xKey="theta" xLabel="Fold angle θ (deg)" yLabel="Effective illuminated active area (mm²)" unit="mm²" series={series} dec={0} markers connect xDomain={[0, 66]} xTicks={[0, 15, 30, 45, 60]} yDomain={[0, 20000]} />
    </Figure>
  )
}

export function LifeFigure() {
  const f = ['70', '100', '150', '200']
  const a = perfOf('R1p')!.drag, b = perfOf('R2')!.drag
  const data: Row[] = f.map((x) => ({ f107: +x, bare: perf2.bare_bus_life_yr[x], r1s: a.life_yr_stowed[x], r1o: a.life_yr_open[x], r2s: b.life_yr_stowed[x], r2o: b.life_yr_open[x] }))
  const series: Ser[] = [
    { key: 'bare', name: 'bus only', color: '#93a4b8' }, { key: 'r1s', name: 'R1′ stowed', color: SERIES[1] }, { key: 'r1o', name: 'R1′ open', color: SERIES[3] },
    { key: 'r2s', name: 'R2 stowed', color: SERIES[0] }, { key: 'r2o', name: 'R2 open', color: SERIES[2] },
  ]
  return (
    <Figure id="fig-life2" title="Orbital lifetime from 500 km, R1′ and R2, stowed and open" source="data/site_perf.json (designs.*.drag; data-pipeline/v2_perf.py)" file={DATA_FILES.perf2}
      table={tbl(data, [{ key: 'f107', head: 'F10.7', d: 0 }, { key: 'bare', head: 'bus only (yr)', d: 2 }, { key: 'r1s', head: 'R1′ stowed', d: 2 }, { key: 'r1o', head: 'R1′ open', d: 2 }, { key: 'r2s', head: 'R2 stowed', d: 2 }, { key: 'r2o', head: 'R2 open', d: 2 }])}
      caption={<>Years from 500 km to 150 km at constant F10.7, NRLMSIS density, Cd 2.2, tumbling-mean area, bus 3.7 kg plus the array. At F10.7 150 the open R2 array lasts {b.life_yr_open['150'].toFixed(2)} years against {b.life_yr_stowed['150'].toFixed(2)} stowed ({b.open_vs_stowed_pct_F150.toFixed(1)}%); for R1′ the change is {a.open_vs_stowed_pct_F150.toFixed(1)}%. The lifetime effect of the array is small beside the effect of solar activity.</>}>
      <LineChartBase data={data} xKey="f107" xLabel="Solar flux F10.7 (sfu), constant" yLabel="Lifetime (years, log scale)" unit="yr" series={series} dec={2} markers yLog yDomain={[1, 20]} xDomain={[70, 200]} xTicks={[70, 100, 150, 200]} />
    </Figure>
  )
}

export function Loading({ what }: { what: string }): ReactNode { return <p className="text-mute" role="status">Loading {what}…</p> }
