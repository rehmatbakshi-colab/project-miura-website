import { Link } from 'react-router-dom'
import { Callout, DataTable, Eq, Page, type Col } from '../components/ui'
import { CreasePattern, ProfileDiagram } from '../components/Diagrams'
import { GeometryAnglesFigure, GeometryExtentsFigure } from '../charts/Charts'
import LazyViewer from '../viewer/LazyViewer'
import { verification } from '../data'

type V = { theta: number; W: number; L: number; H: number; facet_tilt_deg: number; rho_a_eq_deg: number; rho_b_eq_deg: number }
const R1p = verification.R1p as unknown as Record<string, V>
const rows = Object.values(R1p).sort((a, b) => a.theta - b.theta)
const cols: Col<V>[] = [
  { key: 'theta', head: 'θ (deg)', num: true, fmt: (v) => (+(v as number)).toFixed(1) },
  { key: 'W', head: 'W (mm)', num: true, fmt: (v) => (+(v as number)).toFixed(2) },
  { key: 'L', head: 'L (mm)', num: true, fmt: (v) => (+(v as number)).toFixed(2) },
  { key: 'H', head: 'H (mm)', num: true, fmt: (v) => (+(v as number)).toFixed(2) },
  { key: 'facet_tilt_deg', head: 'tilt φ (deg)', num: true, fmt: (v) => (+(v as number)).toFixed(2) },
  { key: 'rho_a_eq_deg', head: 'ρₐ (deg)', num: true, fmt: (v) => (+(v as number)).toFixed(2) },
  { key: 'rho_b_eq_deg', head: 'ρ_b (deg)', num: true, fmt: (v) => (+(v as number)).toFixed(2) },
]

export default function Geometry() {
  return (
    <Page title="Origami geometry" lead={<>A Miura-ori sheet folds along two families of creases and has one degree of freedom: a single fold angle θ sets every other dimension. This page gives the equations used, checks them against a numerical model, and lets you fold the R1′ array yourself.</>}>
      <h2 id="pattern" className="mt-6">The pattern</h2>
      <p>The array is a grid of identical parallelogram facets with sides a and b and an included angle α. Straight creases run along the b edges; zigzag creases run along the a edges. Folding bends both families together.</p>
      <figure className="my-6">
        <div className="bg-bg2 border border-rule p-3 max-w-[44rem]"><CreasePattern /></div>
        <figcaption className="mt-2 text-[.92rem] text-mute max-w-[80ch]">Flat crease pattern of R1′ (4 rows × 8 columns; R2 uses 7 × 9 facets of 18 × 27.5 mm with α = 70°), drawn from the same vertex function as the 3D viewer. Cyan: zigzag creases (edge length a). Amber: straight creases (edge length b).</figcaption>
      </figure>

      <h2 id="equations">Equations</h2>
      <p>With θ the angle between the b edge and the base plane, the cell dimensions are:</p>
      <Eq block tex={String.raw`u = b\cos\theta,\qquad v = b\sin\theta,\qquad t = \frac{a\cos\alpha}{\cos\theta},\qquad s = a\sqrt{1-\left(\frac{\cos\alpha}{\cos\theta}\right)^{2}}`} />
      <p>Vertex (i, j), for i = 0…C along x and j = 0…R along y, sits at:</p>
      <Eq block tex={String.raw`x_{ij} = i\,s,\qquad y_{ij} = j\,u + t\,(i \bmod 2),\qquad z_{ij} = v\,(j \bmod 2)`} />
      <p>The array extents, facet tilt and the fold angle of each crease family follow:</p>
      <Eq block tex={String.raw`W = C\,s,\qquad L = R\,u + t,\qquad H = v,\qquad \sin\theta = \sin\alpha\,\sin\varphi`} />
      <Eq block tex={String.raw`\rho_a = 2\arcsin\!\left(\frac{\sin\theta}{\sin\alpha}\right)\ \text{(zigzag, edge } a),\qquad \rho_b = 2\arcsin\!\left(\frac{\tan\theta}{\tan\alpha}\right)\ \text{(straight, edge } b)`} />
      <p>The model is valid while cos α ≤ cos θ, that is 0 ≤ θ ≤ α. At θ = α the width s falls to zero and the zero-thickness sheet is fully folded flat. The total facet area is constant:</p>
      <Eq block tex={String.raw`A = R\,C\,a\,b\,\sin\alpha`} />
      <p>For R1′ (a = 25 mm, b = 30 mm, α = 56°, R = 4, C = 8) that is 19,897 mm². ρ is measured from flat, so ρ = 180° is fully closed.</p>
      <figure className="my-6">
        <div className="bg-bg2 border border-rule p-3 max-w-[34rem]"><ProfileDiagram /></div>
        <figcaption className="mt-2 text-[.92rem] text-mute max-w-[80ch]">Side profile of one column of the zero-thickness model at θ = 30°. Each straight-crease edge b rises by v = b sin θ over a run u = b cos θ; the pattern repeats every two edges.</figcaption>
      </figure>

      <h2 id="verification">How the equations were checked</h2>
      <p>The closed-form results were compared with an independent calculation. A script builds the vertices from the formulas above, then measures what a folded sheet must satisfy: all edge lengths equal a or b, interior angles are α and 180° − α, every facet is planar, and the dihedral angles between neighbouring facet normals equal ρₐ and ρ_b. All four held to numerical precision at θ = 30°, 50° and 56°. The browser geometry (TypeScript) was then compared with the Python data: 236 values agree to within 1 × 10⁻³ (the stored data are rounded to four decimals).</p>
      <DataTable caption="R1′ at three fold angles, from the verified model" cols={cols} rows={rows} />
      <Callout title="What the check does not cover"><p style={{ margin: 0 }}>It confirms that the equations describe a rigidly foldable zero-thickness Miura-ori. It does not show that a real, thick panel can reach these angles. At θ = 56° the width is zero, which no thick panel can do; see <Link to="/thick-panel">Thick-panel engineering</Link> for the achievable range.</p></Callout>

      <h2 id="viewer">Fold the arrays</h2>
      <p>The panels in this viewer are the solids from the CAD model (see <Link to="/cad">CAD development</Link>), one instance per facet, placed by the vertex equations above. A script compares every facet pose in the browser code with the pose exported from CAD; they agree to 10⁻¹³ mm. Choose R1′ (the baseline) or R2 (the optimised candidate), step through the four CAD states or use the slider, and switch between thick panels, which stop at the thick-panel limit, and the idealised surface, which does not. The equations hold for every design; only a, b, α, R and C change.</p>
      <LazyViewer height={520} variant="full" />

      <h2 id="sweep">Size and angles across the fold</h2>
      <GeometryExtentsFigure />
      <GeometryAnglesFigure />
      <p>The array shrinks in width far faster than in length: between θ = 0° and the stow angle the width drops by about 40%, from 166 mm to 99.7 mm, while the length drops by about 26%, from 134 mm to 99.1 mm. Height grows as the facets stand up.</p>
    </Page>
  )
}
