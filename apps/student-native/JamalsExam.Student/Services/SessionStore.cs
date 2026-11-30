using System.IO.IsolatedStorage;
using System.Text.Json;
using JamalsExam.Student.Models;
namespace JamalsExam.Student.Services;
public static class SessionStore
{
    private const string FileName="attempt.json";
    public static void Save(ExamSession session,int position)
    {
        using var store=IsolatedStorageFile.GetUserStoreForAssembly();
        using var stream=new IsolatedStorageFileStream(FileName,System.IO.FileMode.Create,store);
        JsonSerializer.Serialize(stream,new StoredSession(session.Token,session.AttemptId,position));
    }
    public static StoredSession? Load()
    {
        using var store=IsolatedStorageFile.GetUserStoreForAssembly();
        if (!store.FileExists(FileName)) return null;
        using var stream=new IsolatedStorageFileStream(FileName,System.IO.FileMode.Open,store);
        return JsonSerializer.Deserialize<StoredSession>(stream);
    }
    public static void Clear() { using var store=IsolatedStorageFile.GetUserStoreForAssembly();if(store.FileExists(FileName))store.DeleteFile(FileName); }
    public sealed record StoredSession(string Token,string AttemptId,int Position);
}
