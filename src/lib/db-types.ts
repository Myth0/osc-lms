// Typed shapes for the rows Supabase returns for the selects used in the
// pages. The Supabase client in this project is untyped (no Database
// generic), so its queries return `any` — these interfaces give the
// `.map()` / `.filter()` callbacks a real type instead of `any`, without
// changing anything at runtime. Nested joins (e.g. `batches(...)`,
// `courses(title)`) come back as a single object (or null), matching how
// the pages read them (`b.courses?.title`).

// Cast a Supabase query result to a typed row array. Supabase's
// query-string type inference types embedded relations as arrays
// (e.g. `batches: {...}[]`), while PostgREST actually returns them as
// single objects at runtime — so the raw `data` cannot be passed to a
// typed callback directly. The cast only changes the compile-time type;
// the runtime values pass through untouched.
export function asRows<T>(rows: unknown): T[] | null {
  return rows as T[] | null
}

export type CourseRef = {
  title: string
  fee?: number | null
}

export type BatchRef = {
  id: string
  batch_name: string
  instructor?: string | null
  schedule?: string | null
  status?: string | null
  courses?: CourseRef | null
}

export type EnrollmentRow = {
  id: string
  batch_id?: string | null
  student_id?: string | null
  batches?: BatchRef | null
}

export type LiveClassRow = {
  id: string
  title: string
  class_date?: string | null
  start_time?: string | null
  meet_url?: string | null
  batch_id?: string | null
  batches?: { batch_name: string } | null
}

export type RecordingRow = {
  id: string
  title: string
  recorded_date?: string | null
  duration?: string | null
  video_url?: string | null
  batch_id?: string | null
  batches?: { batch_name: string } | null
}

export type AssignmentRow = {
  id: string
  title: string
  deadline: string
  max_marks?: number | null
  instructions?: string | null
  resource_url?: string | null
  batch_id?: string | null
  batches?: { batch_name: string } | null
}

export type QuizRow = {
  id: string
  title: string
  time_limit_minutes?: number | null
  passing_percentage?: number | null
  max_attempts: number
  batch_id?: string | null
  batches?: { batch_name: string } | null
}

export type AttendanceRow = {
  id: string
  batch_id?: string | null
  status: string
  live_classes?: { title?: string | null; class_date?: string | null } | null
}

export type PaymentRow = {
  id: string
  student_id?: string | null
  batch_id?: string | null
  amount?: number | null
  method?: string | null
  receipt_url?: string | null
  status: string
  submitted_at?: string | null
  batches?: { batch_name: string; courses?: CourseRef | null } | null
}
