# PopAds Kayıt Rehberi — Cevap Noktası (cevapnokta.com)

> PopAds = sadece **popunder** formatı. Panel çok daha sade: kayıt → site ekle → kodu al → bana ilet. Başka hiçbir şey yok.

## 1. Kayıt (2 dk)

1. https://www.popads.net adresine git → **Sign Up**
2. E-posta + şifre + doğrulama (captcha) → kaydol
3. E-postana gelen doğrulama linkine tıkla → panele giriş yap

## 2. Site ekle (2 dk)

1. Panelde **Websites** menüsü → **Add a Website**
2. Site URL: `https://cevapnokta.com`
3. Kategori: seçeneklerden en yakını (Technology / Internet)
4. Kaydet → site listende görünecek

## 3. Kodu al (1 dk)

1. Websites listesindeki sitemizin yanındaki **Get Code** (veya kırmızı kod ikonu) butonuna bas
2. Ekrana gelen `<script type="text/javascript" data-cfasync="false">...</script>` kodunun **tamamını kopyala**
3. **O kodu bu sohbete yapıştır** — gerisi bende

## 4. Ödeme ayarları (isteğe bağlı, sonra da olur)

- Panel → **Account / Payments** → PayPal (veya Paxum/Bitcoin) ekle
- Minimum ödeme zaten **$5**, istek üzerine ödeme ("on demand")

## Bana iletmen gereken tek şey

```
Popunder kodunun tamamı (script etiketiyle birlikte)
```

Ben: `config.json > adScript` alanına koyarım → `node build.mjs` → git push → **~1 dk sonra popunder tüm sayfalarda canlı**. Admin panelden ilk gösterimleri birlikte izleriz.

## Notlar

- PopAds'in site onayı genelde **çok hızlıdır** (dakikalar-saatler); sitemiz gerçek içerikli + HTTPS'li olduğu için sorun çıkmaz
- Popunder sıklığını 1 ziyaretçi/24 saat tutuyoruz (kodla değil, davranış olarak) — ziyaretçi deneyimi korunur
- İleride PropellerAds'e geçmek istersek: kod değiştirmek sadece `config.json`'da bir satır + yeniden build — mimari hazır
