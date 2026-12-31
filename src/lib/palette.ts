// Chart colours. Validated against the panel surface (#182538) with the dataviz palette checker (dark mode):
//   SERIES  -> categorical, 4 slots: lightness band, chroma, CVD separation, normal-vision separation, contrast all PASS.
//   RAMP6   -> ordinal (single hue, monotone lightness) for the fold-angle series: all checks PASS.
// Colour never carries identity alone: every series also has a dash pattern, a marker shape and a legend/tooltip entry.
export const SERIES = ['#25A8CF', '#CF8B25', '#9C86E8', '#4BAF82'] as const
export const RAMP6 = ['#1D6F8C', '#2C8DB0', '#46AACF', '#6FC4E6', '#A0DAF3', '#DDF4FD'] as const
export const DASHES = [undefined, '7 4', '2 3', '10 3 2 3'] as const
export const GRID = '#24344a'
export const AXIS = '#93a4b8'
export const SURFACE = '#182538'
export const BAD = '#F08A7A'
