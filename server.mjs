#!/usr/bin/env node
/**
 * server.mjs — Demand Engine backend (SIFIR bağımlılık, Node çekirdek kütüphaneleri)
 *
 * Görevleri:
 *   1) Statik siteyi servis et (site/ çıktısı) — gzip + önbellek başlıkları
 *   2) /api/hit        → ziyaret kaydı (sayfa, utm_source, referrer) — kanal ölçümü
 *   3) /api/stats      → toplu istatistik (gün × sayfa × kanal)
 *   4) /api/opportunities → talep radarı çıktısı (opportunities.json)
 *
 * Tasarım: frontend GitHub Pages'te de durabilir — /api/hit yoksa sessizce atlanır.
 * Kanal ölçümü için her sayfadaki satır içi script bu sunucuya ping atar.
 *
 * Kullanım: node server.mjs [--port 8787]
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SITE_DIR = path.join(__dirname, 'docs')
const DATA_DIR = path.join(__dirname, 'data')
const HITS_FILE = path.join(DATA_DIR, 'hits.jsonl')
const STATS_FILE = path.join(DATA_DIR, 'stats.json')

const port = Number(process.argv[process.argv.indexOf('--port') + 1]) || 8787
const log = (...a) => console.log(`[server] ${new Date().toISOString().slice(11, 19)}`, ...a)

// Admin panel ayarı: config.json > adminToken doluysa /admin şifre ister (tünel ile dışa açıkken gerekli)
// Not: BOM'lu UTF-8 dosyalara karşı bağışıklık için \uFEFF sıyrılır.
let adminToken = ''
try { adminToken = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8').replace(/^\uFEFF/, '')).adminToken || '' } catch { /* yoksa şifresiz (yalnızca localhost kullanımı) */ }

fs.mkdirSync(DATA_DIR, { recursive: true })

// ---------------- istatistik durumu ----------------
// stats.json yalnızca önbellek: asıl kaynak hits.jsonl'dır.
// Açılışta istatistik ham kayıttan yeniden kurulur → veri kaybı imkânsız.
let stats = { days: {}, pages: {}, sources: {}, total: 0 }

function rebuildStats() {
  const fresh = { days: {}, pages: {}, sources: {}, total: 0 }
  try {
    const lines = fs.readFileSync(HITS_FILE, 'utf8').split(/\r?\n/).filter(Boolean)
    for (const line of lines) {
      const h = JSON.parse(line)
      const day = new Date(h.t).toISOString().slice(0, 10)
      bump(day, 'total', fresh.days)
      bump(day, h.page || '?', fresh.pages)
      bump(day, h.source || 'direct', fresh.sources)
      fresh.total++
    }
  } catch { /* ilk açılış */ }
  return fresh
}
stats = rebuildStats()

const ipWindow = new Map() // ip -> {count, resetAt}
const RATE_LIMIT = 60 // dakikada istek

function bump(day, key, map) {
  map[day] = map[day] || {}
  map[day][key] = (map[day][key] || 0) + 1
}

function flushStats() {
  fs.writeFileSync(STATS_FILE, JSON.stringify(stats), 'utf8')
}
setInterval(flushStats, 60000)
process.on('SIGINT', () => { flushStats(); process.exit(0) })

// ---------------- statik dosya servisi ----------------
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
}

function serveStatic(req, res, pathname) {
  // dizinlerde index.html; yol temizliği (/<slug>/ → /<slug>/index.html)
  let fp = path.normalize(path.join(SITE_DIR, pathname)).replace(/^(\.\.[/\\])+/, '')
  if (!fp.startsWith(SITE_DIR)) { res.writeHead(403); res.end('forbidden'); return }
  if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html')
  let notFound = false
  if (!fs.existsSync(fp)) { fp = path.join(SITE_DIR, '404.html'); notFound = true }

  const ext = path.extname(fp).toLowerCase()
  let body = fs.readFileSync(fp)
  const isText = MIME[ext]?.startsWith('text') || MIME[ext]?.includes('json') || MIME[ext]?.includes('xml')
  const acceptGzip = String(req.headers['accept-encoding'] || '').includes('gzip')
  let headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': pathname === '/' ? 'no-cache' : 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
  }
  if (isText && acceptGzip && body.length > 500) {
    body = zlib.gzipSync(body)
    headers['Content-Encoding'] = 'gzip'
  }
  res.writeHead(notFound ? 404 : 200, headers)
  res.end(body)
}

// ---------------- API ----------------
function sendJson(res, code, obj) {
  const body = JSON.stringify(obj)
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' })
  res.end(body)
}

// Admin koruması: config.adminToken doluysa /admin + istatistik uçları şifre ister.
// Kabul: ?key=<token> sorgu parametresi veya X-Admin-Key başlığı (dashboard başlığı kullanır).
function adminAuthed(req, u) {
  if (!adminToken) return true
  return u.searchParams.get('key') === adminToken || req.headers['x-admin-key'] === adminToken
}

