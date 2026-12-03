import { initialDraft, type Draft, type RunMode } from '../csharp/templates'

export type LabTask = {
  id: string
  title: string
  mode: RunMode
  prompt: string
  draft: Draft
  criteria?: readonly string[]
}

export const returnCases = [
  { input: '0 yes', output: 'YES', label: 'Сегодня, чек есть' },
  { input: '14 yes', output: 'YES', label: 'Ровно 14 дней, чек есть' },
  { input: '15 yes', output: 'NO', label: '15 дней, чек есть' },
  { input: '14 no', output: 'NO', label: 'Ровно 14 дней, чека нет' },
  { input: '-1 yes', output: 'NO', label: 'Отрицательное число дней' },
]

export const labTasks: LabTask[] = [
  { id: 'wpf-event', title: 'Почини обработчик кнопки', mode: 'wpf',
    prompt: 'Кнопка «Добавить товар» в XAML вызывает Add_Click, а метод в C# называется AddItem_Click. Исправь привязку, запусти окно и проверь счётчик.',
    draft: { ...initialDraft,
      xaml: initialDraft.xaml.replace('Click="Increment_Click"', 'Click="Add_Click"').replace('Увеличить счётчик', 'Добавить товар').replace('Нажатий: 0', 'Товаров: 0'),
      codeBehind: initialDraft.codeBehind.replace('Increment_Click', 'AddItem_Click').replace('Нажатий:', 'Товаров:'),
    },
    criteria: ['После запуска вижу кнопку «Добавить товар».', 'При нажатии счётчик товаров увеличивается.'],
  },
  { id: 'break-discount', title: 'Сломай решение', mode: 'console',
    prompt: 'Скидка положена покупкам от 1 000 до 5 000 ₽ включительно. Подбери целую сумму от 0 до 1 000 000, при которой программа выдаёт неверное решение.',
    draft: { ...initialDraft, input: '2500', code: `int sum = int.Parse(Console.ReadLine()!);
bool discounted = sum > 1000 && sum <= 5000;
Console.WriteLine(discounted ? "YES" : "NO");
` },
  },
  { id: 'return-console', title: 'Проверь право на возврат в C#', mode: 'console',
    prompt: 'Правило учебного проекта: возврат возможен при наличии чека от 0 до 14 дней включительно. Дополни проверку canReturn. Готовый цикл читает строки «дни yes/no» до конца ввода и выводит YES или NO на каждую строку.',
    draft: { ...initialDraft, input: returnCases.map((entry) => entry.input).join('\n'), code: `while (Console.ReadLine() is { } line)
{
    string[] fields = line.Split(' ');
    int days = int.Parse(fields[0]);
    bool hasReceipt = fields[1] == "yes";

    // Подставь выражение из правила возврата.
    bool canReturn = false;
    Console.WriteLine(canReturn ? "YES" : "NO");
}
` },
  },
  { id: 'return-wpf', title: 'Собери форму возврата в WPF', mode: 'wpf',
    prompt: 'Перенеси то же правило в форму. При неверном числе покажи ошибку ввода. При наличии чека и числе дней от 0 до 14 включительно покажи «Возврат разрешён». В остальных случаях покажи «Возврат недоступен».',
    draft: { ...initialDraft,
      xaml: `<Window x:Class="ExamCodeLab.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="Возврат товара" Width="380" Height="275"
        WindowStartupLocation="CenterScreen">
    <StackPanel Margin="24">
        <TextBlock Text="Дней с покупки" />
        <TextBox x:Name="Days" Margin="0,6,0,10" />
        <CheckBox x:Name="Receipt" Content="Чек есть" />
        <Button Margin="0,14,0,0" Padding="12,7"
                Content="Проверить возврат" Click="CheckReturn_Click" />
        <TextBlock x:Name="Result" Margin="0,12,0,0" TextWrapping="Wrap" />
    </StackPanel>
</Window>
`,
      codeBehind: `using System.Windows;

namespace ExamCodeLab;

public partial class MainWindow : Window
{
    public MainWindow() => InitializeComponent();

    private void CheckReturn_Click(object sender, RoutedEventArgs e)
    {
        if (!int.TryParse(Days.Text, out int days))
        {
            Result.Text = "Введи целое число";
            return;
        }

        bool hasReceipt = Receipt.IsChecked == true;
        // Примени правило возврата.
        Result.Text = "Возврат недоступен";
    }
}
`,
    },
    criteria: ['При 14 днях и наличии чека форма разрешает возврат.',
      'При 15 днях или отсутствии чека форма отказывает.',
      'Для неверного ввода форма показывает понятное сообщение.'],
  },
]

export function labTaskPath(task: LabTask) {
  return '/lab/csharp?task=' + task.id
}
