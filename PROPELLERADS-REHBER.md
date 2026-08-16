# PropellerAds Kayıt Rehberi — Cevap Noktası (cevapnokta.com)

> Hedef: publisher hesabı aç → sitemizi ekle → doğrula → popunder+push zone'larını oluştur → **kodları bana ver**. Gerisi (build + push + yayın) bende.

## 1. Hesap aç (5 dk)

1. https://propellerads.com adresine git → **Sign Up** (sağ üst)
2. Kayıt formunda **Publisher** seçeneğini işaretle (advertiser DEĞİL — biz reklam gösteren tarafız)
3. E-posta + şifre + ad soyad; e-postana gelen doğrulama linkine tıkla
4. Dashboard açılınca (üstte "Websites" menüsü olacak) devam et

## 2. Sitemizi ekle (2 dk)

1. Sol menü → **Sites / Websites** → **Add Website**
2. URL: `https://cevapnokta.com` (başında https, sonunda / YOK)
3. Kategori: Technology / Internet & Telecom (veya en yakını)
4. Açıklama: "AI tools, local LLM guides, cost calculators for the AI community" (İngilizce yaz)
5. Kaydet → sistem seni **doğrulamaya** yönlendirir

## 3. Site doğrulama (ağ bunlardan birini ister)

| Yöntem | Ne yapmalı | Bana ne lazım |
|---|---|---|
| **Meta etiketi** (önerilen) | Ağ sana `<meta name="p:domain_verify" content="...">` gibi bir etiket verir | Etiketin TAM halini bana yapıştır — site `<head>`'ine otomatik girer |
| **Dosya yükleme** | Ağ `propellerads_XXXX.txt` gibi bir dosya + içerik verir | Dosya ADI + İÇERİĞİNİ yapıştır — site köküne otomatik eklerim |

> Altyapı hazır: `config.json`'daki doğrulama alanlarına koyup `build + push` yapıyorum; ~1 dk içinde `https://cevapnokta.com/...` üzerinden doğrulanır.

## 4. Zone oluştur (reklam tipleri)

Doğrulama onaylanınca (genelde 1-24 saat):

1. **Sites** → sitemizin yanındaki **Zones**'a gir → **Add Zone**
2. İlk zone: **OnClick (Popunder)** — ana gelir kaynağı
   - Zone adı: `cevapnokta-popunder`
   - Ayarlarda varsa sıklık/limit: **ziyaretçi başına 1/gün** bırak
   - Kaydet → ağ sana bir `<script>...</script>` kodu verir → **kodu kopyala, bana yapıştır**
3. İkinci zone: **In-Page Push** (isteğe bağlı ama öneririm — abone tabanı = tekrarlayan gelir)
   - Zone adı: `cevapnokta-push` → aynı şekilde kodu bana ilet
4. (Opsiyonel) **Interstitial** — ileride test ederiz, şimdilik popunder+push yeterli

> **Multitag** diye tek kod varsa onu da kullanabiliriz — bana ne verirse koyarım.

## 5. Ödeme ayarları

1. Sol menü → **Payments**
2. Yöntem: **PayPal** (veya banka/kripto tercihine göre)
3. Minimum ödeme: **$5** olarak kalabilir (ilk ödemeyi küçükken almak önemli — ağı test ediyoruz)
4. Vergi formu istenirse: bireysel olarak kendi bilgilerinle doldur

## 6. Bana ilet (bu kısım kritik)

Aşağıdakileri bu sohbete yapıştır, ben hallederim:
1. Doğrulama meta etiketi **veya** dosya adı+içeriği
2. Popunder zone kodunun tamamı
3. Push zone kodunun tamamı (yaptıysan)

Benim yapacaklarım: `config.json > adScript` alanına yerleştir → `node build.mjs` → git push → **~1 dakika sonra reklamlar tüm sayfalarda canlı**. Sonra 24-48 saat içinde gerçek gösterimlerin ilk rakamlarını panelden ve bizim admin panelden izleriz.

## Beklentiler (dürüst)

- Onay + ilk gösterimler 24-48 saat sürebilir
- İlk hafta (trafik henüz az): günlük $0.1-1 seviyeleri normal
- Trafik büyüdükçe (Reddit + SEO) RPM artar; Tier-1 ziyaretçi önemli
- PropellerAds min. ödeme $5 — ilk ödemeyi görmek, ağ testinin en değerli kanıtı

## Sorun olursa

- Doğrulama 24 saati geçerse: Support'tan site incelemesi iste (ticket aç)
- Kod çalışmıyor gibi görünürse: bana söyle — admin paneldeki hit sayılarıyla birlikte kontrol ederim (reklam script'inin gerçekten yüklendiğini doğrulayabilirim)
