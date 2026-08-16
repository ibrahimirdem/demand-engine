#!/usr/bin/env node
/**
 * telegram-sender.mjs — hazır mesajları kendi Telegram kanalına gönderir.
 *
 * Bot API üzerinden; bot token'ı config.json > telegram.botToken alanından okunur
 * (SEN oluşturursun — bu betik token'ı hiçbir yere yazdırmaz).
 *
 * Kullanım:
 *   node telegram-sender.mjs <mesaj-dosyası.json>          → gerçek gönderim
 *   node telegram-sender.mjs <mesaj-dosyası.json> --dry-run → gönderim provası
 *
 * Mesaj dosyası formatı: [{ "text": "mesaj + https://link", "delay": 0 }]
 * Sayfa linkleri OpenGraph etiketli olduğundan Telegram otomatik kart gösterir.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const log = (...a) => process.stderr.write(a.join(' ') + '\n')

const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'))
const TOKEN = config.telegram?.botToken || ''
const CHAT_ID = config.telegram?.channelId || ''

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const file = args.find((a) => a.endsWith('.json'))

if (!file) { log('kullanım: node telegram-sender.mjs <mesajlar.json> [--dry-run]'); process.exit(1) }
if (!dryRun && !TOKEN) { log('HATA: config.json > telegram.botToken boş — önce BotFather ile bot oluşturup token\'ı ekle'); process.exit(1) }
if (!dryRun && !CHAT_ID) { log('HATA: config.json > telegram.channelId boş — kanalın @kullanıcıadı veya -100... kimliğini ekle'); process.exit(1) }

const messages = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'))

async function sendOne(text) {
  const url = `https://api.telegram.org/bot${TOKEN}/sendMessage`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: CHAT_ID, text, disable_web_page_preview: false }),
    signal: AbortSignal.timeout(25000),
  })
  const j = await res.json().catch(() => ({}))
  if (!res.ok || !j.ok) throw new Error(`Telegram API: ${res.status} ${j.description || ''}`)
  return j.result?.message_id
}

let sent = 0
for (const m of messages) {
  if (!m.text) continue
  if (dryRun) {
    log(`[kuru] → ${m.text.slice(0, 100)}${m.text.length > 100 ? '…' : ''}`)
    sent++
  } else {
    try {
      const id = await sendOne(m.text)
      log(`✅ gönderildi (message_id=${id}): ${m.text.slice(0, 70)}…`)
      sent++
    } catch (e) {
      log(`❌ hata: ${e.message}`)
    }
    await new Promise((r) => setTimeout(r, 1200))
  }
}

log(`---`)
log(`${dryRun ? 'PROVA' : 'GÖNDERİM'} tamam: ${sent}/${messages.length} mesaj`)
console.log(JSON.stringify({ sent, total: messages.length, dryRun }))
