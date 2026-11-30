using System.Windows;
using System.Windows.Controls;
namespace JamalsExam.Student.Views;
public partial class ChecksView : UserControl
{
    public event Action? ProceedRequested;
    public event Action? BackRequested;
    public ChecksView() => InitializeComponent();
    public void SetIdentity(string identity) => IdentityText.Text = identity;
    public void SetTransmissionStatus(string text) => TransmissionStatus.Text=text;
    public void SetMicrophoneLevel(int level) { MicBar.Value=level;DeviceStatus.Text="Microphone detected — level shown locally; no audio is transmitted."; }
    public void SetMicrophoneUnavailable() { MicBar.Value=0;DeviceStatus.Text="Microphone unavailable — not penalized; proctor review only."; }
    private void BackClick(object sender,RoutedEventArgs e)=>BackRequested?.Invoke();
    private void ProceedClick(object sender, RoutedEventArgs e) => ProceedRequested?.Invoke();
}
