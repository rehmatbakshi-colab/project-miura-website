import { useEffect, useMemo, useState, type ReactNode } from 'react'
import katex from 'katex'
import type { ParamRow } from '../data'

/** Renders TeX with KaTeX (MathML + HTML output, so screen readers get the maths). */
export function Eq({ tex, block = false, label }: { tex: string; block?: boolean; label?: string }) {
  const html = useMemo(() => katex.renderToString(tex, { displayMode: block, throwOnError: false, output: 'htmlAndMathml', strict: 'ignore' }), [tex, block])
  if (block) return <div className="eq-block" tabIndex={0} role="math" aria-label={label ?? tex} dangerouslySetInnerHTML={{ __html: html }} />
  return <span dangerouslySetInnerHTML={{ __html: html }} />
}

const STATUS_STYLE: Record<ParamRow['status'], { c: string; hint: string }> = {
  REQUIREMENT: { c: '#36c5e8', hint: 'Set by the project brief' },
  CALCULATED: { c: '#93a4b8', hint: 'Computed here from the inputs above it' },
  ASSUMPTION: { c: '#f0b45a', hint: 'Chosen value, not measured' },
  PLACEHOLDER: { c: '#f0b45a', hint: 'Stand-in value that needs a real source' },
  UNVERIFIED: { c: '#f08a7a', hint: 'Taken from a source that has not been checked' },
}
export function Status({ s }: { s: ParamRow['status'] }) {
  const st = STATUS_STYLE[s]
  return <span className="badge" style={{ color: st.c }} title={st.hint}>{s.toLowerCase()}</span>
}

export function Callout({ title, kind, children }: { title: string; kind?: 'neg'; children: ReactNode }) {
  return (
    <div role="note" className={`callout${kind === 'neg' ? ' neg' : ''}`}>
      <span className="label">{title}</span>
      {children}
    </div>
  )
}

export function PageHead({ title, lead }: { title: string; lead: ReactNode }) {
  return (
    <header className="wrap pt-12 pb-6">
      <h1 className="max-w-[22ch]">{title}</h1>
      <div className="mt-4 text-[1.12rem] text-mute max-w-[68ch] leading-relaxed">{lead}</div>
    </header>
  )
}

export function useTitle(t: string) {
  useEffect(() => {
    document.title = t === 'Home' ? 'PROJECT MIURA | Origami-based deployable structures for CubeSats' : `${t} | PROJECT MIURA`
  }, [t])
}

export function Page({ title, lead, children, narrow }: { title: string; lead: ReactNode; children: ReactNode; narrow?: boolean }) {
  useTitle(title)
  return (
    <>
      <PageHead title={title} lead={lead} />
      <div className={`wrap pb-20 ${narrow ? 'narrow' : ''}`}>{children}</div>
    </>
  )
}

export type Col<T> = { key: keyof T & string; head: string; num?: boolean; fmt?: (v: T[keyof T], row: T) => ReactNode }
export function DataTable<T extends Record<string, unknown>>({ caption, cols, rows, dense }: { caption: string; cols: Col<T>[]; rows: T[]; dense?: boolean }) {
  return (
    <div className="scroll-x" tabIndex={0} role="region" aria-label={caption}>
      <table className={`data${dense ? ' dense' : ''}`}>
        <caption>{caption}</caption>
        <thead><tr>{cols.map((c) => <th key={c.key} scope="col" className={c.num ? 'num' : ''}>{c.head}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{cols.map((c) => <td key={c.key} className={c.num ? 'num' : ''}>{c.fmt ? c.fmt(r[c.key], r) : String(r[c.key] ?? '')}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Figure({ id, title, children, caption, source, file, table }: { id: string; title: string; children: ReactNode; caption: ReactNode; source: string; file?: string; table?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const base = import.meta.env.BASE_URL
  return (
    <figure id={id} className="my-8">
      <figcaption className="font-display text-[1.02rem] text-ink mb-2">{title}</figcaption>
      <div className="bg-bg2 border border-rule px-2 py-3 sm:px-4">{children}</div>
      <p className="mt-2 text-[0.92rem] text-mute max-w-[80ch]">{caption}</p>
      <p className="mt-1 text-[0.82rem] text-mute font-mono">
        Source: {source}{file && <> · <a href={`${base}${file}`} download>download data (JSON)</a></>}
        {table && <> · <button type="button" className="underline text-cyan bg-transparent border-0 p-0 cursor-pointer font-mono text-[0.82rem]" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'hide data table' : 'show data table'}</button></>}
      </p>
      {table && open && <div className="mt-3">{table}</div>}
    </figure>
  )
}

export function Num({ v, d = 2, unit }: { v: number; d?: number; unit?: string }) {
  return <>{v.toFixed(d)}{unit ? `\u202f${unit}` : ''}</>
}

export function KV({ rows }: { rows: [ReactNode, ReactNode, ReactNode?][] }) {
  return (
    <dl className="kv">
      {rows.map(([k, v, n], i) => (
        <div key={i} className="kv-row">
          <dt>{k}</dt>
          <dd>{v}{n && <span className="kv-note">{n}</span>}</dd>
        </div>
      ))}
    </dl>
  )
}
