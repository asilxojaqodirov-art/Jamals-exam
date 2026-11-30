using System.Windows;
using System.Windows.Controls;
namespace JamalsExam.Student.Views;
public partial class InstructionsView : UserControl
{
    public event Action? BackRequested, NextRequested;
    public InstructionsView()=>InitializeComponent();
    private void BackClick(object sender,RoutedEventArgs e)=>BackRequested?.Invoke();
    private void NextClick(object sender,RoutedEventArgs e)=>NextRequested?.Invoke();
}
