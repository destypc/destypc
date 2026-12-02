/**
 * Gerador do README do perfil (github.com/destypc).
 *
 *   npm run images   (só quando mudar um print ou a foto do GitHub)
 *   npm run build
 *
 * Lê scripts/content.mjs e scripts/images/ e escreve:
 *   assets/*.svg     cartões animados (os temáticos em dark e light)
 *   README.md        o README exibido em github.com/destypc
 *   preview.html     pré-visualização local, com troca de tema
 *
 * Mesmo sistema visual do README da LZdev (LZdevelopers/.github): tokens,
 * fontes, cartões e animações. Sem dependências npm. Fontes e imagens vão
 * embutidas em cada SVG — um <img> não carrega nada externo. Se o Python com
 * fontTools estiver disponível, as fontes são recortadas só para os
 * caracteres de cada arquivo; sem ele, vão inteiras e o build avisa.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as C from './content.mjs'
import { brandIcons, strokeIcons } from './icons.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const ASSETS = path.join(ROOT, 'assets')
const IMAGES = path.join(HERE, 'images')
const METRICS = JSON.parse(readFileSync(path.join(HERE, 'metrics.json'), 'utf8'))

/* ========================================================================== */
/*  TOKENS — os mesmos do README da LZdev                                     */
/*                                                                            */
/*  dark  · preto, grafite frio, branco como ação.                            */
/*  light · tinta quase preta e o azul #1d5bd8 (contraste AA).                */
/*  Hero, projetos e contato são sempre escuros: são os momentos de destaque, */
/*  e os três sites mostrados nos prints também são escuros.                  */
/* ========================================================================== */
const THEMES = {
  dark: {
    name: 'dark',
    card: '#050608',
    cardTop: '#0b0d11',
    surface: '#0e1014',
    surface2: '#15181e',
    line: 'rgba(255,255,255,0.09)',
    lineStrong: 'rgba(255,255,255,0.16)',
    grid: 'rgba(255,255,255,0.05)',
    ink: '#ffffff',
    soft: '#9aa0ac',
    muted: '#a2a8b4',
    faint: '#767d8b',
    accent: '#d4d8de',
    info: '#60a5fa',
    cat: ['#60a5fa', '#22d3ee', '#a78bfa'],
    onInk: '#000000',
  },
  light: {
    name: 'light',
    card: '#ffffff',
    cardTop: '#f6f7f9',
    surface: '#f6f7f9',
    surface2: '#ffffff',
    line: 'rgba(10,10,11,0.10)',
    lineStrong: 'rgba(10,10,11,0.18)',
    grid: 'rgba(10,10,11,0.055)',
    ink: '#0a0a0b',
    soft: '#6b7180',
    muted: '#4f5562',
    faint: '#7c8290',
    accent: '#2b2f36',
    info: '#1d5bd8',
    cat: ['#1d5bd8', '#0e7490', '#6d28d9'],
    onInk: '#ffffff',
  },
}
const DARK = THEMES.dark

/* ========================================================================== */
/*  TEXTO — medição pela tabela de métricas e registro de glifos por arquivo  */
/* ========================================================================== */
const FAMILY = {
  display: `'EP Display','Plus Jakarta Sans',system-ui,-apple-system,'Segoe UI',sans-serif`,
  sans: `'EP Sans','Inter',system-ui,-apple-system,'Segoe UI',sans-serif`,
  mono: `'EP Mono','Fira Code',ui-monospace,SFMono-Regular,Consolas,monospace`,
}
const FONT_FILE = { display: 'plus-jakarta-sans.woff2', sans: 'inter.woff2', mono: 'fira-code.woff2' }
const FONT_NAME = { display: 'EP Display', sans: 'EP Sans', mono: 'EP Mono' }
const FONT_WEIGHTS = { display: '100 900', sans: '100 900', mono: '300 700' }
const CLASS = { display: 'd', sans: 's', mono: 'm' }
const MONO_ADVANCE = 0.6 // Fira Code: 1200/2000 em, todos os caracteres

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const r1 = (n) => Math.round(n * 10) / 10

function nearestWeight(fam, w) {
  const ws = Object.keys(METRICS[fam]).map(Number)
  return ws.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a))
}

/** Largura do texto em px, já com letter-spacing. */
function measure(str, { fam = 'sans', w = 400, size = 14, ls = 0 } = {}) {
  const n = [...str].length
  if (fam === 'mono') return n * MONO_ADVANCE * size + ls * n
  const table = METRICS[fam][nearestWeight(fam, w)]
  let em = 0
  for (const ch of str) em += table[ch] ?? 0.56
  return em * size + ls * n
}

let doc = null
const warnings = []

/**
 * <text>. `content` é string ou lista de trechos {text, fill, size}. Registra
 * os caracteres usados para o recorte de fonte. `max` só avisa quando estoura
 * — o conteúdo é editável e o aviso diz onde encurtar.
 */
function T(x, y, content, o = {}) {
  const { fam = 'sans', w = 400, size = 14, fill, anchor, ls = 0, upper = false, cls = '', max } = o
  const parts = (Array.isArray(content) ? content : [{ text: content }]).map((p) => ({
    ...p,
    text: upper ? p.text.toLocaleUpperCase('pt-BR') : p.text,
  }))
  const full = parts.map((p) => p.text).join('')
  for (const ch of full) doc.chars[fam].add(ch)
  if (max && measure(full, { fam, w, size, ls }) > max) {
    warnings.push(`${doc.name}: "${full}" passa de ${max}px — encurte em content.mjs`)
  }
  const attrs = [
    `x="${r1(x)}"`,
    `y="${r1(y)}"`,
    `class="${CLASS[fam]}${cls ? ' ' + cls : ''}"`,
    `font-size="${size}"`,
    `font-weight="${w}"`,
    fill && `fill="${fill}"`,
    anchor && `text-anchor="${anchor}"`,
    ls && `letter-spacing="${ls}"`,
    fam === 'mono' && 'xml:space="preserve"',
  ].filter(Boolean)
  const inner = parts
    .map((p) => {
      const a = [p.fill && `fill="${p.fill}"`, p.size && `font-size="${p.size}"`].filter(Boolean)
      return a.length ? `<tspan ${a.join(' ')}>${esc(p.text)}</tspan>` : esc(p.text)
    })
    .join('')
  return `<text ${attrs.join(' ')}>${inner}</text>`
}

