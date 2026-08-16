## Kısa cevap

2TB parametreli açık modeller **ev kullanıcısı donanımı için değildir** — ama quantizasyon sayesinde düşünüldüğü kadar uzak da değillerdir. Bu rehber, gerçekte kimin çalıştırabileceğini ve "büyük model meraklısı" için mantıklı yolları anlatır.

## Sayıların gerçeği

| Quant | Yaklaşık boyut | Gereken birleşik bellek |
|---|---|---|
| FP16/BF16 (ham) | ~4 TB | 4-8 TB VRAM (8×H100/B200 sınıfı) |
| Q8 | ~2 TB | 2-4 TB |
| Q4 | ~1 TB | 1-2 TB |
| IQ3/IQ2 | ~600-700 GB | 700 GB+ (hâlâ sunucu sınıfı) |

Yani "2TB model" ifadesi **ham ağırlık boyutunu** anlatır; pratikte herkes quantize eder.

## Kimler gerçekten çalıştırıyor?

- **Sunucu kümeleri**: 8×H100/H200 veya AMD MI300X düğümleri; GGUF split ile çoklu GPU
- **CPU + büyük RAM**: 1TB+ RAM'li çift soket sunucular (EPYC) — yavaş ama çalışır (tok/s tek haneli)
- **Bulut kiralama**: saatlik A100/H100 kümeleri — 2TB model için bile deneme maliyeti kabul edilebilir olabiliyor

## Ev kullanıcısı için dürüst alternatifler

- **27B-70B quantize modeller** gerçek işlerin çoğunu çözer ([Qwen 27B rehberimize bakın](/qwen-27b-model-guide/)) — 2TB'ın günlük kullanımda verdiği şeyin %90'ı
- **MoE mimarileri** (aktif parametre küçük): toplam parametre büyük görünür ama çıkarım maliyeti çok daha düşüktür — "büyük model" hissini makul donanımla verir
- **API üzerinden dene**: büyük açık modeli önce barındırılan uçtan kullan, gerçekten işine yaradığını görürsen donanıma yatır

## Deneysen bile önce şunları bil

1. **Bağlam hızı**: 2TB modelde prompt işleme, üretimden çok daha pahalıdır — uzun bağlam pratik değildir
2. **Quant kalite kaybı**: IQ2/IQ3 seviyelerinde küçük modellerin Q8'inden kötü olabilir — "büyük ama çok ezilmiş" model her zaman "orta ama sağlam" modeli yenmez
3. **Toplam maliyet**: kümeyi satın almak yerine kiralama + API, merak aşamasında her zaman daha ucuzdur
