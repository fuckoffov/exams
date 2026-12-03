import { readFile, readdir } from 'node:fs/promises'
import { lectureQuizzesSchema, topicSchema, subjects } from '../src/content/schema.ts'
import { oralQuestionBankSchema, oralTopics } from '../src/content/oralQuestions.ts'

const content = new URL('../src/content/', import.meta.url)
const ids = new Set()
let count = 0
let lectureTests = 0

for (const subject of Object.keys(subjects)) {
  const root = new URL(subject + '/', content)
  const quizzes = lectureQuizzesSchema.parse(JSON.parse(await readFile(new URL('lecture-quizzes.json', root), 'utf8')))
  for (const quiz of quizzes) {
    for (const id of [quiz.id, ...quiz.questions.map((question) => question.id)]) {
      if (ids.has(id)) throw new Error('Повторяющийся ID: ' + id)
      ids.add(id)
    }
    lectureTests += 1
  }
  const folders = (await readdir(root, { withFileTypes: true })).filter((entry) => entry.isDirectory())
  if (!folders.length) throw new Error('В дисциплине отсутствуют темы: ' + subject)
  for (const folder of folders) {
    const directory = new URL(folder.name + '/', root)
    const topic = topicSchema.parse(JSON.parse(await readFile(new URL('topic.json', directory), 'utf8')))
    if (topic.subject !== subject || topic.id !== folder.name) throw new Error('Путь темы не совпадает с ID: ' + folder.name)
    const markdown = await readFile(new URL('lecture.md', directory), 'utf8')
    const titles = Array.from(markdown.matchAll(/^## +(.+)$/gm), (match) => match[1].trim())
    if (JSON.stringify(titles) !== JSON.stringify(topic.lecture.sections.map((section) => section.title))) {
      throw new Error('Оглавление не соответствует Markdown: ' + topic.id)
    }
    for (const id of [topic.id, topic.lecture.id, topic.practice.id, topic.quiz.id, ...topic.quiz.questions.map((question) => question.id)]) {
      if (ids.has(id)) throw new Error('Повторяющийся ID: ' + id)
      ids.add(id)
    }
    count += 1
  }
}
console.log('Проверено тем: ' + count)
console.log('Проверено тестов по лекциям: ' + lectureTests)

const oralNumbers = oralTopics[0].numbers
if (oralNumbers.length !== 60 || oralNumbers.some((number, index) => number !== index + 1)) {
  throw new Error('В устной тренировке каждый вопрос должен относиться к одной теме')
}

const localOralBank = new URL('oaip/oral-questions.local.json', content)
const localBankText = await readFile(localOralBank, 'utf8').catch((error) => {
  if (error.code !== 'ENOENT') throw error
  return null
})
if (localBankText !== null) {
  const oralQuestions = oralQuestionBankSchema.parse(JSON.parse(localBankText))
  console.log('Проверено вопросов для устной тренировки: ' + oralQuestions.length)
}
