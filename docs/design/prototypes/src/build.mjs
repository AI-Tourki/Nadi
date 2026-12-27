// node docs/design/prototypes/src/build.mjs   (needs intl-messageformat, which next-intl already installs)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { kit } from './kit.mjs'
import * as one from './pages-reader.mjs'
import * as two from './pages-club.mjs'
import * as three from './pages-account.mjs'
import * as four from './pages-cover.mjs'

const at = p => fileURLToPath(new URL(p, import.meta.url))
const surfaces = { ...one, ...two, ...three, ...four }
const kebab = s => s.replace(/[A-Z]/g, c => '-' + c.toLowerCase())
const order = ['home', 'discover', 'readerHome', 'book', 'bookCover', 'club', 'thread', 'share', 'reflection', 'profile', 'settings', 'createClub', 'host', 'activity', 'signIn']

// Browsers ignore @theme, so copy its variables into :root for the prototypes.
const tokens = readFileSync(at('../../tokens.css'), 'utf8')
writeFileSync(at('../assets/tokens.generated.css'), '/* Generated from docs/design/tokens.css. Do not edit. */\n' + tokens.slice(tokens.indexOf('@theme static'))
  .replace(/@theme (static|inline)/g, ':root').replace(/^.*: initial;\n/gm, '').replace(/var\(--font-(markazi|plex)\), /g, ''))

const list = []
for (const L of ['ar', 'en']) {
  mkdirSync(at(`../${L}`), { recursive: true })
  for (const name of order) {
    const file = kebab(name), k = kit(L, at('../../../../messages'))
    const states = surfaces[name](k, (user, cur, body, o) => k.page(user, cur, body, { file, ...o }))
    if (L === 'en') list.push([file, Object.keys(states)])
    writeFileSync(at(`../${L}/${file}.html`), `<!doctype html>
<html lang="${L}" dir="${k.ar ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${file} prototype</title><link rel="icon" href="../../../../public/art/favicon.svg"><link rel="stylesheet" href="../assets/nadi.css"></head><body>
<aside class="proto" lang="en" aria-label="Prototype controls"><a href="../index.html">All prototypes</a><label for="state" style="font-weight:400">${file}:</label><select id="state">${Object.keys(states).map(s => `<option value="${s}">${s.replaceAll('-', ' ')}</option>`).join('')}</select></aside>
<div id="root"></div>
${Object.entries(states).map(([s, html]) => `<template id="s-${s}">\n${html}\n</template>`).join('\n')}
<script src="../assets/proto.js"></script></body></html>\n`)
  }
}
writeFileSync(at('../index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NADI prototypes</title><link rel="stylesheet" href="assets/nadi.css"></head><body><main class="wrap stack g2"><h1>NADI prototypes</h1><p class="measure">Every screen in Arabic and English. The dark strip at the top of each page switches states and is not part of the product. People, clubs and conversations here are samples.</p><ul class="rows">${list.map(([f, s]) => `<li class="stack g05"><h2 style="font-size:1.375rem">${f}</h2>${['ar', 'en'].map(l => `<p class="note"><b>${l}</b> ${s.map(x => `<a href="${l}/${f}.html#${x}">${x.replaceAll('-', ' ')}</a>`).join(' · ')}</p>`).join('')}</li>`).join('')}</ul></main></body></html>\n`)
console.log(list.length, 'surfaces,', list.reduce((n, [, s]) => n + s.length, 0), 'states, 2 languages')
