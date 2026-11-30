using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using JamalsExam.Student.Models;
namespace JamalsExam.Student.Views;
public partial class ExamView : UserControl
{
    public event Action<int>? ChoiceRequested;
    public event Action? NextRequested;
    public event Action? BackRequested;
    private int? _selected;
    private bool _last;
    private bool _timeOver;
    public ExamView() => InitializeComponent();
    public void SetQuestion(ExamQuestion q, string moduleName, string identity)
    {
        ModuleLabel.Text = moduleName; IdentityText.Text = identity;
        ProgressLabel.Text = $"Question {q.Position + 1} of {q.Count}";
        QuestionProgress.Value = 100.0 * (q.Position + 1) / Math.Max(1,q.Count);
        PassageText.Text = q.Passage ?? ""; PromptText.Text = q.Prompt;
        ChoicesPanel.Children.Clear(); _selected = q.Selected; _last = q.Position + 1 == q.Count;
        for (var i=0;i<q.Options.Length;i++)
        {
            var choice = i;
            var button = new Button { Content = $"{(char)('A'+i)}. {q.Options[i]}", Tag = i, HorizontalContentAlignment = HorizontalAlignment.Left,
                Background = i==_selected ? (Brush)new SolidColorBrush(Color.FromRgb(60,184,92)) : new SolidColorBrush(Color.FromRgb(36,54,47)),
                Foreground = i==_selected ? Brushes.Black : Brushes.White,
                BorderBrush = i==_selected ? Brushes.LightGreen : new SolidColorBrush(Color.FromRgb(60,85,70)), BorderThickness = new Thickness(2),
                MinHeight = 56, Margin = new Thickness(0,4,0,4) };
            button.Click += (_,_) => ChoiceRequested?.Invoke(choice);
            ChoicesPanel.Children.Add(button);
        }
        BackButton.IsEnabled=q.Position>0;
        NextButton.Content = _last ? "Finish module when timer ends" : "Next question →"; UpdateNext(); ErrorText.Text="";
    }
    public void SetSelection(int chosen) { _selected=chosen; foreach(Button b in ChoicesPanel.Children) { var active=(int)b.Tag==chosen; b.Background=new SolidColorBrush(active?Color.FromRgb(60,184,92):Color.FromRgb(36,54,47)); b.Foreground=active?Brushes.Black:Brushes.White; } UpdateNext(); }
    public void SetRemaining(TimeSpan remaining) { _timeOver=remaining<=TimeSpan.Zero; TimerLabel.Text=$"⏱ {Math.Max(0,(int)remaining.TotalMinutes):00}:{Math.Max(0,remaining.Seconds):00}"; UpdateNext(); }
    public void ShowError(string error) => ErrorText.Text=error;
    private void UpdateNext() => NextButton.IsEnabled=_selected.HasValue && (!_last || _timeOver);
    private void NextClick(object sender,RoutedEventArgs e) => NextRequested?.Invoke();
    private void BackClick(object sender,RoutedEventArgs e) => BackRequested?.Invoke();
}
