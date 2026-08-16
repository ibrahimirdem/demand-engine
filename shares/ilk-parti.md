# İlk Parti Paylaşım Kiti — 2026-08-16

> Hazır yorum metinleri: kopyala-yapıştır. Paylaşımı SEN yaparsın (Reddit erişimimiz salt okunur).
> **Takvim kuralı:** günde en fazla 1-2 gönderi; aynı subreddit'e aynı gün 2 link KOYMA.
> **10:1 kuralı:** her linkli yorumdan önce/link etrafında organik katılım (oy, yardım, yorum) biriktir.

## Link seçimi

- **Birincil (kalıcı):** GitHub Pages URL'leri — makine kapansa da ölmez. `utm_source=reddit` ile ölçümlü.
- **Kendi host (alternatif):** `https://dfe50a0931d72f.lhr.life/<slug>/` — dikkat: ssh tüneli koparsa URL ölür; kalıcı paylaşımlar için kullanma.

## 1️⃣ Qwen 27B model rehberi → r/LocalLLaMA

**Hedef başlık:** ["Qwen 3.8 - 27B is a game changer"](https://www.reddit.com/r/LocalLLaMA/comments/1vonuu0/qwen_38_27b_is_a_game_changer/) (646 ⬆, 280 yorum)
**Link:** https://ibrahimirdem.github.io/demand-engine/qwen-27b-model-guide/?utm_source=reddit

**Yorum metni:**
> Nice thread. For anyone choosing a quant: Q4_K_XL (~14.5GB) fits 16GB cards, Q4_K_M is the best size/quality balance for 24GB, Q5_K_M if you can afford it. One thing that keeps biting people with agents: pass `--reasoning-format deepseek --jinja` in llama.cpp or the model emits broken thinking blocks and the agent misreads output. I collected the verified speeds (3090: 40-80 t/s, 5070 Ti: 25-50, Ryzen AI Max+ 395: 9-16 gen) plus a production command here: https://ibrahimirdem.github.io/demand-engine/qwen-27b-model-guide/?utm_source=reddit

## 2️⃣ Bütçe donanım rehberi → r/LocalLLaMA

**Hedef başlık:** ["Lowest budget for Qwen 27B @ 50 tok/s, I have a RTX 5070 Ti"](https://www.reddit.com/r/LocalLLaMA/comments/1vprm64/if_you_are_at_the_lowest_budget_which_you_can/) (103 yorum)
**Link:** https://ibrahimirdem.github.io/demand-engine/qwen-27b-budget-hardware/?utm_source=reddit

**Yorum metni:**
> With a 5070 Ti (16GB): use Q4_K_XL + `-ngl 999`, keep context ≤16K or offload KV to RAM — expect ~25-50 t/s. If you're open to buying, a used 3090 (24GB) fits Q4_K_M fully in VRAM and does 40-80 t/s for ~$500-600. If you want no GPU at all, the Ryzen AI Max+ 395 128GB minis do 9-16 t/s gen / 70-135 t/s prefill. Real numbers and exact flags here: https://ibrahimirdem.github.io/demand-engine/qwen-27b-budget-hardware/?utm_source=reddit

## 3️⃣ Apple Silicon rehberi → r/LocalLLaMA

**Hedef başlık:** ["SOTA Apple Silicon Inference (August 15, 2026)"](https://www.reddit.com/r/LocalLLaMA/comments/1vphr8u/sota_apple_silicon_inference_august_15_2026/) (128 ⬆, 78 yorum)
**Link:** https://ibrahimirdem.github.io/demand-engine/apple-silicon-llm-guide/?utm_source=reddit

**Yorum metni:**
> The single biggest lever on Apple Silicon is KV cache quantization — `--cache-type-k q8_0 --cache-type-v q8_0` roughly halves memory with near-zero speed loss, and `--spec-type draft-mtp` measurably lifts generation. Quick community-verified reference (Mini M4 Pro 64GB: ~15-25 t/s on 27B Q4; Studio M4 Max 128GB: ~8-14 t/s on 70B): https://ibrahimirdem.github.io/demand-engine/apple-silicon-llm-guide/?utm_source=reddit

## 4️⃣ Abonelik matematiği → r/ClaudeAI + r/DeepSeek

**Hedef başlık (ClaudeAI):** ["The Absurd Math of $20 AI Coding Subs: Codex vs. Claude Code"](https://www.reddit.com/r/ClaudeAI/comments/1vptwlz/the_absurd_math_of_20_ai_coding_subs_codex_vs/) (83 yorum)
**Hedef başlık (DeepSeek):** ["looking for a flat-rate coding plan"](https://www.reddit.com/r/DeepSeek/comments/1vnqn0n/heavy_deepseek_v4_user_facing_a_price_hike/) (23 yorum)
**Link:** https://ibrahimirdem.github.io/demand-engine/ai-coding-subs-compared/?utm_source=reddit

**Yorum metni (ClaudeAI sürümü):**
> The crossover point is bigger than most people think. A community-reported heavy month (955M cached + 14.7M uncached + 4.1M output tokens) costs ~$38-49 on metered DeepSeek Flash, ~$32/$64/$159 as Haiku/Sonnet/Opus equivalents — so subs win on predictability and limits, not unit cost. Full table incl. Kimi/MiniMax/GLM/SuperGrok and the traps (hidden session quotas, cache-hit rate, peak/off-peak) here: https://ibrahimirdem.github.io/demand-engine/ai-coding-subs-compared/?utm_source=reddit

## 5️⃣ Maliyet hesaplayıcı → r/DeepSeek

**Hedef başlık:** ["Stop panicking about the DeepSeek price hike, here is the actual math"](https://www.reddit.com/r/DeepSeek/comments/1vp1rvr/stop_panicking_about_the_deepseek_price_hike_here/) (104 ⬆, 68 yorum)
**Link:** https://ibrahimirdem.github.io/demand-engine/deepseek-price-calculator/?utm_source=reddit

**Yorum metni:**
> Nice write-up — matches my numbers. Made a tiny calculator for this exact question: enter your cached/uncached/output tokens, pick model + peak/off-peak, get the bill with the new rates (flash & pro). Takes 10 seconds: https://ibrahimirdem.github.io/demand-engine/deepseek-price-calculator/?utm_source=reddit

---

## Önerilen takvim (ilk hafta)

| Gün | Paylaşım |
|---|---|
| 1 | #1 (r/LocalLLaMA — game changer) |
| 2 | #5 (r/DeepSeek — hesaplayıcı) |
| 3 | #2 (r/LocalLLaMA — budget) |
| 4 | #4-ClaudeAI (r/ClaudeAI — abonelik) |
| 5 | #3 (r/LocalLLaMA — Apple Silicon) |
| 6 | #4-DeepSeek (r/DeepSeek — flat-rate) |

Paylaşım sonrası: kendi host analitiğini kontrol et → `GET /api/stats` (reddit kaynağından gelen hit'leri gör).
