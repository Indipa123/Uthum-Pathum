import { tool } from 'ai'
import { z } from 'zod'
import type { H3Event } from 'h3'
import { lookupPolicies, policyTopics, topicGuide } from './policies'

export interface ToolTiming { tool: string, ms: number, ok: boolean }

function timed<I, O>(name: string, timings: ToolTiming[], run: (input: I) => O | Promise<O>) {
  return async (input: I) => {
    const start = performance.now()
    try {
      const output = await run(input)
      timings.push({ tool: name, ms: Math.round(performance.now() - start), ok: true })
      return output
    } catch (error) {
      timings.push({ tool: name, ms: Math.round(performance.now() - start), ok: false })
      throw error
    }
  }
}

export const handoffReasons = ['frustrated', 'asked_for_human', 'order_problem', 'corporate_enquiry', 'policy_not_published', 'out_of_scope'] as const

// Phase 1 tools. Phase 2 adds searchCatalogue, checkStockAndZone, estimateCourierFee and createCorporateLead here.
export function conciergeTools(event: H3Event, timings: ToolTiming[]) {
  const support = useRuntimeConfig(event).public

  return {
    getStorePolicy: tool({
      description: `Look up confirmed Uthum Pathum store policies. Call this before stating any store fact, fee, rule, time or location. Topics:
${topicGuide}`,
      inputSchema: z.object({
        topics: z.array(z.enum(policyTopics)).describe('One to four policy topics relevant to the shopper\'s question.'),
      }),
      execute: timed('getStorePolicy', timings, ({ topics }: { topics: typeof policyTopics[number][] }) => ({
        policies: lookupPolicies([...new Set(topics)].slice(0, 4)),
      })),
    }),

    requestHumanHandoff: tool({
      description: 'Show the shopper buttons to contact Uthum Pathum staff (WhatsApp, phone, email).',
      inputSchema: z.object({
        reason: z.enum(handoffReasons),
        summary: z.string().describe('One short sentence summarising what the shopper needs, for staff.'),
      }),
      execute: timed('requestHumanHandoff', timings, ({ reason, summary }: { reason: typeof handoffReasons[number], summary: string }) => ({
        reason,
        summary: summary.slice(0, 300),
        channels: {
          whatsapp: support.aiSupportWhatsapp || null,
          phone: support.aiSupportPhone || null,
          email: support.aiSupportEmail || null,
        },
      })),
    }),
  }
}
