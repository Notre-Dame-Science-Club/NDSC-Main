'use client'
// app/auth/callback/page.tsx
//
// OAuth callback page. After a successful provider sign-in, Supabase
// redirects the browser here with `?code=...` (PKCE flow).
//
// Member sessions in this app live in localStorage, not cookies (see the
// long comment in lib/supabase.ts), so the code MUST be exchanged in the
// browser — that's the only place the session can be stored where the rest
// of the app looks for it. `detectSessionInUrl` is off, so we drive the
// exchange explicitly.
//
// After the exchange we route based on whether the user already has a
// `users` row:
//   - Existing member  → /dashboard
//   - New member       → /register/complete (collects college roll, etc.)

import AccountFrame from '@/components/auth/AccountFrame'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { takeDestination } from '@/lib/authConfig'
import { supabase } from '@/lib/supabase'

export default function AuthCallbackPage() {
  const router = useRouter()
  const [message, setMessage] = useState('Completing sign-in…')
  const [error, setError] = useState('')
  const handled = useRef(false)

  useEffect(() => {
    if (handled.current) return
    handled.current = true

    const finish = async () => {
      const params = new URLSearchParams(window.location.search)

      if(params.get('error')){
        setError('Sign-in was cancelled or declined. You can try again or use your email.')
        setTimeout(()=>router.replace('/login'),3000)
        return
      }

      try {
        const code=params.get('code')
        if(!code)throw new Error('Missing sign-in code. Please try again.')
        const {error:exchangeError}=await supabase.auth.exchangeCodeForSession(code)
        if(exchangeError)throw exchangeError
        history.replaceState(history.state,'',location.pathname)
        const { data: { user }, error: userError } = await supabase.auth.getUser()
        if (userError || !user) throw new Error('Could not verify your session. Please try again.')

        setMessage('Checking your account…')

        // Already a member? Straight to the dashboard. New to the site?
        // The /register/complete page collects the remaining NDSC fields
        // (college roll, batch, …). Reading `users` here mirrors what the
        // dashboard already does with the same client + RLS.
        const { data: member, error: profileError } = await supabase
          .from('users')
          .select('id')
          .eq('id', user.id)
          .maybeSingle()

        if(profileError)throw new Error('Could not verify your profile. Please try again.')
        router.replace(member ? takeDestination() : '/register/complete')
      } catch (e: any) {
        setError(e?.message || 'Sign-in failed. Please try again.')
        setTimeout(() => router.replace('/login'), 2500)
      }
    }
    finish()
  }, [router])

  return (
    <AccountFrame mode="checking">
      {error ? <>
        <p role="alert">{error}</p>
        <p>Returning to login…</p>
      </> : <p role="status">{message}</p>}
    </AccountFrame>
  )
}
