import { generateText, Output } from 'ai'
import { z } from 'zod'
import { fastModel } from '../../ai/models'
import { enforceRateLimit, logAiUsage } from '../../ai/guard'
import { cardMessagePrompt } from '../../ai/prompts'
import { languageIds, occasions, targetIds, targets, tones } from '../../../shared/card-options'

const requestSchema = z.object({
  occasion: z.enum(occasions),
  relationship: z.string().trim().min(2).max(40),
  tone: z.enum(tones),
  language: z.enum(languageIds).default('en'),
  target: z.enum(targetIds).default('message'),
  recipientName: z.string().trim().max(40).optional(),
  details: z.string().trim().max(200).optional(),
})

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, 'card-message', 10)

  const parsed = requestSchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Please choose an occasion, relationship and tone.' })
  }
  const input = parsed.data
  const { maxChars } = targets[input.target]
  const { model, name } = fastModel(event)
  const started = performance.now()

  try {
    const { output, usage } = await generateText({
      model,
      system: 'You write short, heartfelt greeting card text for Uthum Pathum, a Sri Lankan greeting card house. You only write card text.',
      prompt: cardMessagePrompt(input),
      output: Output.object({
        schema: z.object({
          options: z.array(z.string()).describe('Exactly 3 options.'),
        }),
      }),
      temperature: 0.9,
      maxOutputTokens: 1500, // headroom for reasoning models such as Groq's gpt-oss
      providerOptions: { groq: { reasoningEffort: 'low' } }, // ignored by other providers
      timeout: 15_000,
    })

    // Enforce the print limits on the server; never trust the model to count characters.
    const options = output.options
      .map(text => text.trim().replace(/^["“]|["”]$/g, ''))
      .filter(text => text.length > 0 && text.length <= maxChars)
      .slice(0, 3)

    logAiUsage({
      route: 'card-message',
      model: name,
      target: input.target,
      language: input.language,
      returned: options.length,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      totalMs: Math.round(performance.now() - started),
    })

    if (!options.length) {
      throw createError({ statusCode: 502, statusMessage: 'No suggestions fitted the card. Please try again.' })
    }
    return { options, maxChars }
  } catch (error: any) {
    if (error?.statusCode) throw error
    logAiUsage({ route: 'card-message', model: name, error: error?.message || String(error) })
    throw createError({ statusCode: 502, statusMessage: 'The message writer is unavailable right now. Please try again.' })
  }
})
