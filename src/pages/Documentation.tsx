import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Callout, DataTable, Page, Status, type Col } from '../components/ui'
import { DATA_FILES, master, type ParamRow } from '../data'
import { F, f2 } from '../lib/facts'
import { SELECTED, BASELINE } from '../lib/designs'

const STAT = ['ALL', 'REQUIREMENT', 'CALCULATED', 'ASSUMPTION', 'PLACEHOLDER', 'UNVERIFIED'] as const

const pcols: Col<ParamRow>[] = [
  { key: 'id', head: 'ID' }, { key: 'design', head: 'Design', fmt: (v) => String(v ?? 'R1′') }, { key: 'name', head: 'Parameter' },
  { key: 'value', head: 'Value', num: true, fmt: (v, r) => `${typeof v === 'number' ? +v.toPrecision(5) : v}${r.unit ? '\u202f' + r.unit : ''}` },
  { key: 'status', head: 'Status', fmt: (v) => <Status s={v as ParamRow['status']} /> },
  { key: 'source', head: 'Source' }, { key: 'note', head: 'Note' },
]

type Dis = { item: string; one: string; other: string; res: string }
const dis: Dis[] = [
  { item: 'Aluminium panel mass', one: 'Brief: about 344 g (FR4 236 g)', other: 'Bevel-and-gap model, R0: 250.7 g', res: 'The 344 g and 236 g figures are solid 2 mm slabs of 63,670 mm² with no bevel or gap. The bevelled model is used.' },
  { item: 'Fold limit', one: 'Rev A: 46.8°', other: 'Rev B R0: 46.2°; R1′: 50.33°', res: 'Different designs; Rev A had no land. The R1′ value is the one published.' },
  { item: 'Stowed height', one: '14.2, 14.58 and 16.58 mm in different notes', other: 'Rev B', res: 'One definition now: kinematic height, with the hardware allowance shown separately.' },
  { item: 'Stowed volume', one: '614 and 640 cm³', other: 'Rev B (R0): 652 cm³', res: 'Superseded. The R1′ pack is 99.70 × 99.08 × 22.92 mm.' },
  { item: 'Total mass', one: '389 g (Rev A)', other: '397.5 g (Rev B model), 396.6 g (workbook)', res: '1 g between the R0 model and the workbook is unreconciled. R1′ uses an independent model: 145.1 g.' },
  { item: 'Power', one: '20.0 W derated (Rev A)', other: '15.6 W (R0 Rev B); R1′ 4.7 W', res: 'The 0.85 packing factor in Rev A had no support.' },
  { item: 'Deployed area', one: 'Target 60,000 mm²', other: `R1′ ${Math.round(F.area).toLocaleString('en-US')} mm²`, res: 'The shortfall is reported as a result.' },
]
const dcols: Col<Dis>[] = [{ key: 'item', head: 'Item' }, { key: 'one', head: 'Earlier source' }, { key: 'other', head: 'Other source' }, { key: 'res', head: 'Resolution' }]

type Ref = { id: string; cite: string; doi?: string; use: string }
const refs: Ref[] = [
  { id: 'zirbel2013', cite: 'Zirbel, S. A., Lang, R. J., Thomson, M. W., Sigel, D. A., Walkemeyer, P. E., Trease, B. P., Magleby, S. P., Howell, L. L. (2013). Accommodating thickness in origami-based deployable arrays. Journal of Mechanical Design 135(11): 111005.', doi: '10.1115/1.4025372', use: 'Hinge offset and thickness accommodation for deployable solar arrays.' },
  { id: 'tachi2011', cite: 'Tachi, T. (2011). Rigid-foldable thick origami. In Origami⁵ (Proceedings of the 5th International Meeting of Origami Science, Mathematics and Education), pp. 253–264. CRC Press.', use: 'Rigidly foldable thick panels with offset hinge axes.' },
  { id: 'schenk2013', cite: 'Schenk, M., Guest, S. D. (2013). Geometry of Miura-folded metamaterials. Proceedings of the National Academy of Sciences 110(9): 3276–3281.', doi: '10.1073/pnas.1217998110', use: 'Miura-ori geometry, one degree of freedom, crease-angle relations.' },
  { id: 'edmondson2014', cite: 'Edmondson, B. J., Lang, R. J., Magleby, S. P., Howell, L. L. (2014). An offset panel technique for thick rigidly foldable origami. ASME IDETC/CIE 2014, paper DETC2014-35606.', doi: '10.1115/DETC2014-35606', use: 'Offset-panel alternative to the bevel-and-gap section used here.' },
  { id: 'chen2015', cite: 'Chen, Y., Peng, R., You, Z. (2015). Origami of thick panels. Science 349(6246): 396–400.', doi: '10.1126/science.aab2870', use: 'Thick-panel folding with shifted hinges.' },
]

