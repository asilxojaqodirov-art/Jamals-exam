using System.Windows;
using System.Windows.Controls;
namespace JamalsExam.Student.Views;
public partial class ChecksView : UserControl
{
    public event Action? ProceedRequested;
    public ChecksView() => InitializeComponent();
    public void SetIdentity(string identity) => IdentityText.Text = identity;
    private void ProceedClick(object sender, RoutedEventArgs e) => ProceedRequested?.Invoke();
}
