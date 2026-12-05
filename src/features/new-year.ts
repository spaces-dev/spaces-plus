import type { Feature } from '@/core/feature'
import { ensureStyle, removeStyle } from '@/core/appearance'
import { subscribeSettings } from '@/core/settings-store'
import { assetOrigin } from '@/core/site'
import { runningEvent, seasonChoice } from '@/features/events'
import css from './new-year.scss?inline'

const frameCount = 6
const frameMs = 10_000
const logoClass = 'ico_logo_newyear'
const defaultLogoClass = 'ico_logo_default'

const layerId = 'SP_PLUS_NEWYEAR'
const styleId = 'SP_PLUS_NEWYEAR_STYLE'
const siteClass = 'sp-newyear-site'
const patternVar = '--sp-newyear-pattern'
const patternFiles = ['new-year-snow.svg', 'new-year-trees.svg', 'new-year-ornaments.svg']
const snowNarrow = 720
const garlandHeight = 56
const garlandCrest = 8
const lampColors = ['red', 'gold', 'green', 'ice', 'warm'] as const

let wire: SVGSVGElement | null = null
let garlandWidth = 0
let patternFile = ''
let sized = false
let layoutBox: Element | null = null
let layoutWatch: ResizeObserver | null = null

function element(markup: string) {
  const template = document.createElement('template')
  template.innerHTML = markup.trim()
  const node = template.content.firstElementChild
  if (!node) throw new Error('Пустая разметка нового года')
  return node
}

function mix(index: number) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

function between(index: number, min: number, max: number) {
  return min + mix(index) * (max - min)
}

function crystalArms(path: string) {
  return [0, 60, 120, 180, 240, 300]
    .map(turn => `<g transform="rotate(${turn})"><path d="${path}"/></g>`)
    .join('')
}

function paintedFlake(path: string) {
  const arms = crystalArms(path)
  return `<g fill="none" stroke="#6d8498" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2">${arms}</g><g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.15">${arms}</g><circle r="1.45" fill="#fff" stroke="#6d8498" stroke-width="0.45"/>`
}

function snowGlyphs() {
  const fine = paintedFlake('M0 0V-15M0-6 2.8-8.7M0-6-2.8-8.7M0-10.2 2.2-12.6M0-10.2-2.2-12.6')
  const broad = paintedFlake('M0 0V-14M0-6.5 4.2-9.6M0-6.5-4.2-9.6M0-11 1.7-13.5M0-11-1.7-13.5')
  return element(`<svg class="sp-newyear__glyphs" aria-hidden="true"><symbol id="sp-newyear-flake-a" viewBox="-20 -20 40 40">${fine}</symbol><symbol id="sp-newyear-flake-b" viewBox="-20 -20 40 40">${broad}</symbol></svg>`)
}

interface SnowBand {
  count: number
  kind: 'dust' | 'soft' | 'crystal'
  size: [number, number]
  duration: [number, number]
  sway: [number, number]
  fade: [number, number]
  spin: number
}

