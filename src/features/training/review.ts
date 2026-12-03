import type { Skill, Task } from './tasks'
import { skills } from './tasks'

export type ScheduledReview = { due: string; turn: number; closed: boolean }
export type ReviewQueue = Partial<Record<Skill, ScheduledReview>>

const lectureSkills: Record<string, Skill> = {
  'lecture-61038-q1': 'arrays',
  'lecture-61035-q1': 'boundary',
  'oaip-branching-q3': 'boundary',
  'lecture-61610-q1': 'idef0',
  'lecture-61610-q2': 'idef0',
  'lecture-69668-q1': 'schedule',
  'lecture-69668-q2': 'schedule',
  'lecture-66812-q1': 'integrity',
}

export const quizReviewSkill = (questionId: string): Skill | undefined => lectureSkills[questionId]

export function queueReview(queue: ReviewQueue, skill: Skill, due: string) {
  const previous = queue[skill]
  if (previous && !previous.closed) return queue
  return { ...queue, [skill]: { due, turn: (previous?.turn ?? 0) + 1, closed: false } }
}

export function reviewPath(skill: Skill, turn: number) {
  return `/training/review/${skill}/${turn}`
}

export function isSkill(key: string): key is Skill {
  return Object.hasOwn(skills, key)
}

export function dueReviews(queue: ReviewQueue, today: string) {
  return (Object.keys(skills) as Skill[]).flatMap((skill) => {
    const entry = queue[skill]
    return entry && !entry.closed && entry.due <= today ? [{ ...entry, skill }] : []
  }).sort((a, b) => a.due.localeCompare(b.due))
}

export function reviewTask(skill: Skill, turn: number): Task {
  const offset = (turn - 1) % 4
  const base = { id: 'review-' + skill + '-' + turn, title: skills[skill].title, subject: skills[skill].subject }
  switch (skill) {
    case 'operators': {
      const n = 3 + offset
      return { ...base, kind: 'choice', prompt: 'Что напечатает этот фрагмент C#?',
        code: `int a = ${n};\nConsole.WriteLine(++a + a++);`,
        options: [String(n * 2 + 1), String(n * 2 + 2), String(n * 2 + 3)], correct: [1],
        feedback: `Префикс сначала меняет a до ${n + 1}. Постфикс отдаёт это же значение и только затем увеличивает a ещё раз.` }
    }
    case 'arrays': {
      const n = 5 + offset
      return { ...base, kind: 'choice', prompt: 'Какой индекс вызовет выход за границы?',
        code: `int[] values = new int[${n}];`,
        options: [String(n - 1), String(n), String(n - 2)], correct: [1],
        feedback: `Массив длины ${n} заканчивается на индексе ${n - 1}. Длина сама по себе индексом не является.` }
    }
    case 'boundary': {
      const first = 5 + offset * 15
      const last = first + 12
      return { ...base, kind: 'multiple', prompt: `Принимаются числа от ${first} до ${last} включительно. Укажи обе границы и ближайшие целые числа вне диапазона.`,
        options: [first - 1, first, first + 1, last - 1, last, last + 1].map(String), correct: [0, 1, 4, 5],
        feedback: 'Нужны по одному значению внутри и снаружи на каждой границе.' }
    }
    case 'idef0': {
      const examples = [
        ['Выдать посылку', ['Пункт выдачи, который обслуживает клиента', 'Выданная посылка', 'Запрос клиента', 'Правила выдачи']],
        ['Оформить пропуск', ['Оператор проходной', 'Выпущенный пропуск', 'Заявка на пропуск', 'Регламент доступа']],
        ['Принять заказ', ['Менеджер заказа', 'Зарегистрированный заказ', 'Запрос покупателя', 'Правила приёма']],
        ['Обработать заявку', ['Сотрудник поддержки', 'Решение по заявке', 'Заявка пользователя', 'Регламент рассмотрения']],
      ] as const
      const [process, items] = examples[offset]
      return { ...base, kind: 'matching', prompt: `Сопоставь элементы процесса «${process}» с ролями IDEF0.`,
        items, categories: ['Выход', 'Механизм', 'Управление', 'Вход'], correct: [1, 0, 3, 2],
        feedback: 'Запрос поступает на вход, правила управляют выполнением, исполнитель служит механизмом, результат образует выход.' }
    }
    case 'requirements': {
      const seconds = 2 + offset
      return { ...base, kind: 'choice', prompt: 'Как проверить требование «Отчёт должен формироваться быстро»?',
        options: ['Спросить разработчика, считает ли он отчёт быстрым.', `Сгенерировать отчёт из 1000 строк, засечь время и сверить с пределом ${seconds} с.`,
          'Открыть отчёт несколько раз и описать впечатление.'], correct: [1],
        feedback: 'Заданный объём и предел времени позволяют повторить проверку при приёмке.' }
    }
    case 'schedule': {
      return { ...base, kind: 'choice', prompt: `У проекта параллельны P → Q (${2 + offset} + 3 дня) и R → S (${4 + offset} + 4 дня). Какой путь сейчас ограничивает срок?`,
        options: ['P → Q', 'R → S', 'Оба пути занимают одинаковое время'], correct: [1],
        feedback: 'Путь R → S на три дня длиннее, поэтому пока именно он задаёт нижнюю границу срока проекта.' }
    }
    case 'integrity': {
      const items = ['цены в витрине', 'суммы счетов', 'адреса доставки', 'сведения о количестве мест']
      return { ...base, kind: 'choice', prompt: `Журнал зафиксировал неразрешённую запись в базу. Изменились ${items[offset]}. Какое свойство нарушено?`,
        options: ['Доступность', 'Целостность', 'Конфиденциальность'], correct: [1],
        feedback: 'Запись без разрешения нарушает корректность и сохранность содержания данных.' }
    }
  }
}
