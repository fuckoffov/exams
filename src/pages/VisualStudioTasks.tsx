import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useProgress } from '../store/progress'

const exercises = [
  { id: 'greeting', title: 'Вывести приветствие', skill: 'Первый вывод', prompt: 'Создай консольный проект C#. Выведи две строки точно как в образце.', cases: [{ input: '', output: 'Привет!\nЯ изучаю C#.' }], hint: 'Каждый вызов Console.WriteLine выводит отдельную строку.' },
  { id: 'sum', title: 'Сложить два числа', skill: 'Ввод и переменные', prompt: 'Считай два целых числа, каждое с новой строки. Выведи их сумму.', cases: [{ input: '7\n5', output: '12' }, { input: '-4\n9', output: '5' }, { input: '0\n0', output: '0' }], hint: 'Console.ReadLine читает строку. Преобразуй её в int, затем сложи значения.' },
  { id: 'even', title: 'Проверить чётность', skill: 'Условие', prompt: 'Считай целое число. Выведи «Чётное» или «Нечётное». Ноль считается чётным.', cases: [{ input: '8', output: 'Чётное' }, { input: '-3', output: 'Нечётное' }, { input: '0', output: 'Чётное' }], hint: 'У чётного числа остаток от деления на 2 равен нулю.' },
  { id: 'maximum', title: 'Найти большее число', skill: 'Ветвление', prompt: 'Считай два целых числа с отдельных строк. Выведи большее. При равенстве выведи это число один раз.', cases: [{ input: '4\n9', output: '9' }, { input: '6\n6', output: '6' }, { input: '-2\n-7', output: '-2' }], hint: 'Сравни числа через if. Подумай, какая ветка сработает при равенстве.' },
  { id: 'sum-loop', title: 'Сумма от 1 до N', skill: 'Цикл', prompt: 'Считай целое N от 0 до 1000. Выведи сумму целых чисел от 1 до N включительно. Реши задачу с помощью цикла.', cases: [{ input: '5', output: '15' }, { input: '1', output: '1' }, { input: '0', output: '0' }], hint: 'Начни с суммы 0 и добавляй к ней каждое число от 1 до N.' },
  { id: 'array', title: 'Максимум массива', skill: 'Массивы', prompt: 'Считай строку из целых чисел, разделённых одним пробелом. Выведи максимальное значение. Чисел всегда хотя бы одно.', cases: [{ input: '3 8 2 6', output: '8' }, { input: '-9 -2 -5', output: '-2' }, { input: '7', output: '7' }], hint: 'Начальное максимальное значение возьми из первого элемента массива.' },
  { id: 'palindrome', title: 'Проверить палиндром', skill: 'Строки', prompt: 'Считай непустое слово из строчных русских букв. Выведи «Да», если оно одинаково читается в обе стороны, иначе «Нет».', cases: [{ input: 'топот', output: 'Да' }, { input: 'код', output: 'Нет' }, { input: 'а', output: 'Да' }], hint: 'Сравнивай первый символ с последним, второй с предпоследним.' },
  { id: 'method', title: 'Метод вычисления квадрата', skill: 'Методы', prompt: 'Напиши метод int Square(int x), возвращающий квадрат числа. Считай целое x от -1000 до 1000, вызови метод и выведи его результат.', cases: [{ input: '6', output: '36' }, { input: '-4', output: '16' }, { input: '0', output: '0' }], hint: 'Верни из метода результат умножения x на x.' },
]

export default function VisualStudioTasks() {
  const { state, edit } = useProgress()
  return <>
    <header className="page-title"><Link className="back-link" to="/training">← К практике</Link><h1>Пишем код в Visual Studio</h1>
      <p>Создай проект «Консольное приложение» на C#. Напиши программу, запусти её через Ctrl+F5 и проверь каждый пример.</p></header>
    <p className="notice">В окне консоли видны и введённые тобой числа. Для проверки скопируй только строки, которые вывела программа. Подписи вроде «Введите число» добавлять не нужно.</p>
    <div className="topic-list">{exercises.map((task) => <article className="panel course-panel" key={task.id}>
      <span className="meta">{task.skill}</span><h2>{task.title}</h2><p>{task.prompt}</p>
      <details onToggle={(event) => {
        if (event.currentTarget.open) edit((current) => ({ ...current, helped: { ...current.helped, ['vs-' + task.id]: true } }))
      }}><summary>Подсказка</summary><p>{task.hint}</p></details>
      <div className="topic-list">{task.cases.map((sample, index) => {
        const id = 'vs-' + task.id + '-' + index
        return <OutputCheck key={id} id={id} index={index} sample={sample} />
      })}</div>
      {task.cases.every((_, index) => state.training.answers['vs-' + task.id + '-' + index]?.outcome === 'correct') &&
        <p role="status">Все примеры совпали{state.helped['vs-' + task.id] ? ' · с подсказкой' : ''}. Проверь, что программа также соблюдает условие задания.</p>}
    </article>)}</div>
  </>
}

function OutputCheck({ id, index, sample }: { id: string; index: number; sample: { input: string; output: string } }) {
  const { state, edit } = useProgress()
  const saved = state.training.answers[id]
  const [output, setOutput] = useState(saved?.response ?? '')
  const normalize = (text: string) => text.replace(/\r\n?/g, '\n').trim().split('\n').map((line) => line.trimEnd()).join('\n')
  return <section className="vs-sample">
    <h3>Пример {index + 1}</h3>
    <div className="vs-example-grid"><div><p>Введи в консоль</p><pre>{sample.input || 'Ввод не нужен'}</pre></div>
      <div><p>Программа должна вывести</p><pre>{sample.output}</pre></div></div>
    <form className="course-form" onSubmit={(event) => {
      event.preventDefault()
      const correct = normalize(output) === normalize(sample.output)
      edit((current) => ({ ...current, training: { ...current.training, answers: {
        ...current.training.answers, [id]: { response: output, outcome: correct ? 'correct' : 'wrong' },
      } } }))
    }}>
      <label className="course-field">Вывод твоей программы<textarea value={output} rows={3} onChange={(event) => setOutput(event.target.value)} /></label>
      <button className="button secondary" disabled={!output.trim()}>Сравнить вывод</button>
      {saved?.response === output && <p role="status">{saved.outcome === 'correct' ? 'Вывод совпал.' : 'Есть различия. Проверь вычисления, регистр букв и порядок строк.'}</p>}
    </form>
  </section>
}