/* ========================================================================== */
/*  ÍCONES E IMAGENS                                                          */
/* ========================================================================== */
/** Ícone de traço; `px` é a espessura visual final. */
function SI(name, x, y, size, color, px = 1.7) {
  const k = size / 24
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k})" fill="none" stroke="${color}" stroke-width="${r1(px / k)}" stroke-linecap="round" stroke-linejoin="round">${strokeIcons[name]}</g>`
}

/** Logo de marca (Simple Icons) na cor oficial — ou na tinta do tema. */
function BI(name, x, y, size, t) {
  const icon = brandIcons[name]
  const color = (t.name === 'dark' && icon.dark) || icon.color || t.ink
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${size / 24})"><path d="${icon.path}" fill="${color}"/></g>`
}

/** Nome de tecnologia → ícone de marca. */
const TECH_ICON = {
  HTML: 'html', CSS: 'css', JavaScript: 'javascript', TypeScript: 'typescript', PHP: 'php', MySQL: 'mysql',
  React: 'react', 'Node.js': 'nodejs', Laravel: 'laravel', Bootstrap: 'bootstrap', 'Tailwind CSS': 'tailwindcss',
  Vite: 'vite', Git: 'git', GitHub: 'github', Composer: 'composer', 'VS Code': 'visualstudiocode', GIMP: 'gimp', Figma: 'figma',
}

/** Imagem de scripts/images/ como data URI (gerada por `npm run images`). */
function dataUri(file) {
  const p = path.join(IMAGES, file)
  if (!existsSync(p)) throw new Error(`Falta scripts/images/${file} — rode \`npm run images\``)
  const type = file.endsWith('.webp') ? 'image/webp' : 'image/png'
  return `data:${type};base64,${readFileSync(p).toString('base64')}`
}

/** A foto do GitHub: vai uma vez no <defs> e é reutilizada com <use>. */
const AV_PX = 320
const avatarDef = () => `<image id="avatar" width="${AV_PX}" height="${AV_PX}" href="${dataUri(`avatar-${C.me.login}.webp`)}"/>`
function avatar(cx, cy, r, id) {
  const k = (r * 2) / AV_PX
  return `<clipPath id="${id}"><circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r}"/></clipPath>
<g clip-path="url(#${id})"><use href="#avatar" transform="translate(${r1(cx - r)} ${r1(cy - r)}) scale(${r1(k * 1000) / 1000})"/></g>`
}

/* ========================================================================== */
/*  PEÇAS COMUNS                                                              */
/* ========================================================================== */
const BASE_CSS = `
.d{font-family:${FAMILY.display}}
.s{font-family:${FAMILY.sans}}
.m{font-family:${FAMILY.mono};font-variant-ligatures:none}
.rise{animation:rise .9s cubic-bezier(.22,1,.36,1) both}
.fade{animation:fade 1.2s ease both}
.breathe{animation:breathe 4.8s ease-in-out infinite}
.spin{transform-box:fill-box;transform-origin:center;animation:spin 80s linear infinite}
.spin-r{transform-box:fill-box;transform-origin:center;animation:spin 120s linear infinite reverse}
.grow-x{transform-box:fill-box;transform-origin:0 50%;animation:grow-x 2.6s cubic-bezier(.65,0,.35,1) both}
.pop{transform-box:fill-box;transform-origin:center;animation:pop .7s cubic-bezier(.22,1,.36,1) both}
.sheen{animation:sheen 4.5s cubic-bezier(.22,1,.36,1) infinite}
.blink{animation:blink 1.05s steps(1,end) infinite}
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2.4s ease-out infinite}
@keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes fade{from{opacity:0}to{opacity:1}}
@keyframes breathe{0%,100%{opacity:.35}50%{opacity:.85}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes grow-x{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
@keyframes sheen{0%{transform:translateX(-160px) skewX(-18deg)}45%,100%{transform:translateX(460px) skewX(-18deg)}}
@keyframes blink{0%{opacity:1}50%{opacity:0}}
@keyframes pulse{0%{opacity:.7;transform:scale(1)}80%,100%{opacity:0;transform:scale(2.6)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`

const delay = (s) => `animation-delay:${r1(s)}s`

/** Grade com máscara radial — o fundo do Hero do site da LZdev. */
function gridDefs(t, { w, h, cx = w / 2, cy = h / 2, rx = 0.6, id = 'grid', size = 40 }) {
  return `
<pattern id="${id}-p" width="${size}" height="${size}" patternUnits="userSpaceOnUse"><path d="M${size} 0H0V${size}" stroke="${t.grid}" stroke-width="1"/></pattern>
<radialGradient id="${id}-g" cx="${r1(cx / w)}" cy="${r1(cy / h)}" r="${rx}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="${id}-m"><rect width="${w}" height="${h}" fill="url(#${id}-g)"/></mask>`
}
const gridLayer = (w, h, id = 'grid') => `<rect width="${w}" height="${h}" fill="url(#${id}-p)" mask="url(#${id}-m)"/>`
const glowFilter = (id = 'glow', sd = 7) =>
  `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${sd}"/></filter>`
