// app/api/auth/oauth/complete/route.ts
//
// Creates the `users` row (the website account) for a user who signed in via OAuth
// (Google) and therefore has a Supabase Auth identity but no account record yet.
// If they attached a membership-form photo, a pending membership application is
// created too; they only enter the `members` table once an admin approves it.
//
// Security: the caller must present a valid Bearer token for the OAuth
// session. The row's id is pinned to that user (auth.users.id), so a
// user can only ever create their own row — no admin access required.
//
// This endpoint is idempotent: if the row already exists (double-submit,
// or the user registered with email/password under the same auth id), we
// return success without touching the database.

import { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { EDUCATION_LEVELS } from '@/lib/api/registerValidation'
import { isNDCName } from '@/lib/college'
import { validateCollegeRoll } from '@/lib/validation'
import { apiError, apiOk } from '@/lib/api/response'
import { getBearerFromAuthHeader } from '@/lib/localAuth'
import { claimTeamRegistrations } from '@/lib/server/claimRegistrations'

export async function POST(req: NextRequest) {
  try {
    // ── Identify the caller ───────────────────────────────────────────
    const token = getBearerFromAuthHeader(req.headers.get('authorization'))
    if (!token) {
      return apiError('Please sign in to complete your registration.', 401)
    }
    const { data: authUser, error: authErr } = await supabaseAdmin.auth.getUser(token)
    if (authErr || !authUser?.user) {
      return apiError('Your session has expired. Please sign in again.', 401)
    }
    const userId = authUser.user.id
    const userEmail = authUser.user.email

    // ── Parse and validate body ───────────────────────────────────────
    const body = await req.json()
    if(!userEmail || !authUser.user.email_confirmed_at)return apiError('Please verify your sign-in email.',403)
    const text=(v:unknown)=>typeof v==='string'?v.trim():''
    const full_name=text(body.full_name)
    const institution=text(body.institution)
    const education_level=text(body.education_level)
    const phone=text(body.phone).replace(/[\s-]/g,'')
    if(!institution || institution.length>200 || full_name.length>150) return apiError('Enter your name and institution.',400)
    if(!(EDUCATION_LEVELS as readonly string[]).includes(education_level))return apiError('Select your education level.',400)
    if(!/^(\+?88)?01[3-9]\d{8}$/.test(phone))return apiError('Enter a valid phone number.',400)
    const ndc=isNDCName(institution)
    const ndsc_id=ndc?text(body.ndsc_id)||null:null
    const college_roll=ndc?text(body.college_roll):null
    const batch=ndc?text(body.batch)||null:null
    const payment_slip_url=ndc?text(body.payment_slip_url)||null:null
    if(payment_slip_url && !/^https:\/\/uploads\.ndscbd\.net\//.test(payment_slip_url))return apiError('Please upload your membership slip again.',400)

    if (!full_name) {
      return apiError('Full name is required.', 400)
    }

    const rollError = ndc ? validateCollegeRoll(institution, college_roll) : null
    if (rollError) {
      return apiError(rollError, 400)
    }

    // ── Idempotency: row already exists for this auth user ────────────
    const { data: existing } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('id', userId)
      .maybeSingle()

    if (existing) {
      return apiOk({
        success: true,
        member_id: existing.id,
        already: true,
        message: 'Your account already exists.',
      })
    }

    // ── Insert ────────────────────────────────────────────────────────
    const { data: created, error: insertError } = await supabaseAdmin
      .from('users')
      .insert({
        id: userId,
        email: userEmail || null,
        full_name,
        phone,
        ndsc_id,
        college_roll,
        batch,
        payment_slip_url,
        is_verified: false,
        institution,
        education_level,
      })
      .select('id')
      .single()

    if (insertError) {
      // A unique/duplicate error usually means another member already
      // owns this email or college_roll. The user likely registered via
      // email/password earlier and is trying to create a second row
      // through OAuth with a different auth id.
      if (/(email|duplicate|unique|conflict)/i.test(insertError.message)) {
        return apiError(
          'An account with this email already exists. Please sign in with your email and password instead.',
          409,
        )
      }
      return apiError(insertError.message || 'Failed to complete registration.', 400)
    }

    // A membership-form photo was attached at sign-up -> open a pending application
    // (the DB marks the account `pending`; admin approval adds them to `members`).
    let applicationSaved=false
    if (payment_slip_url) {
      const { error: applyError } = await supabaseAdmin
        .from('membership_applications')
        .insert({
          user_id: created.id,
          college_roll,
          batch,
          payment_slip_url,
          status: 'pending',
        })
      applicationSaved=!applyError
      if (applyError) {
        process.stderr.write(`[oauth/complete] application insert failed: ${applyError.message}\n`)
      }
    }

    await claimTeamRegistrations(created.id, userEmail)   // auto-enroll into teams that already list this e-mail

    return apiOk({
      success: true,
      member_id: created.id,
      applicationSaved,
      message: applicationSaved
        ? 'Welcome to NDSC! Your membership application will be reviewed by an admin shortly.'
        : 'Welcome to NDSC! Your account is ready.',
    })
  } catch (err) {
    return apiError('Server error. Please try again.', 500)
  }
}
