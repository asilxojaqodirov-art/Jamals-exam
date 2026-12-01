using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Threading;
using JamalsExam.Student.Models;
using JamalsExam.Student.Services;
using Microsoft.Win32;
using WinForms = System.Windows.Forms;

namespace JamalsExam.Student.Views;
public partial class MainWindow : Window
{
    private readonly ExamApi? _api;
    private ExamSession? _session;
    private ExamQuestion? _question;
    private int _position;
    private bool _busy;
    private bool _allowClose;
    private string? _claimedCode;
    private readonly MicrophoneMeter _microphone=new();
    private bool _microphoneReady;
    private readonly DispatcherTimer _clock=new() {Interval=TimeSpan.FromSeconds(1)};
    private readonly DispatcherTimer _heartbeat=new() {Interval=TimeSpan.FromSeconds(5)};
    private readonly DispatcherTimer _environment=new() {Interval=TimeSpan.FromSeconds(5)};
    private HwndSource? _source;
    private const int HotkeyId=0x6A31, WmHotkey=0x0312, VkSnapshot=0x2C;
    [DllImport("user32.dll",SetLastError=true)] private static extern bool RegisterHotKey(IntPtr hwnd,int id,uint modifiers,uint virtualKey);
    [DllImport("user32.dll",SetLastError=true)] private static extern bool UnregisterHotKey(IntPtr hwnd,int id);
    public MainWindow()
    {
        InitializeComponent();
        Login.StartRequested+=StartAsync;
        Verify.BackRequested+=()=>ShowOnly(Login);
        Verify.NextRequested+=()=>ShowOnly(Instructions);
        Instructions.BackRequested+=()=>ShowOnly(Verify);
        Instructions.NextRequested+=()=>ShowOnly(Checks);
        Checks.BackRequested+=()=>ShowOnly(Instructions);
        Checks.ProceedRequested+=async ()=>await LoadScreenAsync();
        Exam.ChoiceRequested+=async choice=>await ChooseAsync(choice);
        Exam.NextRequested+=async ()=>await NextAsync();
        Exam.BackRequested+=async ()=>await BackAsync();
        Exam.JumpRequested+=async position=>await JumpAsync(position);
        _clock.Tick+=async (_,_)=>await TickAsync(); _heartbeat.Tick+=async (_,_)=>await BeatAsync();
        _environment.Tick+=(_,_)=>CheckEnvironment();
        _clock.Start();_environment.Start();
        Blackboard.CloseRequested+=()=>SetBlackboard(false);
        Blackboard.ExpandedChanged+=expanded=>{if(Blackboard.Visibility!=Visibility.Visible)return;Exam.Visibility=expanded?Visibility.Collapsed:Visibility.Visible;BlackboardWidth.Width=expanded?new GridLength(1,GridUnitType.Star):new GridLength(420);};
        SourceInitialized+=(_,_)=>{_source=HwndSource.FromHwnd(new WindowInteropHelper(this).Handle);_source.AddHook(HotkeyHook);RegisterHotKey(_source.Handle,HotkeyId,0,VkSnapshot);};
        Closing+=async (_,e)=>
        {
            if(_allowClose||_session==null||_session.Status!="in_progress")return;
            e.Cancel=true;
            _allowClose=true;
            try
            {
                if(_api==null||!await _api.AbortAsync(_session.Token,"window_close"))throw new InvalidOperationException("Abort was not confirmed by the staging server");
                SessionStore.Clear();_heartbeat.Stop();_session=null;
                ClientDiagnostics.Write("ABORTED via window close",new OperationCanceledException());
                Close();
            }
            catch(Exception ex)
            {
                _allowClose=false;
                ClientDiagnostics.Write("Abort failed",ex);
                ConnectionStatus.Text="Could not confirm exam end. Reconnecting; contact a proctor.";
            }
        };
        Closed+=(_,_)=>{_clock.Stop();_heartbeat.Stop();_environment.Stop();if(_source!=null){UnregisterHotKey(_source.Handle,HotkeyId);_source.RemoveHook(HotkeyHook);} _api?.Dispose();_microphone.Dispose();};
        try { _api=new ExamApi(); } catch(InvalidOperationException ex) {Login.ShowError(ex.Message);ConnectionStatus.Text="STAGING · Configuration required";}
        TryClearClipboard();
        Loaded+=async (_,_)=>await ResumeAsync();
    }
    private IntPtr HotkeyHook(IntPtr hwnd,int msg,IntPtr wParam,IntPtr lParam,ref bool handled)
    { if(msg==WmHotkey && wParam.ToInt32()==HotkeyId) {handled=true;return IntPtr.Zero;} return IntPtr.Zero; }
    private static void TryClearClipboard() { try {Clipboard.Clear();} catch(ExternalException) { } }
    protected override void OnActivated(EventArgs e) {base.OnActivated(e);TryClearClipboard();}
    private void WindowKeyDown(object sender,KeyEventArgs e)
    {
        if((Keyboard.Modifiers&(ModifierKeys.Control|ModifierKeys.Windows))!=0 &&
           (e.Key is Key.C or Key.V or Key.X or Key.P or Key.S or Key.U) || e.Key is Key.F12 or Key.Snapshot)
        { e.Handled=true;TryClearClipboard(); }
    }
    internal bool VerifyScreenVisibility()
    {
        ShowOnly(Checks);
        var checksOnly=Checks.Visibility==Visibility.Visible && Exam.Visibility==Visibility.Collapsed;
        ShowOnly(Break);
        var breakOnly=Break.Visibility==Visibility.Visible && Exam.Visibility==Visibility.Collapsed && Blackboard.Visibility==Visibility.Collapsed;
        ShowOnly(Result);
        var resultOnly=Result.Visibility==Visibility.Visible && Exam.Visibility==Visibility.Collapsed;
        Login.CodeInput.Text="TESTCODE";
        ShowOnly(Verify);
        var verifyOnly=Verify.Visibility==Visibility.Visible && Login.Visibility==Visibility.Collapsed && Exam.Visibility==Visibility.Collapsed;
        ShowOnly(Login);
        var loginRestored=Login.Visibility==Visibility.Visible && Login.CodeInput.Text=="TESTCODE";
        ShowOnly(Verify);ShowOnly(Instructions);ShowOnly(Verify);ShowOnly(Instructions);ShowOnly(Checks);ShowOnly(Instructions);
        var preExamBack=Instructions.Visibility==Visibility.Visible && Login.CodeInput.Text=="TESTCODE";
        return checksOnly&&breakOnly&&resultOnly&&verifyOnly&&loginRestored&&preExamBack;
    }
    private void ShowOnly(FrameworkElement view)
    {
        foreach(var screen in new FrameworkElement[]{Login,Verify,Instructions,Checks,Exam,Break,Result})screen.Visibility=screen==view?Visibility.Visible:Visibility.Collapsed;
        WatermarkLayer.Visibility=view==Exam?Visibility.Visible:Visibility.Collapsed;
        BlackboardButton.Visibility=view==Exam?Visibility.Visible:Visibility.Collapsed;
        CalculatorButton.Visibility=view==Exam && _session!=null && ExamCapabilities.Calculator(_session.Module)?Visibility.Visible:Visibility.Collapsed;
        if(view!=Exam)SetBlackboard(false);
    }
    private async void StartAsync(string code)
    {
        if(_api==null) {Login.ShowError("Staging public-key configuration is missing.");return;}
        if(_session!=null)
        {
            if(code==_claimedCode){ShowOnly(Verify);return;}
            Login.ShowError("This code was already claimed. Return with the original code or contact a proctor.");return;
        }
        if(_busy || !System.Text.RegularExpressions.Regex.IsMatch(code,@"^[A-HJ-NP-Z2-9]{8}$")) {Login.ShowError("Xatolik yuz berdi, proktorga murojaat qiling / An error occurred, contact proctor");return;}
        _busy=true;Login.SetBusy(true);
        try { _session=await _api.ClaimAsync(code); _claimedCode=code; _position=0;SessionStore.Save(_session,_position);Verify.SetSession(_session);Checks.SetIdentity($"{_session.Name} · {_session.Group} · {_session.Level} · {_session.Exam} · {_session.ExamDate} · {_session.Teacher}");_microphoneReady=_microphone.TryOpen();if(!_microphoneReady)Checks.SetMicrophoneUnavailable();ShowOnly(Verify);_heartbeat.Start();ConnectionStatus.Text="STAGING · Connected";CheckEnvironment();
            var tokenService=await _api.MediaTokenAvailableAsync(_session.Token);
            Checks.SetTransmissionStatus(tokenService?"Media token service responded; native transmission is not implemented — heartbeat only.":"Live transmission not configured — heartbeat only; no camera penalty."); }
        catch(Exception ex) { Login.ShowError("Xatolik yuz berdi, proktorga murojaat qiling / An error occurred, contact proctor"); }
        finally {_busy=false;}
    }
    private async Task ResumeAsync()
    {
        if(_api==null) return;
        try
        {
            var stored=SessionStore.Load();if(stored==null)return;
            _session=await _api.ResumeAsync(stored.Token,stored.AttemptId);_position=stored.Position;
            if(_session.Status!="in_progress") {SessionStore.Clear();Login.ShowError("Your previous attempt was submitted. Ask a proctor for the result.");return;}
            _heartbeat.Start();await LoadScreenAsync();
        }
        catch {SessionStore.Clear();Login.ShowError("Unable to resume. Contact the proctor; do not reuse the code.");}
    }
    private async Task LoadScreenAsync()
    {
        if(_api==null||_session==null)return;
        if(_session.Module=="break") {ShowOnly(Break);return;}
        try
        {
            _question=await _api.QuestionAsync(_session.Token,_position);
            Exam.SetQuestion(_question,ModuleTitle(_session.Module),$"{_session.Name} · {_session.Group} · {_session.Exam} · {_session.Teacher}");
            Blackboard.Open(_session.AttemptId,_session.Module,_position);
            ShowOnly(Exam);DrawWatermark();
        }
        catch(Exception ex) {ClientDiagnostics.Write("Load question",ex);Exam.ShowError("Question unavailable. Contact the proctor.");}
    }
    private void OpenCalculator(object sender,RoutedEventArgs e)
    {
        if(_session==null || !ExamCapabilities.Calculator(_session.Module))return;
        var graph=ExamCapabilities.Graph(_session.Level,_session.Module);
        new CalculatorWindow(graph){Owner=this}.Show();
    }
    private void ToggleBlackboard(object sender,RoutedEventArgs e)=>SetBlackboard(Blackboard.Visibility!=Visibility.Visible);
    private void SetBlackboard(bool open)
    {
        if(!open)Blackboard.Save();
        Blackboard.Visibility=open?Visibility.Visible:Visibility.Collapsed;
        BlackboardWidth.Width=new GridLength(open?420:0);
        if(_session!=null && _question!=null && open)Blackboard.Open(_session.AttemptId,_session.Module,_position);
        if(open && _session?.Module!="break")Exam.Visibility=Visibility.Visible;
    }
    private static string ModuleTitle(string module)=>module switch {"eng1"=>"Reading & Writing · Module 1","eng2"=>"Reading & Writing · Module 2","math1"=>"Math · Module 1","math2"=>"Math · Module 2",_=>"Exam"};
    private async Task ChooseAsync(int choice)
    {
        if(_busy||_api==null||_session==null||_question==null)return;
        if(!Exam.HasValidOption(choice))
        {
            Exam.ShowError("Option not loaded, retry");
            ClientDiagnostics.Write("Option not loaded question " + _question.Id,new InvalidOperationException("Invalid display index"));
            return;
        }
        _busy=true;
        try {await _api.AnswerAsync(_session.Token,_position,choice);Exam.SetSelection(choice);}
        catch(Exception ex) {ClientDiagnostics.Write("Save answer",ex);Exam.ShowError("Answer not saved. Retry or contact a proctor.");}
        finally {_busy=false;}
    }
    private async Task JumpAsync(int target)
    {
        if(_busy||_session==null||_question==null||target==_position||target<0||target>=_question.Count)return;
        _busy=true;
        try
        {
            Blackboard.Save();
            var previous=_position;
            _position=target;
            await LoadScreenAsync();
            if(_question?.Position!=target){_position=previous;return;}
            SessionStore.Save(_session,_position);
        }
        catch(Exception ex){ClientDiagnostics.Write("Question navigator",ex);Exam.ShowError("Question unavailable. Retry or contact proctor.");}
        finally{_busy=false;}
    }
    private async Task BackAsync()
    {
        if(_busy||_session==null||_position<=0)return;
        _busy=true;
        try
        {
            Blackboard.Save();
            var previous=_position;
            _position--;
            await LoadScreenAsync();
            if(_question?.Position!=_position){_position=previous;return;}
            SessionStore.Save(_session,_position);
        }
        catch(Exception ex){ClientDiagnostics.Write("Back question",ex);Exam.ShowError("Could not open the previous question. Contact the proctor.");}
        finally{_busy=false;}
    }
    private async Task NextAsync()
    {
        if(_busy||_api==null||_session==null||_question==null)return;
        _busy=true;
        try
        {
            if(_position+1<_question.Count)
            {
                Blackboard.Save();
                var previous=_position;
                _position++;
                await LoadScreenAsync();
                if(_question?.Position!=_position){_position=previous;return;}
                SessionStore.Save(_session,_position);
                return;
            }
            if(Remaining(_session)<=TimeSpan.Zero){_busy=false;await CompleteModuleAsync();return;}
            else Exam.ShowError("Module timer is still running. Review your answers or wait for the timer.");
        }
        catch(Exception ex) {ClientDiagnostics.Write("Next question",ex);Exam.ShowError("Could not load the next question. Contact a proctor.");}
        finally {_busy=false;}
    }
    private async Task CompleteModuleAsync()
    {
        if(_busy||_api==null||_session==null)return;
        _busy=true;
        try
        {
            if(_session.Module=="math2")
            {
                var score=await _api.SubmitAsync(_session.Token);
                SessionStore.Clear();_heartbeat.Stop();Result.Show(score);ShowOnly(Result);
            }
            else
            {
                await _api.AdvanceAsync(_session.Token);
                _session=await _api.ResumeAsync(_session.Token,_session.AttemptId);
                _position=0;SessionStore.Save(_session,0);await LoadScreenAsync();
            }
        }
        catch { Exam.ShowError("Timer ended, but server advance failed. Retrying; contact a proctor if it persists."); }
        finally { _busy=false; }
    }
    private static TimeSpan Remaining(ExamSession s)
    {
        var length=s.Module switch {"eng1" or "eng2"=>TimeSpan.FromMinutes(32),"math1" or "math2"=>TimeSpan.FromMinutes(35),"break"=>TimeSpan.FromMinutes(10),_=>TimeSpan.Zero};
        return length-(DateTimeOffset.UtcNow-s.ModuleStartedAt);
    }
    private async Task TickAsync()
    {
        if(_session==null)return;
        if(Checks.Visibility==Visibility.Visible && _microphoneReady)Checks.SetMicrophoneLevel(_microphone.Level);
        var remaining=Remaining(_session);
        if(_session.Module=="break") {Break.SetRemaining(remaining);if(remaining<=TimeSpan.Zero && !_busy && _api!=null)
        { _busy=true;try {await _api.AdvanceAsync(_session.Token);_session=await _api.ResumeAsync(_session.Token,_session.AttemptId);_position=0;SessionStore.Save(_session,0);await LoadScreenAsync();}catch{Break.ShowError("Still waiting for the server break timer. Retrying…");}finally{_busy=false;} } }
        else {Exam.SetRemaining(remaining);if(remaining<=TimeSpan.Zero && _question!=null && !_busy)await CompleteModuleAsync();}
        if(DateTimeOffset.UtcNow.Second%10==0 && WatermarkLayer.Visibility==Visibility.Visible)DrawWatermark();
    }
    private async Task BeatAsync()
    {
        if(_session==null||_api==null)return;
        try {ConnectionStatus.Text=await _api.HeartbeatAsync(_session.Token)?"STAGING · Connected":"STAGING · Session inactive";}
        catch {ConnectionStatus.Text="STAGING · Reconnecting";}
    }
    private void DrawWatermark()
    {
        WatermarkLayer.Children.Clear();if(_session==null||_question==null)return;
        var stamp=$"{_session.Name} | {_session.Code} | {DateTime.Now:HH:mm:ss} | {_question.Id}";
        var offset=(DateTimeOffset.UtcNow.ToUnixTimeSeconds()/10%3)*28;
        for(var row=0;row<5;row++)for(var col=0;col<4;col++)
        {
            var text=new TextBlock {Text=stamp,FontSize=13,Foreground=Brushes.LightGreen,RenderTransform=new RotateTransform(-12),Width=430,TextTrimming=TextTrimming.CharacterEllipsis};
            Canvas.SetLeft(text,col*430+offset-80);Canvas.SetTop(text,row*155+offset);WatermarkLayer.Children.Add(text);
        }
    }
    private void CheckEnvironment()
    {
        if(_session==null)return;
        if(WinForms.Screen.AllScreens.Length>1) ConnectionStatus.Text="Second monitor detected — disconnect it; proctor review";
        // Never kill arbitrary system/user processes. This warning is local evidence only.
        if(Process.GetProcessesByName("notepad").Length>0) ConnectionStatus.Text="Another app detected — close it; proctor review";
        try {var bios=Registry.GetValue(@"HKEY_LOCAL_MACHINE\HARDWARE\DESCRIPTION\System\BIOS","SystemManufacturer","")?.ToString()??"";
            if(new[]{"vmware","virtualbox","qemu","hyper-v"}.Any(x=>bios.Contains(x,StringComparison.OrdinalIgnoreCase))) ConnectionStatus.Text="Virtual environment suspected — proctor review";
        } catch { /* lack of registry access is not a penalty */ }
    }
}