const notDemonstrated: [string, string][] = [
  ['A built, folded or tested array.', 'No part or physical model exists. The CAD model is a digital solid, not a prototype. All results are calculation.'],
  ['A design that is best in any general sense.', 'R2 is the best design found by a stated rule in a fixed grid of uniform Miura patterns. Non-uniform, trimmed or multi-wing patterns were not searched, and other rules select other designs.'],
  ['A manufacturable revised hinge section.', 'R2 depends on a gap of 0.75 mm and a bevel of 75°. No hinge, knuckle or notch is designed, and the CAD hinge pins are reference markers.'],
  ['Tolerance robustness.', 'R2 stops fitting if its 0.10 mm land grows by about 12 µm (R1′: about 6 µm). Every optimum the search found is this tight.'],
  ['A GUI-native CAD file.', 'The editable source is a parametric CadQuery script; exports are STEP, STL and GLB. No SolidWorks, Fusion or FreeCAD project file was made.'],
  ['Flight heritage, qualification or readiness.', 'Nothing here has been through any launch, thermal, vibration or lifetime test, and R1′ is not a flight design.'],
  ['A manufacturable thick-panel section.', 'The thickness, gap, land and bevel are placeholders. The land is both the most uncertain input and the one that sets the fold limit.'],
  ['A hinge.', 'No hinge or knuckle has been designed for 1 mm panels. Its mass is a placeholder.'],
  ['A deployment path.', 'Only the stowed and open states (and three CAD states between them) are modelled. How the stowed pack moves to the wing position, and what drives and latches it, are undefined. The CAD wing expands about the pack centre for display only.'],
  ['The 60,000 mm² area target.', 'R1′ reaches about one third of it and R2 about half. The original R0 reached it but does not fit the envelope.'],
  ['A power gain from folding.', 'Partial folding lowers average power. The calculation supports folding as a throttle at best.'],
  ['Strong drag control.', 'About 10% lifetime modulation, from a small array, with assumed drag coefficient and bus mass.'],
  ['Structural adequacy of R1′ or R2.', 'No finite-element analysis exists for either. The R0 results are not transferable, and the scaling table on the structure page is not an analysis.'],
  ['A verified solar-cell and electrical design.', 'Cell efficiency is unverified, there is no layout or wiring model, and orbit-average power is not computed.'],
  ['Compatibility with a dispenser.', 'The 0.30 mm width margin is thin and dispenser tolerances were not assessed.'],
  ['Independent review.', 'The calculations were checked against each other and against equations from the literature, but no outside engineer has reviewed them.'],
]

