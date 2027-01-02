import { Link } from 'react-router-dom'
import { Page } from '../components/ui'

export default function About() {
  return (
    <Page title="About" lead={<>PROJECT MIURA is an independent concept study of a folded solar array for a 3U CubeSat. It is calculation and CAD only, written to be checked.</>} narrow>
      <h2 className="mt-6" id="scope">Scope</h2>
      <p>The study asks whether one Miura-ori array can do three jobs: pack small, regulate power, and manage orbital drag. It sizes a baseline (R1′), finds its fold limit with thick panels, and estimates power, drag and mass. Version 2.0 searches for a design with more area in the same envelope (R2) and builds a parametric CAD model of both. It does not design a mechanism, a hinge, a cell layout or a flight unit.</p>
      <h2 id="how">How it was made</h2>
      <p>The analysis, the scripts and this site were produced with the help of an AI assistant (Claude), working from the project's brief and earlier notes. Calculations were cross-checked against independent models and published equations, and every number carries a status that says how far to trust it. No outside engineer has reviewed the work, so treat it as a careful first pass, not a qualified design.</p>
      <h2 id="independence">Independence</h2>
      <p>The study is independent of any launch provider, satellite builder or component supplier. No vendor has seen or approved it.</p>
      <h2 id="licence">Licence and reuse</h2>
      <p>The source code is released under the MIT licence. The text, figures and data have no licence chosen yet; until the owner picks one, they are all rights reserved. The repository documentation proposes CC BY 4.0 for the content, pending approval.</p>
      <h2 id="contact">Corrections</h2>
      <p>No personal contact details are published here. Errors and questions should be raised through the project repository's issue tracker once the repository is public. Open limitations are listed in <Link to="/documentation#issues">Documentation</Link>.</p>
    </Page>
  )
}
