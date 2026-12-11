// Gera os cartões do perfil: node gerar-cartao.mjs
// As letras JB são um campo de distância (SDF) em 3D, desenhadas por ray marching e convertidas em ASCII.
import { writeFileSync } from 'node:fs'

const COLUNAS = 96
const LINHAS = 38
const QUADROS = 24
const LETRAS = ' .:-=+*#%@'

// Uma letra tem 1,67 vez a altura da largura, então cada linha cobre mais espaço que cada coluna.
const PASSO_X = 18 / COLUNAS
const PASSO_Y = PASSO_X * 1.67

const caixa = (x, y, cx, cy, mx, my) => {
  const dx = Math.abs(x - cx) - mx, dy = Math.abs(y - cy) - my
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0)
}
// Meio anel: o lado escolhido pelo sinal de `lado` ('x' para a direita, 'y' para baixo).
const arco = (x, y, cx, cy, r, e, corte) => Math.max(Math.abs(Math.hypot(x - cx, y - cy) - r) - e, corte)

function letraJ(x, y) {
  return Math.min(
    caixa(x, y, 1, 4.2, 2.6, 0.8),
    caixa(x, y, 2.7, 1.2, 0.8, 3.8),
    arco(x, y, 0.2, -2.3, 1.7, 0.8, y + 2.3),
  )
}

function letraB(x, y) {
  return Math.min(
    caixa(x, y, -2.2, 0, 0.8, 5),
    caixa(x, y, -1, 4.2, 1.4, 0.8),
    caixa(x, y, -1, 0.3, 1.4, 0.7),
    caixa(x, y, -1, -4.2, 1.4, 0.8),
    arco(x, y, 0.4, 2.25, 1.95, 0.8, 0.4 - x),
    arco(x, y, 0.5, -1.95, 2.25, 0.8, 0.5 - x),
  )
}

function distancia(x, y, z) {
  const plano = Math.min(letraJ(x + 4.6, y), letraB(x - 4, y))
  const profundidade = Math.abs(z) - 1.3
  // Extrusão com quinas arredondadas.
  return Math.hypot(Math.max(plano, 0), Math.max(profundidade, 0)) + Math.min(Math.max(plano, profundidade), 0) - 0.12
}

const luz = (() => { const v = [-0.45, 0.6, 0.75], n = Math.hypot(...v); return v.map(c => c / n) })()

function quadro(giroY, giroX) {
  const [cy, sy, cx, sx] = [Math.cos(giroY), Math.sin(giroY), Math.cos(giroX), Math.sin(giroX)]
  // Gira o ponto do mundo para o espaço das letras (o inverso de girar as letras).
  const girar = (x, y, z) => {
    const x1 = cy * x - sy * z, z1 = sy * x + cy * z
    return [x1, cx * y + sx * z1, -sx * y + cx * z1]
  }
  const linhas = []
  for (let j = 0; j < LINHAS; j++) {
    let linha = ''
    for (let i = 0; i < COLUNAS; i++) {
      const x = (i - COLUNAS / 2 + 0.5) * PASSO_X
      const y = (LINHAS / 2 - j - 0.5) * PASSO_Y
      let z = 10, achou = false
      for (let k = 0; k < 80 && z > -10; k++) {
        const d = distancia(...girar(x, y, z))
        if (d < 0.01) { achou = true; break }
        z -= d
      }
      if (!achou) { linha += ' '; continue }
      const e = 0.01, p = girar(x, y, z)
      const n = [
        distancia(p[0] + e, p[1], p[2]) - distancia(p[0] - e, p[1], p[2]),
        distancia(p[0], p[1] + e, p[2]) - distancia(p[0], p[1] - e, p[2]),
        distancia(p[0], p[1], p[2] + e) - distancia(p[0], p[1], p[2] - e),
      ]
      const tamanho = Math.hypot(...n)
      // A luz fica fixa no mundo, então é girada junto com o ponto.
      const l = girar(...luz)
      const difusa = Math.max(0, (n[0] * l[0] + n[1] * l[1] + n[2] * l[2]) / tamanho)
      // Um refletor no canto de cima à esquerda: a frente vai do claro ao escuro.
      const refletor = Math.max(0.5, 1.1 - Math.hypot(x + 7, y - 6) / 26)
      const brilho = Math.min(1, 0.1 + 0.95 * difusa * refletor)
      linha += LETRAS[Math.max(1, Math.round(brilho * (LETRAS.length - 1)))]
    }
    linhas.push(linha.trimEnd())
  }
  return linhas
}

