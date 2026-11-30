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
    public event Action<int>? JumpRequested;
    private ExamQuestion? _current;
    private int? _selected;
    private bool _last;
    private bool _timeOver;
    public ExamView() => InitializeComponent();
    public void SetQuestion(ExamQuestion q, string moduleName, string identity)
    {
        _current=q;
        ModuleLabel.Text = moduleName; IdentityText.Text = identity;
        ProgressLabel.Text = $"Question {q.Position + 1} / {q.Count} - {moduleName}";
        QuestionProgress.Value = 100.0 * (q.Position + 1) / Math.Max(1,q.Count);
        PassageText.Text = q.Passage ?? ""; PromptText.Text = q.Prompt;
        ChoicesPanel.Children.Clear(); _selected = q.Selected is >= 0 and < 4 ? q.Selected : null;
        _last = q.Position + 1 == q.Count;
        for (var i=0;i<4;i++)
        {
            var displayIndex=i;
            // jamals_question returns four options in display order; jamals_answer accepts
            // that display index. The server alone owns option_order -> canonical answer mapping.
            var label=q.Options is { Length: 4 } ? q.Options[i] : null;
            var button = new Button { Content = $"{(char)('A'+i)}. {label ?? "Option not loaded"}", Tag = displayIndex,
                IsEnabled=label!=null, HorizontalContentAlignment=HorizontalAlignment.Left,
                Background = i==_selected ? (Brush)new SolidColorBrush(Color.FromRgb(60,184,92)) : new SolidColorBrush(Color.FromRgb(36,54,47)),
                Foreground = i==_selected ? Brushes.Black : Brushes.White,
                BorderBrush = i==_selected ? Brushes.LightGreen : new SolidColorBrush(Color.FromRgb(60,85,70)), BorderThickness = new Thickness(2),
                MinHeight = 56, Margin = new Thickness(0,4,0,4) };
            button.Click += (_,_) => { if(label==null){ShowError("Option not loaded, retry");return;} ChoiceRequested?.Invoke(displayIndex); };
            ChoicesPanel.Children.Add(button);
        }
        QuestionNavigator.Children.Clear();
        for(var i=0;i<q.Count;i++)
        {
            var position=i;
            var dot=new Button {Content=(i+1).ToString(),MinWidth=34,Padding=new Thickness(7,5,7,5),
                BorderThickness=new Thickness(i==q.Position?2:0),BorderBrush=Brushes.White};
            dot.Click+=(_,_)=>JumpRequested?.Invoke(position);
            QuestionNavigator.Children.Add(dot);
        }
        BackButton.IsEnabled=q.Position>0;
        NextButton.Content = _last ? "Finish module when timer ends" : "Next question →"; UpdateNext(); ErrorText.Text="";
    }
    public bool HasValidOption(int displayIndex)=>_current?.Options is {Length:4} options && displayIndex is >=0 and <4 && options[displayIndex]!=null;
    public void SetSelection(int chosen)
    {
        if(!HasValidOption(chosen)){ShowError("Option not loaded, retry");return;}
        _selected=chosen;
        foreach(Button b in ChoicesPanel.Children)
        {
            var active=b.Tag is int i && i==chosen;
            b.Background=new SolidColorBrush(active?Color.FromRgb(60,184,92):Color.FromRgb(36,54,47));
            b.Foreground=active?Brushes.Black:Brushes.White;
        }
        UpdateNext();
    }
    public void SetRemaining(TimeSpan remaining) { _timeOver=remaining<=TimeSpan.Zero; TimerLabel.Text=$"⏱ {Math.Max(0,(int)remaining.TotalMinutes):00}:{Math.Max(0,remaining.Seconds):00}"; UpdateNext(); }
    public void ShowError(string error) => ErrorText.Text=error;
    private void UpdateNext() => NextButton.IsEnabled=_selected.HasValue && (!_last || _timeOver);
    private void NextClick(object sender,RoutedEventArgs e) => NextRequested?.Invoke();
    private void BackClick(object sender,RoutedEventArgs e) => BackRequested?.Invoke();
}