const issues: [string, string][] = [
  ['Major', 'Envelope fit depends on a land tolerance of about 6 µm for R1′ and about 12 µm for R2 (see Thick-panel engineering). Needs a real section design or more width margin.'],
  ['Major', 'R2 depends on a revised hinge section (gap 0.75 mm, bevel 75°) that is not designed. If the R1′ section must be kept, the best area gain found is about 12%, with less active area.'],
  ['Major', 'Deployed area is 33% of the target for R1′ and 49% for R2. Decision on whether to accept, add a second wing, or relax the envelope.'],
  ['Major', 'No physical model. The CAD model has no hinge hardware, and the drawing set is a first issue generated from the model parameters.'],
  ['Major', 'No structural analysis for R1′ or R2, and no launch environment to analyse against.'],
  ['Moderate', 'Hinge hardware for 1 mm panels is undesigned; its 29.5 g and the 1 mm height allowance are placeholders.'],
  ['Moderate', 'Release, actuator and spring allowance (55 g) is a placeholder, and the deployment path is undefined.'],
  ['Moderate', 'Cell efficiency, cell mass and wiring mass are unverified. The temperature and end-of-life factors are placeholders.'],
  ['Minor', 'About 1 g between the R0 mass model and the earlier workbook remains unreconciled.'],
  ['Minor', 'Literature was read at abstract and bibliographic level; full texts were not available.'],
]

const cadFiles = [
  ['miura_cad_step_R1p_R2.zip', 'STEP assemblies, 8 files (R1′ and R2, four states each), with reference plate, envelope and CubeSat body'],
  ['miura_cad_stl_R1p_R2.zip', 'STL meshes of the panels and hinge markers, 8 files'],
  ['miura_cad_glb_R1p_R2.zip', 'GLB scenes for viewers and renderers, 8 files'],
  ['miura_drawings_R1p_R2.pdf', 'Reference drawings, 5 sheets: crease patterns, stowed views and hinge section (first issue, no tolerances)'],
]
const files = [
  ['master_parameters.json', DATA_FILES.master, `Master parameter table, ${master.rows.length} rows with design, status and source`],
  ['site_designs.json', DATA_FILES.designs, 'The seven designs in the 2.0 study: parameters, areas, limits, mass breakdown, CAD checks'],
  ['site_perf.json', DATA_FILES.perf2, 'Shading, power, drag and structural-scaling results for R1′, R0, A, R2 and C'],
  ['site_optimisation.json', DATA_FILES.optimisation, 'Optimisation sweep summaries, Pareto sets and relaxation studies (650 kB)'],
  ['geometry_sweep.json', DATA_FILES.sweep, 'Extents, tilt and crease angles for 0–56°'],
  ['geometry_verification.json', DATA_FILES.verification, 'Vertex-model check at 30°, 50° and 56°, R1′ and R0'],
  ['thick_limit.json', DATA_FILES.thick, 'Thick-panel limit, sensitivities and land/gap table'],
  ['power.json', DATA_FILES.power, 'Fold sweep, polar matrix and hemisphere averages'],
  ['drag.json', DATA_FILES.drag, 'Areas, lifetimes and attitude cases'],
  ['mass.json', DATA_FILES.mass, 'Mass breakdown'],
  ['fea_r0.json', DATA_FILES.fea, 'R0 reference finite-element results (not R1′)'],
]