function denyAdmin(res) {
  res.writeHead(401, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end('Yetkisiz — /admin?key=<adminToken> ile girin (config.json > adminToken)')
}

async function readBody(req) {
  const chunks = []
  for await (const c of req) chunks.push(c)
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
}

function rateLimited(ip) {
  const now = Date.now()
  const w = ipWindow.get(ip)
  if (!w || w.resetAt < now) { ipWindow.set(ip, { count: 1, resetAt: now + 60000 }); return false }
  w.count++
  return w.count > RATE_LIMIT
}

// ---------------- ana sunucu ----------------
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x')
  const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress || '?'

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' })
    res.end()
    return
  }

  try {
    if (u.pathname === '/api/hit' && req.method === 'POST') {
      if (rateLimited(ip)) { sendJson(res, 429, { error: 'rate limited' }); return }
      const b = await readBody(req)
      const page = String(b.page || 'bilinmiyor').slice(0, 200)
      const source = String(b.utm_source || b.source || 'direct').slice(0, 50)
      const day = new Date().toISOString().slice(0, 10)
      bump(day, 'total', stats.days)
      bump(day, page, stats.pages)
      bump(day, source, stats.sources)
      stats.total++
      fs.appendFileSync(HITS_FILE, JSON.stringify({ t: Date.now(), page, source, referrer: String(b.referrer || '').slice(0, 300) }) + '\n')
      flushStats() // her hit kalıcı — süreç kesilse bile veri kaybolmaz
      sendJson(res, 200, { ok: true, total: stats.total })
      return
    }

    if (u.pathname === '/api/stats' && req.method === 'GET') {
      if (!adminAuthed(req, u)) { denyAdmin(res); return }
      sendJson(res, 200, stats)
      return
    }

    if (u.pathname === '/api/opportunities' && req.method === 'GET') {
      try {
        const opps = JSON.parse(fs.readFileSync(path.join(__dirname, 'opportunities.json'), 'utf8'))
        const limit = Math.min(Number(u.searchParams.get('limit')) || 25, 100)
        sendJson(res, 200, { total: opps.length, top: opps.slice(0, limit) })
      } catch {
        sendJson(res, 404, { error: 'opportunities.json yok — önce scanner.mjs çalıştırın' })
      }
      return
    }

    if (u.pathname === '/api/health' && req.method === 'GET') {
      sendJson(res, 200, { ok: true, total: stats.total, uptime: Math.round(process.uptime()) })
      return
    }

    // Admin panel: /admin (config.adminToken doluysa ?key=<token> veya X-Admin-Key başlığı gerekir)
    if (u.pathname === '/admin' && req.method === 'GET') {
      if (!adminAuthed(req, u)) { denyAdmin(res); return }
      const html = fs.readFileSync(path.join(__dirname, 'admin', 'dashboard.html'), 'utf8')
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })
      res.end(html)
      return
    }

    // Dashboard verisi: istatistik + fırsatlar tek istekte (şifre korumalı)
    if (u.pathname === '/api/overview' && req.method === 'GET') {
      if (!adminAuthed(req, u)) { denyAdmin(res); return }
      const agg = (map) => {
        const out = {}
        for (const day of Object.values(map)) for (const [k, v] of Object.entries(day)) out[k] = (out[k] || 0) + v
        return out
      }
      const pagesAgg = agg(stats.pages)
      const sourcesAgg = agg(stats.sources)
      const topPages = Object.entries(pagesAgg).sort((a, b) => b[1] - a[1]).map(([page, hits]) => ({ page, hits }))
      const sources = Object.entries(sourcesAgg).sort((a, b) => b[1] - a[1]).map(([source, hits]) => ({ source, hits }))
      const todayKey = new Date().toISOString().slice(0, 10)
      const last7 = []
      for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)
        last7.push({ day: d, total: (stats.days[d] && stats.days[d].total) || 0 })
      }
      const today = stats.days[todayKey] || { total: 0 }
      let oppReddit = 0
      let oppTelegram = 0
      try { oppReddit = JSON.parse(fs.readFileSync(path.join(__dirname, 'opportunities.json'), 'utf8')).length } catch { /* yok */ }
      try { oppTelegram = JSON.parse(fs.readFileSync(path.join(__dirname, 'telegram-opportunities.json'), 'utf8')).length } catch { /* yok */ }
      sendJson(res, 200, {
        stats,
        today,
        last7,
        topPages,
        sources,
        opportunities: { reddit: oppReddit, telegram: oppTelegram },
        uptime: Math.round(process.uptime()),
      })
      return
    }

    if (u.pathname.startsWith('/api/')) { sendJson(res, 404, { error: 'bilinmeyen uç nokta' }); return }

    serveStatic(req, res, decodeURIComponent(u.pathname))
  } catch (e) {
    log('HATA', e.message)
    sendJson(res, 500, { error: 'sunucu hatası' })
  }
})

server.listen(port, () => {
  log(`dinliyor: http://127.0.0.1:${port}`)
  log(`  site:      http://127.0.0.1:${port}/`)
  log(`  analitik:  POST /api/hit · GET /api/stats · GET /api/opportunities`)
})
