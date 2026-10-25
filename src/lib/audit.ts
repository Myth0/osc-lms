import { createClient } from '@/lib/supabase/server'

// Writes one line to the audit log. It never throws: a logging problem must not break the real action.
export async function logAudit(
  action: string,
  entityType: string,
  entityId?: string | null,
  details?: Record<string, unknown>
) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase.from('audit_logs').insert({
      actor_id: user.id,
      action,
      entity_type: entityType,
      entity_id: entityId ?? null,
      details: details ?? {},
    })

    if (error) console.error('audit log error:', error.message)
  } catch (err) {
    console.error('audit log failed:', err)
  }
}