using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using JamalsExam.Student.Models;

namespace JamalsExam.Student.Services;
/// <summary>Only the public staging key is accepted. All decisions remain in database RPCs.</summary>
public sealed class ExamApi : IDisposable
{
    private readonly HttpClient _http = new() { Timeout = TimeSpan.FromSeconds(15) };
    private readonly string _endpoint;
    private readonly string _functionsEndpoint;
    public ExamApi()
    {
        var url = Environment.GetEnvironmentVariable("JAMALS_SUPABASE_URL") ?? "https://uapviogjpcxhotqfayvj.supabase.co";
        // Staging anon JWT is intentionally public; no privileged credential is included.
        var key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVhcHZpb2dqcGN4aG90cWZheXZqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NzIyMDgsImV4cCI6MjExMTU0ODIwOH0._7BOCZZzA3hcCm-qLMs9vmU5QkPiSSbeIircHlRKjCI";
        if (!Uri.TryCreate(url,UriKind.Absolute,out var uri) || uri.Scheme != Uri.UriSchemeHttps || uri.Host != "uapviogjpcxhotqfayvj.supabase.co")
            throw new InvalidOperationException("Only the isolated staging endpoint is supported in this build.");
        _endpoint = uri.ToString().TrimEnd('/')+"/rest/v1/rpc/";
        _functionsEndpoint = uri.ToString().TrimEnd('/')+"/functions/v1/livekit-token";
        _http.DefaultRequestHeaders.Add("apikey",key);
        _http.DefaultRequestHeaders.Authorization=new AuthenticationHeaderValue("Bearer",key);
    }
    private async Task<JsonDocument> PostAsync(string rpc,object parameters,CancellationToken ct=default)
    {
        using var request=new HttpRequestMessage(HttpMethod.Post,_endpoint+rpc) {
            Content=new StringContent(JsonSerializer.Serialize(parameters),Encoding.UTF8,"application/json") };
        using var response=await _http.SendAsync(request,ct);
        var text=await response.Content.ReadAsStringAsync(ct);
        if (!response.IsSuccessStatusCode) throw new HttpRequestException($"Exam service rejected {rpc} ({(int)response.StatusCode}).");
        return JsonDocument.Parse(text);
    }
    private async Task PostVoidAsync(string rpc,object parameters,CancellationToken ct=default)
    {
        using var request=new HttpRequestMessage(HttpMethod.Post,_endpoint+rpc) {
            Content=new StringContent(JsonSerializer.Serialize(parameters),Encoding.UTF8,"application/json") };
        using var response=await _http.SendAsync(request,ct);
        if(!response.IsSuccessStatusCode)
            throw new HttpRequestException($"Exam service rejected {rpc} ({(int)response.StatusCode}).");
        // PostgreSQL void RPCs can return an empty response body. Do not JSON-parse it.
    }
    private static string Str(JsonElement e,string property,string fallback="") =>
        e.TryGetProperty(property,out var value)&&value.ValueKind!=JsonValueKind.Null?value.ToString():fallback;
    private static DateTimeOffset Started(JsonElement e) => DateTimeOffset.TryParse(Str(e,"module_started_at"),out var result)?result:DateTimeOffset.UtcNow;
    public async Task<ExamSession> ClaimAsync(string code,CancellationToken ct=default)
    {
        using var json=await PostAsync("jamals_claim",new { p_code=code },ct);var e=json.RootElement;
        if (Str(e,"ok")!="True") throw new InvalidOperationException(Str(e,"error","Code unavailable"));
        return new ExamSession(Str(e,"token"),Str(e,"attempt_id"),Str(e,"name"),Str(e,"code"),Str(e,"group"),Str(e,"level"),Str(e,"exam"),Str(e,"teacher"),Str(e,"module"),Started(e),ExamDate:Str(e,"date"));
    }
    public async Task<ExamSession> ResumeAsync(string token,string attemptId,CancellationToken ct=default)
    {
        using var json=await PostAsync("jamals_resume",new { p_token=token },ct);var e=json.RootElement;
        return new ExamSession(token,attemptId,Str(e,"name"),Str(e,"code"),Str(e,"group"),Str(e,"level"),Str(e,"exam"),Str(e,"teacher"),Str(e,"module"),Started(e),Str(e,"status"),Str(e,"result"),Str(e,"date"));
    }
    public async Task<ExamQuestion> QuestionAsync(string token,int position,CancellationToken ct=default)
    {
        using var json=await PostAsync("jamals_question",new { p_token=token,p_position=position },ct);
        var e=json.RootElement;
        return new ExamQuestion(Str(e,"id"),Str(e,"module"),e.GetProperty("position").GetInt32(),e.GetProperty("count").GetInt32(),Str(e,"section"),Str(e,"prompt"),Str(e,"passage"),e.GetProperty("options").EnumerateArray().Select(x=>x.ToString()).ToArray(),e.TryGetProperty("selected",out var selected)&&selected.ValueKind==JsonValueKind.Number?selected.GetInt32():null);
    }
    public async Task AnswerAsync(string token,int position,int choice,CancellationToken ct=default)
    { await PostVoidAsync("jamals_answer",new { p_token=token,p_position=position,p_selected=choice },ct); }
    public async Task<string> AdvanceAsync(string token,CancellationToken ct=default)
    { using var json=await PostAsync("jamals_advance",new { p_token=token },ct);return json.RootElement.GetString()??""; }
    public async Task<ExamScore> SubmitAsync(string token,CancellationToken ct=default)
    {
        using var json=await PostAsync("jamals_submit",new { p_token=token },ct);var e=json.RootElement;
        decimal Number(string key)=>e.TryGetProperty(key,out var v)&&v.ValueKind==JsonValueKind.Number?v.GetDecimal():0;
        return new ExamScore(Str(e,"result"),Number("reading"),Number("writing"),Number("math"),Number("total"));
    }
    public async Task<bool> AbortAsync(string token,string reason,CancellationToken ct=default)
    {
        using var json=await PostAsync("jamals_abort",new {p_token=token,p_reason=reason},ct);
        return Str(json.RootElement,"status")=="abandoned" && Str(json.RootElement,"result")=="FAIL";
    }
    public async Task<bool> HeartbeatAsync(string token,CancellationToken ct=default)
    { using var json=await PostAsync("jamals_heartbeat",new { p_token=token },ct);return json.RootElement.TryGetProperty("ok",out var ok)&&ok.GetBoolean(); }
    public async Task<bool> MediaTokenAvailableAsync(string attemptToken,CancellationToken ct=default)
    {
        try
        {
            using var response=await _http.PostAsync(_functionsEndpoint,new StringContent(
                JsonSerializer.Serialize(new { attempt_token=attemptToken }),Encoding.UTF8,"application/json"),ct);
            // Joining a room requires a reviewed native media SDK and a publish-only grant.
            // A token alone never implies video/audio/screen transmission has started.
            return response.IsSuccessStatusCode;
        }
        catch { return false; }
    }
    public async Task<bool> VerifyMediaTokenAsync(string attemptToken,string attemptId,CancellationToken ct=default)
    {
        using var response=await _http.PostAsync(_functionsEndpoint,new StringContent(
            JsonSerializer.Serialize(new { attempt_token=attemptToken }),Encoding.UTF8,"application/json"),ct);
        if(!response.IsSuccessStatusCode)throw new HttpRequestException($"Media token endpoint returned HTTP {(int)response.StatusCode}");
        using var json=JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
        var root=json.RootElement;
        var jwt=Str(root,"token");
        if(Str(root,"room")!=attemptId || !Str(root,"url").StartsWith("wss://",StringComparison.Ordinal))return false;
        var parts=jwt.Split('.');if(parts.Length!=3 || parts[2].Length<32)return false;
        var payload=parts[1].Replace('-','+').Replace('_','/');
        payload=payload.PadRight((payload.Length+3)/4*4,'=');
        using var claims=JsonDocument.Parse(Convert.FromBase64String(payload));
        var c=claims.RootElement;var video=c.GetProperty("video");
        return Str(c,"sub")=="student-"+attemptId && Str(video,"room")==attemptId &&
               video.GetProperty("roomJoin").GetBoolean() && video.GetProperty("canPublish").GetBoolean() &&
               !video.GetProperty("canSubscribe").GetBoolean() && !video.GetProperty("canPublishData").GetBoolean() &&
               c.GetProperty("exp").GetInt64()>DateTimeOffset.UtcNow.ToUnixTimeSeconds();
    }
    public void Dispose()=>_http.Dispose();
}