function snow() {
  const root = document.createElement('div')
  root.className = 'sp-newyear__snow'
  root.append(snowGlyphs())

  const scale = window.innerWidth < snowNarrow ? 0.6 : 1
  const bands: SnowBand[] = [
    { count: Math.round(50 * scale), kind: 'dust', size: [1.6, 3.2], duration: [22, 34], sway: [10, 26], fade: [0.28, 0.48], spin: 0 },
    { count: Math.round(24 * scale), kind: 'soft', size: [4.5, 8.5], duration: [14, 22], sway: [18, 46], fade: [0.5, 0.78], spin: 140 },
    { count: Math.round(12 * scale), kind: 'crystal', size: [15, 24], duration: [11, 17], sway: [26, 62], fade: [0.82, 1], spin: 300 },
  ]

  let index = 1
  for (const band of bands) {
    for (let step = 0; step < band.count; step++) {
      const duration = between(index + 3, band.duration[0], band.duration[1])
      const sway = between(index + 5, band.sway[0], band.sway[1]) * (mix(index + 9) < 0.5 ? -1 : 1)
      const flake = document.createElement('span')
      flake.className = `sp-newyear__flake sp-newyear__flake_${band.kind}`
      flake.style.setProperty('--x', `${between(index + 1, 0, 100).toFixed(2)}%`)
      flake.style.setProperty('--y', `${between(index + 2, 2, 96).toFixed(2)}%`)
      flake.style.setProperty('--size', `${between(index + 4, band.size[0], band.size[1]).toFixed(1)}px`)
      flake.style.setProperty('--duration', `${duration.toFixed(2)}s`)
      flake.style.setProperty('--delay', `${(-mix(index + 6) * duration).toFixed(2)}s`)
      flake.style.setProperty('--sway', `${sway.toFixed(1)}px`)
      flake.style.setProperty('--fade', between(index + 7, band.fade[0], band.fade[1]).toFixed(2))
      flake.style.setProperty('--spin', `${band.spin * (mix(index + 8) < 0.5 ? -1 : 1)}deg`)
      if (band.kind === 'crystal') {
        const shape = step % 2 === 0 ? 'a' : 'b'
        flake.append(element(`<svg class="sp-newyear__crystal" viewBox="-20 -20 40 40"><use href="#sp-newyear-flake-${shape}"/></svg>`))
      }
      root.append(flake)
      index += 11
    }
  }
  return root
}

const snowmanBox = { width: 228, height: 260 }

