import { courseTopics, topicPath } from '../../content/course'
import type { Task } from './tasks'

export type LectureTask = Task & { topicId: string; topicTitle: string; reviewPath: string; format: string }

// Tasks read the shared lesson material so corrections propagate to practice.
export const lectureTasks: LectureTask[] = courseTopics.flatMap((topic) => {
  const base = {
    subject: topic.quiz.subject, topicId: topic.id, topicTitle: topic.quiz.title,
    reviewPath: topicPath(topic) + '?step=0',
  }
  return [
    {
      ...base, id: 'apply-' + topic.id, kind: 'explain' as const, format: 'Применить',
      title: topic.skill + ' · решение с объяснением',
      prompt: topic.exercise + ' Запиши решение и объясни, почему оно подходит. Если работаешь с кодом, приведи свою программу и результат запуска.',
      criteria: [
        'Ответ решает поставленную задачу и учитывает все условия.',
        'Я объяснил используемое правило своими словами.',
        'Я проверил решение на конкретном примере.',
      ],
      feedback: topic.console ? 'Запусти свою программу и сравни текст с введённым именем. Команда Console.WriteLine выводит строку между кавычками.' :
        'Ожидаемый ответ: ' + topic.expected.split('|')[0] + '. ' + topic.explanation,
    },
    {
      ...base, id: 'case-' + topic.id, kind: 'explain' as const, format: 'Разобрать пример',
      title: topic.skill + ' · разбор и новый пример',
      prompt: 'Разбери ситуацию или код: «' + topic.example + '». Объясни каждый существенный шаг. Затем придумай другой пример на тот же навык, реши его и покажи результат.',
      criteria: [
        'Я объяснил исходный пример, включая причину результата.',
        'Мой новый пример отличается исходными данными или ситуацией.',
        'Я показал решение нового примера и проверил результат.',
      ],
      feedback: topic.explanation + ' В новом примере проверь, что применяется то же правило. ' + topic.hint,
    },
  ]
})
