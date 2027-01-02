import { Callout, DataTable, Eq, KV, Page, type Col } from '../components/ui'
import { DragAreaFigure, DragLifeFigure } from '../charts/Charts'
import { F, f1, f2 } from '../lib/facts'
import { drag } from '../data'
import { LifeFigure } from '../charts/Charts2'
import { perfOf } from '../lib/designs'
import { perf2 } from '../data'

const cfgs = Object.keys(drag.life) as (keyof typeof drag.life)[]
type L = { cfg: string; area: number; f70: number; f100: number; f150: number; f200: number }
const rows: L[] = cfgs.map((c) => ({ cfg: c, area: drag.life[c].A, f70: F.life(c, '70'), f100: F.life(c, '100'), f150: F.life(c, '150'), f200: F.life(c, '200') }))
const cols: Col<L>[] = [{ key: 'cfg', head: 'Configuration' }, { key: 'area', head: 'Area (m²)', num: true, fmt: (v) => (+(v as number)).toFixed(5) },
  ...(['f70', 'f100', 'f150', 'f200'] as const).map((k) => ({ key: k, head: `F10.7 = ${k.slice(1)}`, num: true, fmt: (v: unknown) => (+(v as number)).toFixed(2) }) as Col<L>)]

type A = { att: string; yr: number }
const att = drag.attitude_life_open_flat_F150_yr as Record<string, number>
const arows: A[] = Object.entries(att).map(([k, v]) => ({ att: k, yr: v }))
const acols: Col<A>[] = [{ key: 'att', head: 'Attitude (array open flat, F10.7 = 150)' }, { key: 'yr', head: 'Lifetime (years)', num: true, fmt: (v) => (+(v as number)).toFixed(2) }]

type C = { ph: string; stowed: number; open: number; pct: number }
const cyc = drag.open_vs_stowed_pct_cycle as Record<string, number>
const crows: C[] = Object.keys(cyc).map((ph) => ({ ph, stowed: drag.life['bus + stowed array'].cycle_by_start_phase_deg[ph as '0'], open: drag.life['bus + array open flat'].cycle_by_start_phase_deg[ph as '0'], pct: cyc[ph] }))
const ccols: Col<C>[] = [{ key: 'ph', head: 'Cycle phase at launch (deg)', num: true }, { key: 'stowed', head: 'Stowed (yr)', num: true, fmt: (v) => (+(v as number)).toFixed(2) }, { key: 'open', head: 'Open (yr)', num: true, fmt: (v) => (+(v as number)).toFixed(2) }, { key: 'pct', head: 'Open vs stowed', num: true, fmt: (v) => `${(+(v as number)).toFixed(1)}%` }]

