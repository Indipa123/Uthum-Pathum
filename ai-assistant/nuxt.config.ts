// Uthum Pathum AI Gift Assistant — Nuxt layer.
// The storefront enables it with `extends: ['./ai-assistant']` in its nuxt.config.ts.
// Everything secret (API key, prompts, policies) stays in this layer's server/ directory.
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  runtimeConfig: {
    // Which AI provider to use: 'groq' or 'openai'. Set with NUXT_AI_PROVIDER.
    aiProvider: 'groq',

    // Groq (server-only). Set with NUXT_GROQ_API_KEY (or GROQ_API_KEY, read as a fallback).
    groqApiKey: '',
    // Chat model: needs reliable tool calling.
    aiGroqChatModel: 'openai/gpt-oss-120b',
    // Card-message writer: needs JSON structured output.
    aiGroqFastModel: 'openai/gpt-oss-20b',

    // OpenAI (server-only). Set with NUXT_OPENAI_API_KEY (or OPENAI_API_KEY, read as a fallback).
    openaiApiKey: '',
    aiChatModel: 'gpt-4.1-mini',
    aiFastModel: 'gpt-4.1-nano',
    public: {
      // Human handoff targets shown by the concierge. Leave empty to hide that button.
      aiSupportWhatsapp: '', // international format without "+", e.g. 94771234567
      aiSupportPhone: '', // e.g. +94 11 234 5678
      aiSupportEmail: 'info@uthumpathum.com',
    },
  },
})
