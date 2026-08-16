# Demand-Site — Topluluk Talebinden Reklamlı Sayfaya (çok kanallı)

**Model:** Herhangi bir kanalda (Reddit bugün; Telegram grupları, forumlar ve diğer platformlar sırayla) "aranan ama cevabı olmayan" soruyu tespit et → tek sayfalık gerçek içerik üret → kendi sitende yayınla → reklam ağlarıyla para kazan → sayfayı kanala uygun formatta paylaş. Ayrıntılı strateji: `PLAN.md`.

🌐 **Canlı site:** https://ibrahimirdem.github.io/demand-engine/ — repo: https://github.com/ibrahimirdem/demand-engine (Pages, `main` dalının `docs/` klasöründen servis ediliyor).

**Güncelleme akışı:** içerik değiştir → `node build.mjs` → `git add -A && git commit -m "..." && git push` → Pages ~1 dk içinde otomatik yayınlar.

## Boru hattı (pipeline)

```
1. node scanner.mjs          → Reddit'te talep kalıplarını tara
                               Çıktı: opportunities.json / opportunities.md
2. Seç + içerik üret         → Ajan, en güçlü fırsat için içeriği yazar:
                               content/<slug>.md (Markdown) + manifest.json'a meta ekler
3. node build.mjs            → TÜM siteyi derler: site/<slug>/index.html + hub +
                               sitemap.xml + robots.txt + 404 (bağımlılıksız, saniyeler)
4. Yayınla                   → GitHub Pages / Cloudflare Pages / Netlify (ücretsiz)
                               (site/ klasörünü push et, Pages aktifleştir)
5. Reklam bağla              → config.json > adScript alanına ağ kodunu yapıştır,
                               siteUrl'i gerçek domain ile değiştir, yeniden build
6. Paylaş                    → Reddit'te soruyu soran gönderiye, sayfayı gerçekten
                               çözen bir yorumla link ver (kurallar aşağıda)
```

## Proje yapısı

```
PLAN.md          ← amaç, link stratejisi, performans bütçesi, yol haritası
config.json      ← site adı/URL + reklam script'i + telegram ayarları
content/         ← KAYNAK: manifest.json (meta) + <slug>.md (içerik)
src/frontend.js  ← satır içi gömülen frontend (analitik ping, paylaş butonu, hub arama)
build.mjs        ← derleyici (mini markdown, şablon, sitemap)
server.mjs       ← backend: statik servis + /api/hit + /api/stats + /api/opportunities
scanner.mjs      ← Reddit talep radarı
telegram-radar.mjs   ← Telegram kamu kanallarından talep sinyali tarar (t.me/s/)
telegram-sender.mjs  ← hazır mesajları kendi Telegram kanalına gönderir (Bot API)
data/            ← hits.jsonl (ham kayıt) + stats.json (önbellek)
docs/            ← ÇIKTI: deploy edilecek statik site (GitHub Pages: /docs)
shares/          ← paylaşım kitleri (Reddit yorumları + Telegram mesajları)
```

## Çalıştırma

```powershell
node build.mjs                       # siteyi derle (site/ çıktısı)
node server.mjs --port 8787          # backend: http://127.0.0.1:8787
node scanner.mjs                     # talep radarı (fırsatları tazeler)
```

Backend uç noktaları: `POST /api/hit` (ziyaret kaydı: page + utm_source), `GET /api/stats` (gün × sayfa × kanal), `GET /api/opportunities`.
İstatistik ham kayıttan (hits.jsonl) yeniden kurulur — süreç kesilse bile veri kaybolmaz.

## Etkileşimli araç sayfaları

Markdown içinde ```html blokları ham HTML/JS olarak geçirilir — hesaplayıcı vb. araçlar böyle gömülür (örnek: `deepseek-price-calculator`).

## Talep kalıpları (scanner'ın aradıkları)

`looking for` · `any tool` · `does something like this already exist` · `recommendations` · `alternatives to`
Subreddit'ler: `DeepSeek`, `DeepSeekHarness`, `LocalLLaMA`, `ClaudeAI` (genişletilebilir).

## Reddit paylaşım kuralları (ban yememek için)

1. **10:1 kuralı**: her 1 kendi-link yorumuna karşılık ~10 organik katkı (upvote/yardım/yorum).
2. Yalnızca sayfanın **gerçekten cevapladığı** soruların altına yaz; kopyala-yapıştır spam'i hesap öldürür.
3. Link + sayfadaki cevabın **kısa özetini** yorumda da ver (sadece link bırakma).
4. Yeni hesap kullanma; eski/karma'lı hesaplar spam filtresine daha az takılır.
5. Bir subreddit'e aynı domain'i günde en fazla 1-2 kez gönder.

## Reklam ağı seçimi (Reddit araştırma verisiyle)

- **Önce**: PropellerAds veya PopAds — Reddit'te "ödeme şeffaf" olarak anılıyor, min. $5.
- **Sonra (site hacimlenince)**: AdMaven'ı test et — ama $50 eşiği + e-posta ile ödeme talebi + toplulukta
  "2 ay ödeme alamadım" şikayetleri olduğunu bil. Küçük miktarları ağda tutma.
- NSFW reklam sızıntısı AdMaven'de raporlanmış: ayarlarda "mainstream only" seç ve siteni izle.

## Gerçekçi beklenti

İlk ay 50-200 organik ziyaret/gün → ~$1-5/gün (Tier-1 ağırlıklıysa daha iyi).
Asıl büyüme SEO'dan gelir: her üretilen sayfa aynı zamanda arama motoru varlığıdır; 30-50 sayfadan sonra bileşik trafik başlar.
