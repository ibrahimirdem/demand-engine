## Neden bu hesaplayıcı?

DeepSeek 16 Ağustos 2026'da **peak/off-peak** fiyatlandırmaya geçti. Faturanı belirleyen şey ham fiyat değil: **cache hit oranı × çalıştığın saatler**. Bu araç, kendi token rakamlarını girip gerçek maliyetini 10 saniyede görür.

## Hesaplayıcı

```html
<div class="tool">
  <label for="model">Model</label>
  <select id="model">
    <option value="flash" selected>deepseek-v4-flash</option>
    <option value="pro">deepseek-v4-pro</option>
  </select>
  <label for="cacheHit">Cache-hit giriş (milyon token)</label>
  <input id="cacheHit" type="number" value="290" min="0" step="1">
  <label for="cacheMiss">Cache-miss giriş (milyon token)</label>
  <input id="cacheMiss" type="number" value="0.4" min="0" step="0.1">
  <label for="outTok">Çıkış (milyon token)</label>
  <input id="outTok" type="number" value="0.5" min="0" step="0.1">
  <label for="window">Saat dilimi</label>
  <select id="window">
    <option value="off" selected>Off-peak (iş saatlerinin çoğu)</option>
    <option value="peak">Peak (01:00–04:00 & 06:00–10:00 UTC)</option>
  </select>
  <div class="result" id="result">—</div>
</div>
<script>
(function(){
  var RATES = {
    flash: { off: { hit: 0.007, miss: 0.22, out: 0.66 }, peak: { hit: 0.014, miss: 0.44, out: 1.32 } },
    pro:   { off: { hit: 0.022, miss: 0.66, out: 1.98 }, peak: { hit: 0.044, miss: 1.32, out: 3.96 } },
  }
  function calc(){
    var m = RATES[document.getElementById('model').value][document.getElementById('window').value]
    var hit = Number(document.getElementById('cacheHit').value) || 0
    var miss = Number(document.getElementById('cacheMiss').value) || 0
    var out = Number(document.getElementById('outTok').value) || 0
    var cost = hit * m.hit + miss * m.miss + out * m.out
    document.getElementById('result').textContent = '$' + cost.toFixed(2) + ' USD'
  }
  ['model','cacheHit','cacheMiss','outTok','window'].forEach(function(id){
    document.getElementById(id).addEventListener('input', calc)
  })
  calc()
})()
</script>
```

## Oranlar (1 milyon token başına USD)

| Model | Cache hit | Cache miss | Çıktı |
|---|---|---|---|
| Flash — off-peak | $0.007 | $0.22 | $0.66 |
| Flash — peak | $0.014 | $0.44 | $1.32 |
| Pro — off-peak | $0.022 | $0.66 | $1.98 |
| Pro — peak | $0.044 | $1.32 | $3.96 |

## Faturayı düşürmenin 3 yolu

1. **Cache hit oranını koru** — uzun oturumları tek bağlamda sürdür; hit oranı %99 üzerindeyse fiyat artışı neredeyse hissedilmez (topluluk ölçümü: 290M hit token ≈ $2.45 off-peak).
2. **Off-peak çalış** — Türkiye saatiyle iş saatlerinin çoğu off-peak penceresindedir (peak: 01:00–04:00 ve 06:00–10:00 UTC).
3. **İşin cinsine göre model seç** — zor problemlere Pro, rutin görevlere Flash. Fark faturanın yarısıdır.
