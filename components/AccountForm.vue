<script setup>
const props = defineProps({ signup: Boolean })
const { configured, ready, email: signedInEmail, getAuth } = useShopAuth()
const router = useRouter()
const email = ref('')
const password = ref('')
const busy = ref('')
const confirmation = ref(false)
const errorMessage = ref('')

const title = computed(() => props.signup ? 'Create your account' : 'Log in')
const action = computed(() => props.signup ? 'Sign up' : 'Log in')
const disabled = computed(() => !configured || Boolean(busy.value))

function callbackUrl() {
  return new URL(router.resolve('/auth/callback').href, window.location.origin).href
}

function describeError(error) {
  if (error.code === 'email_not_confirmed') return 'Confirm your email before logging in.'
  if (error.code === 'invalid_credentials') return 'That email and password didn’t match. Please try again.'
  if (error.code === 'weak_password') return 'Choose a stronger password and try again.'
  if (error.status === 429) return 'Too many attempts. Please wait a little and try again.'
  return props.signup ? 'We couldn’t create your account. Please try again.' : 'We couldn’t log you in. Please try again.'
}

async function submitEmail() {
  if (disabled.value) return
  busy.value = 'email'
  errorMessage.value = ''
  try {
    const auth = await getAuth()
    const credentials = { email: email.value.trim(), password: password.value }
    const { data, error } = props.signup
      ? await auth.signUp({ ...credentials, options: { emailRedirectTo: callbackUrl() } })
      : await auth.signInWithPassword(credentials)

    if (error) {
      errorMessage.value = describeError(error)
      return
    }

    password.value = ''
    if (data.session) await router.replace('/account')
    else if (props.signup) confirmation.value = true
    else errorMessage.value = 'We couldn’t log you in. Please try again.'
  } catch {
    errorMessage.value = 'The account service couldn’t be reached. Please try again.'
  } finally {
    busy.value = ''
  }
}

async function submitGoogle() {
  if (disabled.value) return
  busy.value = 'google'
  errorMessage.value = ''
  try {
    const auth = await getAuth()
    const { error } = await auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callbackUrl() } })
    if (error) errorMessage.value = 'Google sign-in couldn’t start. Try again or use your email.'
  } catch {
    errorMessage.value = 'Google sign-in couldn’t start. Try again or use your email.'
  } finally {
    busy.value = ''
  }
}
</script>

<template>
  <section class="page-width section-block auth-page">
    <div class="auth-layout">
      <div class="auth-panel">
        <div class="section-title"><h1>{{ title }}</h1></div>

        <div v-if="ready && signedInEmail" class="auth-content">
          <p>You’re signed in as <strong>{{ signedInEmail }}</strong>.</p>
          <NuxtLink class="button button-primary" to="/account">My account</NuxtLink>
        </div>

        <div v-else-if="confirmation" class="auth-content">
          <p class="auth-notice" role="status">Check your inbox. If this email can be registered, we’ll send a confirmation link.</p>
          <NuxtLink class="button button-outline" to="/login">Back to log in</NuxtLink>
        </div>

        <div v-else class="auth-content">
          <p v-if="!configured" class="auth-notice" role="status">Accounts are unavailable in this preview. You can still browse cards and gifts.</p>

          <div class="auth-google">
            <button class="auth-google-button" type="button" :disabled="disabled" @click="submitGoogle">
              <img src="/images/google-sign-in.png" alt="Sign in with Google" width="180" height="40">
            </button>
            <p v-if="signup" class="field-help">Using Google creates an account on your first visit.</p>
          </div>

          <p class="auth-divider">or use email</p>
          <form class="auth-form" @submit.prevent="submitEmail">
            <div class="field-group">
              <label for="auth-email">Email address</label>
              <input id="auth-email" v-model="email" class="form-field" type="email" name="email"
                autocomplete="email" autocapitalize="none" spellcheck="false" :disabled="!configured" required>
            </div>
            <div class="field-group">
              <label for="auth-password">Password</label>
              <input id="auth-password" v-model="password" class="form-field" type="password" name="password"
                :autocomplete="signup ? 'new-password' : 'current-password'" :minlength="signup ? 8 : undefined"
                :aria-describedby="signup ? 'auth-password-help' : undefined" :disabled="!configured" required>
              <p v-if="signup" id="auth-password-help" class="field-help">Use at least 8 characters.</p>
            </div>
            <p v-if="errorMessage" class="auth-error" role="alert">{{ errorMessage }}</p>
            <p v-if="busy === 'google'" class="field-help" role="status">Opening Google…</p>
            <button type="submit" class="button button-primary w-full" :disabled="disabled">
              {{ busy === 'email' ? 'Please wait…' : action }}
            </button>
          </form>

          <p v-if="signup" class="auth-switch">Already have an account? <NuxtLink to="/login">Log in</NuxtLink></p>
          <p v-else class="auth-switch">New to Uthum Pathum? <NuxtLink to="/signup">Sign up</NuxtLink></p>
        </div>
      </div>
      <div class="auth-visual" aria-hidden="true">
        <img src="/images/hero.webp" alt="" width="1300" height="867">
      </div>
    </div>
  </section>
</template>
