'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { logAudit } from '@/lib/audit'
import { getProfile } from '@/lib/supabase/getProfile'
import { sendEmail } from '@/lib/email'

export async function updatePaymentSettings(formData: FormData) {
  const supabase = await createClient()

  const { data: existing } = await supabase.from('payment_settings').select('id').limit(1).single()

  if (existing) {
    const { error } = await supabase.from('payment_settings').update({
      jazzcash_number: formData.get('jazzcash_number') as string,
      easypaisa_number: formData.get('easypaisa_number') as string,
      bank_name: formData.get('bank_name') as string,
      bank_account_title: formData.get('bank_account_title') as string,
      bank_account_number: formData.get('bank_account_number') as string,
      updated_at: new Date().toISOString(),
    }).eq('id', existing.id)

    if (error) {
      console.error('updatePaymentSettings error:', error.message)
    } else {
      // The numbers themselves are deliberately not written to the log
      await logAudit('settings.payment_updated', 'settings', existing.id)
    }
  }

  revalidatePath('/admin/settings')
}

// Sends one test email to the logged-in admin so the email setup can be checked
export async function sendTestEmail() {
  const profile = await getProfile()

  if (!profile || profile.role !== 'admin' || !profile.email) {
    redirect('/admin/settings?email=failed')
  }

  const result = await sendEmail({
    to: [profile.email],
    subject: 'OSC test email',
    heading: 'Email is working',
    paragraphs: [
      'This is a test message from your OSC LMS.',
      'If you can read this, students will receive notifications the same way.',
    ],
    buttonLabel: 'Open dashboard',
    buttonPath: '/dashboard',
  })

  redirect(result.ok ? '/admin/settings?email=sent' : '/admin/settings?email=failed')
}