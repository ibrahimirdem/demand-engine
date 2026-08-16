#!/usr/bin/env node
/**
 * build.mjs — Demand Engine derleyici (bağımlılıksız)
 *
 * content/manifest.json + content/<slug>.md  →  site/  (statik, hızlı, ölçeklenebilir)
 *
 * Çıktılar:
 *   site/<slug>/index.html   (her sayfa)
 *   site/index.html          (hub)
 *   site/sitemap.xml, robots.txt, 404.html
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const log = (...a) => process.stderr.write(a.join(' ') + '\n')

const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'))
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'content', 'manifest.json'), 'utf8'))
// GitHub Pages ana dalda /docs klasörünü servis edebilir → çıktı docs/
const siteDir = path.join(__dirname, 'docs')

// ---------------- mini markdown ----------------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, text, url) => {
      const href = url.startsWith('/') ? config.siteUrl + url : url
      return `<a href="${href}" rel="noopener">${text}</a>`
    })
}

function mdToHtml(md) {
  const lines = md.split(/\r?\n/)
  const out = []
  let i = 0
  let inCode = false
  let codeLang = ''
  let codeBuf = []
  const flush = () => { if (codeBuf.length) { if (codeLang === 'html') out.push(codeBuf.join('\n')); else out.push('<pre><code>' + esc(codeBuf.join('\n')) + '</code></pre>'); codeBuf = [] } }

  while (i < lines.length) {
    const line = lines[i]

    if (line.startsWith('```')) {
      if (inCode) flush()
      inCode = !inCode
      codeLang = inCode ? line.slice(3).trim() : ''
      i++
      continue
    }
    if (inCode) { codeBuf.push(line); i++; continue }

    if (/^\|.*\|$/.test(line.trim()) && /^\|[\s:|-]+\|$/.test(lines[i + 1]?.trim() || '')) {
      // tablo
      flush()
      const header = line.trim().split('|').slice(1, -1).map((c) => c.trim())
      i += 2
      const rows = []
      while (i < lines.length && /^\|.*\|$/.test(lines[i].trim())) {
        rows.push(lines[i].trim().split('|').slice(1, -1).map((c) => c.trim()))
        i++
      }
      out.push('<div class="tblwrap"><table><thead><tr>' + header.map((h) => `<th>${inline(h)}</th>`).join('') + '</tr></thead><tbody>' +
        rows.map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>')
      continue
    }

    const h2 = line.match(/^## (.+)/)
    if (h2) { flush(); out.push(`<h2>${inline(h2[1])}</h2>`); i++; continue }
    const h3 = line.match(/^### (.+)/)
    if (h3) { flush(); out.push(`<h3>${inline(h3[1])}</h3>`); i++; continue }

    if (/^>\s?/.test(line)) {
      flush()
      const q = []
      while (i < lines.length && /^>\s?/.test(lines[i])) { q.push(inline(lines[i].replace(/^>\s?/, ''))); i++ }
      out.push(`<blockquote>${q.join('<br>')}</blockquote>`)
      continue
    }

    if (/^[-*]\s/.test(line)) {
      flush()
      const items = []
      while (i < lines.length && /^[-*]\s/.test(lines[i])) { items.push(`<li>${inline(lines[i].replace(/^[-*]\s/, ''))}</li>`); i++ }
      out.push(`<ul>${items.join('')}</ul>`)
      continue
    }

    if (/^\d+\.\s/.test(line)) {
      flush()
      const items = []
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) { items.push(`<li>${inline(lines[i].replace(/^\d+\.\s/, ''))}</li>`); i++ }
      out.push(`<ol>${items.join('')}</ol>`)
      continue
    }

    if (line.trim() === '') { i++; continue }

    flush()
    const para = []
    while (i < lines.length && lines[i].trim() !== '' && !/^(#|```|>|[-*]\s|\d+\.\s|\|)/.test(lines[i])) {
      para.push(inline(lines[i]))
      i++
    }
    if (para.length) out.push(`<p>${para.join('<br>')}</p>`)
  }
  flush()
  return out.join('\n')
}

// ---------------- şablon ----------------
const CSS = `
:root{--bg:#0f1117;--card:#1a1e29;--text:#e8eaf0;--muted:#9aa3b5;--accent:#4f8cff;--border:#2a3040}
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;background:var(--bg);color:var(--text);line-height:1.65}
.wrap{max-width:780px;margin:0 auto;padding:24px 16px 72px}
.breadcrumb{font-size:.85rem;color:var(--muted);margin-bottom:12px}
.breadcrumb a{color:var(--muted);text-decoration:none}
h1{font-size:clamp(1.4rem,4vw,2rem);margin:8px 0;line-height:1.25}
.meta{color:var(--muted);font-size:.85rem;margin-bottom:28px}
h2{font-size:1.25rem;margin:28px 0 10px;padding-top:8px}
h3{font-size:1.05rem;margin:20px 0 8px}
p{margin:10px 0}
ul,ol{padding-left:24px;margin:10px 0}
li{margin:6px 0}
code{background:#12151d;border:1px solid var(--border);border-radius:4px;padding:1px 6px;font-size:.9em}
pre{background:#12151d;border:1px solid var(--border);border-radius:10px;padding:14px;overflow-x:auto;margin:14px 0}
pre code{border:0;padding:0;background:none;font-size:.85rem;line-height:1.5}
blockquote{border-left:3px solid var(--accent);padding:8px 16px;margin:14px 0;background:var(--card);border-radius:0 10px 10px 0;color:var(--muted)}
.tblwrap{overflow-x:auto;margin:16px 0;border:1px solid var(--border);border-radius:10px}
table{border-collapse:collapse;width:100%;font-size:.92rem}
th,td{padding:10px 12px;text-align:left;border-bottom:1px solid var(--border);white-space:nowrap}
td{white-space:normal}
th{background:var(--card);color:var(--accent)}
tr:last-child td{border-bottom:0}
.ad{background:#12151d;border:1px dashed #2a3040;border-radius:10px;min-height:90px;display:flex;align-items:center;justify-content:center;color:#4a5264;font-size:.78rem;margin:24px 0;padding:10px}
footer{color:var(--muted);font-size:.8rem;text-align:center;margin-top:56px;line-height:1.8}
footer a{color:var(--muted)}
.card{background:var(--card);border-radius:12px;padding:18px;margin:16px 0}
.card a{color:var(--accent)}
.sharebtn{background:var(--card);color:var(--accent);border:1px solid var(--border);border-radius:8px;padding:8px 16px;font-size:.85rem;cursor:pointer;margin:0 0 24px}
.sharebtn:hover{border-color:var(--accent)}
.searchbar{width:100%;background:var(--card);border:1px solid var(--border);border-radius:10px;color:var(--text);padding:12px 16px;font-size:1rem;margin:16px 0 24px}
.searchbar:focus{outline:none;border-color:var(--accent)}
.tool{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:20px;margin:16px 0}
.tool label{display:block;color:var(--muted);font-size:.85rem;margin:12px 0 4px}
.tool input,.tool select{width:100%;background:#12151d;border:1px solid var(--border);border-radius:8px;color:var(--text);padding:10px 12px;font-size:1rem}
.tool .result{font-size:1.3rem;font-weight:700;color:var(--accent);margin-top:16px;min-height:2rem}
`

function pageHtml(page, bodyHtml, config, frontendJs) {
  const url = `${config.siteUrl}/${page.slug}/`
  const kws = (page.keywords || []).join(', ')
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.summary)}">
<meta name="keywords" content="${esc(kws)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.summary)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta name="robots" content="index, follow">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Article","headline":${JSON.stringify(page.title)},"description":${JSON.stringify(page.summary)},"datePublished":${JSON.stringify(page.date)},"inLanguage":"en"}</script>
${config.verification?.meta || ''}
<style>${CSS}</style>
</head>
<body>
<div class="wrap">
<div class="breadcrumb"><a href="${config.siteUrl}/">← ${esc(config.siteName)}</a></div>
<h1>${esc(page.title)}</h1>
<p class="meta">${page.date} · ${esc(page.category)} · Güncellenmiş içerik</p>
<button id="shareBtn" class="sharebtn">Bağlantıyı kopyala</button>
${bodyHtml}
<div class="ad">[REKLAM ALANI — banner 728x90 / 300x250]</div>
<footer>
${esc(config.siteName)} · <a href="${config.siteUrl}/">Ana sayfa</a> · <a href="${config.siteUrl}/sitemap.xml">Sitemap</a><br>
Bu sayfadaki bilgiler bilgilendirme amaçlıdır.
</footer>
</div>
${config.adScript || '<!-- reklam script: config.json > adScript alanına yapıştırılır -->'}
<script>${frontendJs}</script>
</body>
</html>
`
}

// ---------------- hub ----------------
function hubHtml(categories, config, frontendJs) {
  const index = []
  for (const cat of Object.keys(categories)) {
    for (const p of categories[cat]) {
      index.push({ title: p.title, summary: p.summary, keywords: p.keywords || [], url: `${config.siteUrl}/${p.slug}/` })
    }
  }
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(config.siteName)} — ${esc(config.tagline)}</title>
<meta name="description" content="${esc(config.tagline)}">
<meta name="robots" content="index, follow">
<style>${CSS}</style>
</head>
<body>
<div class="wrap">
<h1>${esc(config.siteName)}</h1>
<p class="meta">${esc(config.tagline)}</p>
<input id="searchBox" class="searchbar" type="search" placeholder="Sayfalarda ara…" aria-label="Ara">
<div id="pageList"></div>
<footer>${esc(config.siteName)}</footer>
</div>
<script type="application/json" id="pageIndex">${JSON.stringify(index)}</script>
${config.adScript || ''}
<script>${frontendJs}</script>
</body>
</html>
`
}

// ---------------- build ----------------
fs.rmSync(siteDir, { recursive: true, force: true })

const frontendJs = fs.readFileSync(path.join(__dirname, 'src', 'frontend.js'), 'utf8')
const categories = {}
let totalBytes = 0
for (const page of manifest.pages) {
  const md = fs.readFileSync(path.join(__dirname, 'content', `${page.slug}.md`), 'utf8')
  const bodyHtml = mdToHtml(md)
  const html = pageHtml(page, bodyHtml, config, frontendJs)
  const outDir = path.join(siteDir, page.slug)
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8')
  totalBytes += Buffer.byteLength(html)
  ;(categories[page.category] = categories[page.category] || []).push(page)
  log(`ok   /${page.slug}/ (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`)
}

fs.writeFileSync(path.join(siteDir, 'index.html'), hubHtml(categories, config, frontendJs), 'utf8')

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${config.siteUrl}/</loc></url>
${manifest.pages.map((p) => `  <url><loc>${config.siteUrl}/${p.slug}/</loc><lastmod>${p.date}</lastmod></url>`).join('\n')}
</urlset>
`
fs.writeFileSync(path.join(siteDir, 'sitemap.xml'), sitemap, 'utf8')
fs.writeFileSync(path.join(siteDir, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${config.siteUrl}/sitemap.xml\n`, 'utf8')
if (config.domain) fs.writeFileSync(path.join(siteDir, 'CNAME'), config.domain + '\n', 'utf8')
// Reklam ağı site doğrulaması: ağ "dosyayı site köküne yükle" derse buradan çıkar
if (config.verification?.fileName && config.verification.fileContent) {
  fs.writeFileSync(path.join(siteDir, config.verification.fileName), config.verification.fileContent, 'utf8')
  log(`ok   doğrulama dosyası: /${config.verification.fileName}`)
}
fs.writeFileSync(path.join(siteDir, '404.html'), `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>404 — Bulunamadı</title><style>${CSS}</style></head><body><div class="wrap"><h1>404</h1><p>Sayfa bulunamadı. <a href="${config.siteUrl}/" style="color:var(--accent)">Ana sayfa</a></p></div></body></html>`, 'utf8')

log(`---`)
log(`sayfa: ${manifest.pages.length} · ortalama ${(totalBytes / Math.max(1, manifest.pages.length) / 1024).toFixed(1)} KB/sayfa · toplam ${(totalBytes / 1024).toFixed(1)} KB`)
console.log(JSON.stringify({ pages: manifest.pages.length, avgKb: +(totalBytes / Math.max(1, manifest.pages.length) / 1024).toFixed(1) }))
