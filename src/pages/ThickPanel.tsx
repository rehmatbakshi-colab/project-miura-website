import { Link } from 'react-router-dom'
import { Callout, DataTable, Eq, Page, type Col } from '../components/ui'
import { ThickSection } from '../components/Diagrams'
import { LandGapFigure } from '../charts/Charts'
import { F, f1, f2, f3 } from '../lib/facts'
import { thick } from '../data'
import { BASELINE, SELECTED, paramsOf, fix } from '../lib/designs'
import { thickLimit } from '../lib/miuraCore'

type Sens = { change: string; effect: number; note: string }
const sens: Sens[] = [
  { change: 'Hinge gap g + 0.1 mm', effect: thick.sensitivity.dg_p0p1, note: 'A wider gap lets the land corners fold further.' },
  { change: 'Land ℓ + 0.02 mm', effect: thick.sensitivity.dell_p0p02, note: 'The most sensitive input. A ±0.02 mm tolerance is about ±2°.' },
  { change: 'Thickness T + 0.1 mm', effect: thick.sensitivity.dT_p0p1, note: 'No effect while the land corner governs.' },
  { change: 'Bevel β − 2°', effect: thick.sensitivity.dbeta_m2, note: 'Nearly irrelevant for the same reason.' },
]
const sensCols: Col<Sens>[] = [{ key: 'change', head: 'Change from R1′' }, { key: 'effect', head: 'Change in limit (deg)', num: true, fmt: (v) => ((v as number) >= 0 ? '+' : '−') + Math.abs(v as number).toFixed(2) }, { key: 'note', head: 'Comment' }]

type LG = { land: string; g05: number; g075: number; g10: number }
const lg = thick.land_gap_table as Record<string, Record<string, number>>
const lgRows: LG[] = Object.keys(lg).map((l) => ({ land: l, g05: lg[l]['0.5'], g075: lg[l]['0.75'], g10: lg[l]['1.0'] }))
const lgCols: Col<LG>[] = [{ key: 'land', head: 'Land ℓ (mm)', num: true }, { key: 'g05', head: 'g = 0.5 mm', num: true, fmt: (v) => (+(v as number)).toFixed(2) }, { key: 'g075', head: 'g = 0.75 mm', num: true, fmt: (v) => (+(v as number)).toFixed(2) }, { key: 'g10', head: 'g = 1.0 mm', num: true, fmt: (v) => (+(v as number)).toFixed(2) }]

type Pk = { dim: string; pack: string; env: string; margin: string }
const pk: Pk[] = [
  { dim: 'Width (x)', pack: `${f3(F.pack.W)} mm`, env: '100 mm', margin: `${f2(F.margin.x)} mm` },
  { dim: 'Length (y)', pack: `${f3(F.pack.L)} mm`, env: '100 mm', margin: `${f2(F.margin.y)} mm` },
  { dim: 'Height (z), kinematic', pack: `${f3(F.pack.H)} mm`, env: '30 mm', margin: `${f2(30 - F.pack.H)} mm` },
  { dim: 'Height with hinge-hardware allowance (+T)', pack: `${f3(F.pack.Hhw)} mm`, env: '30 mm', margin: `${f2(F.margin.z)} mm` },
]
const pkCols: Col<Pk>[] = [{ key: 'dim', head: 'Dimension' }, { key: 'pack', head: 'Stowed pack', num: true }, { key: 'env', head: 'Envelope', num: true }, { key: 'margin', head: 'Margin', num: true }]

const p2 = paramsOf(SELECTED), lim2 = thickLimit(p2).limitDeg
const sens2: Sens[] = [
  { change: 'Hinge gap g + 0.1 mm', effect: thickLimit({ ...p2, g: p2.g + 0.1 }).limitDeg - lim2, note: 'Helps the land corner; the back corner now governs, so the gain is partial.' },
  { change: 'Land ℓ + 0.02 mm', effect: thickLimit({ ...p2, ell: p2.ell + 0.02 }).limitDeg - lim2, note: 'Still costly: the land corner overtakes the back corner.' },
  { change: 'Thickness T + 0.1 mm', effect: thickLimit({ ...p2, T: p2.T + 0.1 }).limitDeg - lim2, note: 'Matters now, because the back corner governs.' },
  { change: 'Bevel β − 2°', effect: thickLimit({ ...p2, betaDeg: p2.betaDeg - 2 }).limitDeg - lim2, note: 'Matters now, for the same reason.' },
]

