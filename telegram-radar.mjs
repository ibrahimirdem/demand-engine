#!/usr/bin/env node
/**
 * telegram-radar.mjs — Telegram kamu kanallarından talep sinyali tarar.
 *
 * t.me/s/<kanal> genel önizleme sayfaları (hesapsız, salt okunur) taranır;
 * soru/talep kalıpları içeren mesajlar "fırsat" olarak kaydedilir.
 *
 * Kullanım: node telegram-radar.mjs [--limit N]
 * Çıktı:    telegram-opportunities.json + telegram-opportunities.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const log = (...a) => process.stderr.write(a.join(' ') + '\n')

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'))
const CHANNELS = config.telegram?.channels || []

// Talep kalıpları: EN + TR (kanal dili karışık olabilir)
const PATTERNS = [
  { re: /\b(looking for|any tool|recommend|alternative|how to|does .* exist|best .* for)\b/i, label: 'talep (EN)' },
  { re: /\b(arıyorum|arıyorum|öneri|tavsiye|alternatif|nasıl|var mı|hangi .* iyi)\b/i, label: 'talep (TR)' },
  { re: /\?\s*$|\?$/m, label: 'soru işareti' },
]

function stripTags(s) {
  return String(s)
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ').trim()
}

function parseViews(raw) {
  if (!raw) return 0
  const m = String(raw).replace(/[\s\u00a0]/g, '').match(/^([\d.]+)([KMB]?)$/i)
  if (!m) return 0
  const n = parseFloat(m[1])
  const mult = { K: 1e3, M: 1e6, B: 1e9 }[(m[2] || '').toUpperCase()] || 1
  return Math.round(n * mult)
}

async function fetchChannel(channel) {
  const res = await fetch(`https://t.me/s/${encodeURIComponent(channel)}`, {
    headers: { 'User-Agent': UA, accept: 'text/html,*/*' },
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.text()
}

function parseMessages(html, channel) {
  const out = []
  const re = /<div class="tgme_widget_message_wrap[^"]*"[^>]*>([\s\S]*?)(?=<div class="tgme_widget_message_wrap[^"]*"|<div class="tme_messages_more|$)/g
  let m
  while ((m = re.exec(html)) !== null) {
    const block = m[1]
    const textRaw = block.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/)
    if (!textRaw) continue
    const text = stripTags(textRaw[1])
    if (!text || text.length < 8) continue
    const viewsRaw = (block.match(/<span class="tgme_widget_message_views"[^>]*>([^<]+)<\/span>/) || [])[1]
    const dt = (block.match(/<time datetime="([^"]+)"/) || [])[1]
    const link = (block.match(/href="(https:\/\/t\.me\/[^"]+\/\d+)"/) || [])[1]
    out.push({ channel, text: text.slice(0, 1500), views: parseViews(viewsRaw), datetime: dt || null, link: link || null })
  }
  return out
}

const args = process.argv.slice(2)
const topN = Math.min(Number(args[args.indexOf('--limit') + 1]) || 15, 100)

const opportunities = []
for (const channel of CHANNELS) {
  try {
    const html = await fetchChannel(channel)
    const msgs = parseMessages(html, channel)
    let hits = 0
    for (const msg of msgs) {
      const matched = PATTERNS.find((p) => p.re.test(msg.text))
      if (!matched) continue
      hits++
      opportunities.push({
        channel,
        signal: matched.label,
        text: msg.text,
        views: msg.views,
        datetime: msg.datetime,
        link: msg.link,
      })
    }
    log(`ok   ${channel}: ${msgs.length} mesaj, ${hits} fırsat`)
  } catch (e) {
    log(`fail ${channel}: ${e.message}`)
  }
  await new Promise((r) => setTimeout(r, 800))
}

opportunities.sort((a, b) => b.views - a.views)

fs.writeFileSync(path.join(__dirname, 'telegram-opportunities.json'), JSON.stringify(opportunities, null, 2), 'utf8')

let md = `# Telegram Talep Fırsatları — ${new Date().toISOString().slice(0, 10)}\n\n`
md += `Taranan kanallar: ${CHANNELS.join(', ') || 'yok'} · ${opportunities.length} fırsat\n\n`
md += `| # | Kanal | Görüntülenme | Sinyal | Mesaj |\n|---|---|---|---|---|\n`
opportunities.slice(0, 40).forEach((o, i) => {
  const link = o.link ? `[→](${o.link})` : ''
  md += `| ${i + 1} | ${o.channel} | ${o.views} | ${o.signal} | ${o.text.slice(0, 90).replace(/\|/g, '\\|')} ${link} |\n`
})
fs.writeFileSync(path.join(__dirname, 'telegram-opportunities.md'), md, 'utf8')

log(`yazıldı: telegram-opportunities.json (${opportunities.length}) + .md`)
console.log(JSON.stringify({ total: opportunities.length, top: opportunities.slice(0, topN) }))
