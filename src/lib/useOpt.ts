import { useEffect, useState } from 'react'
import { loadOptimisation, type OptData } from '../data'

/** Loads the 650 kB optimisation dataset when a page that charts it is opened. */
export function useOpt(): { opt: OptData | null; err: boolean } {
  const [opt, setOpt] = useState<OptData | null>(null)
  const [err, setErr] = useState(false)
  useEffect(() => { let live = true; loadOptimisation().then((d) => { if (live) setOpt(d) }, () => { if (live) setErr(true) }); return () => { live = false } }, [])
  return { opt, err }
}
