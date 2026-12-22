// Decorative only. The checker is already running when this script loads.
;(() => {
  const canvas = document.querySelector("canvas")
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  let w, h, frame, last = 0, phase = 0, visible = true

  function draw() {
    ctx.clearRect(0, 0, w, h)
    const drift = Math.sin(phase) * .055
    const crest = Math.cos(phase) * .055
    for (let i = 0; i < 64; i++) {
      const t = i / 63
      ctx.beginPath()
      for (let x = 0; x <= w + 4; x += 4) {
        const u = x / w
        const wave = Math.sin((u + drift) * 7.7 - t * 3.5) * .16 +
          Math.sin((u - crest) * 13 + t * 1.8) * .075
        const peak = Math.exp(-Math.pow((u - .68 - .16*t + drift) * 6, 2))
        ctx.lineTo(x, h * (.57 + t * .19 + wave - peak * (.34 - t * .24 + crest)))
      }
      ctx.lineWidth = .9
      ctx.strokeStyle = 'hsla(' + (210 + t*18) + ',100%,' + (76-t*22) + '%,' + (.88-t*.58) + ')'
      ctx.stroke()
    }
  }

  function tick(now) {
    if (now - last >= 32) {
      phase += Math.min(60, now - last) * 2 * Math.PI / 24000
      last = now
      draw()
    }
    frame = requestAnimationFrame(tick)
  }

  function sync() {
    cancelAnimationFrame(frame)
    if (document.hidden || !visible) return
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!w || !h) return
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    draw()
    last = performance.now()
    if (!reduced.matches) frame = requestAnimationFrame(tick)
  }
  document.addEventListener("visibilitychange", sync)
  window.addEventListener("resize", sync)
  if (reduced.addEventListener) reduced.addEventListener("change", sync)
  if (window.IntersectionObserver) new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(canvas)
  sync()
})()
