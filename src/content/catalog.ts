import { topicSchema, type Topic } from './schema'

const definitions = import.meta.glob('./*/*/topic.json', { eager: true, import: 'default' })
const lectures = import.meta.glob<string>('./*/*/lecture.md', { eager: true, query: '?raw', import: 'default' })

export type Lesson = Topic & { markdown: string }

export const lessons: Lesson[] = Object.entries(definitions).map(([path, value]) => ({
  ...topicSchema.parse(value),
  markdown: lectures[path.replace(/topic\.json$/, 'lecture.md')],
})).sort((first, second) => first.order - second.order)

export const lecturePath = (lesson: Lesson, section?: string) =>
  '/lectures/' + lesson.lecture.id + (section ? '?section=' + section : '')
export const practicePath = (lesson: Lesson) => '/practice/' + lesson.practice.id
export const quizRoute = (id: string) => '/quiz/' + id
export const quizPath = (lesson: Lesson) => quizRoute(lesson.quiz.id)
