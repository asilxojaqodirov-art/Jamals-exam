using System.IO;
namespace JamalsExam.Student.Services;
/// <summary>Local diagnostic record; never includes session tokens, exam codes or raw server responses.</summary>
public static class ClientDiagnostics
{
    private static readonly object Gate=new();
    public static string TestLog=>Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"JamalsExam","TEST-LOG.txt");
    public static string Location=>Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"JamalsExam","client-errors.log");
    public static void Write(string operation,Exception exception)
    {
        try
        {
            lock(Gate)
            {
                Directory.CreateDirectory(Path.GetDirectoryName(Location)!);
                var stack=exception.StackTrace ?? "(no stack available)";
                // Never write Exception.Message: HTTP/server errors may contain sensitive data.
                var record=$"{DateTimeOffset.UtcNow:O} | {operation} | {exception.GetType().Name}{Environment.NewLine}{stack}{Environment.NewLine}";
                File.AppendAllText(Location,record);
                File.AppendAllText(TestLog,record);
            }
        }
        catch(IOException) { /* Do not crash while logging an error. */ }
        catch(UnauthorizedAccessException) { /* No filesystem access. */ }
    }
}
