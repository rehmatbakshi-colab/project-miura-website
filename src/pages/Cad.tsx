import { Link } from 'react-router-dom'
import { Callout, DataTable, KV, Page, type Col } from '../components/ui'
import { F, f2 } from '../lib/facts'
import { cadData, DATA_FILES } from '../data'
import { BASELINE, SELECTED, design, type DesignKey } from '../lib/designs'
import LazyViewer from '../viewer/LazyViewer'

const base = import.meta.env.BASE_URL
const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`
const CAD_KEYS: DesignKey[] = ['R1p', 'R2', 'RA', 'RC', 'R0']

type V = { design: string; stowed: string; fit: string; interf: string; below: string; above: string; vol: string }
const vrows: V[] = CAD_KEYS.map((k) => {
  const c = cadData.designs[k], d = design(k), st = c.states.stowed
  return {
    design: d.label,
    stowed: `${st.solid_bbox.W.toFixed(2)} × ${st.solid_bbox.L.toFixed(2)} × ${st.solid_bbox.H.toFixed(2)}`,
    fit: st.fits_100x100x30_solid_bbox ? 'yes' : 'no',
    interf: `${st.interference_mm3?.toFixed(3) ?? '–'} (${st.pairs_tested} pairs)`,
    below: `${c.limit_check.limit_minus_0p05.overlap_mm3.toFixed(3)}`,
    above: `${c.limit_check.limit_plus_0p30.overlap_mm3.toFixed(3)}`,
    vol: `${c.cad_vs_python.volume_diff_pct >= 0 ? '+' : '−'}${Math.abs(c.cad_vs_python.volume_diff_pct).toFixed(4)}%`,
  }
})
const vcols: Col<V>[] = [
  { key: 'design', head: 'Design' }, { key: 'stowed', head: 'Stowed solid box (mm)', num: true }, { key: 'fit', head: 'Fits 100 × 100 × 30' },
  { key: 'interf', head: 'Overlap at stow (mm³)', num: true }, { key: 'below', head: 'Overlap 0.05° below limit (mm³)', num: true }, { key: 'above', head: 'Overlap 0.30° above limit (mm³)', num: true }, { key: 'vol', head: 'CAD volume vs formula', num: true },
]

const files: [string, string, string][] = [
  ['miura_cad_step_R1p_R2.zip', 'STEP', 'Eight assemblies: R1′ and R2, each stowed, partial (2/3 of stow), intermediate (1/3) and deployed. One solid per panel, hinge-axis pins, reference plate, envelope and CubeSat body.'],
  ['miura_cad_stl_R1p_R2.zip', 'STL', 'The same eight states as triangle meshes (panels and hinge pins), for printing or mesh tools.'],
  ['miura_cad_glb_R1p_R2.zip', 'GLB', 'The same eight states as glTF binary scenes, for viewers and renderers.'],
  ['miura_drawings_R1p_R2.pdf', 'PDF', 'Five reference sheets: crease pattern and stowed general arrangement for each design, and the hinge section. First issue, no tolerances.'],
]

export default function Cad() {
  const nb = Object.keys(cadData.designs).length
  return (
    <Page title="CAD development" lead={<>A parametric solid model of the array now exists for R1′ and R2. This page says what it is, how it was checked against the calculations, what it leaves out, and how to get the files.</>}>
      <Callout title="Status">
        <p style={{ margin: 0 }}>The model is a CadQuery (OpenCascade) Python script that builds every panel as a thick solid from the parameters and folds the array to any angle. Its exports are STEP, STL and GLB files. <strong>It is not a project file from a desktop CAD program.</strong> No hinge hardware is designed, and no physical model has been made.</p>
      </Callout>

      <h2 id="model" className="mt-10">The model</h2>
      <LazyViewer height={440} variant="full" initial="R2" choices={['R1p', 'R2']} />
      <p className="mt-4">The viewer draws the panels from the CAD export, so what you see is the solid model, not a separate drawing.</p>
      <KV rows={[
        ['Source', '<code>cad/miura_cad.py</code> builds the model; <code>cad/build_all.py</code> exports every state.', 'Editable by changing the parameters in the script, or the design table, and re-running it.'],
        ['One facet', 'A parallelogram panel, thickness T, with a land of height ℓ at the cell-side edge and a bevel β to the back face, with the hinge gap g between neighbours.', 'The section from the thick-panel page, built as a loft. Volume matches the analytic formula.'],
        ['Fold', 'Vertex equations place each facet frame; the solid is moved to that frame.', 'The same equations as the site, in Python. The browser code reproduces these poses to 10⁻¹³ mm.'],
        ['Hinges', 'A thin pin along each crease (radius 0.6 × g/2), shortened at each end.', 'Reference markers only. They are not a hinge design and have no knuckle, notch or clearance.'],
        ['Reference parts', 'A 100 × 100 × 2 mounting plate with four Ø3.2 holes, the 100 × 100 × 30 mm envelope, and a 100 × 100 × 340.5 mm CubeSat body.', 'Shown for scale. None is a designed part.'],
        ['States', 'Stowed (0.5° below the limit), partial (2/3 of the stow angle), intermediate (1/3) and deployed (0°).', 'The same four presets as the viewer.'],
      ].map(([a, b, c]) => [a, <span key={a} dangerouslySetInnerHTML={{ __html: b }} />, c]) as [string, React.ReactNode, string][]} />

      <h2 id="checks">How it was checked</h2>
      <p>The CAD model and the calculations were built separately, so agreement between them is evidence that neither has a slip. Each check below has a pass condition that was fixed before the model was run.</p>
      <DataTable caption={`Checks on the ${nb} CAD designs`} cols={vcols} rows={vrows} dense />
      <ul className="bul">
        <li><strong>Volume.</strong> Every facet solid has the volume the analytic section formula gives, within 0.002%. The panel volume therefore feeds the mass without a separate model.</li>
        <li><strong>Interference.</strong> All pairs of neighbouring panels are intersected with a boolean operation. No overlap at the stow angle or 0.05° below the limit, and overlap 0.30° above it, for all five designs. The overlap volumes above the limit are small (0.004 to 3.6 mm³) because 0.30° is a shallow penetration; what matters is that they are zero below and not zero above. The fold limit in the table is therefore the angle at which these solids first touch.</li>
        <li><strong>Envelope.</strong> The stowed solid box (panels only) is compared with the 100 × 100 × 30 mm envelope. It is a little smaller than the kinematic pack, because the panel edges are inset by half the hinge gap. R0 does not fit.</li>
        <li><strong>Poses.</strong> <code>npm run check:cad</code> compares every facet frame and vertex in the browser code with the CAD export at four fold states for five designs: 69 checks, worst difference below 10⁻¹².</li>
      </ul>
      <p>The R1′ fold limit from the CAD check is {BASELINE.theta_lim.toFixed(2)}°, the value published since version 1.0. The R2 limit is {SELECTED.theta_lim.toFixed(2)}°.</p>

      <h2 id="not-modelled">What the model leaves out</h2>
      <ul className="bul">
        <li>No hinge hardware: no knuckles, notches, pins sized for 1 mm panels, end caps or clearances. The hinge pins are markers on the axes. The hinge-hardware height allowance (1 mm) is added to the kinematic pack height but not drawn.</li>
        <li>The wing is expanded about the pack centre for the deployed state. Where the wing attaches to the satellite, and how the pack travels from the stowed position, are not designed.</li>
        <li>The section (T, g, β, ℓ) is a placeholder. The R2 section is a revised choice of numbers, not a designed hinge.</li>
        <li>Tolerances, fillets, edge breaks and machining or etching limits are not modelled. The fit windows and land headroom (microns) are far below normal manufacturing tolerances.</li>
        <li>Cells, wiring, adhesive and the substrate are not modelled in CAD. Their mass is in the mass table as placeholders.</li>
      </ul>

      <h2 id="downloads">Downloads</h2>
      <p>These are the files approved for download. The CAD source, the verification records and the scripts that make them are in the repository under <code>cad/</code>.</p>
      <ul className="plain">
        {files.map(([n, t, d]) => (
          <li key={n} className="py-2"><a href={`${base}cad/${n}`} download>{n}</a> <span className="text-mute">({t}{cadData.release[n] ? `, ${mb(cadData.release[n])}` : ''})</span><br /><span className="text-mute text-[.95rem]">{d}</span></li>
        ))}
      </ul>
      <p className="text-mute">Only R1′ and R2 are offered here. The comparison designs (A, C and the original R0) can be rebuilt from the source with <code>python3 build_all.py RA RC R0</code>.</p>
      <h3>Rebuild the model</h3>
      <ol className="bul" style={{ listStyle: 'decimal' }}>
        <li>Install Python 3.10 or later, then run <code>pip install cadquery trimesh numpy matplotlib</code>.</li>
        <li>Open a terminal in the repository folder and run <code>cd cad</code>.</li>
        <li>Run <code>python3 build_all.py R1p R2</code>. It writes STEP, STL and GLB files to <code>cad/step</code>, <code>cad/stl</code> and <code>cad/glb</code>, and a verification record for each design to <code>cad/verification</code>.</li>
        <li>Run <code>python3 drawings.py</code> to regenerate the drawing sheets.</li>
      </ol>
      <p>To change the design, edit the parameter dictionary for the design in <code>build_all.py</code> and re-run. The numbers in the table above then come from your parameters, not from R1′ or R2.</p>

      <h2 id="physical">Physical model plan</h2>
      <p>The thick-panel limit depends only on the ratios T/g and ℓ/g, on the bevel β and on α. A model scaled up by ten times (T 10 mm, g 5 mm, ℓ 1 mm, β 70°) should therefore stop at the same fold angle as R1′, {f2(F.limit)}°, and can be made on an ordinary printer or mill. That tests the geometry model without needing 0.1 mm features. A scaled model cannot test the real land tolerance, the hinge hardware or the panel stiffness; those need full-size parts.</p>
      <ul className="bul">
        <li>Measure the fold angle at first contact with a protractor or photographed angle; compare with {f2(F.limit)}° (R1′) or {SELECTED.theta_lim.toFixed(2)}° (R2, at ten times scale with g 7.5 mm, β 75°, ℓ 1 mm).</li>
        <li>Repeat with the land changed in steps, to compare the measured trend with the land and gap chart on the <Link to="/thick-panel#limit">thick-panel page</Link>.</li>
        <li>Record the failures: if panels bind before the predicted angle, the model is optimistic.</li>
      </ul>
      <p className="text-mute">Nothing in this plan has been done. No physical model has been built or measured. The source data for this page is <a href={`${base}${DATA_FILES.cad}`} download>site_cad.json</a>.</p>
    </Page>
  )
}