export default function Drag() {
  const o = F.life('bus + array open flat'), s = F.life('bus + stowed array')
  return (
    <Page title="Orbital drag analysis" lead={<>Can the array change how long the satellite stays in orbit? Opening it raises drag area by about 11% and shortens a 500 km lifetime by about 10%. That is real, but small next to the effect of solar activity or attitude.</>}>
      <h2 id="method" className="mt-6">Method</h2>
      <p>Lifetime is found by integrating the decay of a circular orbit from 500 km to 150 km, using the standard drag form with density from the NRLMSIS atmosphere (via the pymsis package):</p>
      <Eq block tex={String.raw`\frac{da}{dt} = -\,C_D\,\frac{A}{m}\,\rho(h)\,\sqrt{\mu\,a}`} />
      <KV rows={[
        ['Mass', `${drag.m_bus} kg bus + ${(drag.m_array * 1000).toFixed(0)} g array = ${drag.m_total.toFixed(3)} kg`, 'Bus mass is an assumption.'],
        ['Drag coefficient', `${drag.cd}`, 'Assumed. Results at 2.0 and 2.6 are in the repository data.'],
        ['Area', 'Mean projected area of a randomly tumbling satellite (300 directions)', 'Also given for three fixed attitudes.'],
        ['Atmosphere', 'NRLMSIS, 21 June 2026, averaged over four longitudes and five latitudes, Ap = 15', 'F10.7 held constant at 70, 100, 150, 200 sfu, or following an 11-year cycle.'],
        ['Mounting', 'Wing root on the +X face, centred on the 340.5 mm length', 'Assumption; the stowed pack is treated as the same wing at the stow angle. How it gets there is not designed.'],
      ]} />

      <h2 id="area">Drag area</h2>
      <DragAreaFigure />

      <h2 id="life">Lifetime</h2>
      <DragLifeFigure />
      <DataTable caption="Lifetime from 500 km to 150 km (years), constant solar flux" cols={cols} rows={rows} />
      <Callout title="What the numbers say"><p style={{ margin: 0 }}>At F10.7 = 150 the array open flat gives a {f2(o)} year lifetime against {f2(s)} years stowed: {f1(-F.openVsStowed['150'])}% shorter. Across the activity levels the difference stays between {f1(-F.openVsStowed['70'])}% and {f1(-F.openVsStowed['200'])}%. A stowed array shortens the bare bus lifetime by only about 3%. For comparison, going from F10.7 = 70 to 200 shortens lifetime about ten times.</p></Callout>

      <h2 id="cycle">Through a solar cycle</h2>
      <p>Following an 11-year cycle (F10.7 = 135 + 65 cos of cycle phase) the effect depends on when in the cycle the satellite launches, as the table shows. The lifetime itself varies by a factor of four across launch phase.</p>
      <DataTable caption="Open against stowed array, by solar-cycle phase at launch" cols={ccols} rows={crows} />

      <h2 id="attitude">Attitude changes more than the array does</h2>
      <p>If the satellite did not tumble but held an attitude, the answer would depend far more on the attitude than on the array:</p>
      <DataTable caption="Lifetime with the array open flat, by attitude" cols={acols} rows={arows} />
      <p>Flying nose-on gives a lifetime more than four times the tumbling value, which is a far larger lever than opening the array. The drag figure for an array of this size, about {F.areaPct.toFixed(0)}% of the target area, is small because the array is small.</p>

      <h2 id="r2">R2 against R1′</h2>
      <p>The same decay integration was run for the optimised design R2, and for R1′ again as a cross-check, with a separate script ({'data-pipeline/v2_perf.py'}) that uses {perf2.drag_assumptions.tumbling_directions} tumbling directions and a single atmosphere profile. The R1′ result matches the table above.</p>
      <DataTable caption="Tumbling mean area and lifetime at F10.7 = 150" cols={[{ key: 'q', head: 'Quantity' }, { key: 'r1', head: 'R1′', num: true }, { key: 'r2', head: 'R2', num: true }] as Col<{ q: string; r1: string; r2: string }>[]} rows={(() => {
        const a = perfOf('R1p')!.drag, b = perfOf('R2')!.drag
        return [
          { q: 'Total mass (kg)', r1: a.m_total_kg.toFixed(3), r2: b.m_total_kg.toFixed(3) },
          { q: 'Tumbling area, stowed (m²)', r1: a.A_tumble_stowed_m2.toFixed(5), r2: b.A_tumble_stowed_m2.toFixed(5) },
          { q: 'Tumbling area, open flat (m²)', r1: a.A_tumble_open_m2.toFixed(5), r2: b.A_tumble_open_m2.toFixed(5) },
          { q: 'Lifetime, stowed (yr)', r1: a.life_yr_stowed['150'].toFixed(2), r2: b.life_yr_stowed['150'].toFixed(2) },
          { q: 'Lifetime, open flat (yr)', r1: a.life_yr_open['150'].toFixed(2), r2: b.life_yr_open['150'].toFixed(2) },
          { q: 'Open against stowed', r1: `${a.open_vs_stowed_pct_F150.toFixed(1)}%`, r2: `${b.open_vs_stowed_pct_F150.toFixed(1)}%` },
        ]
      })()} />
      <LifeFigure />
      <p>A larger array gives a larger lever: opening R2 shortens the lifetime by about {Math.abs(perfOf('R2')!.drag.open_vs_stowed_pct_F150).toFixed(0)}%, against about {Math.abs(perfOf('R1p')!.drag.open_vs_stowed_pct_F150).toFixed(0)}% for R1′. Attitude and solar activity still matter several times more. The assumptions and limitations below apply to both.</p>

      <h2 id="limits">Limitations</h2>
      <ul className="bul">
        <li>Circular orbit, no J2, no solar radiation pressure, no atmospheric lift. Density is a single profile, not a time-varying field.</li>
        <li>Cd is assumed constant. Free-molecular drag on a folded surface depends on the facets' angle to the flow, which this model treats through projected area only.</li>
        <li>Tumbling is an idealisation; real attitude behaviour is not simulated, so no pointing or stability assessment is made.</li>
        <li>The bus mass and area are those of a bare 3U, with no deployed antennas or other appendages.</li>
        <li>The pose and the mechanism for deploying the pack to this wing position are undefined. The numbers here assume that problem is solved.</li>
        <li>NRLMSIS gives climatology, not a forecast. The 2026 date is a convenience for the profile, not a mission date.</li>
      </ul>
    </Page>
  )
}
