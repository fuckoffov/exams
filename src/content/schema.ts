import { z } from 'zod'

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const label = z.string().trim().min(1)

const quizQuestionSchema = z.object({
  id,
  text: label,
  options: z.array(z.object({ id, text: label })).min(2),
  answer: id,
  explanation: label,
})

export const lectureQuizzesSchema = z.array(z.object({
  id,
  title: label,
  sourceId: z.number().int().positive(),
  sourceType: z.enum(['resource', 'assign']).default('resource'),
  questions: z.array(quizQuestionSchema).min(2),
})).min(1).superRefine((quizzes, context) => {
  const ids = new Set<string>()
  for (const [index, quiz] of quizzes.entries()) {
    if (quiz.id !== 'lecture-' + quiz.sourceId || ids.has(quiz.id)) {
      context.addIssue({ code: 'custom', message: 'Некорректный ID лекции', path: [index, 'id'] })
    }
    ids.add(quiz.id)
    for (const [questionIndex, question] of quiz.questions.entries()) {
      const options = new Set(question.options.map((option) => option.id))
      const labels = new Set(question.options.map((option) => option.text))
      if (ids.has(question.id) || !question.id.startsWith(quiz.id + '-q') ||
          options.size !== question.options.length || labels.size !== question.options.length ||
          !options.has(question.answer)) {
        context.addIssue({ code: 'custom', message: 'Некорректный вопрос или варианты', path: [index, 'questions', questionIndex] })
      }
      ids.add(question.id)
    }
  }
})

export const subjects = {
  oaip: { name: 'Основы алгоритмизации и программирования', short: 'ОАИП' },
  'mdk-05-01': { name: 'МДК 05.01', short: 'МДК 05.01' },
} as const

export const topicSchema = z.object({
  id,
  subject: z.enum(['oaip', 'mdk-05-01']),
  title: label,
  description: label,
  order: z.number().int().positive(),
  origin: z.literal('author-training'),
  lecture: z.object({
    id,
    minutes: z.number().int().positive(),
    sections: z.array(z.object({ id, title: label })).min(1),
  }),
  practice: z.object({
    id,
    minutes: z.number().int().positive(),
    title: label,
    goal: label,
    prompt: label,
    input: label,
    output: label,
    difficulty: label,
    hint: label,
    solution: label,
    code: label,
  }),
  quiz: z.object({
    id,
    minutes: z.number().int().positive(),
    questions: z.array(quizQuestionSchema.extend({ section: id })).min(2),
  }),
}).superRefine((topic, context) => {
  const unique = (ids: string[], path: string[]) => {
    if (new Set(ids).size < ids.length) {
      context.addIssue({ code: 'custom', message: 'Повторяющийся ID', path })
    }
  }
  unique(topic.lecture.sections.map((entry) => entry.id), ['lecture', 'sections'])
  unique(topic.lecture.sections.map((entry) => entry.title), ['lecture', 'sections'])
  unique(topic.quiz.questions.map((entry) => entry.id), ['quiz', 'questions'])
  for (const question of topic.quiz.questions) {
    unique(question.options.map((option) => option.id), ['quiz', question.id, 'options'])
    if (!question.options.some((option) => option.id === question.answer)) {
      context.addIssue({ code: 'custom', message: 'Ответ отсутствует среди вариантов', path: ['quiz', question.id] })
    }
    if (!topic.lecture.sections.some((section) => section.id === question.section)) {
      context.addIssue({ code: 'custom', message: 'Раздел лекции не найден', path: ['quiz', question.id] })
    }
  }
})

export type Topic = z.infer<typeof topicSchema>
export type Subject = keyof typeof subjects
export type Question = Topic['quiz']['questions'][number]
