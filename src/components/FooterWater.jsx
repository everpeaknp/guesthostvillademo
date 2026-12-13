'use client'

import { useEffect, useRef } from 'react'

// All radii are fractions of the footer's shorter side; strengths are in height units.
export const WATER = {
  dropRadius: 0.025, // Base radius, grows with pointer speed.
  dropStrength: 0.12, // Base splat amplitude, grows with pointer speed.
  damping: 0.975, // Per 60 Hz simulation step.
  refractionStrength: 0.035, // Normal-to-background UV displacement.
  specularStrength: 0.16, // Soft crest lighting.
  chromaticAberration: 0.006, // Strong waves only.
  simResolution: 512, // Long side of the simulation grid.
}

export const vertexShader = `#version 300 es
precision highp float;
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

// R stores current height; G stores previous height. Two targets ping-pong.
export const simulationShader = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform sampler2D state;
uniform vec2 texel, aspect;
uniform float damping;
uniform int dropCount;
uniform vec4 segments[12];
uniform vec2 drops[12];
void main() {
  vec2 h = texture(state, uv).rg;
  float sum = texture(state, uv + vec2(texel.x,0)).r
            + texture(state, uv - vec2(texel.x,0)).r
            + texture(state, uv + vec2(0,texel.y)).r
            + texture(state, uv - vec2(0,texel.y)).r;
  float next = (sum * 0.5 - h.g) * damping;
  for (int i=0; i<12; i++) {
    if (i >= dropCount) break;
    vec2 a = segments[i].xy * aspect, b = segments[i].zw * aspect;
    vec2 ab = b-a, p = uv * aspect-a;
    float t = clamp(dot(p,ab) / max(dot(ab,ab),0.000001),0.0,1.0);
    float d = length(p-ab*t) / drops[i].x;
    next += exp(-d*d*3.0) * drops[i].y;
  }
  // Absorb waves near the boundary rather than reflecting forever.
  vec2 edge = min(uv,1.0-uv) / texel;
  next *= smoothstep(0.0,6.0,min(edge.x,edge.y));
  result = vec4(clamp(next,-2.0,2.0),h.r,0,1);
}`

