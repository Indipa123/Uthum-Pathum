<script setup>
import { useChat } from '@ai-sdk/vue'
import { DefaultChatTransport } from 'ai'
import { Mail, MessageCircle, Phone, RotateCcw, Send, ShieldCheck, Sparkles, UserRound, X } from 'lucide-vue-next'

const storageKey = 'uthum-pathum:ai-concierge'
const starters = [
  'How much is delivery?',
  'Can I pick up from the showroom?',
  'Printed or digital card — what\'s the difference?',
]

const support = useRuntimeConfig().public
const open = ref(false)
const input = ref('')
const manualHandoff = ref(false)
const log = ref(null)
const field = ref(null)

const { messages, sendMessage, status, error, regenerate, stop, clearError } = useChat({
  transport: new DefaultChatTransport({ api: '/api/ai/chat' }),
})
const busy = computed(() => status.value === 'submitted' || status.value === 'streaming')
const waitingForText = computed(() => {
  if (status.value === 'submitted') return true
  const last = messages.value.at(-1)
  return busy.value && last?.role === 'assistant' && !last.parts.some(part => part.type === 'text' && part.text)
})

// Session memory: keep the conversation for this browser tab only.
onMounted(() => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null')
    if (Array.isArray(saved) && saved.length) messages.value = saved
  } catch { /* storage unavailable */ }
})
watch([messages, status], () => {
  if (busy.value) return
  try { sessionStorage.setItem(storageKey, JSON.stringify(messages.value.slice(-30))) } catch { /* storage unavailable */ }
})
watch([() => messages.value.length, () => messages.value.at(-1)?.parts.length, open, manualHandoff], async () => {
  await nextTick()
  log.value?.scrollTo({ top: log.value.scrollHeight })
})

function toggle() {
  open.value = !open.value
  if (open.value) nextTick(() => field.value?.focus())
}

function send(text = input.value) {
  const question = text.trim().slice(0, 1000)
  if (!question || busy.value) return
  input.value = ''
  manualHandoff.value = false
  if (error.value) clearError()
  sendMessage({ text: question })
}

function reset() {
  stop()
  messages.value = []
  manualHandoff.value = false
  if (error.value) clearError()
  try { sessionStorage.removeItem(storageKey) } catch { /* storage unavailable */ }
}

function textOf(part) {
  return part.text.replace(/\*\*(.+?)\*\*/g, '$1')
}

// Turn store paths such as /cards or /studio in replies into links.
const pagePattern = /(\/(?:cards|gifts|occasions|studio|search|bag)\b)/g
function segments(text) {
  return text.split(pagePattern).filter(Boolean).map(value => ({ value, link: /^\/(cards|gifts|occasions|studio|search|bag)$/.test(value) }))
}

function contactLinks(channels, summary = '') {
  const links = []
  if (channels?.whatsapp) links.push({ id: 'whatsapp', label: 'WhatsApp us', icon: MessageCircle, href: `https://wa.me/${channels.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(summary || 'Hello Uthum Pathum, I need help with')}` })
  if (channels?.phone) links.push({ id: 'phone', label: 'Call ' + channels.phone, icon: Phone, href: 'tel:' + channels.phone.replace(/[^\d+]/g, '') })
  if (channels?.email) links.push({ id: 'email', label: 'Email us', icon: Mail, href: `mailto:${channels.email}?subject=${encodeURIComponent('Help with my Uthum Pathum order')}&body=${encodeURIComponent(summary)}` })
  return links
}
const staffChannels = computed(() => ({ whatsapp: support.aiSupportWhatsapp, phone: support.aiSupportPhone, email: support.aiSupportEmail }))
</script>

