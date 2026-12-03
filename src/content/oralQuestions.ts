import { z } from 'zod'

export const oralQuestionBankSchema = z.array(z.object({
  number: z.number().int().min(1).max(60),
  question: z.string().trim().min(1),
  answer: z.array(z.string().trim().min(1)).min(1),
  code: z.array(z.string().min(1)),
})).length(60).refine(
  (questions) => questions.every((question, index) => question.number === index + 1),
  { message: 'Вопросы должны идти по порядку от 1 до 60' },
)

export type OralQuestion = z.infer<typeof oralQuestionBankSchema>[number]

const topics = [
  { title: 'Основы C# и алгоритмы', numbers: [1, 3, 7, 8, 11, 15, 17, 18, 19, 20, 34, 42, 43, 44, 45, 46, 50, 53, 54, 55, 56] },
  { title: 'Методы и подпрограммы', numbers: [4, 5, 9, 12, 16, 21, 26, 41, 47, 48, 49, 58] },
  { title: 'Массивы и строки', numbers: [10, 14, 22, 23, 24, 57, 59] },
  { title: 'Классы и ООП', numbers: [2, 6, 13, 25, 27, 28, 29, 30, 31, 32, 33, 51, 52, 60] },
  { title: 'Делегаты, события и лямбды', numbers: [35, 36, 37, 38, 39, 40] },
]

export const oralTopics = [
  { title: 'Все темы', numbers: topics.flatMap((topic) => topic.numbers).sort((a, b) => a - b) },
  ...topics,
]

export function pickRound(numbers: readonly number[], count: number) {
  const shuffled = [...numbers]
  const length = Math.min(count, shuffled.length)
  for (let index = 0; index < length; index += 1) {
    const next = index + Math.floor(Math.random() * (shuffled.length - index))
    const number = shuffled[next]
    shuffled[next] = shuffled[index]
    shuffled[index] = number
  }
  return shuffled.slice(0, length)
}
