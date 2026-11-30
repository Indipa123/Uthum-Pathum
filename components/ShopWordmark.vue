<script setup>
const missing = ref(false)
</script>

<template>
  <img v-if="!missing" src="/images/wordmark.png" alt="" width="1190" height="300" @error="missing = true">
  <span v-else class="wordmark-backup"><img src="/images/mark.svg" alt="" width="28" height="28">Uthum Pathum</span>
</template>
