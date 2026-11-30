using System.Windows.Controls;
using JamalsExam.Student.Models;
namespace JamalsExam.Student.Views;
public partial class ResultView : UserControl
{
    public ResultView()=>InitializeComponent();
    public void Show(ExamScore s)
    {
        VerdictLabel.Text=s.Result;
        ReadingLabel.Text=$"Reading  {s.Reading:F2}%"; ReadingBar.Value=Math.Clamp((double)s.Reading,0,100);
        WritingLabel.Text=$"Writing  {s.Writing:F2}%"; WritingBar.Value=Math.Clamp((double)s.Writing,0,100);
        MathLabel.Text=$"Math  {s.Math:F2}%"; MathBar.Value=Math.Clamp((double)s.Math,0,100);
        TotalLabel.Text=$"Total  {s.Total:F2}%";
    }
}