export default function Documentation() {
  const [filter, setFilter] = useState<(typeof STAT)[number]>('ALL')
  const rows = useMemo(() => (filter === 'ALL' ? master.rows : master.rows.filter((r) => r.status === filter)), [filter])
  const base = import.meta.env.BASE_URL
  return (
    <Page title="Documentation" lead={<>The record behind the other pages: every parameter with its status, how results were checked, where sources disagree, what is still open, and what this study does not demonstrate.</>}>
      <nav aria-label="On this page" className="mb-6 text-[.95rem]">
        <ul className="plain flex flex-wrap gap-x-6 gap-y-1">
          {[['parameters', 'Parameters'], ['methods', 'Methods and checks'], ['not-demonstrated', 'What this study does not demonstrate'], ['issues', 'Open issues'], ['disagreements', 'Source disagreements'], ['references', 'References'], ['data', 'Data files'], ['release', 'Release notes']].map(([id, t]) => <li key={id}><a href={`#${id}`}>{t}</a></li>)}
        </ul>
      </nav>

      <h2 id="parameters" className="mt-6">Master parameter table</h2>
      <p>One table is the single source of truth for every value quoted on this site. Rows marked R1′ are the version 1.0 baseline; rows marked R2 are the version 2.0 optimised design and its selection rule. The table was generated on {master.generated}. Statuses: <Status s="REQUIREMENT" /> set by the brief; <Status s="CALCULATED" /> computed from other rows; <Status s="ASSUMPTION" /> chosen; <Status s="PLACEHOLDER" /> a stand-in needing a source; <Status s="UNVERIFIED" /> from a source not yet checked.</p>
      <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Filter by status">
        {STAT.map((s) => <button key={s} type="button" className="btn" aria-pressed={filter === s} onClick={() => setFilter(s)}>{s === 'ALL' ? `All (${master.rows.length})` : `${s.toLowerCase()} (${master.rows.filter((r) => r.status === s).length})`}</button>)}
      </div>
      <DataTable caption={`Parameters, ${filter === 'ALL' ? 'all rows' : filter.toLowerCase()}`} cols={pcols} rows={rows} dense />

      <h2 id="methods">Methods and checks</h2>
      <ul className="bul">
        <li><strong>Geometry.</strong> Closed-form vertex equations, checked by building the vertices and measuring edge lengths, angles, planarity and dihedral angles ({<Link to="/geometry#verification">details</Link>}).</li>
        <li><strong>Thick-panel limit.</strong> Closed-form corner contact, cross-checked with a 3-D separating-axis scan of the 4 × 8 array: {F.limit.toFixed(3)}° against 50.341°.</li>
        <li><strong>Browser geometry.</strong> The TypeScript geometry is compared with the Python data on every build (<code>npm run check:geometry</code>, 236 values).</li>
        <li><strong>Design search.</strong> A grid search over facet sizes, sector angle, thickness, hinge section and layout (about 2 million layouts that fit the envelope), each checked with the closed-form thick-panel limit; the shortlist was re-checked with a 3-D contact scan and in CAD (<Link to="/optimisation">details</Link>).</li>
        <li><strong>CAD.</strong> A CadQuery (OpenCascade) model of every facet as a thick solid; CAD volume matches the analytic volume within 0.002%, stowed interference is zero, overlap begins just beyond the limit, and the browser kinematics match the CAD poses to 10⁻¹³ mm (<code>npm run check:cad</code>, 69 checks).</li>
        <li><strong>Power.</strong> Ray-cast shading on the folded surface; 200 sun directions for the hemisphere average.</li>
        <li><strong>Drag.</strong> NRLMSIS density through pymsis, decay integrated in 2-day steps from 500 km to 150 km.</li>
        <li><strong>Equations on this site</strong> are rendered with KaTeX from the same expressions the code implements.</li>
        <li><strong>Not done.</strong> No independent review, no test against hardware, and no comparison with a commercial CAD or FE package.</li>
      </ul>
      <p>Every chart links to the JSON file it plots and offers its values as a table, so a figure can be traced to its numbers. Scripts that generate the data are in the repository under <code>data-pipeline/</code>.</p>

      <h2 id="not-demonstrated">What This Study Does Not Demonstrate</h2>
      <p>Each line below is something a reader might assume from the pictures or the numbers, and is not shown.</p>
      <dl className="kv" style={{ maxWidth: '84ch' }}>
        {notDemonstrated.map(([k, v]) => <div key={k} className="kv-row" style={{ gridTemplateColumns: 'minmax(12rem, 20rem) 1fr' }}><dt style={{ color: '#e9f0f7' }}>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <Callout title="Reading the results"><p style={{ margin: 0 }}>Negative and unfavourable results are included on purpose: the area shortfall, the fragile envelope fit, the lack of a power gain, and the small drag lever. They are findings of the study, not defects in how it is reported.</p></Callout>

      <h2 id="issues">Open issues</h2>
      <DataTable caption="Unresolved issues at release 2.0.0 (draft)" cols={[{ key: 'sev', head: 'Severity' }, { key: 'text', head: 'Issue' }] as Col<{ sev: string; text: string }>[]} rows={issues.map(([sev, text]) => ({ sev, text }))} />

      <h2 id="disagreements">Where project sources disagree</h2>
      <p>The project grew through several revisions, and some figures in earlier notes no longer agree with each other. They are listed so nobody quotes a superseded number.</p>
      <DataTable caption="Disagreements between files, and how each was resolved" cols={dcols} rows={dis} />

      <h2 id="references">References</h2>
      <p>The bibliographic details below were checked against public records. The full texts were not read; they were used at abstract level to identify the methods, so claims here are limited to what those abstracts state.</p>
      <ol className="bul" style={{ listStyle: 'decimal' }}>
        {refs.map((r) => (
          <li key={r.id} id={r.id} style={{ marginBottom: '.8rem' }}>{r.cite}{r.doi && <> DOI: <a href={`https://doi.org/${r.doi}`} rel="noopener noreferrer">{r.doi}</a>.</>}<br /><span className="text-mute text-[.92rem]">Used for: {r.use}</span></li>
        ))}
      </ol>
      <p>Other sources: NRLMSIS atmosphere model via the pymsis Python package; the solar constant 1361 W/m²; and a retail listing for the PQ12-100-6-R linear actuator (20 mm stroke), whose full datasheet was not reviewed.</p>

      <h2 id="data">Data files</h2>
      <ul className="plain">
        {files.map(([n, p, d]) => <li key={n} className="py-1"><a href={`${base}${p}`} download>{n}</a> <span className="text-mute">: {d}</span></li>)}
      </ul>
      <h3 id="cad-files">CAD files</h3>
      <p>R1′ and R2 in the four CAD states (stowed, partial, intermediate, deployed). The source script, the verification records and the drawings are in the repository under <code>cad/</code>; <Link to="/cad#downloads">CAD development</Link> describes them.</p>
      <ul className="plain">
        {cadFiles.map(([n, d]) => <li key={n} className="py-1"><a href={`${base}cad/${n}`} download>{n}</a> <span className="text-mute">: {d}</span></li>)}
      </ul>

      <h2 id="release">Release notes, version 2.0.0 (draft)</h2>
      <ul className="bul">
        <li>New: design search and optimisation page, baseline-versus-optimised page, and a CAD viewer built from the CAD facet solids, with four CAD states and a design selector.</li>
        <li>New: parametric CAD model (CadQuery), STEP, STL and GLB files, verification records and drawings for R1′ and R2.</li>
        <li>R2: {SELECTED.R} × {SELECTED.C} facets, a {SELECTED.a} mm, b {SELECTED.b} mm, α {SELECTED.alpha}°, gap {SELECTED.g} mm, bevel {SELECTED.beta}°; {SELECTED.area_vs_baseline_pct.toFixed(1)}% more area than R1′ on a revised hinge section that is not designed. R1′ figures ({BASELINE.A.toFixed(0)} mm², {BASELINE.theta_lim.toFixed(2)}° limit) are unchanged.</li>
        <li>Updated pages: Home, Engineering overview, Geometry, Thick-panel, CAD, Power, Drag, Structure, Documentation.</li>
      </ul>
      <h3>Version 1.0.0</h3>
      <ul className="bul">
        <li>First version: ten pages, interactive 3D viewer, charts with data tables and downloads, master parameter table.</li>
        <li>Baseline R1′: 4 × 8, a 25 mm, b 30 mm, α 56°, T 1 mm; thick-panel fold limit {f2(F.limit)}°.</li>
        <li>Known limits as listed under open issues. The release has not been published; the repository is private until the owner approves.</li>
      </ul>
    </Page>
  )
}
