'use client'
import { useState } from 'react'
import AccountFrame from '@/components/auth/AccountFrame'
import Link from 'next/link'
import { Lock } from 'lucide-react'

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    if (!email || !password) return setError('Email and password are required.')
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      const data = await res.json()
      setLoading(false)

      if (!res.ok) return setError(data.error || 'Login failed.')

      // Hard redirect to admin dashboard
      window.location.href = '/admin'
    } catch {
      setLoading(false)
      setError('Network error. Please try again.')
    }
  }

  return (
    <AccountFrame mode="admin">
      <form noValidate onSubmit={event => { event.preventDefault(); if (!loading) void submit() }} className="space-y-5">
        {error && <p role="alert" className="text-sm">{error}</p>}
        <div>
          <label htmlFor="admin-email">Admin Email</label>
          <input id="admin-email" name="email" type="email" autoComplete="username"
            value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@ndscbd.net" />
        </div>
        <div>
          <label htmlFor="admin-password">Password</label>
          <input id="admin-password" name="password" type="password" autoComplete="current-password"
            value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
        </div>
        <button type="submit" disabled={loading}>
          <Lock size={16} aria-hidden="true" />{loading ? 'Verifying…' : 'Login'}
        </button>
        <Link href="/login" className="account-switch text-center">Back to Login</Link>
      </form>
    </AccountFrame>
  )
}