const radial = (id, color, op) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${op}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`
const sheenGrad = `<linearGradient id="sh" x1="0" x2="1"><stop offset="0" stop-color="#9aa0ac" stop-opacity="0"/><stop offset=".5" stop-color="#9aa0ac" stop-opacity=".35"/><stop offset="1" stop-color="#9aa0ac" stop-opacity="0"/></linearGradient>`
const ringGrad = (t) =>
  `<linearGradient id="ringg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.cat[0]}"/><stop offset=".5" stop-color="${t.cat[1]}"/><stop offset="1" stop-color="${t.cat[2]}"/></linearGradient>`

/** Fundo de cartão: placa com leve gradiente vertical e borda fina. */
function cardBg(w, h, t, { r = 22, id = 'cardbg' } = {}) {
  return {
    defs: `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.cardTop}"/><stop offset="1" stop-color="${t.card}"/></linearGradient>`,
    body: `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${r}" fill="url(#${id})" stroke="${t.line}"/>`,
  }
}

/** Chips de tecnologia em linha. */
function techChips(x, y, items, t, { gap = 8 } = {}) {
  let cx = x
  return items
    .map((name, i) => {
      const icon = TECH_ICON[name]
      const o = { fam: 'sans', w: 500, size: 12 }
      const w = (icon ? 30 : 12) + measure(name, o) + 12
      const g = `<g class="rise" style="${delay(0.5 + i * 0.08)}">
<rect x="${r1(cx)}" y="${y}" width="${r1(w)}" height="28" rx="9" fill="${t.surface2}" stroke="${t.line}"/>
${icon ? BI(icon, cx + 10, y + 7, 14, t) : ''}
${T(cx + (icon ? 30 : 12), y + 18.5, name, { ...o, fill: t.accent })}
</g>`
      cx += w + gap
      return g
    })
    .join('')
}

/** Cabeçalho de seção: "RÓTULO ─────" + título (+ subtítulo). */
function sectionHead(s, t, { w = 1200, x = 0, y = 0 } = {}) {
  const lab = { fam: 'sans', w: 600, size: 12, ls: 2, upper: true }
  const lineX = x + measure(s.eyebrow.toLocaleUpperCase('pt-BR'), lab) + 18
  return `
<g class="rise">${T(x, y + 22, s.eyebrow, { ...lab, fill: t.faint })}</g>
<linearGradient id="hl" x1="0" x2="1"><stop offset="0" stop-color="${t.ink}" stop-opacity=".22"/><stop offset="1" stop-color="${t.ink}" stop-opacity="0"/></linearGradient>
<rect x="${r1(lineX)}" y="${y + 17.5}" width="${r1(x + w - lineX)}" height="1" fill="url(#hl)" class="grow-x" style="${delay(0.2)}"/>
<g class="rise" style="${delay(0.12)}">${T(x, y + 66, s.title, { fam: 'display', w: 700, size: 32, ls: -0.8, fill: t.ink, max: w })}</g>
${s.subtitle ? `<g class="rise" style="${delay(0.24)}">${T(x, y + 98, s.subtitle, { size: 15.5, fill: t.muted, max: w })}</g>` : ''}`
}

/* ========================================================================== */
/*  CARTÕES                                                                   */
/* ========================================================================== */

/**
 * Frases que se digitam e se apagam em loop (o antigo typing SVG), feitas só
 * com CSS: cada frase tem uma "cortina" na cor da caixa que anda em degraus,
 * um degrau por caractere, levando o cursor junto.
 */
function typing(x, y, phrases, t, { size, boxX, boxW, boxY, boxH, fill }) {
  const slot = 3.6
  const cycle = slot * phrases.length
  const pct = (s) => r1((s / cycle) * 1000) / 10
  const typeEnd = pct(1.3), holdEnd = pct(slot - 0.55), delEnd = pct(slot - 0.12), visEnd = pct(slot)
  const o = { fam: 'mono', w: 600, size }
  const coverW = Math.max(...phrases.map((p) => measure(p, o))) + 40

  let css = `@keyframes vis{0%,${r1(visEnd - 0.1)}%{opacity:1}${visEnd}%,100%{opacity:0}}`
  const groups = phrases
    .map((p, i) => {
      const n = [...p].length
      const w = r1(measure(p, o))
      css += `@keyframes ty${i}{0%{transform:translateX(0);animation-timing-function:steps(${n},end)}${typeEnd}%{transform:translateX(${w}px)}${holdEnd}%{transform:translateX(${w}px);animation-timing-function:steps(${n},end)}${delEnd}%,100%{transform:translateX(0)}}`
      const d = -((cycle - i * slot) % cycle)
      const anim = (name) => `animation:${name} ${cycle}s linear infinite;animation-delay:${r1(d)}s`
      return `<g class="ph ph${i}" style="${anim('vis')}">
${T(x, y, p, { ...o, fill: t.ink })}
<g class="ty" style="${anim(`ty${i}`)}">
<rect class="cover" x="${r1(x - 1)}" y="${boxY + 1}" width="${r1(coverW)}" height="${boxH - 2}" fill="${fill}"/>
<rect class="blink" x="${r1(x - 1)}" y="${r1(y - size * 0.82)}" width="${r1(size * 0.55)}" height="${r1(size * 1.08)}" rx="1.5" fill="${t.info}"/>
</g>
</g>`
    })
    .join('')

  css += `@media (prefers-reduced-motion:reduce){.ph{opacity:0}.ph0{opacity:1}.cover,.ty .blink{display:none}}`
  return {
    css,
    defs: `<clipPath id="tyclip"><rect x="${boxX + 1}" y="${boxY + 1}" width="${boxW - 2}" height="${boxH - 2}" rx="11"/></clipPath>`,
    body: `<g clip-path="url(#tyclip)">${groups}</g>`,
  }
}

