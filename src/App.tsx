import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'

const Engineering = lazy(() => import('./pages/Engineering'))
const Geometry = lazy(() => import('./pages/Geometry'))
const ThickPanel = lazy(() => import('./pages/ThickPanel'))
const Cad = lazy(() => import('./pages/Cad'))
const Optimisation = lazy(() => import('./pages/Optimisation'))
const Compare = lazy(() => import('./pages/Compare'))
const Power = lazy(() => import('./pages/Power'))
const Drag = lazy(() => import('./pages/Drag'))
const Structure = lazy(() => import('./pages/Structure'))
const Documentation = lazy(() => import('./pages/Documentation'))
const About = lazy(() => import('./pages/About'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<div className="wrap py-24 text-mute" role="status">Loading page…</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/engineering" element={<Engineering />} />
          <Route path="/geometry" element={<Geometry />} />
          <Route path="/thick-panel" element={<ThickPanel />} />
          <Route path="/cad" element={<Cad />} />
          <Route path="/optimisation" element={<Optimisation />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/power" element={<Power />} />
          <Route path="/drag" element={<Drag />} />
          <Route path="/structure" element={<Structure />} />
          <Route path="/documentation" element={<Documentation />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  )
}
