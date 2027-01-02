import { lazy, Suspense } from 'react'
import type { DesignKey } from '../lib/designs'

const ViewerPanel = lazy(() => import('./ViewerPanel'))
const CompareViewer = lazy(() => import('./CompareViewer'))

const holder = (height: number, text: string) => <div className="viewer"><div className="viewport grid place-items-center text-mute" style={{ height }} role="status">{text}</div></div>

/** Loads the Three.js viewer only when a page needs it. The placeholder holds the viewport's height so the page does not jump. */
export default function LazyViewer({ height = 460, variant = 'full', initial, choices }: { height?: number; variant?: 'full' | 'hero'; initial?: DesignKey; choices?: DesignKey[] }) {
  return (
    <Suspense fallback={holder(height, 'Loading 3D viewer…')}>
      <ViewerPanel height={height} variant={variant} initial={initial} choices={choices} />
    </Suspense>
  )
}

export function LazyCompare({ height = 460 }: { height?: number }) {
  return (
    <Suspense fallback={holder(height, 'Loading comparison viewer…')}>
      <CompareViewer height={height} />
    </Suspense>
  )
}