/** O "sobre mim" como um arquivo .ts aberto no editor, com realce de sintaxe. */
function codeWindow(x, y, w, t) {
  const h = C.hero
  const size = 14, lh = 23.5, barH = 38, statusH = 30
  const syn = { kw: t.cat[2], key: t.cat[0], str: t.cat[1], punc: t.soft, id: t.ink, com: t.faint }
  const str = (v) => ({ text: `'${v}'`, fill: syn.str })
  const P = (s) => ({ text: s, fill: syn.punc })
  const value = (v) => (Array.isArray(v) ? [P('['), ...v.flatMap((s, i) => (i ? [P(', '), str(s)] : [str(s)])), P(']')] : [str(v)])

  const lines = [
    ...h.quote.map((q) => [{ text: `// ${q}`, fill: syn.com }]),
    [],
    [{ text: 'const ', fill: syn.kw }, { text: h.variable, fill: syn.id }, P(' = {')],
    ...h.fields.map(([k, v]) => [{ text: '  ' }, { text: k, fill: syn.key }, P(': '), ...value(v), P(',')]),
    [P('}')],
  ]
  const H = barH + 26 + lines.length * lh + 12 + statusH
  const codeX = x + 56, top = y + barH + 30
  const o = { fam: 'mono', size, w: 450 }
  const lastW = measure(lines.at(-1).map((p) => p.text).join(''), o)

  const body = lines
    .map((parts, i) => {
      const ly = top + i * lh
      return `<g class="rise" style="${delay(0.55 + i * 0.09)}">
${T(x + 36, ly, String(i + 1), { ...o, size: 12.5, fill: t.faint, anchor: 'end' })}
${parts.length ? T(codeX, ly, parts, { ...o, max: w - 76 }) : ''}
</g>`
    })
    .join('')

  const dots = ['#ff5f57', '#febc2e', '#28c840'].map((c, i) => `<circle cx="${x + 22 + i * 18}" cy="${y + barH / 2}" r="5.5" fill="${c}" opacity=".9"/>`).join('')
  const tabO = { size: 12.5, w: 500 }
  const tabW = 18 + 8 + measure(h.file, tabO)
  const tabX = x + w / 2 - tabW / 2
  const sy = y + H - statusH
  const lastY = top + (lines.length - 1) * lh

  return {
    h: H,
    body: `<g class="rise" style="${delay(0.35)}">
<rect x="${x}" y="${y}" width="${w}" height="${H}" rx="14" fill="#0b0d11" stroke="${t.lineStrong}"/>
<path d="M${x} ${y + 14}a14 14 0 0 1 14-14h${w - 28}a14 14 0 0 1 14 14v${barH - 14}h-${w}z" fill="#0e1014"/>
${dots}
${BI('typescript', tabX, y + barH / 2 - 7, 14, t)}
${T(tabX + 22, y + barH / 2 + 4.5, h.file, { ...tabO, fill: t.soft })}
<rect x="${x}" y="${y + barH}" width="${w}" height="1" fill="${t.line}"/>
<rect x="${x}" y="${sy}" width="${w}" height="1" fill="${t.line}"/>
${T(x + 18, sy + 19.5, 'TypeScript', { size: 11.5, fill: t.faint })}
${T(x + w - 18, sy + 19.5, `UTF-8 · Ln ${lines.length}, Col 2`, { size: 11.5, fill: t.faint, anchor: 'end' })}
</g>
${body}
<g class="rise" style="${delay(0.55 + (lines.length - 1) * 0.09)}"><rect class="blink" x="${r1(codeX + lastW + 2)}" y="${r1(lastY - 13)}" width="8" height="17" rx="1.5" fill="${t.info}"/></g>`,
  }
}

/** HERO — sempre escuro: nome, frases digitando e o "sobre mim" em código. */
function hero() {
  const t = DARK
  const W = 1200
  const cwX = 682, cwY = 122, cwW = 462
  const code = codeWindow(cwX, cwY, cwW, t)
  const H = cwY + code.h + 44
  const bg = cardBg(W, H, t, { r: 28 })
  const titleO = { fam: 'display', w: 700, size: 62, ls: -2.1 }

  const title = C.hero.title
    .map((line, i) =>
      `<g class="rise" style="${delay(0.2 + i * 0.12)}">${T(
        56,
        232 + i * 66,
        line.map((p) => ({ text: p.text, fill: p.accent ? t.ink : t.soft })),
        { ...titleO, max: 600 },
      )}</g>`,
    )
    .join('')

  const box = { boxX: 56, boxY: 336, boxW: 500, boxH: 50, fill: t.surface }
  const ty = typing(100, box.boxY + 31.5, C.hero.typing, t, { size: 17, ...box })
  const subY = 432
  const subtitle = C.hero.subtitle.map((l, i) => T(56, subY + i * 28, l, { size: 17, fill: t.muted, max: 600 })).join('')

  const defs = `${bg.defs}${avatarDef()}${gridDefs(t, { w: W, h: H, cx: cwX + cwW / 2, cy: cwY + code.h / 2, rx: 0.55 })}${glowFilter('glow', 10)}
${radial('halo', '#ffffff', 0.09)}${radial('tint-a', t.cat[0], 0.15)}${radial('tint-b', t.cat[2], 0.12)}${ty.defs}
<clipPath id="clip"><rect width="${W}" height="${H}" rx="28"/></clipPath>`

  const body = `${bg.body}
<g clip-path="url(#clip)">
<ellipse cx="160" cy="-40" rx="420" ry="220" fill="url(#tint-a)"/>
<ellipse cx="1180" cy="${H + 40}" rx="460" ry="240" fill="url(#tint-b)"/>
${gridLayer(W, H)}
<ellipse cx="${cwX + cwW / 2}" cy="${cwY + code.h / 2}" rx="380" ry="260" fill="url(#halo)" class="breathe"/>
</g>
<g class="fade">
${avatar(72, 54, 17, 'av-top')}
<circle cx="72" cy="54" r="17" stroke="${t.lineStrong}"/>
${T(100, 61, C.me.short, { fam: 'display', w: 700, size: 21, ls: -0.4, fill: t.ink })}
${T(1144, 60, `github.com/${C.me.login}`, { size: 13, fill: t.faint, anchor: 'end' })}
</g>
<rect x="56" y="92" width="1088" height="1" fill="${t.line}" class="grow-x" style="${delay(0.2)}"/>
<g class="rise" style="${delay(0.1)}">
<circle cx="61" cy="157" r="4.5" fill="${t.info}"/><circle cx="61" cy="157" r="4.5" fill="${t.info}" class="pulse"/>
${T(76, 162, C.hero.eyebrow, { fam: 'sans', w: 600, size: 12, ls: 2, upper: true, fill: t.faint })}
</g>
${title}
<g class="rise" style="${delay(0.5)}">
<rect x="${box.boxX + 0.5}" y="${box.boxY + 0.5}" width="${box.boxW - 1}" height="${box.boxH - 1}" rx="12" fill="${t.surface}" stroke="${t.lineStrong}"/>
${SI('terminal', 70, box.boxY + 14, 22, t.info, 2)}
${ty.body}
</g>
<g class="rise" style="${delay(0.7)}">${subtitle}</g>
${code.body}`

  return finalize('hero', {
    w: W,
    h: H,
    defs,
    body,
    css: ty.css,
    title: `${C.me.name} — ${C.hero.typing.join(' · ')}`,
  })
}

