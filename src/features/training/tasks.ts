import type { Subject } from '../../content/schema'

export type Skill = 'operators' | 'arrays' | 'boundary' | 'idef0' | 'requirements' | 'schedule' | 'integrity'
type Base = { id: string; title: string; subject: Subject; prompt: string; skill?: Skill; feedback: string; code?: string }
type Options = { options: readonly string[]; correct: readonly number[] }
export type Task = Base & (
  | ({ kind: 'choice' | 'multiple' } & Options)
  | { kind: 'matching'; items: readonly string[]; categories: readonly string[]; correct: readonly number[] }
  | { kind: 'explain'; criteria: readonly string[] }
)

export const skills: Record<Skill, { title: string; subject: Subject }> = {
  operators: { title: 'Вычисление выражений', subject: 'oaip' },
  arrays: { title: 'Индексы и границы массива', subject: 'oaip' },
  boundary: { title: 'Граничные значения', subject: 'oaip' },
  idef0: { title: 'Стрелки IDEF0', subject: 'mdk-05-01' },
  requirements: { title: 'Проверяемые требования', subject: 'mdk-05-01' },
  schedule: { title: 'Критический путь', subject: 'mdk-05-01' },
  integrity: { title: 'Свойства безопасности данных', subject: 'mdk-05-01' },
}

const idef0 = ['Вход', 'Управление', 'Механизм', 'Выход']
const basicSecurity = ['Конфиденциальность', 'Целостность', 'Доступность']

export const tasks: Task[] = [
  { id: 'output', kind: 'choice', title: 'Предскажи вывод', subject: 'oaip', skill: 'operators',
    prompt: 'Что напечатает программа?', code: 'int x = 5;\nConsole.WriteLine(x++ + ++x);',
    options: ['11', '12', '13'], correct: [1],
    feedback: 'x++ возвращает 5 и увеличивает x до 6. Затем ++x увеличивает x до 7 и возвращает 7. Сумма равна 12.' },
  { id: 'array-bug', kind: 'choice', title: 'Найди ошибку в цикле', subject: 'oaip', skill: 'arrays',
    prompt: 'Как исправить условие и объяснить причину ошибки для непустого массива?',
    code: 'for (int i = 0; i <= numbers.Length; i++)\n    Console.WriteLine(numbers[i]);',
    options: ['i < numbers.Length. Индекс, равный длине, находится за концом массива.',
      'i < numbers.Length - 1. Последний элемент массива не имеет индекса.',
      'i <= numbers.Length. Доступ по последнему индексу безопасен.'], correct: [0],
    feedback: 'При длине N допустимы индексы от 0 до N − 1. Исходный цикл пытается прочитать numbers[N].' },
  { id: 'range', kind: 'multiple', title: 'Подбери граничные значения', subject: 'oaip', skill: 'boundary',
    prompt: 'Скидка действует при сумме от 1 000 до 5 000 ₽ включительно. Отметь обе границы и ближайшие целые значения за их пределами.',
    options: ['998', '999', '1000', '1001', '4999', '5000', '5001'], correct: [1, 2, 5, 6],
    feedback: 'Проверки 999 и 1000 ловят ошибку на нижней границе. 5000 и 5001 проверяют верхнюю.' },
  { id: 'return-diagram', kind: 'matching', title: 'Разложи стрелки IDEF0', subject: 'mdk-05-01', skill: 'idef0',
    prompt: 'Сопоставь элементы процесса «Оформить возврат» с ролями IDEF0.',
    items: ['Кассир', 'Оформленный возврат', 'Заявление клиента', 'Правила возврата'],
    categories: idef0, correct: [2, 3, 0, 1],
    feedback: 'Заявление поступает на вход. Правила управляют работой, кассир её выполняет, оформленный возврат получается на выходе.' },
  { id: 'search-requirement', kind: 'choice', title: 'Исправь требование к поиску', subject: 'mdk-05-01', skill: 'requirements',
    prompt: 'В ТЗ написано «Поиск должен работать быстро». Какой вариант позволяет измерить результат при приёмке?',
    options: ['Поиск должен быть быстрым для большинства пользователей.',
      'Поиск должен быть быстрее старой системы, когда это возможно.',
      'При каталоге из 10 000 товаров и одном активном пользователе результаты появляются за 2 секунды или быстрее.'],
    correct: [2],
    feedback: 'В проверяемом требовании есть условие измерения и конкретный порог. При приёмке можно повторить проверку.' },
  { id: 'critical-path', kind: 'choice', title: 'Найди критический путь', subject: 'mdk-05-01', skill: 'schedule',
    prompt: 'Два независимых пути идут параллельно. A → B займёт 3 + 5 дней, C → D — 4 + 2. Какой путь надо ускорить в первую очередь?',
    options: ['A → B', 'C → D', 'Оба пути одинаково ограничивают срок'], correct: [0],
    feedback: 'A → B занимает 8 дней, C → D — 6. Общий срок пока определяет более длинный путь.' },
  { id: 'inventory-incident', kind: 'choice', title: 'Разбери инцидент с остатками', subject: 'mdk-05-01', skill: 'integrity',
    prompt: 'Интернет-магазин доступен, но значения остатков товаров кто-то изменил без разрешения. Какое свойство данных нарушено?',
    options: basicSecurity, correct: [1],
    feedback: 'Целостность отвечает за корректность и сохранность содержания данных. Несанкционированное изменение нарушает её.' },
]

