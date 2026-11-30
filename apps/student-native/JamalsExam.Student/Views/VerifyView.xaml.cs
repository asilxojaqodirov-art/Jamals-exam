using System.Windows;
using System.Windows.Controls;
using JamalsExam.Student.Models;
namespace JamalsExam.Student.Views;
public partial class VerifyView : UserControl
{
    public event Action? BackRequested, NextRequested;
    public VerifyView()=>InitializeComponent();
    public void SetSession(ExamSession session)=>Details.Text=$"Name: {session.Name}\nGroup: {session.Group}\nLevel: {session.Level}\nExam: {session.Exam}\nDate: {session.ExamDate}\nTeacher: {session.Teacher}";
    private void BackClick(object sender,RoutedEventArgs e)=>BackRequested?.Invoke();
    private void NextClick(object sender,RoutedEventArgs e)=>NextRequested?.Invoke();
}
