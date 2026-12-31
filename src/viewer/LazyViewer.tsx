import { lazy, Suspense } from 'react'

const ViewerPanel = lazy(() => import('./ViewerPanel'))

/** Loads the Three.js viewer only when a page needs it. The placeholder holds the viewport's height so the page does not jump. */
export default function LazyViewer({ height = 460, variant = 'full' }: { height?: number; variant?: 'full' | 'hero' }) {
  return (
    <Suspense fallback={<div className="viewer"><div className="viewport grid place-items-center text-mute" style={{ height }} role="status">Loading 3D viewer…</div></div>}>
      <ViewerPanel height={height} variant={variant} />
    </Suspense>
  )
}