<template>
  <div class="ai-concierge">
    <Transition name="ai-pop">
      <section v-if="open" id="ai-concierge-panel" class="ai-panel" role="dialog" aria-label="Uthum Pathum gift concierge" @keydown.esc="toggle">
        <header class="ai-panel-head">
          <span class="ai-avatar" aria-hidden="true"><Sparkles :size="17" /></span>
          <div>
            <h2>Giftly AI</h2>
            <p>Delivery, pickup, cards and gifts</p>
          </div>
          <button v-if="messages.length" class="icon-button" type="button" aria-label="Start a new conversation" title="New conversation" @click="reset"><RotateCcw :size="17" /></button>
          <button class="icon-button" type="button" aria-label="Close the gift concierge" @click="toggle"><X :size="19" /></button>
        </header>

        <div ref="log" class="ai-log" aria-live="polite">
          <div class="ai-msg ai-msg-assistant">
            <p>Hello! 👋 Welcome to Uthum Pathum.</p>
            <p>I'm <strong class="ai-brand">Giftly AI</strong>. Let me help you find the perfect gifts & cards for someone special! 🎁</p>
          </div>
          <div class="ai-msg ai-msg-assistant">
            <p>I can answer questions about cards, gifts, delivery and showroom pickup. What would you like to know?</p>
          </div>
          <div v-if="!messages.length" class="ai-starters">
            <button v-for="starter in starters" :key="starter" type="button" @click="send(starter)">{{ starter }}</button>
          </div>

          <template v-for="message in messages" :key="message.id">
            <div v-if="message.role === 'user'" class="ai-msg ai-msg-user">
              <p v-for="(part, index) in message.parts.filter(part => part.type === 'text')" :key="index">{{ part.text }}</p>
            </div>
            <template v-else>
              <template v-for="(part, index) in message.parts" :key="message.id + index">
                <div v-if="part.type === 'text' && part.text.trim()" class="ai-msg ai-msg-assistant">
                  <p><template v-for="(segment, s) in segments(textOf(part))" :key="s"><NuxtLink v-if="segment.link" :to="segment.value" @click="open = false">{{ segment.value }}</NuxtLink><template v-else>{{ segment.value }}</template></template></p>
                </div>
                <template v-else-if="part.type === 'tool-getStorePolicy'">
                  <p class="ai-source">
                    <ShieldCheck :size="13" aria-hidden="true" />
                    {{ part.state === 'output-available' ? 'Checked our store policies' : part.state === 'output-error' ? 'Couldn’t reach store policies' : 'Checking store policies…' }}
                  </p>
                  <!-- Guaranteed handoff: unconfirmed or staff-only topics always show contacts, even if the model forgets to. -->
                  <div v-if="part.state === 'output-available' && part.output?.policies?.some(policy => policy.handoff) && !message.parts.some(other => other.type === 'tool-requestHumanHandoff')" class="ai-handoff">
                    <p><UserRound :size="15" aria-hidden="true" /> Our team can confirm this for you.</p>
                    <div class="ai-handoff-links">
                      <a v-for="link in contactLinks(staffChannels)" :key="link.id" class="button button-outline button-small" :href="link.href" :target="link.id === 'whatsapp' ? '_blank' : undefined" rel="noopener">
                        <component :is="link.icon" :size="15" aria-hidden="true" /> {{ link.label }}
                      </a>
                    </div>
                  </div>
                </template>
                <div v-else-if="part.type === 'tool-requestHumanHandoff' && part.state === 'output-available'" class="ai-handoff">
                  <p><UserRound :size="15" aria-hidden="true" /> Our team can help with this directly.</p>
                  <div class="ai-handoff-links">
                    <a v-for="link in contactLinks(part.output.channels, part.output.summary)" :key="link.id" class="button button-outline button-small" :href="link.href" :target="link.id === 'whatsapp' ? '_blank' : undefined" rel="noopener">
                      <component :is="link.icon" :size="15" aria-hidden="true" /> {{ link.label }}
                    </a>
                  </div>
                </div>
              </template>
            </template>
          </template>

          <div v-if="waitingForText" class="ai-msg ai-msg-assistant ai-typing" aria-label="The concierge is typing"><span></span><span></span><span></span></div>

          <div v-if="error" class="ai-error" role="alert">
            <p>Sorry, I couldn’t answer just now. You can try again or contact our team.</p>
            <button class="text-button" type="button" @click="clearError(); regenerate()">Try again</button>
          </div>

          <div v-if="manualHandoff" class="ai-handoff">
            <p><UserRound :size="15" aria-hidden="true" /> Talk to the Uthum Pathum team:</p>
            <div class="ai-handoff-links">
              <a v-for="link in contactLinks(staffChannels)" :key="link.id" class="button button-outline button-small" :href="link.href" :target="link.id === 'whatsapp' ? '_blank' : undefined" rel="noopener">
                <component :is="link.icon" :size="15" aria-hidden="true" /> {{ link.label }}
              </a>
            </div>
          </div>
        </div>

        <form class="ai-compose" @submit.prevent="send()">
          <label class="sr-only" for="ai-concierge-input">Ask the gift concierge</label>
          <input id="ai-concierge-input" ref="field" v-model="input" class="form-field" maxlength="1000" autocomplete="off" placeholder="Ask about delivery, pickup, cards…">
          <button class="ai-send" type="submit" :disabled="busy || !input.trim()" aria-label="Send"><Send :size="17" /></button>
        </form>
        <footer class="ai-panel-foot">
          <span>AI answers from our store policies.</span>
          <button class="text-button" type="button" @click="manualHandoff = true">Talk to a person</button>
        </footer>
      </section>
    </Transition>

    <button class="ai-launcher" type="button" :aria-expanded="open" aria-controls="ai-concierge-panel" :aria-label="open ? 'Close the gift concierge' : 'Ask the gift concierge'" @click="toggle">
      <X v-if="open" :size="22" aria-hidden="true" />
      <template v-else><Sparkles :size="19" aria-hidden="true" /><span aria-hidden="true">Ask us</span></template>
    </button>
  </div>
</template>

