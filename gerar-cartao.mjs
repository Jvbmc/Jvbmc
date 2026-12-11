// Gera os cartões do perfil: node gerar-cartao.mjs
// As letras JV são um campo de distância (SDF) em 3D, desenhadas por ray marching e convertidas em ASCII.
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

// Distância até o segmento de (ax, ay) a (bx, by).
function segmento(x, y, ax, ay, bx, by) {
  const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay
  const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - dx * t, py - dy * t)
}

function letraV(x, y) {
  const hastes = Math.min(segmento(x, y, -2.9, 5.5, 0, -4.2), segmento(x, y, 2.9, 5.5, 0, -4.2)) - 0.85
  // Corta em cima e embaixo para as pontas ficarem retas.
  return Math.max(hastes, y - 5, -5 - y)
}

function distancia(x, y, z) {
  const plano = Math.min(letraJ(x + 4.4, y), letraV(x - 3.9, y))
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

// Cada linha é digitada depois da anterior. Trechos entre * ficam em destaque.
const idiomas = {
  pt: {
    frases: [
      'Oi! Eu sou o *João*,',
      '*desenvolvedor web e mobile*.',
      '',
      'Crio sites e apps, da interface',
      'ao banco de dados, com *React*,',
      '*TypeScript*, *Flutter* e *SQLite*.',
      '',
      'Gosto do que se mexe na tela:',
      '*3D*, *ASCII* e *animação*.',
    ],
    descricao: 'Iniciais JV em 3D feitas de caracteres ASCII. Ao lado: Oi! Eu sou o João, desenvolvedor web e mobile. Crio sites e apps, da interface ao banco de dados, com React, TypeScript, Flutter e SQLite. Gosto do que se mexe na tela: 3D, ASCII e animação.',
  },
  en: {
    frases: [
      'Hi! I’m *João*,',
      'a *web and mobile developer*.',
      '',
      'I build sites and apps, from UI',
      'to database, with *React*,',
      '*TypeScript*, *Flutter* and *SQLite*.',
      '',
      'I love things that move:',
      '*3D*, *ASCII* and *animation*.',
    ],
    descricao: 'The initials JV in 3D made of ASCII characters. Next to it: Hi! I’m João, a web and mobile developer. I build sites and apps, from UI to database, with React, TypeScript, Flutter and SQLite. I love things that move: 3D, ASCII and animation.',
  },
}

const temas = {
  escuro: { fundo: '#10191c', tinta: '#e6eef0', arte: '#7d97ff', chave: '#2ee59d' },
  claro: { fundo: '#ffffff', tinta: '#10242b', arte: '#1238e6', chave: '#0b8a56' },
}

const escapar = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const FONTE_ARTE = 8.4
const FONTE_TEXTO = 21
const LETRA = FONTE_TEXTO * 0.6
const X_TEXTO = 40 + COLUNAS * FONTE_ARTE * 0.6 + 48
const MAIS_LONGA = Math.max(...Object.values(idiomas).flatMap(i => i.frases.map(f => f.replace(/\*/g, '').length)))
const LARGURA = Math.round(X_TEXTO + MAIS_LONGA * LETRA + 48)
const ALTURA = Math.round(40 + LINHAS * FONTE_ARTE)
const DURACAO = 4.8

for (const [idioma, { frases, descricao }] of Object.entries(idiomas)) {
  const Y_TEXTO = (ALTURA - (frases.length - 1) * 34) / 2 + 6

  // Tempo de cada linha: 45 ms por letra, depois uma pausa curta.
  let relogio = 0.4
  const tempos = frases.map(f => {
    const letras = f.replace(/\*/g, '').length
    const t = { inicio: relogio, duracao: letras * 0.045, letras }
    relogio += t.duracao + (letras ? 0.15 : 0.25)
    return t
  })

  const comDestaque = f => escapar(f).split('*').map((parte, i) => (i % 2 ? `<tspan class="destaque">${parte}</tspan>` : parte)).join('')

  for (const [nome, c] of Object.entries(temas)) {
    const grupos = quadros.map((linhas, q) =>
      `<g class="q" style="animation-delay:${(-q * DURACAO / QUADROS).toFixed(3)}s">${
        linhas.map((l, j) => l && `<text x="40" y="${(32 + j * FONTE_ARTE).toFixed(1)}">${escapar(l)}</text>`).join('')
      }</g>`).join('\n')
    const texto = frases.map((f, i) => f && `<text class="frase" x="${X_TEXTO}" y="${(Y_TEXTO + i * 34).toFixed(1)}" style="animation: digitar ${tempos[i].duracao.toFixed(2)}s steps(${tempos[i].letras}) ${tempos[i].inicio.toFixed(2)}s backwards">${comDestaque(f)}</text>`).join('\n')
    const ultima = frases.length - 1
    const fimDoCursor = X_TEXTO + tempos[ultima].letras * LETRA + 4

    writeFileSync(new URL(`cartao-${nome}-${idioma}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}" viewBox="0 0 ${LARGURA} ${ALTURA}" role="img" aria-label="${descricao}">
  <style>
  text { font-family: ui-monospace, Consolas, Menlo, monospace; white-space: pre; fill: ${c.tinta}; }
  .q text { font-size: ${FONTE_ARTE}px; fill: ${c.arte}; }
  .q { visibility: hidden; }
  .q:first-of-type { visibility: visible; }
  .frase { font-size: ${FONTE_TEXTO}px; }
  .destaque { fill: ${c.chave}; font-weight: 700; }
  @media (prefers-reduced-motion: no-preference) {
    .q, .q:first-of-type { visibility: hidden; animation: quadro ${DURACAO}s linear infinite; }
    .cursor { animation: piscar 1.1s steps(1) ${relogio.toFixed(2)}s infinite backwards; }
  }
  @media (prefers-reduced-motion: reduce) { .frase { animation: none !important; } }
  @keyframes quadro { 0% { visibility: visible; } ${(100 / QUADROS).toFixed(4)}% { visibility: hidden; } }
  @keyframes digitar { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
  @keyframes piscar { 0% { opacity: 0; } 50% { opacity: 1; } }
  </style>
  <rect width="100%" height="100%" rx="12" fill="${c.fundo}"/>
  <g>
  ${grupos}
  </g>
  ${texto}
  <rect class="cursor" x="${fimDoCursor.toFixed(1)}" y="${(Y_TEXTO + ultima * 34 - 17).toFixed(1)}" width="11" height="22" fill="${c.chave}"/>
  </svg>
  `)
  }
}

console.log(quadros[0].join('\n'))
