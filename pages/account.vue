<script setup>
const { configured, ready, email, getAuth } = useShopAuth()
const router = useRouter()
const busy = ref(false)
const errorMessage = ref('')

useSeoMeta({ title: 'My account · Uthum Pathum', robots: 'noindex' })

async function signOut() {
  if (busy.value) return
  busy.value = true
  errorMessage.value = ''
  try {
    const auth = await getAuth()
    const { error } = await auth.signOut({ scope: 'local' })
    if (error) throw error
    await router.replace('/login')
  } catch {
    errorMessage.value = 'We couldn’t sign you out. Please try again.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="page-width section-block narrow-page">
    <div class="section-title"><h1>My <em>account</em></h1></div>
    <div class="shop-panel page-action auth-content">
      <p v-if="!configured" class="auth-notice" role="status">Accounts are unavailable in this preview.</p>
      <p v-else-if="!ready" class="field-help" role="status">Checking your account…</p>
      <template v-else-if="email">
        <p>Signed in as <strong>{{ email }}</strong>.</p>
        <p v-if="errorMessage" class="auth-error" role="alert">{{ errorMessage }}</p>
        <div class="flex flex-wrap gap-2">
          <NuxtLink class="button button-primary" to="/cards">Continue shopping</NuxtLink>
          <button class="button button-outline" type="button" :disabled="busy" @click="signOut">{{ busy ? 'Signing out…' : 'Sign out' }}</button>
        </div>
      </template>
      <template v-else>
        <p>Log in to view your account.</p>
        <div class="flex flex-wrap gap-2">
          <NuxtLink class="button button-primary" to="/login">Log in</NuxtLink>
          <NuxtLink class="button button-outline" to="/signup">Sign up</NuxtLink>
        </div>
      </template>
    </div>
  </section>
</template>