const quadros = Array.from({ length: QUADROS }, (_, q) => {
  const t = (q / QUADROS) * Math.PI * 2
  return quadro(Math.sin(t) * 0.55, Math.cos(t) * 0.18)
})

const info = [
  ['', 'joao@bento'],
  ['', '──────────────────────────'],
  ['Nome', 'João Bento'],
  ['Base', 'HTML, CSS, React, TypeScript'],
  ['Estudando', 'JavaScript, Flutter, Dart'],
  ['Também uso', 'Node.js, PostgreSQL, Firebase, SQLite'],
  ['Criativo', 'Three.js, SVG, Canvas, motion'],
  ['IA', 'Claude Code no dia a dia'],
  ['', ''],
  ['Site', 'jvbmc.github.io'],
  ['Projetos', 'Exame em Dia, Tarefas, Login'],
]

const temas = {
  escuro: { fundo: '#10191c', tinta: '#e6eef0', arte: '#7d97ff', chave: '#ff7a45' },
  claro: { fundo: '#ffffff', tinta: '#10242b', arte: '#1238e6', chave: '#d6420c' },
}

const escapar = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const FONTE_ARTE = 8.4
const X_INFO = 40 + COLUNAS * FONTE_ARTE * 0.6 + 40
const LARGURA = Math.round(X_INFO + 500)
const ALTURA = Math.round(Math.max(40 + LINHAS * FONTE_ARTE, 60 + info.length * 24))
const DURACAO = 4.8

for (const [nome, c] of Object.entries(temas)) {
  const grupos = quadros.map((linhas, q) =>
    `<g class="q" style="animation-delay:${(-q * DURACAO / QUADROS).toFixed(3)}s">${
      linhas.map((l, j) => l && `<text x="40" y="${(32 + j * FONTE_ARTE).toFixed(1)}">${escapar(l)}</text>`).join('')
    }</g>`).join('\n')
  const linhasInfo = info.map(([chave, valor], i) => {
    const y = 44 + i * 24
    const atraso = `style="animation-delay:${300 + i * 60}ms"`
    if (!chave) return `<text class="info titulo" x="${X_INFO}" y="${y}" ${atraso}>${escapar(valor)}</text>`
    return `<text class="info" x="${X_INFO}" y="${y}" ${atraso}><tspan class="chave">${chave}:</tspan> ${escapar(valor)}</text>`
  }).join('\n')

  writeFileSync(new URL(`cartao-${nome}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}" viewBox="0 0 ${LARGURA} ${ALTURA}" role="img" aria-label="Iniciais JB em 3D feitas de caracteres ASCII, ao lado das informações de João Bento">
<style>
text { font-family: ui-monospace, Consolas, Menlo, monospace; white-space: pre; fill: ${c.tinta}; font-size: 16px; }
.q text { font-size: ${FONTE_ARTE}px; fill: ${c.arte}; }
.q { visibility: hidden; }
.q:first-of-type { visibility: visible; }
.chave { fill: ${c.chave}; font-weight: 700; }
.titulo { font-weight: 700; }
@media (prefers-reduced-motion: no-preference) {
  .q, .q:first-of-type { visibility: hidden; animation: quadro ${DURACAO}s linear infinite; }
  .info { animation: surgir .5s cubic-bezier(.23, 1, .32, 1) backwards; }
  .cursor { animation: piscar 1.1s steps(1) infinite; }
}
@keyframes quadro { 0% { visibility: visible; } ${(100 / QUADROS).toFixed(4)}% { visibility: hidden; } }
@keyframes surgir { from { opacity: 0; } }
@keyframes piscar { 50% { opacity: 0; } }
</style>
<rect width="100%" height="100%" rx="12" fill="${c.fundo}"/>
<g>
${grupos}
</g>
${linhasInfo}
<rect class="cursor" x="${X_INFO}" y="${44 + info.length * 24 - 14}" width="9" height="18" fill="${c.tinta}"/>
</svg>
`)
}

console.log(quadros[0].join('\n'))
