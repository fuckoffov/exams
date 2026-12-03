import { lecturePath, lessons, quizRoute } from './catalog'
import { lectureQuizzesSchema, type Question, type Subject } from './schema'
import oaipData from './oaip/lecture-quizzes.json'
import mdkData from './mdk-05-01/lecture-quizzes.json'

export type QuizQuestion = Omit<Question, 'section'> & { reviewPath: string }
export type QuizDefinition = {
  id: string
  title: string
  subject: Subject
  label: string
  description?: string
  backPath: string
  minutes: number
  questions: QuizQuestion[]
}

export const lectureTestPath = (subject: Subject) => '/lecture-tests/' + subject

const courses = { oaip: oaipData, 'mdk-05-01': mdkData }
export const lectureTests = (Object.keys(courses) as Subject[]).flatMap((subject) =>
  lectureQuizzesSchema.parse(courses[subject]).map((quiz): QuizDefinition => ({
    id: quiz.id,
    title: quiz.title,
    subject,
    label: 'Тест по лекции',
    minutes: quiz.questions.length,
    backPath: lectureTestPath(subject),
    questions: quiz.questions.map((question) => ({
      ...question,
      reviewPath: 'https://covde.oksei.ru/mod/' + quiz.sourceType + '/view.php?id=' + quiz.sourceId,
    })),
  })),
)

const pilot: QuizDefinition[] = lessons.map((lesson) => ({
  id: lesson.quiz.id,
  title: 'Проверка по теме',
  subject: lesson.subject,
  label: 'Тренировочные вопросы',
  description: lesson.description,
  backPath: '/subjects/' + lesson.subject,
  minutes: lesson.quiz.minutes,
  questions: lesson.quiz.questions.map(({ section, ...question }) => ({
    ...question,
    reviewPath: lecturePath(lesson, section),
  })),
}))

export const quizzes = [...pilot, ...lectureTests]
export const quizQuestions = quizzes.flatMap((quiz) => quiz.questions.map((question) => ({ quiz, question })))

export const repeatQuizPath = (id: string, questionId: string, due: string) =>
  quizRoute(id) + '?' + new URLSearchParams({ repeat: questionId, due })
