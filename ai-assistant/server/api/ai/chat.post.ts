import { convertToModelMessages, stepCountIs, streamText, type UIMessage } from 'ai'
import { chatModel } from '../../ai/models'
import { enforceRateLimit, logAiUsage } from '../../ai/guard'
import { conciergeSystemPrompt } from '../../ai/prompts'
import { conciergeTools, type ToolTiming } from '../../ai/tools'

const MAX_HISTORY = 12 // session memory: the most recent messages sent to the model
const MAX_USER_CHARS = 1000

function userText(message: UIMessage) {
  return message.parts.map(part => part.type === 'text' ? part.text : '').join('')
}

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'chat', 20)

  const body = await readBody<{ messages?: unknown, id?: string }>(event)
  const messages = Array.isArray(body?.messages) ? body.messages as UIMessage[] : null
  if (!messages?.length || messages.length > 100) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid conversation.' })
  }
  const history = messages
    .filter(message => (message?.role === 'user' || message?.role === 'assistant') && Array.isArray(message.parts))
    .slice(-MAX_HISTORY)
  const last = history.at(-1)
  if (!last || last.role !== 'user' || !userText(last).trim()) {
    throw createError({ statusCode: 400, statusMessage: 'Please type a question.' })
  }
  if (history.some(message => message.role === 'user' && userText(message).length > MAX_USER_CHARS)) {
    throw createError({ statusCode: 413, statusMessage: `Please keep messages under ${MAX_USER_CHARS} characters.` })
  }

  const { model, name } = chatModel(event)
  const timings: ToolTiming[] = []
  const tools = conciergeTools(event, timings)
  const started = performance.now()
  let firstTokenMs: number | undefined

  const result = streamText({
    model,
    system: conciergeSystemPrompt,
    messages: await convertToModelMessages(history, { tools, ignoreIncompleteToolCalls: true }),
    tools,
    stopWhen: stepCountIs(4),
    temperature: 0.3,
    maxOutputTokens: 1000, // headroom for reasoning models such as Groq's gpt-oss
    providerOptions: { groq: { reasoningEffort: 'low' } }, // ignored by other providers
    timeout: { totalMs: 30_000, firstChunkMs: 10_000 },
    onChunk: ({ chunk }) => {
      if (firstTokenMs === undefined && chunk.type === 'text-delta') firstTokenMs = Math.round(performance.now() - started)
    },
    onFinish: ({ totalUsage, steps, finishReason }) => {
      logAiUsage({
        route: 'chat',
        session: typeof body?.id === 'string' ? body.id.slice(0, 64) : undefined,
        model: name,
        finishReason,
        steps: steps.length,
        inputTokens: totalUsage.inputTokens,
        outputTokens: totalUsage.outputTokens,
        firstTokenMs,
        totalMs: Math.round(performance.now() - started),
        tools: timings,
      })
    },
    onError: ({ error }) => {
      logAiUsage({ route: 'chat', model: name, error: error instanceof Error ? error.message : String(error), tools: timings })
    },
  })

  return result.toUIMessageStreamResponse({
    onError: () => 'Sorry, the assistant is having trouble right now. Please try again, or contact our team.',
  })
})
