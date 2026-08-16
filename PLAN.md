# SİTE PLANI — "Demand Engine" (Talep Motoru)

> Son revizyon: 2026-08-16 — v2: çok kanallı (Reddit + Telegram + diğer sosyal platformlar)

## 1. Amaç

**İnternetin herhangi bir köşesinde (bugün Reddit, yarın Telegram grupları ve diğer platformlar) gerçekten aranan bilgiyi tespit eden, o soruya anında cevap veren sayfayı üretip paylaşan, çok hızlı açılan, sıfır bakım gerektiren statik bir site kurmak; sayfalara reklam ağlarını bağlayarak kalıcı ve ölçeklenebilir gelir üretmek.**

Üç kazanım ilkesi (kanal bağımsız):
1. **Ziyaretçi kazanır** — aradığı cevabı saniyeler içinde alır.
2. **Topluluk/kanal kazanır** — soruya gerçek cevap; spam değil, kaynak.
3. **Biz kazanırız** — kendi sitemizde gösterilen reklam gelirleri.

**Neden çok kanallı?** Tek platforma bağımlılık = tek ban riski. Dağıtım kanallarını çeşitlendirmek hem trafiği hem riski dengeler; ayrıca her kanal kendi "kitlesini" biriktirir (Telegram kanalı takipçisi = Reddit hesabı yansa bile duran varlık).

## 2. Paylaştığımız link — tasarım kararları

| Karar | Açıklama |
|---|---|
| **Link formatı** | `https://SITEMIZ.com/<slug>/` — kısa, temiz, açıklayıcı |
| **Slug kuralı** | İngilizce, küçük harf, tireli, 3-5 kelime, ana anahtar kelimeyi içerir |
| **Yönlendirme zinciri YOK** | Link doğrudan cevap sayfasına gider (her platformda güven + filtre uyumu) |
| **Reklam sayfada, linkte değil** | Gelir sitemizdeki banner + popunder (1/24 saat) + push ile |
| **Kanal izleme (UTM)** | Aynı sayfa farklı kanallarda `?utm_source=telegram / reddit / x` ile paylaşılır → hangi kanalın trafik getirdiği ölçülür (örnek: `https://SITEMIZ.com/<slug>/?utm_source=telegram`) |
| **Link önizlemesi** | Her sayfada OpenGraph + JSON-LD hazır → Telegram/X paylaşımlarında kart (başlık + açıklama) otomatik güzel görünür |

**Ziyaretçi akışı (kanal bağımsız):** kanalda soruya kısa özet + link → sayfa anında açılır → içerik okunur → popunder (≤1/24 saat) + banner → ayrılır.

## 3. Performans bütçesi (ölçülebilir hedefler)

