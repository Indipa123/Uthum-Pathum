# Uthum Pathum AI Gift Assistant (Phase 1)

A self-contained [Nuxt layer](https://nuxt.com/docs/guide/going-further/layers) that adds the AI assistant to the storefront. It follows the *AI Gift Assistant Development Guide* and the *AI Gifting Assistant Proposal*.

Phase 1 adds two features. Neither changes checkout or inventory.

| Feature | Where | Endpoint |
|---|---|---|
| **AI card-message writer.** Occasion, relationship, tone and language go in. Three copy-ready options within the print limits come out (inside message ≤ 380, cover caption ≤ 75). | Card Studio, under "Inside message" | `POST /api/ai/card-message` |
| **FAQ gift concierge.** A floating chat that answers only from confirmed store policies. It offers WhatsApp, phone or email handoff when the shopper is frustrated or the question is out of scope. | Every page, bottom-left | `POST /api/ai/chat` (streaming) |

## Setup

1. Install dependencies. The AI SDK packages are already in the root `package.json`.

   ```sh
   npm ci
   ```

2. Add the server-side settings to `.env`. Never use a `NUXT_PUBLIC_` prefix for the key.

   ```dotenv
   # Provider: groq (default) or openai
   NUXT_AI_PROVIDER=groq
   NUXT_GROQ_API_KEY=gsk_...
   # Optional Groq model overrides (defaults shown)
   NUXT_AI_GROQ_CHAT_MODEL=openai/gpt-oss-120b
   NUXT_AI_GROQ_FAST_MODEL=openai/gpt-oss-20b

   # Or, with NUXT_AI_PROVIDER=openai:
   NUXT_OPENAI_API_KEY=sk-...
   NUXT_AI_CHAT_MODEL=gpt-4.1-mini
   NUXT_AI_FAST_MODEL=gpt-4.1-nano
   # Human handoff buttons. A button is hidden when its value is empty.
   NUXT_PUBLIC_AI_SUPPORT_WHATSAPP=94XXXXXXXXX
   NUXT_PUBLIC_AI_SUPPORT_PHONE=+94 XX XXX XXXX
   NUXT_PUBLIC_AI_SUPPORT_EMAIL=info@uthumpathum.com
   ```

3. Run `npm run dev` and open the store. Click **Ask us**, or open Card Studio and expand **Write it with AI**.

### Deployment

The assistant needs a running server. `npm run generate` (static hosting) drops the `/api/ai/*` routes. Use `npm run build` and deploy `.output/` to a Node host or Vercel. Product pages are still prerendered as static HTML.

## How it is built

```
ai-assistant/
├── nuxt.config.ts            runtimeConfig: API key, models, support contacts
├── shared/card-options.ts    occasions, tones, languages, limits (UI + server)
├── server/
│   ├── api/ai/chat.post.ts          streaming concierge (streamText + tools)
│   ├── api/ai/card-message.post.ts  card writer (generateText + Zod structured output)
│   └── ai/
│       ├── policies.ts   store-policy knowledge base  ← business must review
│       ├── tools.ts      getStorePolicy, requestHumanHandoff (Zod schemas)
│       ├── prompts.ts    system prompt and card-writer prompt
│       ├── models.ts     Groq / OpenAI provider switch (key stays on the server)
│       └── guard.ts      per-IP rate limiting and usage logging
├── components/
│   ├── AiConcierge.vue          chat widget (useChat, tool-result UI)
│   └── AiCardMessageWriter.vue  Card Studio helper
└── evals/                       30-question FAQ test set and runner
```

The storefront touches the layer in only three places: `extends: ['./ai-assistant']` in `nuxt.config.ts`, `<AiConcierge />` in `app.vue`, and `<AiCardMessageWriter>` in `components/CardStudio.vue`.

### Guardrails

- **Grounding.** The concierge must call `getStorePolicy` before stating any fee, rule or location. The tool returns only entries marked `confirmed: true`. Unconfirmed topics come back as `not_published`, and the assistant hands off to staff instead of guessing.
- **No product prices yet.** Catalogue search and stock checks are Phase 2. Until then the concierge points shoppers to `/cards`, `/gifts` and `/studio`.
- **Print limits enforced on the server.** Card options that exceed the character limit are dropped.
- **Input limits and rate limits.** Chat allows 20 requests per minute per IP, with messages of at most 1,000 characters. The card writer allows 10 requests per minute per IP. Only the last 12 messages are sent to the model. The rate limiter is in memory, so use Redis or Upstash when running several server instances.
- **Observability.** Each request logs one `[ai-assistant]` JSON line with model, tokens, time to first token, total time and tool timings.
- **Fallbacks.** Model timeouts (10 s to first chunk, 30 s total) show a friendly error with **Try again**. **Talk to a person** is always available.

## Before going live: business checklist

`server/ai/policies.ts` holds placeholder entries marked `confirmed: false`. Fill these in and set them to `true`:

- [ ] Same-day Colombo delivery rules and daily cut-off time
- [ ] Fresh flower delivery area (Colombo / Greater Colombo only?)
- [ ] Showroom addresses and opening hours (Colombo 5, Liberty Plaza, Kirulapana)
- [ ] Payment methods and COD limits
- [ ] Refund and cancellation policy
- [ ] Wax-seal envelopes and gift wrapping
- [ ] Islandwide (Koombiyo) delivery, once live

Also set the WhatsApp and phone numbers for handoff. Keep the delivery fees in `policies.ts` in step with `pages/checkout.vue` until both read from the database in Phase 2.

## Phase 1 exit criteria

Run the golden FAQ set against a running server:

```sh
npm run dev          # terminal 1
npm run ai:eval      # terminal 2 (or: node ai-assistant/evals/run-faq-eval.mjs https://staging-url)
```

It checks every reply:

- every `Rs.` amount must appear in that turn's tool output
- policy questions must call `getStorePolicy`
- unpublished or out-of-scope questions must offer a handoff
- product questions must not quote prices

It also reports time-to-first-token p50 and p90 against the 2-second target. Re-run it after every prompt or model change.

## Next: Phase 2

Add `searchCatalogue`, `checkStockAndZone`, `estimateCourierFee` and `createCorporateLead` to `server/ai/tools.ts`, backed by Supabase tables for products, stock and delivery zones. Then render product and bundle cards with **Add to bag** from the tool results in `AiConcierge.vue`.