function snowman() {
  const node = element(`
  <div class="sp-newyear__snowman">
    <svg class="sp-newyear__figure" viewBox="0 0 ${snowmanBox.width} ${snowmanBox.height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sp-newyear-snow" x1="28%" y1="0%" x2="78%" y2="100%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="48%" stop-color="#f4f8fc"/>
          <stop offset="100%" stop-color="#d5e3f0"/>
        </linearGradient>
      </defs>
      <ellipse class="sp-newyear__shadow" cx="112" cy="250" rx="58" ry="7"/>
      <g class="sp-newyear__body">
        <g class="sp-newyear__arm">
          <path d="M78 156C50 136 32 108 28 78"/>
          <path class="sp-newyear__twig" d="M28 78 12 60"/>
          <path class="sp-newyear__twig" d="M28 78 16 94"/>
          <path class="sp-newyear__twig" d="M28 78 44 62"/>
          <path d="M148 160C174 170 196 160 210 138"/>
          <path class="sp-newyear__twig" d="M210 138 220 122"/>
          <path class="sp-newyear__twig" d="M210 138 218 152"/>
        </g>
        <path class="sp-newyear__ball" fill="url(#sp-newyear-snow)" d="M112 164C142 160 166 180 168 206 170 234 144 248 112 248 80 248 54 234 56 206 58 180 82 160 112 164Z"/>
        <ellipse class="sp-newyear__shine" cx="140" cy="188" rx="14" ry="9"/>
        <circle class="sp-newyear__clump" cx="160" cy="204" r="7"/>
        <circle class="sp-newyear__clump" cx="68" cy="214" r="5.5"/>
        <path class="sp-newyear__ball" fill="url(#sp-newyear-snow)" d="M112 116C138 112 156 130 154 152 152 176 136 190 112 190 88 190 72 176 70 152 68 130 86 112 112 116Z"/>
        <ellipse class="sp-newyear__shine" cx="134" cy="134" rx="10" ry="7"/>
        <circle class="sp-newyear__clump" cx="148" cy="146" r="5"/>
        <path class="sp-newyear__ball" fill="url(#sp-newyear-snow)" d="M112 64C132 62 148 76 146 94 144 114 130 126 112 126 94 126 80 114 78 94 76 76 92 62 112 64Z"/>
        <ellipse class="sp-newyear__shine" cx="128" cy="78" rx="8" ry="6"/>
        <path class="sp-newyear__scarf" d="M78 128C92 146 136 148 150 124 156 138 144 154 126 158L140 196C142 206 130 208 126 198L112 164C92 172 78 160 72 142 66 130 68 122 78 128Z"/>
        <path class="sp-newyear__stripe" d="M88 134C106 146 128 144 144 128"/>
        <path class="sp-newyear__stripe" d="M128 168 138 186"/>
        <path class="sp-newyear__fold" d="M98 138C110 146 124 144 134 134"/>
        <g class="sp-newyear__fringe">
          <path d="M124 198 118 210"/>
          <path d="M130 200 130 212"/>
          <path d="M136 198 142 208"/>
        </g>
        <ellipse class="sp-newyear__eye" cx="100" cy="88" rx="3.4" ry="4"/>
        <ellipse class="sp-newyear__eye" cx="124" cy="86" rx="3.4" ry="4"/>
        <circle class="sp-newyear__catch" cx="99" cy="87" r="1.2"/>
        <circle class="sp-newyear__catch" cx="123" cy="85" r="1.2"/>
        <path class="sp-newyear__nose" d="M110 94C128 92 146 98 158 104 140 108 122 106 110 100Z"/>
        <path class="sp-newyear__nose-shine" d="M122 96C134 96 144 100 150 104 140 102 128 100 122 96Z"/>
        <circle class="sp-newyear__coal" cx="96" cy="112" r="2.2"/>
        <circle class="sp-newyear__coal" cx="104" cy="116" r="2.2"/>
        <circle class="sp-newyear__coal" cx="114" cy="116" r="2.2"/>
        <circle class="sp-newyear__coal" cx="122" cy="112" r="2.2"/>
        <circle class="sp-newyear__coal" cx="112" cy="196" r="3.4"/>
        <circle class="sp-newyear__catch" cx="111" cy="195" r="1.1"/>
        <circle class="sp-newyear__coal" cx="112" cy="214" r="3.4"/>
        <circle class="sp-newyear__catch" cx="111" cy="213" r="1.1"/>
        <circle class="sp-newyear__coal" cx="112" cy="232" r="3.4"/>
        <circle class="sp-newyear__catch" cx="111" cy="231" r="1.1"/>
        <path class="sp-newyear__hat" d="M90 70 94 28C96 16 128 16 130 28L134 70Z"/>
        <path class="sp-newyear__hatshine" d="M100 30C108 22 124 22 128 32 120 36 108 36 100 30Z"/>
        <path class="sp-newyear__band" d="M92 46H132L131 55H93Z"/>
        <ellipse class="sp-newyear__brim" cx="112" cy="70" rx="38" ry="7.5"/>
        <ellipse class="sp-newyear__brim-edge" cx="112" cy="73" rx="28" ry="3"/>
        <circle class="sp-newyear__clump" cx="86" cy="68" r="3.5"/>
      </g>
    </svg>
  </div>
`)
  node.setAttribute('aria-hidden', 'true')
  return node
}

function lampDefs() {
  const glass = [
    ['red', '#ffe8e8', '#e54848', '#8d1c28'],
    ['gold', '#fff4d4', '#e6b23a', '#8a6412'],
    ['green', '#e7ffe9', '#3cb56a', '#1c6840'],
    ['ice', '#e7f6ff', '#4aa6ea', '#1c6094'],
    ['warm', '#fffaf0', '#ffe0a8', '#c9843a'],
  ]
  return glass.map(([name, light, mid, dark]) => {
    return `<radialGradient id="sp-ny-${name}" cx="34%" cy="30%" r="72%"><stop offset="0%" stop-color="${light}"/><stop offset="46%" stop-color="${mid}"/><stop offset="100%" stop-color="${dark}"/></radialGradient><radialGradient id="sp-ny-glow-${name}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${mid}" stop-opacity="0.65"/><stop offset="100%" stop-color="${mid}" stop-opacity="0"/></radialGradient>`
  }).join('')
}

