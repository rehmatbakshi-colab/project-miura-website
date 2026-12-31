import { Link } from 'react-router-dom'
import { Page } from '../components/ui'

export default function NotFound() {
  return (
    <Page title="Page not found" lead="This address does not match a page on the site.">
      <p>Check the address, or go to the <Link to="/">home page</Link>. The <Link to="/documentation">documentation</Link> lists everything the site covers.</p>
    </Page>
  )
}