<style scoped>
.ai-concierge { position: fixed; z-index: 30; bottom: 18px; right: 18px; display: flex; flex-direction: column; align-items: flex-end; gap: 12px; }
.ai-launcher { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-width: 54px; height: 54px; padding: 0 18px; border: 3px solid var(--wine); border-radius: 100px; color: var(--deep); background: #fff4eb; box-shadow: 0 0 0 2px #fff4eb, 0 10px 26px #4e1f3455; font-size: .9rem; font-weight: 750; transition: background .18s, transform .18s; }
.ai-launcher:hover { background: white; transform: translateY(-2px); }
.ai-panel { display: flex; flex-direction: column; width: min(380px, calc(100vw - 36px)); height: min(580px, calc(100dvh - 110px)); overflow: hidden; border: 1px solid var(--line); border-radius: 18px; background: var(--white); box-shadow: 0 22px 50px #4e1f3433; }
.ai-panel-head { display: flex; align-items: center; gap: 10px; padding: 12px 10px 12px 14px; border-bottom: 1px solid var(--line); background: #fff5ee; }
.ai-panel-head > div { flex: 1; min-width: 0; }
.ai-panel-head h2 { margin: 0; font: 400 1.35rem/1.1 var(--display); color: var(--wine); }
.ai-panel-head p { margin: 1px 0 0; color: var(--muted); font-size: .78rem; }
.ai-avatar { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 100%; color: white; background: var(--wine); }
.ai-log { flex: 1; display: flex; flex-direction: column; gap: 9px; overflow-y: auto; padding: 14px; overscroll-behavior: contain; }
.ai-msg { max-width: 88%; padding: 9px 12px; border-radius: 14px; font-size: .9rem; line-height: 1.45; }
.ai-msg p { margin: 0; white-space: pre-line; overflow-wrap: anywhere; }
.ai-msg a { color: var(--wine); font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
.ai-brand { color: var(--wine); font-weight: 750; }
.ai-msg-assistant { align-self: flex-start; background: var(--blush); border-bottom-left-radius: 4px; }
.ai-msg-user { align-self: flex-end; color: white; background: var(--wine); border-bottom-right-radius: 4px; }
.ai-starters { display: flex; flex-wrap: wrap; gap: 6px; }
.ai-starters button { padding: 6px 11px; border: 1px solid #e1ccce; border-radius: 100px; background: #fffaf6; color: var(--wine); font-size: .8rem; font-weight: 650; text-align: left; }
.ai-starters button:hover { border-color: var(--wine); background: var(--blush); }
.ai-source { display: inline-flex; align-items: center; gap: 5px; margin: 0; color: var(--muted); font-size: .74rem; font-weight: 600; }
.ai-handoff { display: grid; gap: 8px; padding: 10px 12px; border: 1px solid #e5c4ca; border-radius: 12px; background: #fff7f1; }
.ai-handoff p { display: flex; align-items: center; gap: 6px; margin: 0; font-size: .86rem; font-weight: 650; }
.ai-handoff-links { display: flex; flex-wrap: wrap; gap: 6px; }
.ai-error { display: grid; gap: 4px; justify-items: start; padding: 10px 12px; border-radius: 12px; background: #fdecee; color: #8a1f35; font-size: .86rem; }
.ai-error p { margin: 0; }
.ai-typing { display: inline-flex; gap: 4px; padding: 13px 14px; }
.ai-typing span { width: 6px; height: 6px; border-radius: 100%; background: var(--wine); opacity: .35; animation: ai-blink 1.2s infinite; }
.ai-typing span:nth-child(2) { animation-delay: .2s; }
.ai-typing span:nth-child(3) { animation-delay: .4s; }
@keyframes ai-blink { 40% { opacity: 1; } }
.ai-compose { display: flex; gap: 8px; padding: 10px 12px; border-top: 1px solid var(--line); }
.ai-send { display: grid; place-items: center; flex: 0 0 auto; width: 41px; height: 41px; border-radius: 100%; color: white; background: var(--wine); }
.ai-panel-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 14px 10px; color: var(--muted); font-size: .74rem; }
.ai-panel-foot .text-button { font-size: .78rem; }
.ai-pop-enter-active, .ai-pop-leave-active { transition: opacity .18s, transform .18s; transform-origin: bottom right; }
.ai-pop-enter-from, .ai-pop-leave-to { opacity: 0; transform: translateY(8px) scale(.98); }
@media (prefers-reduced-motion: reduce) { .ai-typing span { animation: none; opacity: .7; } .ai-pop-enter-active, .ai-pop-leave-active { transition: none; } }
@media (max-width: 520px) { .ai-concierge { right: 12px; bottom: 12px; } .ai-launcher span { display: none; } .ai-launcher { padding: 0; } }
</style>

<style>
/* The concierge now sits bottom-right, where the store's "added to bag" toast appears: lift the toast above it. */
.toast { bottom: 86px; }
</style>
