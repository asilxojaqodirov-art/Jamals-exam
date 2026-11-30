using System.Windows;
using System.Windows.Controls;
namespace JamalsExam.Student.Views;
public partial class LoginView : UserControl
{
    public event Action<string>? StartRequested;
    public LoginView() => InitializeComponent();
    private void StartClick(object sender, RoutedEventArgs e) => StartRequested?.Invoke(CodeInput.Text.Trim());
    public void ShowError(string text) { ErrorText.Text = text; StartButton.IsEnabled = true; }
    public void SetBusy(bool busy) { StartButton.IsEnabled = !busy; ErrorText.Text = ""; }
}
