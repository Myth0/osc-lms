import { createClient } from '@/lib/supabase/server'
import { sendEmail, type EmailContent } from '@/lib/email'

// Emails the students of one batch (or just one of them if onlyStudentId is given).
// The database function checks that the caller is an admin or this batch's instructor.
export async function emailBatchStudents(
  batchId: string,
  content: EmailContent,
  onlyStudentId?: string
) {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase.rpc('get_batch_student_emails', { p_batch_id: batchId })
    if (error) {
      console.error('email lookup error:', error.message)
      return
    }

    const rows = (data ?? []) as { student_id: string; email: string }[]
    const recipients = rows
      .filter((r) => !onlyStudentId || r.student_id === onlyStudentId)
      .map((r) => r.email)
      .filter(Boolean)

    if (recipients.length === 0) return

    const result = await sendEmail({ ...content, to: recipients })
    if (!result.ok) console.error('email not sent:', result.error)
  } catch (err) {
    console.error('emailBatchStudents failed:', err)
  }
}