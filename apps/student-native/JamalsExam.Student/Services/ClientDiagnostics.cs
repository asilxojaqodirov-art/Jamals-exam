using System.IO;
namespace JamalsExam.Student.Services;
/// <summary>Local diagnostic record; never includes session tokens, exam codes or raw server responses.</summary>
public static class ClientDiagnostics
{
    private static readonly object Gate=new();
    public static string Location=>Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"JamalsExam","client-errors.log");
    public static void Write(string operation,Exception exception)
    {
        try
        {
            lock(Gate)
            {
                Directory.CreateDirectory(Path.GetDirectoryName(Location)!);
                File.AppendAllText(Location,$"{DateTimeOffset.UtcNow:O} | {operation} | {exception.GetType().Name}{Environment.NewLine}");
            }
        }
        catch(IOException) { /* Do not crash while logging an error. */ }
        catch(UnauthorizedAccessException) { /* No filesystem access. */ }
    }
}