export const renderShader = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform sampler2D state, background;
uniform vec2 texel, aspect, coverScale;
uniform float refractionStrength, specularStrength, chromaticAberration, activity;
// Bilinear height sampling works even without float-linear filtering support.
float heightAt(vec2 p) {
  vec2 cell = p/texel-0.5, f = fract(cell);
  vec2 a = (floor(cell)+0.5)*texel;
  return mix(mix(texture(state,a).r,texture(state,a+vec2(texel.x,0)).r,f.x),
             mix(texture(state,a+vec2(0,texel.y)).r,texture(state,a+texel).r,f.x),f.y);
}
void main() {
  vec2 gradient = vec2(
    heightAt(uv+vec2(texel.x,0))-heightAt(uv-vec2(texel.x,0)),
    heightAt(uv+vec2(0,texel.y))-heightAt(uv-vec2(0,texel.y))) * activity;
  vec2 bend = gradient / aspect;
  vec2 base = (uv-0.5)*coverScale+0.5;
  vec2 offset = bend * refractionStrength;
  vec2 fringe = offset * chromaticAberration * smoothstep(0.01,0.15,length(gradient));
  vec3 color = vec3(texture(background,base+offset+fringe).r,
                    texture(background,base+offset).g,
                    texture(background,base+offset-fringe).b);
  vec3 normal = normalize(vec3(gradient*3.0,1.0));
  vec3 light = normalize(vec3(-0.4,0.6,1.0));
  float spec = pow(max(dot(normal,normalize(light+vec3(0,0,1))),0.0),24.0);
  float crest = smoothstep(0.001,0.12,length(gradient));
  color += vec3(0.78,0.92,0.87) * specularStrength * crest * (spec+0.08);
  result = vec4(color,1);
}`

// Optional drawBackground(ctx, { width, height, footer, image }) can draw any
// Canvas2D text/shapes instead of the default image + HTML wordmark composition.
export default function FooterWater({ imageSrc, wordmark, drawBackground }) {
  const canvasRef = useRef(null)
  useEffect(() => {
    const canvas = canvasRef.current
    const footer = canvas.parentElement
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let destroyGL = () => {}
    let disposed = false

    function start() {
      destroyGL()
      if (motion.matches || disposed) return
      const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true })
      if (!gl) return
      const textures = new Set(), framebuffers = new Set(), programs = new Set()
      let targets = [], frame = 0, visible = false, ready = false, alive = true
      let width = 1, height = 1, sw = 1, sh = 1, dpr = 1
      let lastInput = 0, lastFrame = 0, accumulator = 0, previous = null
      let queue = []
      let resizeObserver, intersectionObserver
      const image = new Image()
      const textureCanvas = document.createElement('canvas')
      const ctx = textureCanvas.getContext('2d')
      const vao = gl.createVertexArray()
      gl.bindVertexArray(vao)

      function cleanup() {
        alive = false
        cancelAnimationFrame(frame)
        delete footer.dataset.waterReady
        resizeObserver?.disconnect()
        intersectionObserver?.disconnect()
        footer.removeEventListener('pointermove', pointer)
        footer.removeEventListener('pointerdown', pointer)
        footer.removeEventListener('pointerleave', resetPointer)
        footer.removeEventListener('pointercancel', resetPointer)
        window.removeEventListener('resize', resize)
        document.removeEventListener('visibilitychange', visibility)
        canvas.removeEventListener('webglcontextlost', contextLost)
        image.onload = image.onerror = null
        textures.forEach((t) => gl.deleteTexture(t))
        framebuffers.forEach((f) => gl.deleteFramebuffer(f))
        programs.forEach((p) => gl.deleteProgram(p))
        gl.deleteVertexArray(vao)
      }
      destroyGL = cleanup
      function program(fragment) {
        const p = gl.createProgram()
        programs.add(p)
        for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragment]]) {
          const shader = gl.createShader(type)
          gl.shaderSource(shader, source)
          gl.compileShader(shader)
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            gl.deleteShader(shader)
            throw new Error('Water shader unavailable')
          }
          gl.attachShader(p, shader)
          gl.deleteShader(shader)
        }
        gl.linkProgram(p)
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Water program unavailable')
        return { p, u: new Proxy({}, { get: (_, key) => gl.getUniformLocation(p, key) }) }
      }
      function texture() {
        const t = gl.createTexture()
        textures.add(t)
        gl.bindTexture(gl.TEXTURE_2D,t)
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
        return t
      }
      function clearTargets() {
        for (const target of targets) {
          gl.bindFramebuffer(gl.FRAMEBUFFER,target.f)
          gl.clearColor(0,0,0,0)
          gl.clear(gl.COLOR_BUFFER_BIT)
        }
      }
      let sim, render, background
      function draw() {
        gl.bindFramebuffer(gl.FRAMEBUFFER,null)
        gl.viewport(0,0,canvas.width,canvas.height)
        gl.useProgram(render.p)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D,targets[0].t)
        gl.activeTexture(gl.TEXTURE1)
        gl.bindTexture(gl.TEXTURE_2D,background)
        gl.uniform1i(render.u.state,0)
        gl.uniform1i(render.u.background,1)
        gl.uniform2f(render.u.texel,1/sw,1/sh)
        gl.uniform2f(render.u.aspect,width/Math.min(width,height),height/Math.min(width,height))
        // Composite texture matches the footer; coverScale is identity. For a
        // standalone image use (min(viewAspect/imageAspect,1), min(imageAspect/viewAspect,1)).
        gl.uniform2f(render.u.coverScale,1,1)
        gl.uniform1f(render.u.activity,lastInput ? Math.max(0,Math.min(1,(3000-(performance.now()-lastInput))/500)) : 0)
        for (const key of ['refractionStrength','specularStrength','chromaticAberration']) gl.uniform1f(render.u[key],WATER[key])
        gl.drawArrays(gl.TRIANGLES,0,3)
      }
      function compose() {
        if (!alive || targets.length !== 2 || !image.complete || !image.naturalWidth) return
        try {
          textureCanvas.width = canvas.width
          textureCanvas.height = canvas.height
          ctx.setTransform(dpr,0,0,dpr,0,0)
          ctx.fillStyle = '#07120f'
          ctx.fillRect(0,0,width,height)
          if (drawBackground) drawBackground(ctx,{ width,height,footer,image })
          else {
            const hero = footer.querySelector('[data-water-hero]')
            const rect = footer.getBoundingClientRect(), box = hero.getBoundingClientRect()
            // Exact object-fit: cover crop, keeping the original hero's bounds.
            const scale = Math.max(box.width/image.naturalWidth,box.height/image.naturalHeight)
            const iw = box.width/scale, ih = box.height/scale, y = box.top-rect.top
            ctx.drawImage(image,(image.naturalWidth-iw)/2,(image.naturalHeight-ih)/2,iw,ih,0,y,box.width,box.height)
            ctx.fillStyle = 'rgba(7,18,15,0.7)'
            ctx.fillRect(0,y,box.width,box.height)
            const gradient = ctx.createLinearGradient(0,0,width,0)
            gradient.addColorStop(0,'rgba(7,18,15,0.85)')
            gradient.addColorStop(0.5,'rgba(7,18,15,0.35)')
            gradient.addColorStop(1,'rgba(7,18,15,0.7)')
            ctx.fillStyle = gradient
            ctx.fillRect(0,y,box.width,box.height)
            // Draw the existing display type into the background texture. Its
            // accessible HTML twin keeps its layout and text semantics on top.
            const mark = footer.querySelector('[data-water-wordmark]')
            const style = getComputedStyle(mark)
            ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
            ctx.letterSpacing = style.letterSpacing
            ctx.fillStyle = style.color
            ctx.textBaseline = 'alphabetic'
            for (const span of mark.children) {
              const r = span.getBoundingClientRect()
              const metrics = ctx.measureText(span.textContent)
              const ascent = metrics.fontBoundingBoxAscent ?? parseFloat(style.fontSize)*0.8
              const descent = metrics.fontBoundingBoxDescent ?? parseFloat(style.fontSize)*0.2
              const baseline = r.top-rect.top+(r.height-ascent-descent)/2+ascent
              ctx.fillText(span.textContent,r.left-rect.left,baseline)
            }
          }
          gl.activeTexture(gl.TEXTURE1)
          gl.bindTexture(gl.TEXTURE_2D,background)
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,textureCanvas)
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
          draw()
          ready = true
          footer.dataset.waterReady = ''
        } catch { cleanup() } // Includes image servers without CORS permission.
      }
      function resize() {
        if (!alive) return
        const r = footer.getBoundingClientRect()
        width = Math.max(1,r.width); height = Math.max(1,r.height)
        dpr = Math.min(window.devicePixelRatio || 1,2)
        const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE)
        dpr = Math.min(dpr,limit/width,limit/height)
        canvas.width = Math.max(1,Math.round(width*dpr))
        canvas.height = Math.max(1,Math.round(height*dpr))
        sw = Math.max(2,Math.round(WATER.simResolution*width/Math.max(width,height)))
        sh = Math.max(2,Math.round(WATER.simResolution*height/Math.max(width,height)))
        for (const t of targets) {
          gl.deleteTexture(t.t); textures.delete(t.t)
          gl.deleteFramebuffer(t.f); framebuffers.delete(t.f)
        }
        targets = []
        try {
          for (let i=0;i<2;i++) {
            const t = texture(), f = gl.createFramebuffer()
            framebuffers.add(f)
            targets.push({ t,f })
            gl.texImage2D(gl.TEXTURE_2D,0,gl.RG16F,sw,sh,0,gl.RG,gl.HALF_FLOAT,null)
            gl.bindFramebuffer(gl.FRAMEBUFFER,f)
            gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0)
            if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw new Error('Float target unavailable')
          }
          clearTargets()
          queue = []; previous = null; lastInput = 0
          compose()
        } catch { cleanup() }
      }
      function step() {
        gl.useProgram(sim.p)
        gl.bindFramebuffer(gl.FRAMEBUFFER,targets[1].f)
        gl.viewport(0,0,sw,sh)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D,targets[0].t)
        gl.uniform1i(sim.u.state,0)
        gl.uniform2f(sim.u.texel,1/sw,1/sh)
        gl.uniform2f(sim.u.aspect,width/Math.min(width,height),height/Math.min(width,height))
        gl.uniform1f(sim.u.damping,WATER.damping)
        const batch = queue.splice(0,12)
        gl.uniform1i(sim.u.dropCount,batch.length)
        if (batch.length) {
          gl.uniform4fv(sim.u['segments[0]'],new Float32Array(batch.flatMap((d)=>d.segment)))
          gl.uniform2fv(sim.u['drops[0]'],new Float32Array(batch.flatMap((d)=>d.drop)))
        }
        gl.drawArrays(gl.TRIANGLES,0,3)
        targets.reverse()
      }
      function tick(now) {
        frame = 0
        if (!alive || !visible || !ready || document.hidden) return
        if (now-lastInput>3000) {
          clearTargets(); draw(); previous = null; return
        }
        accumulator += Math.min((now-lastFrame)/1000,0.05)
        lastFrame = now
        while (accumulator>=1/60) { step(); accumulator-=1/60 }
        draw()
        frame = requestAnimationFrame(tick)
      }
      function wake() {
        if (!frame && visible && ready && !document.hidden && lastInput) {
          lastFrame = performance.now(); accumulator = 1/60
          frame = requestAnimationFrame(tick)
        }
      }
      function pointer(event) {
        if (!ready || !visible || (event.pointerType==='touch' && event.type==='pointermove' && !event.buttons)) return
        const r = footer.getBoundingClientRect(), now = performance.now()
        const x = (event.clientX-r.left)/r.width, y = 1-(event.clientY-r.top)/r.height
        if (x<0 || x>1 || y<0 || y>1) return
        const from = previous && previous.id===event.pointerId && now-previous.time<120 ? previous : { x,y,time:now-16 }
        const speed = Math.min(1,Math.hypot((x-from.x)*width,(y-from.y)*height)/Math.max(8,now-from.time)/2)
        queue.push({ segment:[from.x,from.y,x,y], drop:[WATER.dropRadius*(1+speed),WATER.dropStrength*(0.4+speed)] })
        queue = queue.slice(-36)
        previous = { x,y,time:now,id:event.pointerId }
        lastInput = now
        wake()
      }
      function resetPointer() { previous = null }
      function visibility() {
        if (document.hidden) { cancelAnimationFrame(frame); frame=0; previous=null }
        else wake()
      }
      function contextLost(event) { event.preventDefault(); cleanup() }
      try {
        if (!ctx || !gl.getExtension('EXT_color_buffer_float')) { cleanup(); return }
        sim = program(simulationShader); render = program(renderShader)
        background = texture()
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
        resizeObserver = new ResizeObserver(resize)
        resizeObserver.observe(footer)
        intersectionObserver = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting
          if (visible) wake()
          else { cancelAnimationFrame(frame); frame=0; previous=null }
        })
        intersectionObserver.observe(footer)
        footer.addEventListener('pointermove',pointer,{ passive:true })
        footer.addEventListener('pointerdown',pointer,{ passive:true })
        footer.addEventListener('pointerleave',resetPointer)
        footer.addEventListener('pointercancel',resetPointer)
        window.addEventListener('resize',resize)
        document.addEventListener('visibilitychange',visibility)
        canvas.addEventListener('webglcontextlost',contextLost)
        image.crossOrigin = 'anonymous'
        image.onload = () => { if (alive) resize() }
        image.onerror = cleanup
        image.src = imageSrc
        document.fonts.ready.then(() => { if (alive) compose() })
      } catch { cleanup() }
    }
    start()
    motion.addEventListener('change',start)
    return () => { disposed=true; destroyGL(); motion.removeEventListener('change',start) }
  },[imageSrc,wordmark,drawBackground])
  return <canvas ref={canvasRef} className="footer-water-canvas" aria-hidden="true" />
}
