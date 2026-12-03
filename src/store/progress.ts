import { createContext, useContext } from 'react'
import { z } from 'zod'
import type { Lesson } from '../content/catalog'

export const storageKey = 'examcode:progress'
export const sidebarWidth = { min: 213, max: 360, initial: 226 }
const initialSidebar = { width: sidebarWidth.initial, hidden: false }
const answersSchema = z.record(z.string(), z.string())
const mistakeSchema = z.object({
  answer: z.string(),
  misses: z.number().int().positive(),
  due: z.string(),
  closed: z.boolean(),
})
const oralMarks = z.record(z.string(), z.enum(['known', 'repeat']))
const oralRound = z.object({
  title: z.string(),
  numbers: z.array(z.number().int().positive()).min(1),
  marks: oralMarks,
})
const draftSchema = z.object({
  code: z.string(),
  input: z.string(),
  xaml: z.string(),
  codeBehind: z.string(),
})
const trainingAnswer = z.object({
  outcome: z.enum(['correct', 'wrong', 'self']),
  response: z.string(),
})
const trainingDefault = { answers: {}, completed: {}, reviews: {}, tickets: {}, labDrafts: {}, labRuns: {} }
const trainingSchema = z.object({
  answers: z.record(z.string(), trainingAnswer),
  completed: z.record(z.string(), z.boolean()),
  reviews: z.record(z.string(), z.object({ due: z.string(), turn: z.number().int().positive(), closed: z.boolean() })),
  tickets: z.record(z.string(), z.record(z.string(), trainingAnswer)),
  labDrafts: z.record(z.string(), draftSchema),
  labRuns: z.record(z.string(), z.object({
    id: z.string(),
    input: z.string(),
    ready: z.boolean().optional(),
    verdict: z.object({ passed: z.boolean(), text: z.string() }).optional(),
  })),
}).default(trainingDefault)

const progressSchema = z.object({
  version: z.literal(1),
  theme: z.enum(['dark', 'light', 'system']).transform((theme) =>
    theme === 'system' ? (globalThis.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : theme),
  last: z.string(),
  read: z.record(z.string(), z.boolean()),
  positions: z.record(z.string(), z.number().finite().nonnegative()),
  practice: z.record(z.string(), z.enum(['solo', 'helped'])),
  helped: z.record(z.string(), z.boolean()),
  active: z.record(z.string(), answersSchema),
  results: z.record(z.string(), answersSchema),
  mistakes: z.record(z.string(), mistakeSchema),
  oralMarks: oralMarks.default({}),
  oralRound: oralRound.optional(),
  csharpDraft: draftSchema.optional(),
  training: trainingSchema,
  sidebar: z.object({
    width: z.number().int().positive().transform((width) =>
      Math.max(sidebarWidth.min, Math.min(sidebarWidth.max, width))),
    hidden: z.boolean(),
  }).default(initialSidebar),
})

type State = z.infer<typeof progressSchema>
const initial: State = {
  version: 1, theme: 'dark', last: '', read: {}, positions: {}, practice: {},
  active: {}, results: {}, mistakes: {}, helped: {}, oralMarks: {}, sidebar: initialSidebar, training: trainingDefault,
}

export function load() {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return { state: initial, issue: '' }
    return { state: progressSchema.parse(JSON.parse(raw)), issue: '' }
  } catch {
    return { state: initial, issue: 'Сохранённый прогресс не удалось прочитать.' }
  }
}

export function localDay(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((value) => String(value).padStart(2, '0')).join('-')
}

export function completed(lesson: Lesson, state: State) {
  return Number(Boolean(state.read[lesson.lecture.id])) + Number(Boolean(state.practice[lesson.practice.id]))
}

export type Progress = { state: State; issue: string; edit: (update: (state: State) => State) => void }
export type OralMark = z.infer<typeof oralMarks>[string]
export type TrainingAnswer = z.infer<typeof trainingAnswer>
export const Context = createContext<Progress | null>(null)

export function useProgress() {
  const value = useContext(Context)
  if (!value) throw new Error('ProgressProvider отсутствует')
  return value
}

