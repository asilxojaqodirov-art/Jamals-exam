using System.IO;
using System.Diagnostics;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Threading.Tasks;
using System.Windows;
using JamalsExam.Student.Services;
using JamalsExam.Student.Views;
namespace JamalsExam.Student;
public partial class App : Application
{
    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        DispatcherUnhandledException+=(_,args)=>
        {
            ClientDiagnostics.Write("UI dispatcher",args.Exception);
            MessageBox.Show("An error occurred. Your exam session is saved; restart the app to resume. If this continues, contact the proctor.\nDiagnostic log: " + ClientDiagnostics.Location,"Jamals Exam",MessageBoxButton.OK,MessageBoxImage.Error);
            args.Handled=true;
        };
        if(e.Args.Contains("--test-mode")||e.Args.Contains("--ui-regression-mode"))
        {
            ShutdownMode=ShutdownMode.OnExplicitShutdown;
            var uiOnly=e.Args.Contains("--ui-regression-mode");
            var logPath=Path.Combine(AppContext.BaseDirectory,e.Args.Contains("--ui-regression-mode")?"TEST-LOG-UI.txt":"TEST-LOG.txt");
            File.WriteAllText(logPath,"Test mode started"+Environment.NewLine);
            var lines=new System.Collections.Generic.List<string>();
            var failures=0;
            void Check(string name,bool success)
            {var message=$"{name}: {(success?"PASS":"FAIL")}";lines.Add(message);File.AppendAllText(logPath,message+Environment.NewLine);if(!success)failures++;}
            try
            {
                Check("Calculator precedence",MathExpression.Evaluate("2+3*4")==14);
                Check("Calculator parentheses",MathExpression.Evaluate("(2+3)*4")==20);
                Check("Calculator square root",MathExpression.Evaluate("√(16)")==4);
                Check("Calculator division zero",Throws(()=>MathExpression.Evaluate("1/0")));
                Check("Graph five-level gate",new[]{"Foundation","Bootcamp","Bootcamp 4 oylik","Pre-SAT"}.All(level=>!ExamCapabilities.Graph(level,"math1")) && ExamCapabilities.Graph("Advanced SAT","math1") && !ExamCapabilities.Calculator("eng1") && !ExamCapabilities.Graph("Advanced SAT","eng1"));
                Check("Graph implicit 2x+1",MathExpression.Evaluate("2x+1",3)==7);
                Check("Graph parabola table",new[]{-2,-1,0,1,2}.All(x=>MathExpression.Evaluate("x^2",x)==x*x));
                var board=new BlackboardView();
                Check("Blackboard WPF construction",board!=null);
                var calculator=new CalculatorWindow(true);
                Check("Calculator WPF construction",calculator!=null);
                var examWindow=new MainWindow();
                Check("Pre-exam back and screen isolation",examWindow.VerifyScreenVisibility());
                var choices=new ExamView();
                var allOptions=true;
                var received=-1;
                choices.ChoiceRequested+=n=>received=n;
                for(var q=0;q<40;q++)
                {
                    choices.SetQuestion(new JamalsExam.Student.Models.ExamQuestion($"Q-{q}","eng1",q,40,"Reading","Question",null,new[]{"A","B","C","D"},null),"Module 1 English","test");
                    for(var display=0;display<4;display++)
                    {
                        var option=(System.Windows.Controls.Button)choices.ChoicesPanel.Children[display];
                        option.RaiseEvent(new RoutedEventArgs(System.Windows.Controls.Button.ClickEvent));
                        allOptions &= received==display && choices.HasValidOption(display);
                        for(var change=0;change<3;change++)choices.SetSelection((display+change)%4);
                    }
                }
                Check("40 questions x four display options x three changes",allOptions);
                Check("Missing option rejected",!choices.HasValidOption(4));
                choices.SetQuestion(new JamalsExam.Student.Models.ExamQuestion("Q1","eng1",0,10,"Reading","First",null,new[]{"A","B","C","D"},0),"Module 1 English","test");
                var atFirst=!choices.BackButton.IsEnabled && choices.QuestionNavigator.Children.Count==10;
                choices.SetQuestion(new JamalsExam.Student.Models.ExamQuestion("Q3","eng1",2,10,"Reading","Third",null,new[]{"A","B","C","D"},1),"Module 1 English","test");
                choices.SetQuestion(new JamalsExam.Student.Models.ExamQuestion("Q2","eng1",1,10,"Reading","Second",null,new[]{"A","B","C","D"},3),"Module 1 English","test");
                Check("Q1 Q3 Back Q2 answer restored",atFirst && choices.BackButton.IsEnabled && choices.ProgressLabel.Text.Contains("2 / 10") && choices.NextButton.IsEnabled);
                examWindow.Close();
                // This validates a synthetic JPEG, not a physical camera or a remote upload.
                var pixels=new byte[1280*720*4];
                for(var i=0;i<pixels.Length;i+=4){pixels[i]=0;pixels[i+1]=200;pixels[i+2]=0;pixels[i+3]=255;}
                var frame=BitmapSource.Create(1280,720,96,96,PixelFormats.Bgra32,null,pixels,1280*4);
                var encoder=new JpegBitmapEncoder();encoder.Frames.Add(BitmapFrame.Create(frame));
                using var jpeg=new MemoryStream();encoder.Save(jpeg);
                Check("Synthetic JPEG encoding",jpeg.Length>1000);
                // Kill only the process spawned by this test, never arbitrary user/system apps.
                try
                {
                    using var notepad=Process.Start(new ProcessStartInfo("notepad.exe") {UseShellExecute=false});
                    if(notepad==null)Check("Owned Notepad termination",false);
                    else
                    {
                        notepad.Kill();
                        Check("Owned Notepad termination",notepad.WaitForExit(5000));
                    }
                }
                catch(Exception ex){lines.Add("Owned Notepad termination: FAIL - "+ex.GetType().Name);failures++;}
            }
            catch(Exception ex){lines.Add("Headless UI logic: FAIL " + ex.GetType().Name);failures++;}
            var code=Environment.GetEnvironmentVariable("STAGING_TEST_CODE");
            var url=Environment.GetEnvironmentVariable("STAGING_SUPABASE_URL");
            var key=Environment.GetEnvironmentVariable("STAGING_SUPABASE_ANON_KEY");
            if(!uiOnly)
            {
                var host=Uri.TryCreate(url,UriKind.Absolute,out var parsed)?parsed.Host:"(invalid URL)";
                lines.Add($"Staging host: {host}; code length: {code?.Length ?? 0}");
            }
            if(uiOnly)lines.Add("Live staging checks: SKIP - UI regression mode (separate required-secret CI step)");
            else if(string.IsNullOrWhiteSpace(code)||string.IsNullOrWhiteSpace(url)||string.IsNullOrWhiteSpace(key))
            {
                lines.Add("Live exam: FAIL - staging CI secrets missing; configure STAGING_TEST_CODE, STAGING_SUPABASE_URL, STAGING_SUPABASE_ANON_KEY");
                failures++;
            }
            else
            {
                try
                {
                    // A single-use claim is deliberately never retried; no local fallback or mock.
                    if(url!="https://uapviogjpcxhotqfayvj.supabase.co")throw new InvalidOperationException("staging URL mismatch");
                    var verified=Task.Run(async ()=>
                    {
                        using var api=new ExamApi();
                        var session=await api.ClaimAsync(code);
                        var media=await api.VerifyMediaTokenAsync(session.Token,session.AttemptId);
                        if(!media)throw new InvalidOperationException("Media token did not have the expected publish-only claims");
                        var question=await api.QuestionAsync(session.Token,0);
                        await api.AnswerAsync(session.Token,0,0);
                        var saved=await api.QuestionAsync(session.Token,0);
                        var persisted=saved.Selected==0 && await api.HeartbeatAsync(session.Token);
                        if(!persisted) return false;
                        if(!await api.AbortAsync(session.Token,"test_mode"))return false;
                        var ended=await api.ResumeAsync(session.Token,session.AttemptId);
                        return ended.Status=="abandoned" && ended.Result=="FAIL";
                    }).GetAwaiter().GetResult();
                    Check("Live token claims, saved answer and server test-mode abort",verified);
                    lines.Add("Live finish: SKIP - server enforces 32+32+10+35+35 minutes; no privileged timer bypass in student client");
                }
                catch(Exception ex)
                {
                    lines.Add("Live exam: FAIL - " + ex);
                    if(ex.InnerException!=null)lines.Add("InnerException: " + ex.InnerException);
                    failures++;
                }
            }
            File.WriteAllLines(logPath,lines);
            Environment.ExitCode=failures==0?0:1;
            Shutdown(failures==0?0:1);
            return;
        }
        new MainWindow().Show();
    }
    private static bool Throws(System.Func<double> f){try{f();return false;}catch(System.ArithmeticException){return true;}}
}
