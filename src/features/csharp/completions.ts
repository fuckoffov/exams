import { autocompletion, snippetCompletion, type Completion, type CompletionContext } from '@codemirror/autocomplete'
import { syntaxTree } from '@codemirror/language'

const consoleMembers: Completion[] = [
  snippetCompletion('WriteLine(${value})', { label: 'WriteLine', type: 'method', detail: 'Вывести строку и перейти на новую' }),
  snippetCompletion('Write(${value})', { label: 'Write', type: 'method', detail: 'Вывести без перевода строки' }),
  snippetCompletion('ReadLine()', { label: 'ReadLine', type: 'method', detail: 'Прочитать строку ввода' }),
  snippetCompletion('ReadKey()', { label: 'ReadKey', type: 'method', detail: 'Прочитать нажатую клавишу' }),
  { label: 'Clear', type: 'method', apply: 'Clear()', detail: 'Очистить консоль' },
]
const roots: Completion[] = [
  { label: 'Console', type: 'class', detail: 'Ввод и вывод в консоли', boost: 99 },
  { label: 'Math', type: 'class', detail: 'Математические функции' },
  { label: 'List', type: 'class', detail: 'Список элементов' },
  { label: 'String', type: 'class', detail: 'Строка текста' },
  ...'int double decimal bool string char var void public private static class new return if else for foreach while do switch case break continue true false null using namespace try catch throw'.split(' ').map((label) => ({ label, type: 'keyword' })),
  snippetCompletion('Console.WriteLine(${value});', { label: 'cw', type: 'snippet', detail: 'Вывод в консоль' }),
  snippetCompletion('for (int ${i} = 0; ${i} < ${count}; ${i}++) {\n\t${}\n}', { label: 'for', type: 'snippet', detail: 'Цикл со счётчиком' }),
  snippetCompletion('if (${condition}) {\n\t${}\n}', { label: 'if', type: 'snippet', detail: 'Условие' }),
]
const mathMembers = ['Abs', 'Max', 'Min', 'Round', 'Sqrt', 'Pow'].map((label) =>
  snippetCompletion(label + (['Max', 'Min', 'Pow'].includes(label) ? '(${first}, ${second})' : '(${value})'), { label, type: 'method', detail: 'Math.' + label }))

function csharpCompletions(context: CompletionContext) {
  const node = syntaxTree(context.state).resolveInner(context.pos, -1)
  if (/comment|string/i.test(node.name)) return null
  const word = context.matchBefore(/[\w]*/)
  if (!word) return null
  const prefix = context.state.sliceDoc(Math.max(0, word.from - 40), word.from)
  const member = /\b(Console|Math)\s*\.\s*$/.exec(prefix)
  if (!member && word.from === word.to && !context.explicit) return null
  // Unknown objects need semantic type information, so offer no guessed members.
  if (!member && /\.\s*$/.test(prefix)) return null
  return {
    from: word.from,
    options: member ? member[1] === 'Console' ? consoleMembers : mathMembers : roots,
    validFor: /^\w*$/,
  }
}

export const csharpAutocomplete = autocompletion({
  override: [csharpCompletions],
  activateOnTyping: true,
  activateOnCompletion: (completion) => completion.label === 'Console' || completion.label === 'Math',
})