/** Botões-pílula de link (portfólio, e-mail, LZdev). */
function linkPill(l, t) {
  const o = { fam: 'sans', w: 600, size: 14 }
  const tw = measure(l.label, o)
  const arrow = l.primary ? 22 : 0
  const W = Math.ceil(20 + 18 + 10 + tw + arrow + 20)
  const H = 44
  const fg = l.primary ? t.onInk : t.ink
  const body = l.primary
    ? `<rect width="${W}" height="${H}" rx="22" fill="${t.ink}"/>`
    : `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="21.5" fill="${t.surface}" stroke="${t.lineStrong}"/>`
  return finalize(`link-${l.id}-${t.name}`, {
    w: W,
    h: H,
    title: l.label,
    body: `${body}
${SI(l.icon, 20, 13, 18, fg, 1.8)}
${T(48, 27, l.label, { ...o, fill: fg })}
${l.primary ? SI('arrowUpRight', W - 36, 15, 14, fg, 2) : ''}`,
  })
}

/** Cabeçalho de seção avulso (atividade, projetos). */
function headSvg(id, s, t) {
  const H = s.subtitle ? 116 : 84
  return finalize(`head-${id}-${t.name}`, { w: 1200, h: H, body: sectionHead(s, t), title: `${s.eyebrow}: ${s.title}` })
}

/**
 * PROJETO — texto de um lado, print do site do outro numa janela de
 * navegador; `flip` alterna o lado para a lista ter ritmo.
 * Sempre escuro: os três sites são escuros e o print precisa da moldura preta.
 */
function projectCard(p, ci, flip) {
  const t = DARK
  const W = 1200, H = 440
  const accent = t.cat[ci % 3]
  const bg = cardBg(W, H, t, { r: 24 })

  // janela do navegador: barra + print 16:9
  const fw = 620, barH = 34, shotH = Math.round((fw * 9) / 16)
  const fh = barH + shotH
  const fx = flip ? 40 : W - 40 - fw
  const fy = Math.round((H - fh) / 2)
  const tx = flip ? fx + fw + 56 : 56 // coluna de texto
  const colW = flip ? W - tx - 48 : fx - 56 - 48

  const logo = `<rect x="${tx}" y="64" width="48" height="48" rx="13" fill="${t.surface2}" stroke="${t.lineStrong}"/>${
    p.logo
      ? `<image x="${tx + 9}" y="73" width="30" height="30" href="${dataUri(`logo-${p.logo}.png`)}"/>`
      : T(tx + 24, 95.5, p.mono, { fam: 'display', w: 800, size: 20, ls: -0.6, fill: t.ink, anchor: 'middle' })
  }`

  const urlO = { size: 14, w: 600 }
  const uw = 20 + 16 + 10 + measure(p.urlLabel, urlO) + 10 + 14 + 18
  const shot = dataUri(`screen-${p.screen}.webp`)

  const defs = `${bg.defs}
${gridDefs(t, { w: W, h: H, cx: fx + fw / 2, cy: H / 2, rx: 0.5 })}${radial('acc', accent, 0.22)}${glowFilter('glow', 8)}
<clipPath id="clip"><rect width="${W}" height="${H}" rx="24"/></clipPath>
<clipPath id="shot"><path d="M${fx} ${fy + barH}h${fw}v${shotH - 12}a12 12 0 0 1-12 12h-${fw - 24}a12 12 0 0 1-12-12z"/></clipPath>
<linearGradient id="top" x1="0" x2="1"><stop offset="0" stop-color="${accent}" stop-opacity="0"/><stop offset=".5" stop-color="${accent}"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></linearGradient>
${sheenGrad}
<clipPath id="btn"><rect x="${tx}" y="352" width="${r1(uw)}" height="42" rx="21"/></clipPath>`

  const body = `${bg.body}
<g clip-path="url(#clip)">
<ellipse cx="${fx + fw / 2}" cy="${H / 2}" rx="420" ry="230" fill="url(#acc)"/>
${gridLayer(W, H)}
<rect x="0" y="0" width="${W}" height="1.5" fill="url(#top)" class="grow-x"/>
</g>
<g class="rise" style="${delay(0.35)}">
<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="12" fill="#0b0d11" stroke="${t.lineStrong}"/>
${['#ff5f57', '#febc2e', '#28c840'].map((c, i) => `<circle cx="${fx + 18 + i * 15}" cy="${fy + barH / 2}" r="4.5" fill="${c}" opacity=".85"/>`).join('')}
${SI('globe', fx + fw / 2 - measure(p.urlLabel, { size: 12 }) / 2 - 20, fy + 11, 12, t.faint, 1.8)}
${T(fx + fw / 2, fy + 21.5, p.urlLabel, { size: 12, fill: t.faint, anchor: 'middle' })}
<rect x="${fx}" y="${fy + barH}" width="${fw}" height="1" fill="${t.line}"/>
<image x="${fx}" y="${fy + barH}" width="${fw}" height="${shotH}" href="${shot}" preserveAspectRatio="xMidYMin slice" clip-path="url(#shot)"/>
</g>
<g class="rise">${logo}</g>
<g class="rise" style="${delay(0.1)}">${T(tx, 160, p.name, { fam: 'display', w: 800, size: 38, ls: -1.2, fill: t.ink, max: colW })}</g>
<g class="rise" style="${delay(0.2)}">${p.text.map((l, i) => T(tx, 198 + i * 25, l, { size: 15.5, fill: t.muted, max: colW })).join('')}</g>
${techChips(tx, 306, p.stack, t)}
<g class="rise" style="${delay(0.8)}">
<rect x="${tx}" y="352" width="${r1(uw)}" height="42" rx="21" fill="#fff"/>
<g clip-path="url(#btn)"><rect x="${tx}" y="352" width="70" height="42" fill="url(#sh)" class="sheen" style="${delay(1.8 + ci * 0.6)}"/></g>
${SI('globe', tx + 20, 365, 16, '#000', 1.8)}
${T(tx + 46, 378, p.urlLabel, { ...urlO, fill: '#000' })}
${SI('arrowUpRight', tx + uw - 32, 366, 14, '#000', 2)}
</g>`

  return finalize(`project-${p.id}`, { w: W, h: H, defs, body, title: `${p.name} — ${p.text.join(' ')}` })
}

