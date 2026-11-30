/**
 * Serialize an SVG element to a self-contained PNG and trigger a download.
 * The SVG must be fully self-contained (inline styles, literal colors, no
 * external images) so it rasterizes standalone.
 */
export async function svgToPngDownload(svg: SVGSVGElement, filename: string): Promise<void> {
  const xml = new XMLSerializer().serializeToString(await inlineImages(svg))
  const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(svgBlob)
  try {
    const img = new Image()
    img.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('Could not load the SVG for export.'))
      img.src = url
    })

    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1350
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas is not available.')
    ctx.drawImage(img, 0, 0, 1080, 1350)

    await new Promise<void>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Export failed.'))
          return
        }
        downloadBlob(blob, filename)
        resolve()
      }, 'image/png')
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function toDataUrl(href: string): Promise<string> {
  const res = await fetch(href)
  if (!res.ok) throw new Error(`Could not load ${href}`)
  const blob = await res.blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('Could not read image.'))
    reader.readAsDataURL(blob)
  })
}

/**
 * An SVG drawn as an image cannot load outside files, so embed every <image>
 * as a data URL first. An image that fails to load is left out.
 */
async function inlineImages(svg: SVGSVGElement): Promise<SVGSVGElement> {
  const clone = svg.cloneNode(true) as SVGSVGElement
  await Promise.all(
    Array.from(clone.querySelectorAll('image')).map(async (el) => {
      const href = el.getAttribute('href')
      if (!href || href.startsWith('data:')) return
      try {
        el.setAttribute('href', await toDataUrl(href))
      } catch {
        el.remove()
      }
    }),
  )
  return clone
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
