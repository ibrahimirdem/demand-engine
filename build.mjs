#!/usr/bin/env node
/**
 * build.mjs — Demand Engine derleyici (bağımlılıksız)
 *
 * content/manifest.json + content/<slug>.md  →  docs/  (statik, hızlı, ölçeklenebilir)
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
:root{--bg:#0b0e14;--card:#141a28;--card2:#1b2334;--text:#eef1f7;--muted:#97a2b8;--accent:#4f8cff;--accent2:#8b5cf6;--green:#34d399;--border:#222b3e;--border2:#2d3a55}
*{margin:0;padding:0;box-sizing:border-box}
html{scroll-behavior:smooth}
body{font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;background:radial-gradient(1100px 480px at 88% -8%,rgba(139,92,246,.16),transparent 60%),radial-gradient(900px 420px at -8% 0%,rgba(79,140,255,.12),transparent 55%),var(--bg);color:var(--text);line-height:1.7;min-height:100vh}
::selection{background:rgba(79,140,255,.35)}
.wrap{max-width:860px;margin:0 auto;padding:28px 20px 84px}
.logo{display:inline-block;vertical-align:-4px;margin-right:8px}
.breadcrumb{font-size:.82rem;color:var(--muted);margin-bottom:20px;display:flex;align-items:center;gap:6px}
.breadcrumb a{color:var(--muted);text-decoration:none;transition:color .15s}
.breadcrumb a:hover{color:var(--accent)}
h1{font-size:clamp(1.45rem,4.2vw,2.1rem);line-height:1.28;letter-spacing:-.01em;margin:6px 0 14px}
h1::after{content:'';display:block;width:64px;height:3px;margin-top:14px;border-radius:2px;background:linear-gradient(90deg,var(--accent),var(--accent2))}
.meta{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:30px;font-size:.82rem;color:var(--muted)}
.badge{display:inline-block;padding:2px 10px;border-radius:999px;font-size:.75rem;font-weight:600;color:#cfe0ff;background:linear-gradient(135deg,rgba(79,140,255,.18),rgba(139,92,246,.18));border:1px solid rgba(79,140,255,.35)}
.dot{color:var(--border2)}
h2{font-size:1.22rem;margin:34px 0 12px;letter-spacing:-.01em}
h3{font-size:1.04rem;margin:24px 0 8px}
p{margin:12px 0}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
ul,ol{padding-left:26px;margin:12px 0}
li{margin:7px 0}
li::marker{color:var(--accent2)}
code{background:#0e1320;border:1px solid var(--border);border-radius:5px;padding:1.5px 7px;font-size:.88em;color:#9ecbff}
pre{position:relative;background:#0e1320;border:1px solid var(--border);border-radius:12px;padding:38px 16px 14px;overflow-x:auto;margin:16px 0}
pre::before{content:'';position:absolute;top:12px;left:16px;width:10px;height:10px;border-radius:50%;background:#ff5f57;box-shadow:18px 0 0 #febc2e,36px 0 0 #28c840}
pre code{border:0;padding:0;background:none;font-size:.84rem;line-height:1.6}
blockquote{border-left:3px solid var(--accent);padding:12px 18px;margin:16px 0;background:linear-gradient(90deg,rgba(79,140,255,.07),transparent);border-radius:0 12px 12px 0;color:#c3cbd9}
.tblwrap{overflow-x:auto;margin:18px 0;border:1px solid var(--border);border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.25)}
table{border-collapse:collapse;width:100%;font-size:.9rem}
th,td{padding:11px 14px;text-align:left;border-bottom:1px solid var(--border)}
th{background:var(--card2);color:#cfe0ff;font-weight:600;white-space:nowrap}
td{color:#d5dbe7}
tbody tr:nth-child(even){background:rgba(255,255,255,.015)}
tbody tr:hover{background:rgba(79,140,255,.05)}
tbody tr:last-child td{border-bottom:0}
.ad{position:relative;background:var(--card);border:1px solid var(--border);border-radius:14px;min-height:96px;display:flex;align-items:center;justify-content:center;margin:28px 0;overflow:hidden}
.ad::before{content:'REKLAM ALANI';position:absolute;top:6px;right:10px;font-size:.62rem;letter-spacing:.08em;color:#3d4a66}
.ad::after{content:'';position:absolute;inset:0;background:radial-gradient(500px 200px at 50% 0%,rgba(79,140,255,.05),transparent)}
.sharebtn{background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;border:0;border-radius:10px;padding:9px 18px;font-size:.85rem;font-weight:600;cursor:pointer;margin:0 0 26px;box-shadow:0 4px 14px rgba(79,140,255,.28);transition:transform .12s,box-shadow .12s}
.sharebtn:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(79,140,255,.38)}
.searchbar{width:100%;background:var(--card);border:1px solid var(--border);border-radius:12px;color:var(--text);padding:13px 18px;font-size:1rem;margin:18px 0 26px;transition:border-color .15s}
.searchbar:focus{outline:none;border-color:var(--accent)}
.hero{padding:30px 0 6px}
.hero h1{font-size:clamp(1.7rem,5vw,2.4rem)}
.hero h1::after{width:84px;height:4px}
.hero p{color:var(--muted);font-size:1rem;max-width:560px}
.hero .brand{display:flex;align-items:center;gap:10px;margin-bottom:6px;color:var(--muted);font-size:.85rem;letter-spacing:.02em}
.cat{font-size:.78rem;text-transform:uppercase;letter-spacing:.12em;color:var(--muted);margin:30px 0 12px;display:flex;align-items:center;gap:10px}
.cat::after{content:'';flex:1;height:1px;background:linear-gradient(90deg,var(--border2),transparent)}
.card{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:18px 20px;margin:12px 0;transition:border-color .15s,transform .15s}
.card:hover{border-color:var(--border2);transform:translateY(-1px)}
.card a.t{font-size:1.02rem;font-weight:600;color:var(--text)}
.card a.t:hover{color:var(--accent);text-decoration:none}
.card .s{color:var(--muted);font-size:.86rem;margin-top:7px}
.card .row{display:flex;align-items:center;gap:8px;margin-top:10px}
.tool{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:20px 22px;margin:18px 0}
.tool label{display:block;color:var(--muted);font-size:.82rem;margin:14px 0 5px}
.tool input,.tool select{width:100%;background:#0e1320;border:1px solid var(--border);border-radius:9px;color:var(--text);padding:10px 13px;font-size:1rem;font-family:inherit}
.tool input:focus,.tool select:focus{outline:none;border-color:var(--accent)}
.tool .result{font-size:1.45rem;font-weight:700;margin-top:18px;min-height:2.2rem;background:linear-gradient(90deg,var(--accent),var(--accent2));-webkit-background-clip:text;background-clip:text;color:transparent}
footer{color:var(--muted);font-size:.8rem;text-align:center;margin-top:64px;padding-top:24px;border-top:1px solid var(--border);line-height:2}
footer a{color:var(--muted)}
footer a:hover{color:var(--accent)}
@media (max-width:520px){.wrap{padding:20px 16px 64px}pre{font-size:.8rem}}
`
// Kaynak okunabilir kalsın; derlemede CSS sıkıştırılır (boşluklar silinir) → sayfa boyutu düşer
const CSS_MIN = CSS.replace(/\n/g, '').replace(/\s{2,}/g, ' ').replace(/: /g, ':').trim()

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
<style>${CSS_MIN}</style>
</head>
<body>
<div class="wrap">
<div class="breadcrumb">
<svg class="logo" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f8cff"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs><path fill="url(#lg)" d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>
<a href="${config.siteUrl}/">${esc(config.siteName)}</a>
<span class="dot">/</span><span>${esc(page.category)}</span>
</div>
<h1>${esc(page.title)}</h1>
<p class="meta"><span class="badge">${esc(page.category)}</span><span>${page.date}</span><span class="dot">·</span><span>Topluluk talebinden derlenen içerik</span></p>
<button id="shareBtn" class="sharebtn">↗ Bağlantıyı kopyala</button>
${bodyHtml}
<div class="ad"></div>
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
      index.push({ title: p.title, summary: p.summary, keywords: p.keywords || [], category: cat, url: `${config.siteUrl}/${p.slug}/` })
    }
  }
  const total = index.length
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(config.siteName)} — ${esc(config.tagline)}</title>
<meta name="description" content="${esc(config.tagline)}">
<meta name="robots" content="index, follow">
<style>${CSS_MIN}</style>
</head>
<body>
<div class="wrap">
<div class="hero">
  <div class="brand">
    <svg class="logo" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f8cff"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs><path fill="url(#lg)" d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>
    ${esc(config.siteName)}
  </div>
  <h1>${esc(config.tagline)}</h1>
  <p>${total} rehber · Toplulukta en çok sorulan sorulardan derlenir · Haftalık güncellenir</p>
</div>
<input id="searchBox" class="searchbar" type="search" placeholder="Sayfalarda ara… (örn. qwen, fiyat, bellek)" aria-label="Ara">
<div id="pageList"></div>
<footer>${esc(config.siteName)} · <a href="${config.siteUrl}/sitemap.xml">Sitemap</a></footer>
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
fs.writeFileSync(path.join(siteDir, '404.html'), `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>404 — Bulunamadı</title><style>${CSS_MIN}</style></head><body><div class="wrap"><h1>404</h1><p>Sayfa bulunamadı. <a href="${config.siteUrl}/" style="color:var(--accent)">Ana sayfa</a></p></div></body></html>`, 'utf8')

log(`---`)
log(`sayfa: ${manifest.pages.length} · ortalama ${(totalBytes / Math.max(1, manifest.pages.length) / 1024).toFixed(1)} KB/sayfa · toplam ${(totalBytes / 1024).toFixed(1)} KB`)
console.log(JSON.stringify({ pages: manifest.pages.length, avgKb: +(totalBytes / Math.max(1, manifest.pages.length) / 1024).toFixed(1) }))
