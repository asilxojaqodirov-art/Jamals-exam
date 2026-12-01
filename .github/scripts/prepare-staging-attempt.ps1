$ErrorActionPreference = 'Stop'
$base = 'https://uapviogjpcxhotqfayvj.supabase.co'
$exam = 'a049c879-89e3-5667-8d96-498489c40681'
if (-not $env:STAGING_SERVICE_ROLE ) { throw 'Staging legacy service-role JWT is required for the isolated CI setup step.' }
if ($env:STAGING_SUPABASE_URL -ne $base) { throw 'Staging URL differs from the allowlisted project.' }
$headers = @{ apikey = $env:STAGING_SERVICE_ROLE; Authorization = "Bearer $($env:STAGING_SERVICE_ROLE)"; Prefer = 'return=representation' }
$record = @(Invoke-RestMethod -Uri "$base/rest/v1/jamals_exams?id=eq.$exam&select=id,title,level,group_name,teacher" -Headers $headers)
if ($record.Count -ne 1 -or $record[0].title -ne 'Midterm' -or $record[0].level -ne 'Foundation' -or $record[0].group_name -ne 'Foundation-A' -or $record[0].teacher -ne 'Demo Teacher 1') { throw 'Refusing to modify an exam that is not the dedicated CI fixture.' }
$today = [DateTime]::UtcNow.AddHours(5).ToString('yyyy-MM-dd')
$updated = @(Invoke-RestMethod -Method Patch -Uri "$base/rest/v1/jamals_exams?id=eq.$exam" -Headers $headers -ContentType 'application/json' -Body (@{exam_date=$today;enabled=$true}|ConvertTo-Json -Compress))
if ($updated.Count -ne 1 -or $updated[0].id -ne $exam) { throw 'CI exam date update did not affect exactly one fixture.' }
# Every run gets a fresh single-use code; NEVER reset an earlier attempt's burned code.
$alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
$bytes = [byte[]]::new(8)
[System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$code = -join ($bytes | ForEach-Object { $alphabet[[int]$_ % $alphabet.Length] })
Write-Host "::add-mask::$code"
$hash = [Convert]::ToHexString([System.Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($code))).ToLowerInvariant()
$body = @{code_hash="\x$hash";exam_id=$exam;student_name='Demo Ali'} | ConvertTo-Json -Compress
$created = @(Invoke-RestMethod -Method Post -Uri "$base/rest/v1/jamals_codes" -Headers $headers -ContentType 'application/json' -Body $body)
if ($created.Count -ne 1 -or $created[0].exam_id -ne $exam -or $created[0].student_name -ne 'Demo Ali' -or $created[0].burned_at) { throw 'Failed to insert an unused dedicated CI code.' }
"STAGING_TEST_CODE=$code" | Out-File -FilePath $env:GITHUB_ENV -Encoding utf8 -Append
Write-Host 'Created a fresh masked staging-only single-use Demo Ali code for this run.'