export default function ThickPanel() {
  const li = F.limitInfo
  return (
    <Page title="Thick-panel engineering" lead={<>Real panels have thickness, and thickness stops a Miura-ori from folding flat. This page derives how far R1′ can fold, shows what sets that limit, and states which of its inputs are still guesses.</>}>
      <h2 id="problem" className="mt-6">Why thickness matters</h2>
      <p>The zero-thickness model folds all the way to θ = α = 56°, where the width collapses to zero. A panel of thickness T cannot do that: its edges meet first. R1′ handles thickness by putting each hinge axis on the cell side of the panels and cutting each panel edge in three steps: a narrow vertical <em>land</em> of height ℓ at the top, then a bevel at angle β from the panel normal, then the back face. The panels are separated by a centre gap g.</p>
      <ThickSection />
      <p className="text-[.9rem] text-mute">Section drawn to scale for the R1′ placeholder values (T 1 mm, g 0.5 mm, ℓ 0.10 mm, β 70°). The land is 0.1 mm, about 10 px at this size.</p>

      <h2 id="limit">The fold limit</h2>
      <p>For a section like this, the panels meet at one of two corners: the back-face corner where the bevel ends, or the bottom of the land. Define:</p>
      <Eq block tex={String.raw`x_b = \frac{g}{2} + (T-\ell)\tan\beta,\qquad \gamma_b = \arctan\frac{T}{x_b},\qquad \gamma_\ell = \arctan\frac{\ell}{g/2}`} />
      <p>The crease can fold until each panel has turned 90° minus the larger of the two corner angles. The folding angle of the crease and the limit on θ for each crease family are then:</p>
      <Eq block tex={String.raw`\rho_{\max} = \pi - 2\max(\gamma_b,\gamma_\ell),\qquad \theta_{zz} = \arcsin\!\left(\sin\alpha\,\sin\tfrac{\rho_{\max}}{2}\right),\qquad \theta_{st} = \arctan\!\left(\tan\alpha\,\sin\tfrac{\rho_{\max}}{2}\right)`} />
      <p>and θ<sub>limit</sub> is the smaller of the two. For R1′: γ<sub>b</sub> = {f2((Math.atan(1 / (0.25 + 0.9 * Math.tan((70 * Math.PI) / 180))) * 180) / Math.PI)}°, γ<sub>ℓ</sub> = {f2((Math.atan(0.1 / 0.25) * 180) / Math.PI)}°. The land corner is larger, so it governs ({li.governing}). The limit becomes:</p>
      <Eq block tex={String.raw`\theta_{\text{cap}} = \arcsin\!\left(\sin\alpha\,\cos\arctan\frac{2\ell}{g}\right) = ${f3(F.limit)}^\circ`} />
      <p>The stowing angle is the limit less a 0.5° margin: <strong>{f3(F.stow)}°</strong>. The limit is 5.7° below the zero-thickness 56°.</p>
      <Callout title="Cross-check"><p style={{ margin: 0 }}>A separate 3-D scan (separating-axis tests between neighbouring thick facets, 4 × 8 array) first finds contact at {thick.limit_3D_scan_deg.toFixed(3)}°, within 0.01° of the closed form. That agrees with the formula; it does not validate the section dimensions, which are placeholders.</p></Callout>

      <h2 id="sensitivity">What the limit depends on</h2>
      <p>Because the land corner governs, thickness and bevel barely matter. The limit is set almost entirely by the ratio ℓ/g, and the land is the least certain input in the model. The table gives the change in the limit for a small change in each input.</p>
      <DataTable caption="Sensitivity of the 50.33° limit" cols={sensCols} rows={sens} />
      <LandGapFigure />
      <DataTable caption="Fold limit θ (deg) for land and gap combinations (T = 1 mm, β = 70°)" cols={lgCols} rows={lgRows} />
      <p>A sharp edge (ℓ = 0) would raise the limit, but it cannot be manufactured or kept: a real edge is rounded or burred at some scale. Whatever land is chosen has a tolerance, and the stow angle must keep clear of its worst case.</p>

      <h2 id="pack">Stowed pack and envelope</h2>
      <DataTable caption="Stowed pack at θ = 49.83°" cols={pkCols} rows={pk} />
      <p>The pack fits, but the fit is fragile, and the reason is a slope: near the stow angle the width changes by about {f1((F.fit.wAt2Less - F.pack.W) / 2)} mm for every degree of fold. The pack is 100 mm wide at θ = {f2(F.fit.thetaFit)}°, which is only {f2(F.fit.window)}° below the {f2(F.limit)}° limit.</p>
      <Callout title="Finding: the envelope fit depends on microns" kind="neg"><p style={{ margin: 0 }}>If the real fold limit came out lower than calculated, the array would have to stop short of its stow angle and the pack would no longer fit. Even with no stowing margin at all, the land can grow by only {(F.fit.ellRise * 1000).toFixed(1)} µm (from 0.100 to {F.fit.ellMax.toFixed(4)} mm) before the limit drops to {f2(F.fit.thetaFit)}°. Stopping 2° short would make the pack {F.fit.wAt2Less.toFixed(1)} mm wide. This is a result of the closed-form model with a placeholder land; it says the design is sensitive, not that it is impossible. A real design would need extra width margin or a different thickness-accommodation method.</p></Callout>
      <p>The height allowance for hinge hardware ({f1(F.pack.Hhw - F.pack.H)} mm) is also a placeholder equal to the panel thickness, and the 0.30 mm x-clearance is smaller than many dispenser tolerances (not assessed here).</p>

      <h2 id="r2">The revised section and R2</h2>
      <p>The optimisation (<Link to="/optimisation">Design optimisation</Link>) found that the hinge gap and the bevel are what hold the area back. R2 uses a gap of {SELECTED.g} mm and a bevel of {SELECTED.beta}° with the same 1 mm thickness and the same 0.10 mm placeholder land. That section is a choice of numbers, not a designed hinge.</p>
      <DataTable caption="R1′ and R2 through the same closed-form limit" cols={[{ key: 'q', head: 'Quantity' }, { key: 'r1', head: 'R1′', num: true }, { key: 'r2', head: 'R2', num: true }] as Col<{ q: string; r1: string; r2: string }>[]} rows={[
        { q: 'Section (T, g, β, ℓ)', r1: `${BASELINE.T} mm, ${BASELINE.g} mm, ${BASELINE.beta}°, ${BASELINE.ell} mm`, r2: `${SELECTED.T} mm, ${SELECTED.g} mm, ${SELECTED.beta}°, ${SELECTED.ell} mm` },
        { q: 'Sector angle α (zero-thickness limit)', r1: `${BASELINE.alpha}°`, r2: `${SELECTED.alpha}°` },
        { q: 'Back-corner angle γ_b / land-corner angle γ_ℓ', r1: `${BASELINE.gamma_back_deg.toFixed(2)}° / ${BASELINE.gamma_land_deg.toFixed(2)}°`, r2: `${SELECTED.gamma_back_deg.toFixed(2)}° / ${SELECTED.gamma_land_deg.toFixed(2)}°` },
        { q: 'Governing corner', r1: BASELINE.limit_governed_by, r2: SELECTED.limit_governed_by },
        { q: 'Closed-form fold limit', r1: `${BASELINE.theta_lim.toFixed(3)}°`, r2: `${SELECTED.theta_lim.toFixed(3)}°` },
        { q: '3-D contact scan', r1: `${BASELINE.scan_3d_limit_deg}°`, r2: `${SELECTED.scan_3d_limit_deg}°` },
        { q: 'Stow angle (limit − 0.5°)', r1: `${BASELINE.theta_stow.toFixed(3)}°`, r2: `${SELECTED.theta_stow.toFixed(3)}°` },
        { q: 'Fit window (limit minus the angle where the pack is 100 mm wide)', r1: `${fix(BASELINE.fit_window_deg, 2)}°`, r2: `${fix(SELECTED.fit_window_deg, 2)}°` },
        { q: 'Land growth that stops the pack fitting', r1: `${fix(BASELINE.land_headroom_um_zero_margin)} µm`, r2: `${fix(SELECTED.land_headroom_um_zero_margin)} µm` },
      ]} />
      <p>For R2 the two corners are almost tied ({SELECTED.gamma_back_deg.toFixed(2)}° against {SELECTED.gamma_land_deg.toFixed(2)}°), with the back corner slightly ahead. That changes the sensitivities: thickness and bevel now matter, and the land still does.</p>
      <DataTable caption={`Sensitivity of R2's ${lim2.toFixed(2)}° limit (same closed form)`} cols={sensCols} rows={sens2} />
      <p>The CAD model checks the result independently. Built as solids in OpenCascade, R2 shows no overlap between any pair of panels at the stow angle or {(0.05).toFixed(2)}° below the limit, and {`1.50 mm³`} of overlap {(0.3).toFixed(2)}° above it. The same test for R1′ gives no overlap below the limit and 0.010 mm³ above it. The CAD check shows the limit is where contact begins for these solids; it does not show that a real hinge will reach it.</p>
      <Callout title="Tolerance" kind="neg"><p style={{ margin: 0 }}>R2's land may grow by {fix(SELECTED.land_headroom_um_zero_margin)} µm before the pack stops fitting. That is a few times R1′'s {fix(BASELINE.land_headroom_um_zero_margin)} µm, and still far below what a machined or etched 1 mm aluminium edge holds without deliberate control. A real design would need a measured land and a tolerance study.</p></Callout>

      <h2 id="unknowns">What is not established</h2>
      <ul className="bul">
        <li><strong>Hinge design.</strong> The model places the hinge axis on the top face but does not design the hinge. The hardware is mass-budgeted as a placeholder ({f1(29.5)} g for R1′). A knuckle and pin small enough for T = 1 mm has not been drawn. The CAD model draws the hinge axes as thin pins for reference only.</li>
        <li><strong>Land and gap.</strong> Both are placeholders. They set the limit, and only manufacturing capability can fix them.</li>
        <li><strong>Method alternatives.</strong> Offset-panel, tapered-panel and other thickness-accommodation methods have not been compared. See the <Link to="/documentation#references">references</Link>.</li>
        <li><strong>Deployment.</strong> The model gives the fully stowed and fully open states, not a path between them or the forces on it.</li>
        <li><strong>Panel stiffness.</strong> The panels are treated as rigid. At 1 mm they are not; that needs structural analysis (<Link to="/structure">Structural analysis</Link>).</li>
      </ul>
    </Page>
  )
}
