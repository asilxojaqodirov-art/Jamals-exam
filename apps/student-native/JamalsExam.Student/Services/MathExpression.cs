using System.Globalization;
namespace JamalsExam.Student.Services;
/// <summary>Offline recursive-descent arithmetic and graph-function evaluator.</summary>
public sealed class MathExpression
{
    private readonly string _input;private readonly double _x;private int _at;
    private MathExpression(string expression,double x){_input=expression.Replace(" ","").Replace("×","*").Replace("÷","/").Replace("−","-").Replace("√","sqrt");_x=x;}
    public static double Evaluate(string expression,double x=0)
    {
        var parser=new MathExpression(expression,x);var result=parser.Sum();
        if(parser._at!=parser._input.Length||!double.IsFinite(result))throw new ArithmeticException("Error");
        return result;
    }
    private bool Eat(char c){if(_at<_input.Length&&_input[_at]==c){_at++;return true;}return false;}
    private double Sum(){var v=Product();while(true){if(Eat('+'))v+=Product();else if(Eat('-'))v-=Product();else return v;}}
    private double Product(){var v=Signed();while(true){if(Eat('*'))v*=Signed();else if(Eat('/'))v/=Signed();else if(_at<_input.Length && (_input[_at]=='x'||_input[_at]=='('))v*=Signed();else return v;}}
    private double Signed(){if(Eat('+'))return Signed();if(Eat('-'))return -Signed();return Power();}
    private double Power(){var v=Atom();if(Eat('^'))v=Math.Pow(v,Signed());return v;}
    private double Atom()
    {
        if(Eat('(')){var v=Sum();if(!Eat(')'))throw new ArithmeticException("Error");return v;}
        if(Eat('x'))return _x;
        var start=_at;
        while(_at<_input.Length&&(char.IsDigit(_input[_at])||_input[_at]=='.'))_at++;
        if(_at>start){if(double.TryParse(_input[start.._at],NumberStyles.Float,CultureInfo.InvariantCulture,out var n))return n;throw new ArithmeticException("Error");}
        while(_at<_input.Length&&char.IsLetter(_input[_at]))_at++;
        if(_at==start)throw new ArithmeticException("Error");
        var func=_input[start.._at];if(!Eat('('))throw new ArithmeticException("Error");
        var arg=Sum();if(!Eat(')'))throw new ArithmeticException("Error");
        return func switch {"sin"=>Math.Sin(arg),"cos"=>Math.Cos(arg),"tan"=>Math.Tan(arg),"sqrt"=>Math.Sqrt(arg),"abs"=>Math.Abs(arg),"log"=>Math.Log10(arg),_=>throw new ArithmeticException("Error")};
    }
}
