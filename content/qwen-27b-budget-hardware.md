## The short answer

You do **not** need a $2,000 GPU to run Qwen 3.8 27B at 50+ tokens/s. Three budget routes work today:

- **Used 24GB GPU** (RTX 3090) — the sweet spot: full model in VRAM, 40-80 tok/s
- **16GB GPU** (RTX 5070 Ti / used 4060 Ti 16GB) — Q4 quant with partial offload, 25-50 tok/s
- **Apple Silicon / big-RAM mini PC** — unified memory, slower but silent and cheap to run

## Real numbers collected from the community (August 2026)

| Setup | Quant | Generation speed | Notes |
|---|---|---|---|
| RTX 3090 24GB | Q4_K_M | ~40-80 tok/s | Fits fully in VRAM; used price is the value king |
| RTX 5070 Ti 16GB | Q4_K_XL | ~25-50 tok/s | 16GB is tight; use Q4_K_XL + offload KV cache |
| GMKTec EVO-X2 (Ryzen AI Max+ 395, 128GB) | Q4_K_XL | 9-16 tok/s gen, 70-135 tok/s prefill | No GPU needed; ~600 tok/s prefill start |
| Mac Mini M4 Pro 64GB | Q4_K_M | ~15-25 tok/s | Best watts-per-token; runs quiet |

> These are community-reported figures, not vendor benchmarks. Your numbers will vary with context length and prompt.

## Route 1 — Used 24GB GPU (best value)

- Get a used **RTX 3090** (~$500-600 in 2026). 24GB fits Qwen 27B Q4_K_M entirely in VRAM.
- Any 8-core CPU + 32GB system RAM is enough; GPU does the work.
- llama.cpp flags that matter:

```
--model qwen3.8-27b-Q4_K_M.gguf -ngl 999
--cache-type-k q8_0 --cache-type-v q8_0
```

## Route 2 — 16GB GPU (tight but works)

- **RTX 5070 Ti 16GB** owners: use **Q4_K_XL** and offload everything (`-ngl 999`) — the model is ~15GB and fits.
- Keep context ≤ 16K or offload KV cache to RAM if you need long context.
- Expect 25-50 tok/s depending on overclock and power limits.

## Route 3 — No GPU: unified-memory machines

- **Ryzen AI Max+ 395 mini PCs** (128GB): 9-16 tok/s generation, 70-135 tok/s prompt processing. Community reports 45-73% MTP draft acceptance, which keeps generation usable.
- **Mac Mini M4 Pro 64GB**: 15-25 tok/s, nearly silent, ~25W average.

## Bottom line

| Budget | Pick | Expected tok/s |
|---|---|---|
| ~$500-600 | Used RTX 3090 | 40-80 |
| Have a 5070 Ti already | Q4_K_XL + full offload | 25-50 |
| ~$800-1000, want silence | Mac Mini M4 Pro 64GB | 15-25 |
| ~$900, no GPU desk PC | Ryzen AI Max+ 395 128GB | 9-16 |

If you only run short prompts and don't mind slower generation, the unified-memory route is the cheapest total cost of ownership — no GPU, no power draw, no resale gamble.
