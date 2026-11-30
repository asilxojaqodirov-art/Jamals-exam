namespace JamalsExam.Student.Services;
public static class ExamCapabilities
{
    public static bool Calculator(string module)=>module is "math1" or "math2";
    public static bool Graph(string level,string module)=>level=="Advanced SAT" && Calculator(module);
}
