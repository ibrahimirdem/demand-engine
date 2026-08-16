#!/usr/bin/env node
/**
 * scanner.mjs — Reddit talep radarı
 *
 * Belirlenen subreddit'lerde "aranan şey" kalıplarını tarar ve
 * içerik fırsatları üretir. Çıktı: opportunities.json + opportunities.md
 *
 * Kullanım: node scanner.mjs [--limit N]
 */
import { loadInstances, redlibSearch } from '../reddit/reddit.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const log = (...a) => process.stderr.write(a.join(' ') + '\n')

// Talep kalıpları: bu ifadeleri içeren gönderiler "içerik fırsatı" adayıdır
const PATTERNS = [
  { q: 'looking for', label: 'doğrudan arayış' },
  { q: 'any tool', label: 'araç arayışı' },
  { q: 'does something like this already exist', label: 'varlık sorgusu' },
  { q: 'recommendations', label: 'öneri talebi' },
  { q: 'alternatives to', label: 'alternatif arayışı' },
]

const SUBREDDITS = ['DeepSeek', 'DeepSeekHarness', 'LocalLLaMA', 'ClaudeAI']

function parseArgs(argv) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) { out[argv[i].slice(2)] = argv[i + 1]; i++ } else out._.push(argv[i])
  }
  return out
}

const args = parseArgs(process.argv.slice(2))
const limit = Math.min(Number(args.limit) || 6, 25)
const saved = loadInstances()

const opps = []
const seen = new Set()

for (const sub of SUBREDDITS) {
  for (const p of PATTERNS) {
    try {
      const posts = await redlibSearch(p.q, { sub, sort: 'new', time: 'week', limit }, saved)
      for (const post of posts) {
        if (!post.id || seen.has(post.id)) continue
        seen.add(post.id)
        opps.push({
          post_id: post.id,
          subreddit: sub,
          title: post.title,
          signal: p.label,
          pattern: p.q,
          score: post.score ?? 0,
          num_comments: post.num_comments ?? 0,
          permalink: post.permalink,
          // "sayfa fikri" çıkarımı basitçe başlıktan gelir; küratörlük ajan tarafından yapılır
        })
      }
      log(`ok   ${sub} / "${p.q}" -> +${posts.length}`)
    } catch (e) {
      log(`fail ${sub} / "${p.q}" -> ${e.message}`)
    }
    await new Promise((r) => setTimeout(r, 1200)) // aynalara nezaket aralığı
  }
}

// sinyal gücüne göre sırala: yorum sayısı + skor (tartışma = talep)
opps.sort((a, b) => (b.num_comments + b.score * 0.1) - (a.num_comments + a.score * 0.1))

fs.writeFileSync(path.join(__dirname, 'opportunities.json'), JSON.stringify(opps, null, 2), 'utf8')

let md = `# Reddit Talep Fırsatları — ${new Date().toISOString().slice(0, 10)}\n\n`
md += `Tarama: ${SUBREDDITS.join(', ')} · son 7 gün · ${opps.length} fırsat\n\n`
md += `| # | Sinyal | Skor | Yorum | Başlık |\n|---|---|---|---|---|\n`
opps.slice(0, 40).forEach((o, i) => {
  md += `| ${i + 1} | ${o.signal} | ${o.score} | ${o.num_comments} | [${o.title.slice(0, 80)}](https://www.reddit.com${o.permalink}) |\n`
})
md += `\n> Sayfa fikri üretmek için: her fırsatın başlığını al, "bu talebe cevap veren tek sayfalık içerik" olarak düşün. Oluşturma: node generate.mjs "<slug>" "<başlık>" "<özet>"\n`
fs.writeFileSync(path.join(__dirname, 'opportunities.md'), md, 'utf8')

log(`yazıldı: opportunities.json (${opps.length} fırsat) + opportunities.md`)
console.log(JSON.stringify({ total: opps.length, top: opps.slice(0, 8) }))
