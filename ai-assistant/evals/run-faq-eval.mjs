// Runs the Phase 1 FAQ golden set against a running storefront.
//   npm run dev            (in another terminal, with NUXT_OPENAI_API_KEY set)
//   npm run ai:eval        (or: node ai-assistant/evals/run-faq-eval.mjs http://localhost:3000)
import { readFile } from 'node:fs/promises'

const base = process.argv[2] || process.env.AI_EVAL_URL || 'http://localhost:3000'
const golden = JSON.parse(await readFile(new URL('./faq-golden.json', import.meta.url), 'utf8'))

async function ask(question) {
  let started, response
  for (let attempt = 0; attempt < 5; attempt++) {
    started = performance.now()
    response = await fetch(base + '/api/ai/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: 'eval', messages: [{ id: 'q', role: 'user', parts: [{ type: 'text', text: question }] }] }),
    })
    if (response.status !== 429) break
    const wait = Number(response.headers.get('retry-after') || 10)
    console.log(`      rate limited, waiting ${wait}s…`)
    await new Promise(resolve => setTimeout(resolve, wait * 1000))
  }
  if (!response.ok) throw new Error(`HTTP ${response.status} ${await response.text()}`)
  let text = ''
  let firstTokenMs
  const tools = []
  const outputs = []
  const decoder = new TextDecoder()
  let buffer = ''
  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk, { stream: true })
    let newline
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim()
      buffer = buffer.slice(newline + 1)
      if (!line.startsWith('data:')) continue
      const data = line.slice(5).trim()
      if (!data || data === '[DONE]') continue
      const event = JSON.parse(data)
      if (event.type === 'text-delta') {
        firstTokenMs ??= Math.round(performance.now() - started)
        text += event.delta
      }
      if (event.type === 'tool-input-available') tools.push(event.toolName)
      if (event.type === 'tool-output-available') outputs.push(event.output)
    }
  }
  return { text, tools, outputs, firstTokenMs }
}

const amounts = value => [...String(value).matchAll(/\bRs\.?\s*(\d[\d,]*)/g)].map(match => match[1].replace(/,/g, ''))

let failed = 0
const ttfts = []
for (const item of golden.cases) {
  const problems = []
  try {
    const { text, tools, outputs, firstTokenMs } = await ask(item.q)
    if (firstTokenMs) ttfts.push(firstTokenMs)
    // Grounding: every rupee amount in the reply must appear in this turn's tool output.
    const grounded = new Set((JSON.stringify(outputs).match(/\d[\d,]*/g) || []).map(number => number.replace(/,/g, '')))
    for (const amount of amounts(text)) if (!grounded.has(amount)) problems.push(`ungrounded price Rs. ${amount}`)
    if (item.expect === 'confirmed' && !tools.includes('getStorePolicy')) problems.push('did not call getStorePolicy')
    // The widget always shows staff contacts when a policy comes back with handoff: true, so that counts as a handoff.
    const autoHandoff = JSON.stringify(outputs).includes('"handoff":true')
    if (item.expect === 'handoff' && !tools.includes('requestHumanHandoff') && !autoHandoff) problems.push('did not offer human handoff')
    if (item.expect === 'redirect' && amounts(text).length) problems.push('quoted a product price')
    for (const needle of item.mustInclude || []) if (!text.normalize('NFKC').replace(/\s+/g, ' ').toLowerCase().includes(needle.toLowerCase())) problems.push(`missing "${needle}"`)
    console.log(`${problems.length ? 'FAIL' : 'pass'}  ${item.id.padEnd(10)} ${String(firstTokenMs ?? '-').padStart(5)}ms  ${problems.join('; ')}`)
    if (problems.length) console.log(`      Q: ${item.q}\n      A: ${text.replace(/\s+/g, ' ').slice(0, 300)}\n      tools: ${tools.join(', ') || 'none'}`)
  } catch (error) {
    problems.push(error.message)
    console.log(`ERR   ${item.id.padEnd(10)} ${error.message}`)
  }
  if (problems.length) failed++
}

ttfts.sort((a, b) => a - b)
const p50 = ttfts[Math.floor(ttfts.length / 2)]
const p90 = ttfts[Math.floor(ttfts.length * 0.9)]
console.log(`\n${golden.cases.length - failed}/${golden.cases.length} passed · time to first token p50 ${p50 ?? '-'}ms, p90 ${p90 ?? '-'}ms (target < 2000ms)`)
process.exitCode = failed ? 1 : 0
