import { useState } from 'react'
import { Link } from 'react-router-dom'
import { subjects, type Subject } from '../content/schema'
import { subjectTopics, topicPath } from '../content/course'

const notes = {
  oaip: [
    ['Ввод и вывод', 'Console.ReadLine() читает строку. Console.WriteLine() выводит значение и переводит строку. int.TryParse безопасно проверяет, удалось ли получить целое число.', 'string? text = Console.ReadLine();\nif (int.TryParse(text, out int n))\n    Console.WriteLine(n * 2);'],
    ['Типы и вычисления', 'int — целые числа, double — дробные, bool — true/false, string — текст. Деление двух int отбрасывает дробную часть. % возвращает остаток.', '7 / 2   // 3\n7 / 2.0 // 3.5\n7 % 2   // 1'],
    ['Условия', '&& — оба условия верны, || — достаточно одного, ! — отрицание. Равенство проверяют через ==. Оператор = присваивает значение.', 'if (score >= 3 && score <= 5)\n    Console.WriteLine("Зачёт");\nelse\n    Console.WriteLine("Повторить");'],
    ['Циклы и массивы', 'while проверяет условие перед телом, do while — после. Индексы массива начинаются с 0. Последний индекс — Length - 1.', 'for (int i = 0; i < items.Length; i++)\n    Console.WriteLine(items[i]);'],
    ['Методы и параметры', 'return возвращает результат. void — метод без возвращаемого значения. ref позволяет читать и менять переменную, out требует присвоить значение, in ограничивает изменение параметра.', 'static int Square(int x)\n{\n    return x * x;\n}'],
    ['ООП', 'Класс описывает данные и поведение, объект — его экземпляр. Инкапсуляция защищает состояние, наследование позволяет расширять базовый класс, полиморфизм — работать через общий контракт.', 'class Account\n{\n    public decimal Balance { get; private set; }\n}'],
    ['Делегаты и события', 'Func<T, TResult> возвращает значение. Action<T> возвращает void. += подписывает обработчик события, -= отписывает. Сигнатура метода должна подходить делегату.', 'Func<int, int> twice = x => x * 2;\nConsole.WriteLine(twice(3)); // 6'],
  ],
  'mdk-05-01': [
    ['Жизненный цикл ИС', 'Определение потребности → требования → проектирование → разработка → внедрение → эксплуатация и сопровождение → вывод из эксплуатации. Названия и состав стадий зависят от принятой модели.', 'AS-IS — существующий процесс.\nAS-TO-BE — предполагаемый процесс после изменений.'],
    ['Обследование и требования', 'Интервью помогает выяснить детали и причины. Наблюдение показывает фактические действия. Анализ документов выявляет данные и правила. Требование должно иметь проверяемый результат.', 'Условие: 20 активных пользователей.\nДействие: открыть список записей.\nОжидание: список загружен за 2 секунды.'],
    ['IDEF0', 'Вход слева преобразуется работой. Выход справа — результат. Управление сверху задаёт правила. Механизм снизу выполняет работу. Контекстная диаграмма описывает границу процесса, декомпозиция раскрывает его части.', 'Оформить заказ:\nвход — заявка;\nуправление — правила оплаты;\nмеханизм — оператор и ИС;\nвыход — оформленный заказ.'],
    ['Проект и критический путь', 'Критический путь — самый длинный по суммарной длительности путь зависимых работ. Он задаёт минимальную продолжительность проекта при принятых зависимостях и ресурсах.', 'Путь A → B: 3 + 5 = 8 дней.\nПуть C → D: 4 + 2 = 6 дней.\nКритический путь — A → B.'],
    ['Эффективность', 'Простой срок окупаемости при постоянной годовой экономии равен затратам, делённым на годовую экономию. Этот расчёт не учитывает изменение стоимости денег со временем.', 'Затраты 180 000 ₽.\nЭкономия 60 000 ₽ в год.\nОкупаемость: 180 000 / 60 000 = 3 года.'],
    ['Качество и безопасность', 'Конфиденциальность — доступ к сведениям только у разрешённых участников. Целостность — защита от недопустимых изменений. Доступность — возможность получить сервис вовремя. Надёжность связана с сохранением работоспособности.', 'Утечка паролей → конфиденциальность.\nПодмена оценки → целостность.\nНедоступность сайта → доступность.'],
    ['Документация и SWOT', 'ЕСПД относится к программной документации, ЕСКД — к конструкторской. ТЗ фиксирует требования и условия проверки. В SWOT сильные и слабые стороны — внутренние факторы, возможности и угрозы — внешние.', 'Квалифицированная команда → сильная сторона.\nНовый конкурент → угроза.'],
  ],
}

export default function Cheatsheets() {
  const [subject, setSubject] = useState<Subject>('oaip')
  const [query, setQuery] = useState('')
  const normalize = (value: string) => value.toLowerCase().replace(/ё/g, 'е')
  const search = normalize(query.trim())
  const entries = subjectTopics(subject).filter((topic) =>
    normalize([topic.quiz.title, topic.explanation, topic.example, ...topic.quiz.questions.map((question) => question.explanation)].join(' ')).includes(search))
  const summaries = notes[subject].filter((entry) => normalize(entry.join(' ')).includes(search))
  return <>
    <header className="page-title"><h1>Шпаргалки</h1><p>Короткие правила и примеры для повторения перед практикой.</p></header>
    <div className="button-row exam-picker" role="group" aria-label="Предмет">{(Object.keys(subjects) as Subject[]).map((id) =>
      <button className="button secondary" key={id} aria-pressed={subject === id} onClick={() => setSubject(id)}>{subjects[id].short}</button>)}</div>
    <label className="course-field">Найти правило<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
    <p className="meta section" role="status">Тем найдено · {entries.length} из {subjectTopics(subject).length}</p>
    <div className="cheatsheet-topics">{entries.map((topic) => <article className="panel course-panel" key={topic.id} id={topic.id}>
      <h2>{topic.quiz.title}</h2>
      <p>{topic.explanation}</p>
      <pre className="cheatsheet-example"><code>{topic.example}</code></pre>
      <div className="cheatsheet-rules"><h3>Запомни</h3>
        <ul>{topic.quiz.questions.map((question) => <li key={question.id}>{question.explanation}</li>)}</ul>
      </div>
      <details><summary>Проверить себя</summary><p>{topic.exercise}</p>
        <details><summary>Подсказка</summary><p>{topic.hint}</p></details>
      </details>
      <div className="button-row"><Link to={topicPath(topic)}>Разобрать тему</Link>
        <Link to={topicPath(topic) + '?step=3'}>Мини-тест</Link></div>
    </article>)}</div>
    {!entries.length && <p role="status">Тем с таким текстом нет. Попробуй другое слово.</p>}
    {summaries.length > 0 && <details className="section"><summary>Общие памятки по предмету · {summaries.length}</summary>
      <div className="practice-grid section">{summaries.map(([title, text, example]) => <article className="panel course-panel" key={title}>
        <h2>{title}</h2><p>{text}</p><pre className="cheatsheet-example"><code>{example}</code></pre>
      </article>)}</div>
    </details>}

  </>
}
