'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { logAudit } from '@/lib/audit'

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