/** TECNOLOGIAS — três colunas, com os logos oficiais. */
function stackCard(t) {
  const W = 1200, top = 112, gap = 21
  const colW = (W - gap * 2) / 3
  const tileW = (colW - 48 - 12) / 2, tileH = 52
  const rows = Math.max(...C.stack.groups.map((g) => Math.ceil(g.items.length / 2)))
  const cardH = 86 + rows * tileH + (rows - 1) * 12 + 24
  const H = top + cardH + 2

  const groups = C.stack.groups
    .map((g, gi) => {
      const x = gi * (colW + gap)
      const tiles = g.items
        .map((name, i) => {
          const tx = x + 24 + (i % 2) * (tileW + 12)
          const ty = top + 86 + Math.floor(i / 2) * (tileH + 12)
          return `<g class="rise" style="${delay(0.35 + gi * 0.15 + i * 0.07)}">
<rect x="${r1(tx)}" y="${ty}" width="${r1(tileW)}" height="${tileH}" rx="13" fill="${t.surface2}" stroke="${t.line}"/>
${BI(TECH_ICON[name], tx + 15, ty + 15, 22, t)}
${T(tx + 50, ty + 31, name, { size: 14.5, w: 600, fill: t.ink, max: tileW - 62 })}
</g>`
        })
        .join('')
      return `<g class="rise" style="${delay(0.2 + gi * 0.15)}">
<rect x="${r1(x + 0.5)}" y="${top + 0.5}" width="${r1(colW - 1)}" height="${cardH - 1}" rx="20" fill="${t.surface}" stroke="${t.line}"/>
<rect x="${r1(x + 24)}" y="${top + 26}" width="18" height="3" rx="1.5" fill="${t.cat[gi % 3]}"/>
${T(x + 24, top + 54, g.label, { fam: 'display', w: 700, size: 18, ls: -0.3, fill: t.ink })}
${T(x + 24, top + 74, g.caption, { size: 13, fill: t.faint, max: colW - 48 })}
</g>${tiles}`
    })
    .join('')

  return finalize(`stack-${t.name}`, {
    w: W,
    h: H,
    body: sectionHead(C.stack, t) + groups,
    title: `${C.stack.title}: ` + C.stack.groups.map((g) => `${g.label}: ${g.items.join(', ')}`).join('; '),
  })
}

