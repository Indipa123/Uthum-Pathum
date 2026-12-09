<script setup>
// Standalone demo of the AI assistant, without the rest of the store.
const chosen = ref('')
</script>

<template>
  <main class="playground">
    <h1>Uthum Pathum <em>AI Assistant</em></h1>
    <p class="field-help">Standalone demo: card message writer and gift concierge.</p>

    <AiCardMessageWriter @apply="event => chosen = event.text" />

    <div v-if="chosen" class="chosen">
      <strong>Chosen message</strong>
      <p>{{ chosen }}</p>
    </div>

    <AiConcierge />
  </main>
</template>

<style scoped>
.playground { display: grid; gap: 16px; max-width: 640px; margin: 40px auto; padding: 0 20px; }
h1 { margin: 0; font: 400 2.4rem/1.1 var(--display); color: var(--ink); }
h1 em { color: var(--wine); }
.chosen { padding: 14px 16px; border: 1px solid var(--line); border-radius: 12px; background: var(--white); }
.chosen p { margin: 6px 0 0; white-space: pre-line; }
</style>
