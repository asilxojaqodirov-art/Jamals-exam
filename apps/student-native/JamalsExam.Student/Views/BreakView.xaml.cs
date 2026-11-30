using System.Windows.Controls;
namespace JamalsExam.Student.Views;
public partial class BreakView : UserControl
{
    public BreakView() => InitializeComponent();
    public void SetRemaining(TimeSpan remaining) { Countdown.Text=$"{Math.Max(0,(int)remaining.TotalMinutes):00}:{Math.Max(0,remaining.Seconds):00}"; Ring.Opacity=Math.Max(.15,Math.Min(1,remaining.TotalSeconds/600)); }
    public void ShowError(string text)=>ErrorText.Text=text;
}