function hang(sag: number, t: number) {
  const stay = (1 - t) * (1 - t)
  const bend = 2 * (1 - t) * t
  return stay * garlandCrest + bend * sag + t * t * garlandCrest
}

function lamp(x: number, y: number, index: number) {
  const color = lampColors[index % lampColors.length] ?? 'warm'
  const radius = index % 3 === 1 ? 4.5 : 3.3
  const neck = y + 1.6
  const cy = neck + radius
  const cx = x.toFixed(1)
  return `<g class="sp-newyear__lamp"><line class="sp-newyear__stem" x1="${cx}" y1="${y.toFixed(1)}" x2="${cx}" y2="${neck.toFixed(1)}"/><circle class="sp-newyear__glow" cx="${cx}" cy="${cy.toFixed(1)}" r="${(radius * 2.6).toFixed(1)}" fill="url(#sp-ny-glow-${color})" style="--i:${index}"/><rect x="${(x - 1.6).toFixed(1)}" y="${(neck - 0.3).toFixed(1)}" width="3.2" height="2" rx="0.45" fill="#3a3124"/><circle cx="${cx}" cy="${cy.toFixed(1)}" r="${radius}" fill="url(#sp-ny-${color})"/><ellipse cx="${(x - radius * 0.32).toFixed(1)}" cy="${(cy - radius * 0.38).toFixed(1)}" rx="${(radius * 0.3).toFixed(1)}" ry="${(radius * 0.18).toFixed(1)}" fill="#fff" opacity="0.85"/></g>`
}

function sprig(x: number, y: number, index: number) {
  const flip = index % 4 === 0 ? -1 : 1
  return `<g class="sp-newyear__sprig" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${flip} 1)"><path d="M0 0C4 2 8 2 11 6"/><path d="M0 1C3 5 4 9 2 13"/><path d="M1 0C-2 4 -6 5 -8 9"/><circle r="1.15" fill="#6b4a28"/></g>`
}

function drawGarland(width: number) {
  if (!wire || width < 80) return
  const rounded = Math.round(width)
  if (rounded === garlandWidth && wire.childElementCount > 0) return
  garlandWidth = rounded

  const spans = Math.max(1, Math.round(rounded / 96))
  const step = rounded / spans
  let cord = `M0 ${garlandCrest}`
  const lamps: string[] = []
  const sprigs: string[] = []
  for (let index = 0; index < spans; index++) {
    const sag = garlandCrest + 20 + mix(index + 4) * 18
    const start = index * step
    cord += ` Q${(start + step / 2).toFixed(1)} ${sag.toFixed(1)} ${(start + step).toFixed(1)} ${garlandCrest}`
    for (let spot = 0; spot < 3; spot++) {
      const t = 0.24 + spot * 0.26
      lamps.push(lamp(start + step * t, hang(sag, t), index * 3 + spot))
    }
    if (index < spans - 1 && index % 2 === 0) sprigs.push(sprig(start + step, garlandCrest, index))
  }

  wire.setAttribute('viewBox', `0 0 ${rounded} ${garlandHeight}`)
  wire.setAttribute('width', String(rounded))
  wire.setAttribute('height', String(garlandHeight))
  wire.innerHTML = `<defs>${lampDefs()}</defs><path class="sp-newyear__cord sp-newyear__cord_edge" d="${cord}"/><path class="sp-newyear__cord" d="${cord}"/>${sprigs.join('')}${lamps.join('')}`
}

function garland() {
  const root = document.createElement('div')
  root.className = 'sp-newyear__garland'
  root.hidden = true
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'sp-newyear__wire')
  svg.setAttribute('aria-hidden', 'true')
  root.append(svg)
  wire = svg
  return root
}

function siteLayout() {
  const node = document.getElementById('page_layout') ?? document.querySelector('.page-layout')
  return node instanceof HTMLElement ? node : null
}

