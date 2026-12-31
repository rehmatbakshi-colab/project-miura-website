/** Wordmark glyph: three rows of a Miura-ori crease pattern. Cyan = zigzag creases, amber = straight creases. */
export default function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <g fill="none" strokeLinejoin="round" strokeLinecap="round" strokeWidth="3">
        <path d="M6 22 L21 15 L36 22 L51 15 L60 19" stroke="#36C5E8" />
        <path d="M6 36 L21 29 L36 36 L51 29 L60 33" stroke="#36C5E8" />
        <path d="M6 50 L21 43 L36 50 L51 43 L60 47" stroke="#36C5E8" />
        <path d="M21 15 V43 M36 22 V50" stroke="#F0B45A" />
      </g>
    </svg>
  )
}
