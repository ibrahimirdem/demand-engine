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
