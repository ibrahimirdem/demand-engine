## Kısa cevap

DSH eklenti ekosistemi haftalar içinde patladı. Bu rehber, toplulukta **gerçekten kullanılan ve konuşulan** eklentileri kategori kategori toplar — hepsi açık kaynak, hepsi GitHub'da.

## Kategoriler ve öne çıkanlar

### Verimlilik / Geliştirici akışı

| Eklenti | Ne yapar | Kaynak |
|---|---|---|
| dsh-github-connector | PR oluştur/incele/birleştir — sohbetten çıkmadan | github.com/kaziii/dsh-github-connector |
| dsh-find-plugin | Ajanın içinden eklenti keşfi | github.com/awesome-dsh-plugin/dsh-find-plugin |
| dsh-bridges | Claude Code/Codex/OpenCode projelerini dsh'ye köprüleme | github.com/yhlooo/dsh-bridges |

### Maliyet / Fatura

| Eklenti | Ne yapar | Kaynak |
|---|---|---|
| dsh-token-anxiety | Görev başına maliyet + peak/off-peak göstergesi | npm: dsh-token-anxiety |
| dsh-plugin-cost-tracker | Token/ücret gerçek zamanlı takip | topluluk |

### Bildirim / Uzaktan erişim

- **dsh-bell-notify** — görev bitince sesli bildirim (github.com/Laplace-bit/dsh-bell-notify)
- **Telegram kontrol eklentisi** — harness'ı Telegram'dan yönetme (r/DeepSeek'te duyuruldu)

### Öğrenme / Bellek

- **Engram** — FSRS planlamalı öğrenme döngüsü, 8 harness destekli (github.com/nagisanzenin/engram)
- **dsh-memory** — MEMORY.md/USER.md tabanlı bellek
- Karşılaştırma için: [AI bellek sistemleri rehberimiz](/ai-memory-systems-compared/)

### Model davranışı

- **dsh-anchored-standard** — "minimal preset ile başlat, sonra tam araçları aç" deseni; V4 Pro'nun güçlü modunu tetiklediği toplulukta raporlanıyor. Kurulum ve risk notları için bağlı gönderileri okuyun.

## Nereden keşfedilir?

1. **GitHub konusu**: github.com/topics/dsh-plugin (ham liste; alakasız etiketli projeler de var)
2. **Küratörlü dizin**: dshplugin.online (kategorili, aramalı)
3. **Harness içinden**: dsh-find-plugin eklentisi ile ajana "şu yetenek için eklenti bul" diyebilirsin

## Kurulum öncesi 3 güvenlik kuralı

1. **Kaynak kodu oku** — eklenti, harness'ınla aynı süreçte çalışır; `dsh plugin add` öncesi repoya bak
2. **Commit sabitle**: `dsh plugin --profile <ad> add github:sahip/repo#<sha>` — başıboş main değil
3. **Ayrıcalıkları sorgula**: dosya sistemine/ağa tam erişim isteyen eklentide ne yaptığına bak

> Bu sayfa, topluluğun canlı tartışmalarından derlenir; eklenti kalitesi ve güvenliği için her bağlantıyı kendiniz doğrulayın.
