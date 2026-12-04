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
      reviewPath: '/reading/' + quiz.id,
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

export const consoleIntroQuiz: QuizDefinition = {
  id: 'console-intro', title: 'Первый запуск C#', subject: 'oaip', label: 'Вводный мини-тест',
  backPath: '/course/oaip', minutes: 5,
  questions: [
    { id: 'console-intro-q1', text: 'Что выведет Console.WriteLine("Привет!");?',
      options: [{ id: 'greeting', text: 'Привет!' }, { id: 'command', text: 'Console.WriteLine' }, { id: 'empty', text: 'Пустую строку' }],
      answer: 'greeting', explanation: 'WriteLine выводит текст внутри двойных кавычек, а затем переводит строку.',
      reviewPath: '/course/oaip/console-intro?step=0&review=console-intro-q1' },
    { id: 'console-intro-q2', text: 'Где поменять Привет! на своё имя?',
      options: [{ id: 'between', text: 'Внутри кавычек' }, { id: 'before', text: 'Перед именем Console' }, { id: 'after', text: 'После точки с запятой' }],
      answer: 'between', explanation: 'Двойные кавычки ограничивают текст строки. Команду и точку с запятой оставь на месте.',
      reviewPath: '/course/oaip/console-intro?step=0&review=console-intro-q2' },
    {
      "id": "console-intro-q3",
      "text": "Что произойдёт после двух вызовов WriteLine подряд?",
      "options": [
        {
          "id": "choice-0",
          "text": "Две строки вывода"
        },
        {
          "id": "choice-1",
          "text": "Одна склеенная строка"
        },
        {
          "id": "choice-2",
          "text": "Вывода не будет"
        }
      ],
      "answer": "choice-0",
      "explanation": "Каждый WriteLine добавляет перевод строки, поэтому второй результат начинается с новой строки.",
      "reviewPath": "/course/oaip/console-intro?step=0&review=console-intro-q3"
    },
    {
      "id": "console-intro-q4",
      "text": "Какая строка выведет число 8?",
      "options": [
        {
          "id": "choice-0",
          "text": "Console.WriteLine(8);"
        },
        {
          "id": "choice-1",
          "text": "Console.WriteLine();"
        },
        {
          "id": "choice-2",
          "text": "Console.ReadLine();"
        }
      ],
      "answer": "choice-0",
      "explanation": "WriteLine принимает значение для вывода. ReadLine читает ввод, а пустой WriteLine выводит только перевод строки.",
      "reviewPath": "/course/oaip/console-intro?step=0&review=console-intro-q4"
    },
    {
      "id": "console-intro-q5",
      "text": "В программе написано Console.WriteLine(\"Ура!\"; — закрывающей скобки нет. Что произойдёт при запуске?",
      "options": [
        {
          "id": "choice-0",
          "text": "Текст автоматически исправится"
        },
        {
          "id": "choice-1",
          "text": "Ошибка компиляции"
        },
        {
          "id": "choice-2",
          "text": "Будет выведено пустое окно"
        }
      ],
      "answer": "choice-1",
      "explanation": "Перед запуском компилятор проверяет синтаксис. Незакрытый вызов метода нужно исправить.",
      "reviewPath": "/course/oaip/console-intro?step=0&review=console-intro-q5"
    },
  ],
}

export const quizzes = [...pilot, consoleIntroQuiz, ...lectureTests]
export const quizQuestions = quizzes.flatMap((quiz) => quiz.questions.map((question) => ({ quiz, question })))

export const repeatQuizPath = (id: string, questionId: string, due: string) =>
  quizRoute(id) + '?' + new URLSearchParams({ repeat: questionId, due })