/** CONTATO — sempre escuro, fecha a página com a foto. */
function ctaCard() {
  const t = DARK
  const W = 1200, H = 320
  const bg = cardBg(W, H, t, { r: 28 })
  const sx = 1000, sy = 160, ar = 84
  const bO = { fam: 'display', w: 700, size: 15.5 }
  const bw = 22 + 18 + 10 + measure(C.cta.button, bO) + 12 + 16 + 22
  const by = 234

  const defs = `${bg.defs}${avatarDef()}${gridDefs(t, { w: W, h: H, cx: sx, cy: sy, rx: 0.6 })}${radial('halo', '#ffffff', 0.12)}${radial('tint', t.cat[0], 0.14)}${ringGrad(t)}
<clipPath id="clip"><rect width="${W}" height="${H}" rx="28"/></clipPath>
<clipPath id="btn"><rect x="56" y="${by}" width="${r1(bw)}" height="48" rx="24"/></clipPath>
${sheenGrad}`

  const lab = { fam: 'sans', w: 600, size: 12, ls: 2, upper: true }
  const title = C.cta.title
    .map((line, i) =>
      T(56, 122 + i * 52, line.map((p) => ({ text: p.text, fill: p.accent ? t.ink : t.soft })), { fam: 'display', w: 700, size: 44, ls: -1.3, max: 720 }),
    )
    .join('')

  const body = `${bg.body}
<g clip-path="url(#clip)">
<ellipse cx="120" cy="340" rx="420" ry="200" fill="url(#tint)"/>
${gridLayer(W, H)}
<circle cx="${sx}" cy="${sy}" r="220" fill="url(#halo)" class="breathe"/>
<circle cx="${sx}" cy="${sy}" r="${ar + 46}" stroke="${t.line}" stroke-dasharray="2 9" class="spin"/>
</g>
<g class="pop" style="${delay(0.2)}">
<circle cx="${sx}" cy="${sy}" r="${ar + 14}" stroke="url(#ringg)" stroke-width="1.5" stroke-dasharray="3 7" class="spin-r"/>
<circle cx="${sx}" cy="${sy}" r="${ar}" fill="${t.surface2}"/>
${avatar(sx, sy, ar, 'av-cta')}
<circle cx="${sx}" cy="${sy}" r="${ar}" stroke="${t.lineStrong}"/>
</g>
<g class="rise">${T(56, 70, C.cta.eyebrow, { ...lab, fill: t.faint })}</g>
<g class="rise" style="${delay(0.1)}">${title}</g>
<g class="rise" style="${delay(0.25)}">${T(56, 208, C.cta.text, { size: 15.5, fill: t.muted, max: 760 })}</g>
<g class="rise" style="${delay(0.4)}">
<rect x="56" y="${by}" width="${r1(bw)}" height="48" rx="24" fill="#fff"/>
<g clip-path="url(#btn)"><rect x="56" y="${by}" width="70" height="48" fill="url(#sh)" class="sheen" style="${delay(1.6)}"/></g>
${SI('mail', 78, by + 15, 18, '#000', 1.9)}
${T(106, by + 29.5, C.cta.button, { ...bO, fill: '#000' })}
${SI('arrowUpRight', 106 + measure(C.cta.button, bO) + 12, by + 16, 16, '#000', 2)}
</g>`
  return finalize('cta', { w: W, h: H, defs, body, title: `${C.cta.title.map((l) => l.map((p) => p.text).join('')).join(' ')} ${C.cta.text}` })
}

/* ========================================================================== */
/*  FONTES — recorte por arquivo                                              */
/* ========================================================================== */
const FONT_CACHE = path.join(tmpdir(), 'destypc-readme-fonts')
mkdirSync(FONT_CACHE, { recursive: true })
let PYTHON
function findPython() {
  if (PYTHON !== undefined) return PYTHON
  for (const cmd of ['python', 'python3', 'py']) {
    try {
      execFileSync(cmd, ['-c', 'import fontTools.subset, brotli'], { stdio: 'pipe' })
      return (PYTHON = cmd)
    } catch {}
  }
  warnings.push('Python com fontTools+brotli não encontrado: fontes embutidas inteiras (SVGs maiores). `pip install fonttools brotli`')
  return (PYTHON = null)
}

function fontData(fam, chars) {
  const src = path.join(HERE, 'fonts', FONT_FILE[fam])
  const py = findPython()
  if (!py) return readFileSync(src)
  const text = [...chars].sort().join('')
  const key = createHash('sha1').update(fam + '\0' + text + '\0' + readFileSync(src).length).digest('hex').slice(0, 20)
  const out = path.join(FONT_CACHE, `${key}.woff2`)
  if (!existsSync(out)) {
    const tf = path.join(FONT_CACHE, `${key}.txt`)
    writeFileSync(tf, text, 'utf8')
    execFileSync(
      py,
      ['-m', 'fontTools.subset', src, `--text-file=${tf}`, '--flavor=woff2', `--output-file=${out}`, '--layout-features=kern,liga,calt,tnum', '--no-hinting', '--desubroutinize', '--name-IDs=', '--notdef-outline'],
      { stdio: 'pipe' },
    )
  }
  return readFileSync(out)
}

/* ========================================================================== */
/*  MONTAGEM                                                                  */
/* ========================================================================== */
const written = []

function finalize(name, { w, h, defs = '', body, title, css = '' }) {
  const fonts = Object.keys(FONT_FILE)
    .filter((f) => doc.chars[f].size)
    .map((f) => `@font-face{font-family:'${FONT_NAME[f]}';src:url(data:font/woff2;base64,${fontData(f, doc.chars[f]).toString('base64')}) format('woff2');font-weight:${FONT_WEIGHTS[f]}}`)
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>${fonts}${BASE_CSS}${css}</style>
<defs>${defs}</defs>
${body}
</svg>
`.replace(/\n\s*\n/g, '\n')
  writeFileSync(path.join(ASSETS, `${name}.svg`), svg)
  written.push({ name, bytes: Buffer.byteLength(svg) })
  return { name, w, h }
}

/** Gera um cartão chamando `fn` com um documento novo. */
function make(name, fn) {
  doc = { name, chars: { display: new Set(), sans: new Set(), mono: new Set() } }
  return fn()
}

rmSync(ASSETS, { recursive: true, force: true })
mkdirSync(ASSETS, { recursive: true })

make('hero', hero)
make('cta', ctaCard)
C.projects.items.forEach((p, i) => make(`project-${p.id}`, () => projectCard(p, i, i % 2 === 1)))

for (const t of Object.values(THEMES)) {
  for (const l of C.links) make(`link-${l.id}-${t.name}`, () => linkPill(l, t))
  make(`stack-${t.name}`, () => stackCard(t))
  make(`head-activity-${t.name}`, () => headSvg('activity', C.activity, t))
  make(`head-projects-${t.name}`, () => headSvg('projects', C.projects, t))
}

/* ========================================================================== */
/*  README                                                                    */
/* ========================================================================== */

/**
 * <picture> com uma fonte por tema. O GitHub escolhe pela preferência de
 * cor do visitante; o <img> é a reserva (escuro).
 */
function pic(src, alt, width) {
  const s = typeof src === 'string' ? { dark: src, light: src } : src
  const img = `<img alt="${esc(alt)}" src="${s.dark}"${width ? ` width="${width}"` : ''}>`
  if (s.dark === s.light) return img
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="${s.dark}"><source media="(prefers-color-scheme: light)" srcset="${s.light}">${img}</picture>`
}
const themed = (base, name) => ({ dark: `${base}/${name}-dark.svg`, light: `${base}/${name}-light.svg` })
const md = (s) => s.replace(/\*\*\[(.+?)\]\((.+?)\)\*\*/g, '<b><a href="$2">$1</a></b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')

