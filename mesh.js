// Draw a static contour field at the display's pixel density.
const canvas = document.querySelector("canvas")
function drawContours() {
  const ratio = Math.min(devicePixelRatio, 2)
  const w = canvas.clientWidth, h = canvas.clientHeight
  canvas.width = w * ratio
  canvas.height = h * ratio
  const ctx = canvas.getContext("2d")
  ctx.scale(ratio, ratio)
  for (let i = 0; i < 72; i++) {
    const t = i / 71
    ctx.beginPath()
    for (let x = 0; x <= w; x += 2) {
      const u = x / w
      const wave = Math.sin(u * 7.7 - t * 3.5) * .17 +
        Math.sin(u * 13 + t * 1.8) * .08
      const peak = Math.exp(-Math.pow((u - .68 - .16*t) * 6, 2))
      const y = h * (.58 + t * .215 + wave - peak * (.4 - t * .25))
      ctx.lineTo(x, y)
    }
    ctx.lineWidth = .85
    ctx.strokeStyle = 'hsla(' + (210 + t*18) + ',100%,' + (76-t*22) + '%,' + (.88-t*.58) + ')'
    ctx.stroke()
  }
}
new ResizeObserver(drawContours).observe(canvas)
