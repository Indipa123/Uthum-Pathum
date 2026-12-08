<script setup>
import { Check, ChevronDown, RefreshCw, Sparkles } from 'lucide-vue-next'
import { languages, occasionFromCatalog, occasions, relationships, targets, tones } from '../shared/card-options'

// Embedded in Card Studio. Emits { target: 'message' | 'caption', text } when the shopper picks an option.
const props = defineProps({
  occasion: { type: String, default: '' }, // storefront occasion id, e.g. "birthday"
})
const emit = defineEmits(['apply'])

const open = ref(false)
const form = reactive({
  occasion: occasionFromCatalog[props.occasion] || 'Birthday',
  relationship: '',
  tone: 'warm',
  language: 'en',
  target: 'message',
  recipientName: '',
  details: '',
})
const busy = ref(false)
const error = ref('')
const options = ref([])
const applied = ref(-1)
const uid = useId()

async function generate() {
  if (busy.value) return
  if (form.relationship.trim().length < 2) {
    error.value = 'Tell us who the card is for, for example Mother or Best friend.'
    return
  }
  busy.value = true
  error.value = ''
  applied.value = -1
  try {
    const result = await $fetch('/api/ai/card-message', {
      method: 'POST',
      body: {
        ...form,
        recipientName: form.recipientName.trim() || undefined,
        details: form.details.trim() || undefined,
      },
    })
    options.value = result.options
  } catch (failure) {
    options.value = []
    error.value = failure?.statusMessage || failure?.data?.statusMessage || 'The message writer is unavailable right now. Please try again.'
  } finally {
    busy.value = false
  }
}

function apply(text, index) {
  emit('apply', { target: form.target, text })
  applied.value = index
}
</script>

<template>
  <div class="ai-writer" :class="{ 'is-open': open }">
    <button class="ai-writer-toggle" type="button" :aria-expanded="open" :aria-controls="uid + '-panel'" @click="open = !open">
      <Sparkles :size="16" aria-hidden="true" />
      <span>Need words? <strong>Write it with AI</strong></span>
      <ChevronDown :size="16" class="ai-writer-chevron" aria-hidden="true" />
    </button>

    <div v-show="open" :id="uid + '-panel'" class="ai-writer-panel">
      <div class="ai-writer-grid">
        <div class="field-group">
          <label :for="uid + '-target'">Write the</label>
          <select :id="uid + '-target'" v-model="form.target" class="form-field">
            <option v-for="(item, id) in targets" :key="id" :value="id">{{ item.label }}</option>
          </select>
        </div>
        <div class="field-group">
          <label :for="uid + '-occasion'">Occasion</label>
          <select :id="uid + '-occasion'" v-model="form.occasion" class="form-field">
            <option v-for="item in occasions" :key="item" :value="item">{{ item }}</option>
          </select>
        </div>
        <div class="field-group">
          <label :for="uid + '-relationship'">Who is it for?</label>
          <input :id="uid + '-relationship'" v-model="form.relationship" class="form-field" :list="uid + '-relationships'" maxlength="40" placeholder="e.g. Mother">
          <datalist :id="uid + '-relationships'"><option v-for="item in relationships" :key="item" :value="item" /></datalist>
        </div>
        <div class="field-group">
          <label :for="uid + '-name'">Their name <small>Optional</small></label>
          <input :id="uid + '-name'" v-model="form.recipientName" class="form-field" maxlength="40" placeholder="e.g. Amma">
        </div>
        <div class="field-group">
          <label :for="uid + '-language'">Language</label>
          <select :id="uid + '-language'" v-model="form.language" class="form-field">
            <option v-for="item in languages" :key="item.id" :value="item.id">{{ item.label }}</option>
          </select>
        </div>
      </div>

      <fieldset class="field-group">
        <legend>Tone</legend>
        <div class="ai-writer-tones">
          <button v-for="tone in tones" :key="tone" type="button" :aria-pressed="form.tone === tone" @click="form.tone = tone">{{ tone }}</button>
        </div>
      </fieldset>

      <div class="field-group">
        <label :for="uid + '-details'">A detail to include <small>Optional</small></label>
        <input :id="uid + '-details'" v-model="form.details" class="form-field" maxlength="200" placeholder="e.g. turning 60, loves orchids and gardening">
      </div>

      <button class="button button-primary button-small w-full" type="button" :disabled="busy" @click="generate">
        <RefreshCw v-if="options.length" :size="15" aria-hidden="true" :class="{ 'ai-spin': busy }" />
        <Sparkles v-else :size="15" aria-hidden="true" />
        {{ busy ? 'Writing…' : options.length ? 'Write 3 new options' : 'Write 3 options' }}
      </button>

      <p v-if="error" class="ai-writer-error" role="alert">{{ error }}</p>

      <ul v-if="options.length" class="ai-writer-options" aria-live="polite">
        <li v-for="(text, index) in options" :key="text">
          <p>{{ text }}</p>
          <button class="button button-outline button-small" type="button" @click="apply(text, index)">
            <Check v-if="applied === index" :size="15" aria-hidden="true" />
            {{ applied === index ? 'Added to card' : 'Use this' }}
          </button>
        </li>
      </ul>
      <p v-if="options.length" class="field-help">AI suggestions. Edit them freely before you order. Sinhala and Tamil are in preview.</p>
    </div>
  </div>
</template>

<style scoped>
.ai-writer { border: 1px solid var(--line); border-radius: 12px; background: #fff7f1; }
.ai-writer-toggle { display: flex; width: 100%; align-items: center; gap: 8px; padding: 11px 13px; border-radius: 12px; color: var(--wine); font-size: .88rem; text-align: left; }
.ai-writer-toggle span { flex: 1; }
.ai-writer-toggle:hover { background: var(--blush); }
.ai-writer-chevron { transition: transform .18s; }
.is-open .ai-writer-chevron { transform: rotate(180deg); }
.ai-writer-panel { display: grid; gap: 14px; padding: 4px 13px 14px; }
.ai-writer-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
.field-group label small { margin-left: 4px; color: var(--muted); font-weight: 500; }
.ai-writer-tones { display: flex; flex-wrap: wrap; gap: 6px; }
.ai-writer-tones button { min-height: 34px; padding: 5px 13px; border: 1px solid #e1ccce; border-radius: 100px; background: #fffaf6; font-size: .84rem; font-weight: 650; text-transform: capitalize; }
.ai-writer-tones button[aria-pressed="true"] { border-color: var(--wine); background: var(--wine); color: white; }
.ai-writer-error { color: #a1263f; font-size: .85rem; font-weight: 600; }
.ai-writer-options { display: grid; gap: 9px; margin: 0; padding: 0; list-style: none; }
.ai-writer-options li { display: grid; gap: 8px; justify-items: start; padding: 11px 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--white); }
.ai-writer-options p { margin: 0; white-space: pre-line; font-size: .92rem; line-height: 1.45; }
.ai-spin { animation: ai-spin 1s linear infinite; }
@keyframes ai-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .ai-spin { animation: none; } }
</style>
