<script setup>
const { configured, getAuth } = useShopAuth()
const router = useRouter()
const route = useRoute()
const state = ref('loading')
let tokenHash

useSeoMeta({ title: 'Finish signing in · Uthum Pathum', robots: 'noindex' })
useHead({ meta: [{ name: 'referrer', content: 'no-referrer' }] })

async function finish(exchange) {
  state.value = 'loading'
  try {
    const auth = await getAuth()
    const { data, error } = await exchange(auth)
    if (error || !data.session) throw new Error('No session was created.')
    await router.replace('/account')
  } catch {
    state.value = 'failed'
  }
}

function clearCallback() {
  return router.replace({ path: route.path, query: {}, hash: '' })
}

async function confirmEmail() {
  if (state.value !== 'confirm') return
  await finish(async auth => {
    await clearCallback()
    return auth.verifyOtp({ token_hash: tokenHash, type: 'email' })
  })
}

// Prerendered pages restore the browser's query string after hydration.
onNuxtReady(async () => {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  tokenHash = params.get('token_hash')
  if (configured && tokenHash && params.get('type') === 'email' && !params.has('error')) {
    state.value = 'confirm'
    return
  }
  await clearCallback()
  if (configured && code && !params.has('error')) await finish(auth => auth.exchangeCodeForSession(code))
  else state.value = 'failed'
})
</script>

<template>
  <section class="page-width section-block narrow-page">
    <div class="section-title"><h1>{{ state === 'confirm' ? 'Confirm your email' : 'Finish signing in' }}</h1></div>
    <div class="shop-panel page-action auth-content">
      <p v-if="state === 'loading'" role="status">Checking your sign-in link…</p>
      <template v-else-if="state === 'confirm'">
        <p>Confirm your email address to finish creating your account.</p>
        <button class="button button-primary" type="button" @click="confirmEmail">Confirm email</button>
      </template>
      <template v-else>
        <p class="auth-error" role="alert">{{ configured ? 'This sign-in link couldn’t be completed. Try logging in again.' : 'Accounts are unavailable in this preview.' }}</p>
        <NuxtLink class="button button-outline" to="/login">Back to log in</NuxtLink>
      </template>
    </div>
  </section>
</template>