function alignSnowman() {
  const layer = document.getElementById(layerId)
  if (!layer?.classList.contains('sp-newyear_site')) return
  const layout = siteLayout()
  if (!layout) return

  const box = layout.getBoundingClientRect()
  const right = window.innerWidth - box.right
  layer.style.setProperty('--sp-layout-right', `${Math.round(Math.max(0, right))}px`)
}

function placeGarland() {
  const layer = document.getElementById(layerId)
  const node = layer?.querySelector<HTMLElement>('.sp-newyear__garland')
  if (!layer || !node) return
  const site = layer.classList.contains('sp-newyear_site')
  const layout = site
    ? siteLayout()
    : document.querySelector('.page-nav .container') ?? document.querySelector('.container')
  if (!(layout instanceof HTMLElement)) {
    node.hidden = true
    return
  }

  const box = layout.getBoundingClientRect()
  if (box.width < 80) {
    node.hidden = true
    return
  }

  let top = box.top
  if (site) {
    const header = document.getElementById('header_elements')
    const limit = header instanceof HTMLElement ? header.getBoundingClientRect().bottom : 0
    if (limit <= 0 && box.top < 0) {
      node.hidden = true
      return
    }
    top = Math.max(0, (limit > 0 ? limit : box.top) - garlandCrest)
  } else {
    const nav = document.querySelector('.page-nav')
    const limit = nav instanceof HTMLElement ? nav.getBoundingClientRect().bottom : 0
    top = Math.max(top, limit)
  }

  node.hidden = false
  node.style.left = `${Math.round(box.left)}px`
  node.style.width = `${Math.round(box.width)}px`
  node.style.top = `${Math.round(top)}px`
  drawGarland(box.width)
}

function watchLayout() {
  alignSnowman()
  placeGarland()
  const layout = siteLayout()
  if (!layout || layout === layoutBox) return

  layoutWatch?.disconnect()
  layoutBox = layout
  layoutWatch = new ResizeObserver(() => {
    alignSnowman()
    placeGarland()
  })
  layoutWatch.observe(layout)
  const rightbar = layout.querySelector('.page-layout__rightbar')
  if (rightbar) layoutWatch.observe(rightbar)
}

function releaseLayout() {
  layoutWatch?.disconnect()
  layoutWatch = null
  layoutBox = null
}

function placePageSnowman() {
  const layer = document.getElementById(layerId)
  const node = layer?.querySelector<HTMLElement>('.sp-newyear__snowman')
  const hero = document.querySelector('.hero')
  if (!layer?.classList.contains('sp-newyear_page') || !node || !(hero instanceof HTMLElement)) return
  const box = hero.getBoundingClientRect()
  const width = node.offsetWidth || 148
  const height = node.offsetHeight || Math.round(width * snowmanBox.height / snowmanBox.width)
  node.style.left = `${Math.round(box.right - width - 18)}px`
  node.style.top = `${Math.round(box.bottom - height - 12)}px`
}

function onViewport() {
  if (runningEvent() !== seasonChoice.newYear) return
  alignSnowman()
  placePageSnowman()
  placeGarland()
}

function watchSize() {
  if (sized) return
  sized = true
  window.addEventListener('resize', onViewport)
  window.addEventListener('scroll', onViewport, { passive: true })
}

function releaseSize() {
  if (!sized) return
  sized = false
  window.removeEventListener('resize', onViewport)
  window.removeEventListener('scroll', onViewport)
}

function applyPattern() {
  if (!patternFile) {
    const next = patternFiles[Math.floor(Math.random() * patternFiles.length)]
    patternFile = next ?? 'new-year-snow.svg'
  }
  const url = `${assetOrigin}/backgrounds/${patternFile}`
  document.documentElement.classList.add(siteClass)
  document.documentElement.style.setProperty(patternVar, `url(${JSON.stringify(url)})`)
}

function clearPattern() {
  document.documentElement.classList.remove(siteClass)
  document.documentElement.style.removeProperty(patternVar)
}

