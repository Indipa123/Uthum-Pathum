const authKey = Symbol('shop-auth')

export function provideShopAuth() {
  const { supabaseUrl, supabasePublishableKey } = useRuntimeConfig().public
  const configured = Boolean(supabaseUrl && supabasePublishableKey.startsWith('sb_publishable_'))
  const ready = ref(!configured)
  const email = ref('')
  let pending
  let subscription
  let disposed = false

  function updateEmail(session) {
    email.value = session?.user?.email ?? ''
  }

  function getAuth() {
    if (!configured) throw new Error('Account service is not configured.')

    pending ||= import('@supabase/supabase-js').then(async ({ createClient }) => {
      const { auth } = createClient(supabaseUrl, supabasePublishableKey, {
        auth: { flowType: 'pkce', detectSessionInUrl: false },
      })
      if (disposed) return auth

      const { data } = auth.onAuthStateChange((_, session) => updateEmail(session))
      subscription = data.subscription
      const { data: current } = await auth.getSession()
      if (!disposed) updateEmail(current.session)
      return auth
    }).catch(error => {
      subscription?.unsubscribe()
      pending = undefined
      throw error
    }).finally(() => {
      ready.value = true
    })

    return pending
  }

  onMounted(() => {
    if (configured) getAuth().catch(() => {})
  })
  onBeforeUnmount(() => {
    disposed = true
    subscription?.unsubscribe()
  })

  const auth = { configured, ready, email, getAuth }
  provide(authKey, auth)
  return auth
}

export function useShopAuth() {
  return inject(authKey)
}