| Metrik | Hedef |
|---|---|
| Sayfa HTML boyutu | **≤ 15 KB** (mevcut: ~7 KB) |
| Harici CSS/JS dosyası | **0** (satır içi CSS; reklam script'i hariç) |
| Reklam script'i | **1 ağ, defer/async**, içerikten sonra |
| Görsel | Varsayılan **0**; gerekirse 1 WebP ≤ 60 KB, lazy + boyutlu |
| Font | **Sistem fontu** (0 indirme) |
| İlk yükleme (LCP) | < 1.5 sn 4G, < 3 sn 3G |
| Toplam veri bütçesi/ziyaret | ≤ 100 KB (reklam dahil) |

Neden: hız = ziyaretçi kalışı, Google sıralaması ve mobil uyumu (trafiğin ~%70'i mobil; Telegram trafiğinin neredeyse tamamı mobil).

## 4. İki eksenli mimari

### Eksen A — Talep kaynakları (radar adaptörleri)

Her kaynak aynı **sinyal formatını** üretir: `{kaynak, kalıp, başlık, permalink, skor, yorum/tartışma sayısı, tarih}` → `opportunities.json`.

| Kaynak | Durum | Yöntem |
|---|---|---|
| **Reddit** (subreddit'ler) | ✅ Çalışıyor (`scanner.mjs`) | Redlib aynaları + talep kalıpları |
| **Telegram kamu kanalları** | 🔜 Faz 3 | `t.me/s/<kanal>` HTML taraması (hesapsız, salt okunur) — soru/istek içeren mesajları kalıplarla yakala |
| **Forumlar** (Discourse, V2EX, locdd…) | 🔜 Faz 4 | Her forumun arama/listeleme HTML'i; aynı kalıplar |
| **Arama trendleri** (Google Trends, otomatik tamamlama) | 🔜 Faz 4 | Talep kalıplarına paralel anahtar kelime fırsatları |
| **Kendi kanal geri bildirimi** | 🔜 Faz 3 | Telegram kanalında en çok tıklanan/sorulan konular → yeni sayfa |

### Eksen B — Dağıtım kanalları (paylaşım adaptörleri)

Her kanal için: mesaj formatı + kurallar + ölçüm etiketi (UTM).

| Kanal | Format | Kurallar | Kim paylaşır |
|---|---|---|---|
| **Reddit** | Sorunun altına kısa özet + link | 10:1 kuralı, günde 1-2 link, gerçek cevap şart | Kullanıcı (ben yorum metnini hazırlarım) |
| **Telegram (kendi kanalın)** | 1-3 cümle + kartlı link | Kendi kanalın = tam özgürlük; spam yok | Kullanıcı / ileride bot ile otomatik |
| **Telegram grupları** | Soruya cevap olarak link | Grup kurallarına uy; kendi kanalına yönlendirme fırsatı | Kullanıcı |
| **X / Instagram / TikTok** | Kısa içerik + bio/ilk yorum linki | Platform kuralları; açıklama zorunlu | Kullanıcı (içerik benden) |

**Kalıcı varlık stratejisi:** her kanalda **kendi yüzeyini** kur (Telegram kanalı, X hesabı) — orada biriken kitle, başka platformda ban yesen de durur ve siteye trafik pompalamaya devam eder.

## 5. Ölçeklenebilirlik mimarisi (teknik)

```
content/
  manifest.json      ← sayfa meta verileri (slug, başlık, özet, kategori, tarih, anahtar kelimeler)
  <slug>.md          ← içerik (Markdown, tek kaynak)
config.json          ← site adı, URL, reklam script'i
build.mjs            ← Markdown→HTML + şablon + sitemap + hub (bağımlılıksız Node)
site/                ← ÇIKTI: statik site (doğrudan deploy)
```

- **1000 sayfa = aynı komut**: `node build.mjs` saniyeler içinde tüm siteyi yeniden üretir.
- **Deploy**: GitHub Pages / Cloudflare Pages (ücretsiz, global CDN).
- **SEO otomasyonu**: sitemap.xml, robots.txt, canonical, OpenGraph, JSON-LD (ayrıca Telegram/X link kartları için OG).

## 6. İçerik stratejisi (trafiği çeken ne?)

1. **Talep radarı**: kanal adaptörleriyle "aranan ama cevabı olmayan" soruları topla.
2. **Cevap sayfası**: tablo / rehber / karşılaştırma / hesaplayıcı — **tek başına değerli içerik şartı** (Google ve reklam ağı onayı için).
3. **Yinelenen kalıplar** (ölçeklenir): karşılaştırma tablosu · kurulum rehberi · etkileşimli araç · "Best N in 2026" listesi.
4. **Kanal bazlı mesajlaştırma**: Reddit yorumu = yardımcı ton; Telegram = 1-2 cümle + kart; X = tek satır + link.

## 7. Yol haritası (çok kanallı)

| Faz | Hedef | Çıktı |
|---|---|---|
| **1 — Temel (tamamlandı)** | PLAN + build + şablon + 1 örnek sayfa | 7.2 KB sayfa, sitemap, OG hazır |
| **2 — İlk parti** | Radarın ilk 5 fırsatından tam içerik | 5 yayınlanabilir sayfa + Reddit yorum metinleri |
| **3 — İlk kanal genişlemesi** | Yayın + Telegram kanalı kur + `t.me/s/` radar adaptörü | Site canlı; Telegram hem dağıtım hem talep kaynağı |
| **4 — Ölçek** | 30-50 sayfa, kategori hub'ları, forum/trend adaptörleri, haftalık radar turu | Çok kanallı bileşik trafik |

## 8. Ölçüm (kanal bazlı)

- **UTM ile kaynak kırılımı**: her hafta `utm_source` bazında ziyaret → hangi kanal ne getiriyor.
- **Sayfa bazında**: ziyaret, gösterim, RPM — hangi içerik kalıbı (tablo/rehber/araç) kazanıyor.
- **Kanal sağlığı**: Reddit hesap karması, Telegram abone büyümesi, yeni kanal fırsatları.
- Aylık karar: en verimli kanala içerik/mesaj üretimini kaydır.
