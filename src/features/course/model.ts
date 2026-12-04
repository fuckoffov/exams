import { coursePath, subjectTopics, topicPath, type CourseTopic } from '../../content/course'
import type { Subject } from '../../content/schema'
import { localDay, type RouteMode, type State } from '../../store/progress'

export const modeLabels: Record<RouteMode, string> = {
  start: 'С нуля', basics: 'Основы', practice: 'Практика', exam: 'Экзамен',
}

export function levelFor(score: number): RouteMode {
  if (score <= 2) return 'start'
  if (score <= 5) return 'basics'
  if (score <= 8) return 'practice'
  return 'exam'
}

export function subjectProgress(state: State, subject: Subject): State['course']['subjects'][string] {
  return state.course.subjects[subject] ?? { history: [], draft: {}, examDraft: {}, exams: [] }
}

export function updateSubject(state: State, subject: Subject, next: ReturnType<typeof subjectProgress>) {
  return { ...state, course: { ...state.course, subjects: { ...state.course.subjects, [subject]: next } } }
}

const selectedTopics = {
  oaip: [59849, 59850, 61035, 61037, 61038, 61039, 64551, 64697, 68120, 68087],
  'mdk-05-01': [59369, 59370, 59372, 60072, 60698, 61142, 63943, 65919, 66812, 69694],
}

export function examBank(subject: Subject, kind: 'diagnostic' | 'mock') {
  const topics = subjectTopics(subject)
  return selectedTopics[subject].map((id) => {
    const topic = topics.find((entry) => entry.id === 'lecture-' + id)!
    return { topic, question: topic.quiz.questions[kind === 'diagnostic' ? 0 : 1] }
  })
}

export function lessonDone(topic: CourseTopic, state: State) {
  const answers = state.results[topic.quiz.id]
  return Boolean(state.course.topics[topic.id]?.solved &&
    ((state.course.passedQuizzes[topic.quiz.id] && state.course.passedQuizSizes[topic.quiz.id] === topic.quiz.questions.length) || topic.quiz.questions.every((question) => answers?.[question.id] === question.answer)))
}

export function repeatDue(topic: CourseTopic, state: State) {
  return topic.quiz.questions.some(({ id }) => {
    const mistake = state.mistakes[id]
    return mistake && !mistake.closed && mistake.due <= localDay()
  })
}

export function recommendedTopics(subject: Subject, state: State) {
  const progress = subjectProgress(state, subject)
  const topics = subjectTopics(subject)
  const latest = progress.history.at(-1)
  const mode = progress.mode ?? (latest ? levelFor(latest.score) : 'start')
  if (mode === 'start') return topics
  const priorities = new Set(latest?.missed)
  return [...topics].sort((a, b) => Number(priorities.has(b.id)) - Number(priorities.has(a.id)))
}

export function resumePath(subject: Subject, state: State) {
  const topics = recommendedTopics(subject, state)
  const progress = subjectProgress(state, subject)
  const latest = progress.history.at(-1)
  const mode = progress.mode ?? (latest ? levelFor(latest.score) : 'start')
  const last = topics.find((topic) => topic.id === (progress.resume ?? state.course.resume) && !lessonDone(topic, state))
  const next = last ?? topics.find((topic) => !lessonDone(topic, state))
  if (!next) return coursePath(subject) + '/mock'
  return topicPath(next) + (mode === 'practice' && !state.course.topics[next.id] ? '?step=2' : '')
}
