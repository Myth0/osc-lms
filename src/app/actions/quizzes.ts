'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createQuiz(batchId: string, formData: FormData) {
  const supabase = await createClient()

  const { data: quiz, error } = await supabase.from('quizzes').insert({
    batch_id: batchId,
    title: formData.get('title') as string,
    time_limit_minutes: Number(formData.get('time_limit_minutes')) || 15,
    passing_percentage: Number(formData.get('passing_percentage')) || 50,
    max_attempts: Number(formData.get('max_attempts')) || 1,
  }).select().single()

  if (error) console.error('createQuiz error:', error.message)

  revalidatePath(`/instructor/batches/${batchId}`)
  return quiz?.id
}

export async function deleteQuiz(id: string, batchId: string) {
  const supabase = await createClient()
  await supabase.from('quizzes').delete().eq('id', id)
  revalidatePath(`/instructor/batches/${batchId}`)
}

export async function addQuestion(quizId: string, batchId: string, formData: FormData) {
  const supabase = await createClient()

  const { error } = await supabase.from('questions').insert({
    quiz_id: quizId,
    question_text: formData.get('question_text') as string,
    option_a: formData.get('option_a') as string,
    option_b: formData.get('option_b') as string,
    option_c: (formData.get('option_c') as string) || null,
    option_d: (formData.get('option_d') as string) || null,
    correct_option: formData.get('correct_option') as string,
  })

  if (error) console.error('addQuestion error:', error.message)

  revalidatePath(`/instructor/batches/${batchId}`)
}

export async function deleteQuestion(id: string, batchId: string) {
  const supabase = await createClient()
  await supabase.from('questions').delete().eq('id', id)
  revalidatePath(`/instructor/batches/${batchId}`)
}

export async function submitQuizAttempt(quizId: string, formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const { data: quiz } = await supabase.from('quizzes').select('*').eq('id', quizId).single()
  const { data: questions } = await supabase.from('questions').select('*').eq('quiz_id', quizId)

  if (!quiz || !questions) return

  let score = 0
  const answers: Record<string, string> = {}

  for (const q of questions) {
    const submitted = formData.get(`q_${q.id}`) as string
    answers[q.id] = submitted
    if (submitted === q.correct_option) score++
  }

  const percentage = questions.length > 0 ? (score / questions.length) * 100 : 0
  const passed = percentage >= quiz.passing_percentage

  const { error } = await supabase.from('quiz_attempts').insert({
    quiz_id: quizId,
    student_id: user.id,
    answers,
    score,
    total_questions: questions.length,
    passed,
    submitted_at: new Date().toISOString(),
  })

  if (error) console.error('submitQuizAttempt error:', error.message)

  revalidatePath('/dashboard')
}