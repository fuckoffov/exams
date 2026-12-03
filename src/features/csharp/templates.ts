export const initialDraft = {
  code: `Console.Write("Имя: ");
string? name = Console.ReadLine();
Console.WriteLine($"Привет, {name ?? "студент"}!");
`,
  input: '',
  xaml: `<Window x:Class="ExamCodeLab.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="ExamCode WPF" Width="360" Height="220"
        WindowStartupLocation="CenterScreen">
    <StackPanel Margin="24" VerticalAlignment="Center">
        <TextBlock x:Name="Result" Text="Нажатий: 0" FontSize="26" />
        <Button Margin="0,16,0,0" Padding="12,8"
                Content="Увеличить счётчик" Click="Increment_Click" />
    </StackPanel>
</Window>
`,
  codeBehind: `using System.Windows;

namespace ExamCodeLab;

public partial class MainWindow : Window
{
    private int count;

    public MainWindow()
    {
        InitializeComponent();
    }

    private void Increment_Click(object sender, RoutedEventArgs e)
    {
        count++;
        Result.Text = $"Нажатий: {count}";
    }
}
`,
}

export type Draft = typeof initialDraft
export type RunMode = 'console' | 'wpf'