function logoFrame(index: number) {
  return `${logoClass}_${index}`
}

function dressLogo(logo: HTMLElement, frame: number) {
  if (!logo.classList.contains(logoClass)) {
    const saved = [...logo.classList].filter(name => name.startsWith(`${defaultLogoClass}_`))
    if (saved.length) logo.dataset.spLogoFrames = saved.join(' ')
    logo.classList.remove(...saved)
    logo.classList.replace(defaultLogoClass, logoClass)
  }
  for (let index = 0; index < frameCount; index += 1) {
    logo.classList.toggle(logoFrame(index), index === frame)
  }
}

function undressLogo(logo: HTMLElement) {
  if (!logo.classList.contains(logoClass)) return
  for (let index = 0; index < frameCount; index += 1) logo.classList.remove(logoFrame(index))
  logo.classList.replace(logoClass, defaultLogoClass)
  const saved = logo.dataset.spLogoFrames?.split(' ').filter(Boolean) ?? [`${defaultLogoClass}_0`]
  logo.classList.add(...saved)
  delete logo.dataset.spLogoFrames
}

function seasonalLogos() {
  return [...document.querySelectorAll<HTMLElement>(`.${defaultLogoClass}, .${logoClass}`)]
}

function restoreLogos() {
  for (const logo of document.querySelectorAll<HTMLElement>(`.${logoClass}`)) undressLogo(logo)
}

function removeNewYear() {
  releaseSize()
  releaseLayout()
  wire = null
  garlandWidth = 0
  clearPattern()
  document.getElementById(layerId)?.remove()
  removeStyle(styleId)
}

export function mountNewYear(variant: 'site' | 'page') {
  if (runningEvent() !== seasonChoice.newYear) return
  watchSize()

  const existing = document.getElementById(layerId)
  if (existing) {
    if (!existing.querySelector('.sp-newyear__garland')) {
      const figure = existing.querySelector('.sp-newyear__snowman')
      if (figure) existing.insertBefore(garland(), figure)
      else existing.append(garland())
    }
    const svg = existing.querySelector('.sp-newyear__wire')
    if (svg instanceof SVGSVGElement) wire = svg
    if (variant === 'site') {
      watchLayout()
    } else {
      placePageSnowman()
      placeGarland()
    }
    return
  }

  const layer = document.createElement('div')
  layer.id = layerId
  layer.className = `sp-newyear sp-newyear_${variant}`
  layer.setAttribute('aria-hidden', 'true')
  layer.append(snow(), garland(), snowman())
  document.body.append(layer)

  if (variant === 'site') {
    watchLayout()
  } else {
    placePageSnowman()
    placeGarland()
    requestAnimationFrame(() => {
      placePageSnowman()
      placeGarland()
    })
  }
}

export const newYear: Feature = {
  id: 'new-year',
  core: true,
  start: (ctx) => {
    let timer = 0
    let frame = 0

    const stopLogo = () => {
      if (timer) window.clearInterval(timer)
      timer = 0
      frame = 0
      restoreLogos()
    }

    const sync = () => {
      if (runningEvent() !== seasonChoice.newYear) {
        stopLogo()
        removeNewYear()
        return
      }

      ensureStyle(styleId, css)
      applyPattern()
      mountNewYear('site')
      for (const logo of seasonalLogos()) dressLogo(logo, frame)
      if (timer || !document.querySelector(`.${logoClass}`)) return

      timer = window.setInterval(() => {
        const next = (frame + 1) % frameCount
        for (const logo of document.querySelectorAll<HTMLElement>(`.${logoClass}`)) {
          logo.classList.replace(logoFrame(frame), logoFrame(next))
        }
        frame = next
      }, frameMs)
    }

    const stop = ctx.onDom(sync)
    const unsub = subscribeSettings(sync)

    return () => {
      stop()
      unsub()
      stopLogo()
      removeNewYear()
    }
  },
}
