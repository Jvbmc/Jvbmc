// Gera os cartões do perfil: node gerar-cartao.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const arte = readFileSync(new URL('furadeira.txt', import.meta.url), 'utf8').trimEnd().split('\n')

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
  escuro: { fundo: '#10191c', tinta: '#e6eef0', arte: '#7d97ff', chave: '#ff7a45', suave: '#7f969d' },
  claro: { fundo: '#ffffff', tinta: '#10242b', arte: '#1238e6', chave: '#d6420c', suave: '#6a7f86' },
}

const escapar = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const ALTURA_ARTE = 8.4
const LARGURA = 1220
const ALTURA = 40 + arte.length * ALTURA_ARTE

for (const [nome, c] of Object.entries(temas)) {
  const linhasArte = arte.map((l, i) =>
    `<text x="20" y="${30 + i * ALTURA_ARTE}" style="animation-delay:${i * 25}ms">${escapar(l)}</text>`).join('\n')
  const linhasInfo = info.map(([chave, valor], i) => {
    const y = 40 + i * 24
    const atraso = `style="animation-delay:${400 + i * 60}ms"`
    if (!chave) return `<text class="titulo" x="720" y="${y}" ${atraso}>${escapar(valor)}</text>`
    return `<text x="720" y="${y}" ${atraso}><tspan class="chave">${chave}:</tspan> ${escapar(valor)}</text>`
  }).join('\n')

  writeFileSync(new URL(`cartao-${nome}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}" viewBox="0 0 ${LARGURA} ${ALTURA}" role="img" aria-label="João Bento: base em HTML, CSS, React e TypeScript; estudando JavaScript e Flutter">
<style>
text { font-family: ui-monospace, Consolas, Menlo, monospace; white-space: pre; fill: ${c.tinta}; font-size: 16px; }
.arte text { font-size: 8.4px; fill: ${c.arte}; }
.chave { fill: ${c.chave}; font-weight: 700; }
.titulo { font-weight: 700; }
.cursor { fill: ${c.tinta}; }
@media (prefers-reduced-motion: no-preference) {
  text { animation: surgir .5s cubic-bezier(.23, 1, .32, 1) backwards; }
  .cursor { animation: piscar 1.1s steps(1) infinite; }
}
@keyframes surgir { from { opacity: 0; } }
@keyframes piscar { 50% { opacity: 0; } }
</style>
<rect width="100%" height="100%" rx="12" fill="${c.fundo}"/>
<g class="arte">
${linhasArte}
</g>
${linhasInfo}
<rect class="cursor" x="720" y="${40 + info.length * 24 - 14}" width="9" height="18"/>
</svg>
`)
}
