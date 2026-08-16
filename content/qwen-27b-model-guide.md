## Neden "oyun değiştirici" deniyor?

Qwen 3.8 27B, 2026'nın en çok konuşulan açık modeli: **27 milyar parametre** ile tüketici donanımına sığıyor, ama 70B sınıfı modellerle yarışan kalite veriyor. r/LocalLLaMA'daki duyuru başlığı 600+ oyla haftanın en güçlü gönderisi oldu — ve tartışmaların ortak teması şu: *"VRAM'i olan herkes için fable-tier'e en yakın açık model."*

## Quant seçimi (en önemli karar)

| Quant | Boyut | 16GB VRAM'e sığar mı? | Kalite notu |
|---|---|---|---|
| Q4_K_XL | ~14.5GB | ✅ Evet (5070 Ti / 4060 Ti 16GB) | Günlük kullanım için yeterli |
| Q4_K_M | ~15.5GB | ⚠️ Sınırda | En iyi boyut/kalite dengesi |
| Q5_K_M | ~18GB | ❌ 24GB gerekir | Gözle görülür kalite artışı |
| Q8_0 | ~29GB | ❌ 32GB+ gerekir | Referans düzeyine en yakın |

## Topluluktan doğrulanmış hız verileri

- **RTX 3090 (24GB) + Q4_K_M**: 40-80 tok/s üretim — tam VRAM.
- **Ryzen AI Max+ 395 (128GB, GPU'suz)**: 9-16 tok/s üretim, 70-135 tok/s prefill; MTP draft kabulü %45-73.
- **RTX 5070 Ti (16GB) + Q4_K_XL**: 25-50 tok/s.
- Donanım detayları için: [bütçe donanım rehberimiz](/qwen-27b-budget-hardware/).

## Ajan kullanımı için kritik ayar

Modelin reasoning formatı DeepSeek tarzıdır. Agent harness'larında (dsh, Claude Code, OpenCode) şu flag'i mutlaka kullanın:

```
--reasoning-format deepseek --jinja
```

Yanlış şablonla model düşünme bloklarını yanlış üretir ve ajan çıktıyı bozulmuş okur — en sık görülen "model bozuk" şikayetinin sebebi budur.

## Örnek üretim komutu (llama.cpp server)

```
--model qwen3.8-27b-Q4_K_XL.gguf
--alias qwen27b
--reasoning-format deepseek
-n -1 --ctx-size 32768
-ngl 999 --flash-attn
--cache-type-k q8_0 --cache-type-v q8_0
--spec-type draft-mtp
--temp 1.0 --top-p 0.95
```

## Kimler için, kimler için değil?

- ✅ **İçin**: 16-24GB VRAM'i olanlar; ajan işlerinde kaliteli açık model isteyenler; maliyet hassas kullanıcılar.
- ❌ **Değil**: 8GB VRAM altı (acı verir); %100 kapalı ekosistemde kalmak isteyenler; çok büyük kod tabanı bağlamı (>32K) gereken işler.
