/** Format a price for display, handling very large and very tiny values. */
export function formatPrice(p: number): string {
  if (!Number.isFinite(p)) return '$0'
  if (p === 0) return '$0'
  const abs = Math.abs(p)
  if (abs >= 1000) return '$' + p.toLocaleString('en-US', { maximumFractionDigits: 0 })
  if (abs >= 1) return '$' + p.toFixed(2)
  return '$' + Number(p.toPrecision(3)).toString()
}

/** Format a percentage return, with a leading + for positives. */
export function formatPct(p: number): string {
  const sign = p > 0 ? '+' : ''
  return `${sign}${p.toFixed(1)}%`
}

/** Format an ISO date as e.g. "May 2022". Falls back to the input on bad dates. */
export function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
}

/** Greedy word-wrap; extra text past maxLines is cut with an ellipsis. */
export function wrapLines(str: string, maxChars: number, maxLines: number): string[] {
  const words = str.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w
    if (candidate.length > maxChars && line) {
      lines.push(line)
      line = w
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  if (lines.length <= maxLines) return lines
  const kept = lines.slice(0, maxLines)
  kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S{0,2}$/, '') + '…'
  return kept
}