export const projectRequirement: Task = {
  id: 'return-acceptance', kind: 'choice', title: 'Запиши правило приёмки', subject: 'mdk-05-01', skill: 'requirements',
  prompt: 'Учебное правило проекта: при наличии чека принимаем возврат в течение 14 дней включительно. Какая проверка приёмки это подтверждает?',
  options: ['С чеком через 14 дней система отказывает, через 15 — принимает.',
    'С чеком через 14 дней система принимает, через 15 — отказывает. Без чека отказывает в обоих случаях.',
    'При любой дате система принимает возврат, если поле даты заполнено.'], correct: [1],
  feedback: 'Правило проверяется на включённой границе, сразу после неё и для отсутствующего чека.',
}

const oaExplanation: Task = {
  id: 'ticket-loop', kind: 'explain', title: 'Объясни разницу между циклами', subject: 'oaip',
  prompt: 'Своими словами объясни, когда проверяется условие в while и do while. Приведи пример, когда число шагов будет различаться.',
  criteria: ['Указал, что while проверяет условие перед телом.', 'Объяснил, что do while выполнит тело хотя бы один раз.', 'Привёл пример с изначально ложным условием.'],
  feedback: 'При изначально ложном условии while сделает ноль шагов, а do while выполнит тело один раз.',
}
const mdkExplanation: Task = {
  id: 'ticket-model', kind: 'explain', title: 'Объясни назначение контекстной диаграммы', subject: 'mdk-05-01',
  prompt: 'Зачем перед декомпозицией процесса делают контекстную диаграмму? Ответь на примере системы возвратов.',
  criteria: ['Назвал границу системы или процесса.', 'Указал взаимодействие с внешними участниками или данными.', 'Объяснил, что детали открываются на другом уровне.'],
  feedback: 'Контекстная диаграмма задаёт границу и внешние связи целого процесса. Подфункции раскрываются на дочерних диаграммах.',
}
function task(id: string) {
  const match = tasks.find((entry) => entry.id === id)
  if (!match) throw new Error('В билете указан неизвестный этап: ' + id)
  return match
}

export const tickets: { id: string; title: string; steps: Task[] }[] = [
  { id: 'oaip', title: 'Билет ОАИП', steps: [oaExplanation, task('array-bug'), task('range')] },
  { id: 'mdk-05-01', title: 'Билет МДК 05.01', steps: [mdkExplanation, task('search-requirement'), task('critical-path')] },
]

export const answerText = (task: Task, answer: readonly number[]) => {
  if (task.kind === 'matching') return task.items.map((item, index) => item + ' → ' + task.categories[answer[index]]).join(' · ')
  if (task.kind === 'explain') return ''
  return answer.map((index) => task.options[index]).join(', ')
}

export function accepts(task: Task, values: readonly number[]) {
  if (task.kind === 'explain') return false
  return values.length === task.correct.length &&
    (task.kind === 'matching'
      ? task.correct.every((value, index) => value === values[index])
      : task.correct.every((value) => values.includes(value)))
}
