namespace JamalsExam.Student.Models;
public sealed record ExamSession(string Token, string AttemptId, string Name, string Code,
    string Group, string Level, string Exam, string Teacher, string Module, DateTimeOffset ModuleStartedAt,
    string Status = "in_progress", string? Result = null, string ExamDate = "");
public sealed record ExamQuestion(string Id,string Module,int Position,int Count,string Section,string Prompt,
    string? Passage,string[] Options,int? Selected);
public sealed record ExamScore(string Result,decimal Reading,decimal Writing,decimal Math,decimal Total);
