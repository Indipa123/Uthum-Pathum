import { createGroq } from '@ai-sdk/groq'
import { createOpenAI } from '@ai-sdk/openai'
import type { H3Event } from 'h3'

// Supported providers. Choose one with NUXT_AI_PROVIDER=groq | openai.
const providers = {
  groq: { create: createGroq, configKey: 'groqApiKey', envKey: 'GROQ_API_KEY' },
  openai: { create: createOpenAI, configKey: 'openaiApiKey', envKey: 'OPENAI_API_KEY' },
} as const
type ProviderName = keyof typeof providers

let cached: { id: string, provider: (model: string) => any } | undefined

function provider(event: H3Event) {
  const config = useRuntimeConfig(event)
  const name = (config.aiProvider in providers ? config.aiProvider : 'groq') as ProviderName
  const setup = providers[name]
  const apiKey = (config[setup.configKey] as string) || process.env[setup.envKey] || ''
  if (!apiKey) {
    throw createError({ statusCode: 503, statusMessage: 'The AI assistant is not configured yet.' })
  }
  const id = name + ':' + apiKey
  if (cached?.id !== id) cached = { id, provider: setup.create({ apiKey }) }
  return { create: cached.provider, name, config }
}

export function chatModel(event: H3Event) {
  const { create, name, config } = provider(event)
  const model = name === 'groq' ? config.aiGroqChatModel : config.aiChatModel
  return { model: create(model), name: `${name}/${model}` }
}

export function fastModel(event: H3Event) {
  const { create, name, config } = provider(event)
  const model = name === 'groq' ? config.aiGroqFastModel : config.aiFastModel
  return { model: create(model), name: `${name}/${model}` }
}
