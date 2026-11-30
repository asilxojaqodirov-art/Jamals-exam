using System.IO;
using System.Windows;
using JamalsExam.Student.Services;
using JamalsExam.Student.Views;
namespace JamalsExam.Student;
public partial class App : Application
{
    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        if(e.Args.Contains("--test-mode"))
        {
            ShutdownMode=ShutdownMode.OnExplicitShutdown;
            var lines=new System.Collections.Generic.List<string>();
            var failures=0;
            void Check(string name,bool success)
            {lines.Add($"{name}: {(success?"PASS":"FAIL")}");if(!success)failures++;}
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
            }
            catch(Exception ex){lines.Add("Headless UI logic: FAIL " + ex.GetType().Name);failures++;}
            lines.Add("Integration and physical devices: NOT RUN (no staging code or hardware in CI)");
            File.WriteAllLines(Path.Combine(AppContext.BaseDirectory,"TEST-LOG.txt"),lines);
            Environment.ExitCode=failures==0?0:1;
            Shutdown(failures==0?0:1);
            return;
        }
        new MainWindow().Show();
    }
    private static bool Throws(System.Func<double> f){try{f();return false;}catch(System.ArithmeticException){return true;}}
}
