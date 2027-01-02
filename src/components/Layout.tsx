import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo'

type Item = { to: string; label: string }
type Group = { label: string; items?: Item[]; to?: string }
export const NAV: Group[] = [
  { label: 'Overview', items: [{ to: '/', label: 'Home' }, { to: '/engineering', label: 'Engineering overview' }] },
  { label: 'Engineering', items: [{ to: '/geometry', label: 'Origami geometry' }, { to: '/thick-panel', label: 'Thick-panel engineering' }, { to: '/cad', label: 'CAD development' }, { to: '/optimisation', label: 'Design optimisation' }, { to: '/compare', label: 'Baseline vs optimised' }] },
  { label: 'Analysis', items: [{ to: '/power', label: 'Power analysis' }, { to: '/drag', label: 'Orbital drag analysis' }, { to: '/structure', label: 'Structural analysis' }] },
  { label: 'Documentation', to: '/documentation' },
  { label: 'About', to: '/about' },
]

export default function Layout({ children }: { children: ReactNode }) {
  const loc = useLocation()
  const [open, setOpen] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    setOpen(null); setMenu(false)
    if (loc.hash) { const el = document.getElementById(decodeURIComponent(loc.hash.slice(1))); if (el) { el.scrollIntoView(); return } }
    window.scrollTo(0, 0)
    if (first.current) { first.current = false; return }
    main.current?.focus({ preventScroll: true })
  }, [loc.pathname, loc.hash])

  useEffect(() => {
    const down = (e: MouseEvent) => { if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(null) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(null); setMenu(false) } }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [])

  const groupActive = (g: Group) => (g.to ? loc.pathname === g.to : g.items!.some((i) => i.to === loc.pathname))

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus() }}>Skip to content</a>
      <header className="border-b border-rule bg-bg sticky top-0 z-40">
        <div className="wrap flex items-center justify-between h-16 gap-4">
          <Link to="/" className="flex items-center gap-3 no-underline text-ink hover:text-ink" aria-label="PROJECT MIURA, home">
            <Logo />
            <span className="font-display font-bold tracking-[0.14em] text-[1.02rem]">PROJECT MIURA</span>
          </Link>
          <button type="button" className="btn md:hidden" aria-expanded={menu} aria-controls="site-nav" onClick={() => setMenu(!menu)}>{menu ? 'Close' : 'Menu'}</button>
          <nav id="site-nav" ref={navRef} aria-label="Main" className={`${menu ? 'block' : 'hidden'} md:block absolute md:static top-16 left-0 right-0 bg-bg md:bg-transparent border-b md:border-0 border-rule px-5 md:px-0 pb-4 md:pb-0 max-h-[80vh] overflow-y-auto md:overflow-visible`}>
            <ul className="plain md:flex md:items-center md:gap-1 m-0">
              {NAV.map((g) => (
                <li key={g.label} className="relative">
                  {g.to ? (
                    <NavLink to={g.to} className={({ isActive }) => `navlink${isActive ? ' on' : ''}`}>{g.label}</NavLink>
                  ) : (
                    <>
                      <button type="button" className={`navlink${groupActive(g) ? ' on' : ''}`} aria-expanded={open === g.label} aria-haspopup="true" onClick={() => setOpen(open === g.label ? null : g.label)}>
                        {g.label}<span aria-hidden="true" className="ml-1 text-[0.7em]">{open === g.label ? '▴' : '▾'}</span>
                      </button>
                      <ul className={`plain submenu ${open === g.label ? 'block' : 'hidden'} md:absolute md:left-0 md:top-full md:min-w-[15rem] md:bg-bg2 md:border md:border-rule md:z-50`}>
                        {g.items!.map((i) => (
                          <li key={i.to}><NavLink to={i.to} end className={({ isActive }) => `sublink${isActive ? ' on' : ''}`}>{i.label}</NavLink></li>
                        ))}
                      </ul>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" ref={main} tabIndex={-1} className="outline-none min-h-[70vh]">{children}</main>
      <footer className="border-t border-rule bg-bg2 mt-12">
        <div className="wrap py-10 grid gap-8 md:grid-cols-[1.4fr_1fr_1fr] text-[0.94rem]">
          <div>
            <p className="font-display font-bold tracking-[0.14em] mb-2">PROJECT MIURA</p>
            <p className="text-mute max-w-[46ch]">An independent concept study. Everything on this site is calculation and simulation. Nothing has been built, tested, qualified or flown.</p>
          </div>
          <div>
            <p className="font-display mb-2">Pages</p>
            <ul className="plain text-mute">
              {NAV.flatMap((g) => g.items ?? [{ to: g.to!, label: g.label }]).map((i) => <li key={i.to}><Link to={i.to}>{i.label}</Link></li>)}
            </ul>
          </div>
          <div>
            <p className="font-display mb-2">Status</p>
            <ul className="plain text-mute">
              <li>Baseline design R1′</li>
              <li>Release 1.0.0 (draft)</li>
              <li><Link to="/documentation#not-demonstrated">What this study does not demonstrate</Link></li>
              <li>Code: MIT licence</li>
            </ul>
          </div>
        </div>
      </footer>
    </>
  )
}