/** Serviços ao vivo, nas cores dos tokens de cada tema. */
const hex = (c) => c.replace('#', '')
function streakUrl(t) {
  const q = new URLSearchParams({
    user: C.me.login,
    locale: 'pt_BR',
    background: hex(t.cardTop),
    border: t.name === 'dark' ? '22262E' : 'E3E5E8',
    stroke: t.name === 'dark' ? '22262E' : 'E3E5E8',
    ring: hex(t.info),
    fire: hex(t.info),
    currStreakNum: hex(t.ink),
    sideNums: hex(t.ink),
    currStreakLabel: hex(t.info),
    sideLabels: hex(t.muted),
    dates: hex(t.faint),
    border_radius: '18',
  })
  return `https://github-readme-streak-stats-eight.vercel.app/?${q.toString()}`
}
const snakeUrl = (th) => `https://raw.githubusercontent.com/${C.me.login}/${C.me.login}/output/github-contribution-grid-snake${th === 'dark' ? '-dark' : ''}.svg`

/**
 * Cada bloco é HTML contínuo, sem linha em branco dentro: assim o GitHub o
 * trata como HTML puro e não injeta <p> com margem entre as imagens — o
 * espaçamento é só o dos <br>, igual no GitHub e no preview.
 */
function readme(base) {
  const block = (...lines) => lines.flat().join('\n')
  const space = (n = 1) => '<br>'.repeat(n)
  const projects = C.projects.items.map((p) => `<a href="${p.url}">${pic(`${base}/project-${p.id}.svg`, `${p.name} — ${p.text.join(' ')}`, '100%')}</a>`)
  const visits = `https://komarev.com/ghpvc/?username=${C.me.login}&label=visitas&color=1d5bd8&style=flat-square`

  return (
    [
      `<!--
  README do perfil — gerado por scripts/build.mjs.
  Não edite à mão: altere scripts/content.mjs e rode \`npm run build\`.
-->`,
      block(
        '<div align="center">',
        `<a href="${C.me.portfolio}">${pic(`${base}/hero.svg`, `${C.me.name} — ${C.hero.typing.join(' · ')}`, '100%')}</a>`,
        `<p><br>${md(C.intro)}</p>`,
        C.links.map((l) => `<a href="${l.href}">${pic(themed(base, `link-${l.id}`), l.label)}</a>`).join('&nbsp;\n'),
        space(3),
        pic(themed(base, 'stack'), `${C.stack.title}: ${C.stack.groups.map((g) => g.items.join(', ')).join('; ')}`, '100%'),
        space(3),
        pic(themed(base, 'head-activity'), C.activity.title, '100%'),
        space(),
        pic({ dark: streakUrl(THEMES.dark), light: streakUrl(THEMES.light) }, 'Sequência de contribuições no GitHub', '62%'),
        space(2),
        pic({ dark: snakeUrl('dark'), light: snakeUrl('light') }, 'Cobrinha comendo o gráfico de contribuições', '100%'),
        space(3),
        pic(themed(base, 'head-projects'), C.projects.title, '100%'),
        space(),
        projects.join(`\n${space(2)}\n`),
        space(3),
        `<a href="${C.cta.href}">${pic(`${base}/cta.svg`, `${C.cta.title.map((l) => l.map((p) => p.text).join('')).join(' ')} ${C.cta.button}`, '100%')}</a>`,
        space(),
        `<sub>${C.footer}</sub>`,
        space(2),
        `<img alt="Visitas ao perfil" src="${visits}">`,
        '</div>',
      ),
    ].join('\n\n') + '\n'
  )
}

writeFileSync(path.join(ROOT, 'README.md'), readme(C.assetsBase))

/* ========================================================================== */
/*  PREVIEW LOCAL                                                             */
/* ========================================================================== */
// A cobrinha clara só existe depois que o workflow snake.yaml roda com a nova
// saída; até lá, a preview mostra a escura no lugar dela.
const previewBody = readme('assets')
  .replace(/^<!--[\s\S]*?-->\n/, '')
  .replace(`srcset="${snakeUrl('light')}"`, `srcset="${snakeUrl('dark')}"`)
const preview = readFileSync(path.join(HERE, 'preview.template.html'), 'utf8').replace('<!--README-->', previewBody)
writeFileSync(path.join(ROOT, 'preview.html'), preview)

/* ========================================================================== */
const total = written.reduce((a, f) => a + f.bytes, 0)
const big = [...written].sort((a, b) => b.bytes - a.bytes)[0]
console.log(`✓ ${written.length} SVGs em assets/ (${(total / 1024).toFixed(0)} kB no total, maior: ${big.name} ${(big.bytes / 1024).toFixed(0)} kB)`)
console.log('✓ README.md')
console.log('✓ preview.html')
if (warnings.length) {
  console.log('\n⚠ avisos:')
  for (const w of [...new Set(warnings)]) console.log('  · ' + w)
}
