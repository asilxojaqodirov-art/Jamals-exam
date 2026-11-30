# Acceptance tests — no real students used

No screenshots claimed. This report is based on static checks and local builds only; live backend tests would consume codes and mutate data.

| Test | Status | Evidence / blocker |
|---|---|---|
| T1–T9 | NOT RUN | No reviewed v3 migration, populated questions or synthetic staging DB. |
| T10 | PARTIAL | Previous local builds succeeded and split student build had no legacy `StaffPanel`/answer-bank import; recheck after final changes. |
| T11 | PARTIAL | Vertical collapsible sidebar exists; browser screenshot not captured. |
| T12–T14 | NOT RUN | Requires staging Supabase Auth users and isolated test data. |
| T15 | NOT VERIFIED | Browser cannot reliably intercept OS PrintScreen; no hardware test. |
| T16–T17 | FAIL | Question templates and 36 codes are not present in a runnable staging database. Synthetic roster CSV exists, not imported. |

**Release gate: FAILED. Do not deploy as final or demo to real students.**

2026-11-29: Both pinned app-local `npm ci && npm run build` commands PASS. No browser screenshots or integration results claimed.

Template manifest check: 25 names present, **0 verified question sets**. This explicitly fails T16; it is not a demo-ready bank.

## Follow-up local checks (2026-11-29, UTC)

- Rebuilt student and admin after adding Question Bank, roster/code workflow and monitoring placeholders: both Vite builds PASS. `git diff --check` PASS.
- Generated 800 synthetic keyed items via deterministic Python assertions (four distinct choices and nonempty explanations); 25 manifest names; 18 synthetic roster rows; 36 *example, inactive* codes; 12 staging exam instances and 480 generated exam/question assignments. These checks do **not** make T16/T17 pass: no staging DB was populated and no owner-approved source questions were imported.
- T18–T20: NOT RUN. Requires an isolated staging database, browser/hardware testing and role-specific integration fixtures.
- Existing T1–T17 statuses above remain, except local code and synthetic-data generation have advanced. No live Supabase RLS/RPC or real student tests occurred.

## Complete structural inventory — 25 templates

`python3 supabase/seed/verify_bank.py`: deterministic answer/explanation check and nonempty prompt/four-distinct-options/source checks PASS for **1,000 original synthetic written practice questions** (not Drive transcriptions, not teacher-approved; Speech Guide's 40 written practice items do **not** grade speech). Counts below are synthetic bank inventory, not imported staging rows or verified Bluebook equivalence.

| Template | RW M1 | RW M2 | Math M1 | Math M2 | Total |
|---|---:|---:|---:|---:|---:|
| Foundation Midterm | 10 | 10 | 10 | 10 | 40 |
| Foundation Final | 10 | 10 | 10 | 10 | 40 |
| Foundation Retake Midterm | 10 | 10 | 10 | 10 | 40 |
| Foundation Retake Final | 10 | 10 | 10 | 10 | 40 |
| Foundation Speech Guide | 10 | 10 | 10 | 10 | 40 |
| Bootcamp Midterm | 10 | 10 | 10 | 10 | 40 |
| Bootcamp Final | 10 | 10 | 10 | 10 | 40 |
| Bootcamp Retake Midterm | 10 | 10 | 10 | 10 | 40 |
| Bootcamp Retake Final | 10 | 10 | 10 | 10 | 40 |
| Bootcamp Speech Guide | 10 | 10 | 10 | 10 | 40 |
| Bootcamp 4 oylik Midterm | 10 | 10 | 10 | 10 | 40 |
| Bootcamp 4 oylik Final | 10 | 10 | 10 | 10 | 40 |
| Bootcamp 4 oylik Retake Midterm | 10 | 10 | 10 | 10 | 40 |
| Bootcamp 4 oylik Retake Final | 10 | 10 | 10 | 10 | 40 |
| Bootcamp 4 oylik Speech Guide | 10 | 10 | 10 | 10 | 40 |
| Pre-SAT Midterm | 10 | 10 | 10 | 10 | 40 |
| Pre-SAT Final | 10 | 10 | 10 | 10 | 40 |
| Pre-SAT Retake Midterm | 10 | 10 | 10 | 10 | 40 |
| Pre-SAT Retake Final | 10 | 10 | 10 | 10 | 40 |
| Pre-SAT Speech Guide | 10 | 10 | 10 | 10 | 40 |
| Advanced SAT Midterm | 10 | 10 | 10 | 10 | 40 |
| Advanced SAT Final | 10 | 10 | 10 | 10 | 40 |
| Advanced SAT Retake Midterm | 10 | 10 | 10 | 10 | 40 |
| Advanced SAT Retake Final | 10 | 10 | 10 | 10 | 40 |
| Advanced SAT Speech Guide | 10 | 10 | 10 | 10 | 40 |

The earlier 800/0 statements document earlier states; the latest **structural** inventory above supersedes them. Source fidelity, educator approval, live integration, true speech grading and 25 runnable staging exams remain unverified. Source Q7/Q10 proposed rewrites are in `docs/security/BOOTCAMP-Q7-Q10.md` and excluded from scoring.

## Isolated Supabase staging DB follow-up (project `uapviogjpcxhotqfayvj`, UTC 19:26–19:31)

Applied *equivalent schema and policy/RPC fragments* of draft 001 through the Supabase connector as separate staging migrations/queries, plus legacy 002-equivalent deny rules already present. **The entire file 001 has not been applied verbatim**; `003_rpc_TESTED_IN_STAGING.sql` is a guarded smoke-assertion artifact, not a replayable combined migration. No production SQL was run.

| RPC / test | Outcome | Actual database call / evidence |
|---|---|---|
| `jamals_claim` | PASS (staging SQL context) | `SELECT public.jamals_claim('STG7MK4P')` returned `ok:true`, attempt UUID and Demo Ali name/group/level/exam/teacher plus opaque bearer; second call returned `CODE_ALREADY_USED`. Parallel calls for `H7K4PWZ3` returned exactly one success and one `CODE_ALREADY_USED`. The SQL uses `SELECT ... FOR UPDATE` on code hash. Both codes consumed. |
| Rate limiter | PASS (SQL simulation, not HTTP ingress) | `SELECT n,(public.jamals_claim('ZZZZZZ'||lpad(n::text,2,'0')))->>'error' FROM generate_series(1,11)n`: first ten `CODE_NOT_FOUND`; 11th `RATE_LIMITED`. Cleared failed attempts in staging only, then a valid claim succeeded. Gateway IP/header spoof resistance remains untested. |
| `jamals_question` | PASS | `SELECT public.jamals_question(<valid test bearer>,0)` returned prompt, four shuffled options, section and ID; **no** `correct_index` or explanation. Bearer intentionally omitted from this report. |
| `jamals_answer` | PASS | `SELECT public.jamals_answer(<bearer>,0,2)` recorded selection; privileged staging verification compared selected original position with correct index. It deliberately returns *void*, not a correctness flag during an exam. |
| `jamals_advance` | PASS (DB fixture) | Early call raised `module timer not finished`; privileged staging fixture advanced timestamps and confirmed eng1→eng2→break→math1→math2. Normal test users cannot backdate timers. |
| `jamals_submit` | PASS for one scoring fixture, others NOT TESTED | Privileged fixture preselected four correct answers and backdated the final timer; `jamals_submit(<bearer>)` returned reading=writing=math=english=total=100 and PASS. No validated 58–60 borderline case or real-time 2.4-hour browser flow. |
| `jamals_override` | PASS role/validation fixture | Authenticated Admin claim with submitted attempt and 37-character reason changed result to PASS; audit row recorded `override:PASS`, actor UUID and reason. Admin empty reason raised `REASON_REQUIRED`; simulated Proctor and Teacher roles raised `ADMIN_ONLY`. |
| `jamals_heartbeat` | PASS | `jamals_heartbeat(<bearer>)` returned `{ok:true}` and updated `last_seen` of active attempt. |
| Teacher scoping | PASS role-simulated SQL | `SET LOCAL ROLE authenticated; set_config('request.jwt.claim.sub',<Teacher1 UUID>,true)`: own exams=1, other exams=0, own roster=1, other roster=0, other attempts=0. **No real Teacher Auth login test.** |
| Admin Auth | PARTIAL | Inserted confirmed staging Auth user + email identity; verified bcrypt password match and role-based SQL grants. Browser `signInWithPassword` not yet exercised. |
| Browser E2E / Vercel | NOT TESTED / NOT DEPLOYED | Two live **sandbox Vite previews** run with staging URL and publishable key; curl GET `/` returned 200. No screenshot or completed browser flow; Vercel preview does not exist. |

Staging score test used a **privileged backdating fixture**, not a real student's full timed run. Database SQL `current_setting('request.headers')` falls back to `unknown` outside PostgREST; direct SQL tests cannot prove gateway IP integrity.

- `003_rpc_TESTED_IN_STAGING.sql`-equivalent guarded assertion executed with `set_config('jamals.environment','staging',true)` and passed: five legacy tables had RLS/no anon SELECT, and ten named RPCs had `pg_proc.prosecdef=true`. The file itself is a **guarded verification script**, not a combined deployable replay.
- Live unburned demo code `RDAB4FZD` was verified by staging SQL `burned_at IS NULL = true` for Demo Ali/Foundation-A/Midterm on staging date 2026-11-30 (Asia/Tashkent). May be consumed before another user opens the link.

## Browser UI check — mocked network, not a live staging submission (2026-11-30)

Headless Chromium from the npm-distributed binary was run with its bundled shared libraries. Opened local student preview and observed login DOM: `Imtihonga kirish / Bir martalik kodni kiriting. / Boshlash`. Clicking **Boshlash** with `J8TGNMR2` sent an actual browser request to Supabase, but the sandbox's outbound TLS connection closed before HTTP (`net::ERR_CONNECTION_CLOSED`); no claim occurred (later SQL confirmed the code unused). **This is an environmental block, not a passing application flow.**

For a separate client-only interaction check, intercepted RPCs with a clearly marked mock: clicked Begin, saw the staging-shaped two-line malicious prompt as literal text, no injected elements or alert; Next disabled with no choice, and remained disabled after choice because the final-question timer had not expired. Reload restored question and selected option A. DOM text: `LIVE EXAM · Foundation / ⏱ 32:00 / English · Module 1 / XSS Fixture · Foundation-A / Question 1 of 1 / <script>alert(1)</script> <img src=x onerror=alert(1)> Which text is markup? / A. both snippets / B. neither / C. first only / D. second only / Keyingi`. There was no Back button. This is *not* a result-page screenshot or live timed exam.

A full 32+32+10+35+35-minute student/Admin browser E2E has **not** occurred. The server deliberately rejects Finish Module Early; no 1-minute break setting exists. The fixture currently has two RW M1 questions for **new** claims after the XSS insert, but the fresh manager code must remain unconsumed until handoff. Admin login/Results/Monitoring click-through and authentic browser-origin IP-spoofing checks remain unverified.

The attempted creation of `jamals-exam-staging-2` was rejected by Supabase's free organization **two active project** limit. The consolidated 27 KB SQL candidate was written but was **not** applied as one file to a fresh project; its filename is user-requested, not evidence of certification. Migration drafts are staging-guarded and deliberately refuse production execution. Old Admin password hash verification: false; replacement hash verification: true. Staging Admin browser login request failed outbound TLS (`net::ERR_CONNECTION_CLOSED`), leaving Auth UI flow unverified.

**Result-screen visual DOM check (mocked RPC, separate from live staging DB):** Headless Chromium resumed a *mock* math2 session whose timer was 36 minutes old, clicked `Topshirish`, and observed `EXAM COMPLETE / Natija: PASS / Reading 100.0% / Writing 100.0% / Math 100.0%`. This confirms client-side result rendering for a known response; it is not evidence that a real staging student completed the 2-hour-24-minute exam or that Admin saw this result. The real staging SQL scoring fixture independently returned PASS with all values 100.

### 2026-11-30 claim-throttle revision, staging database

- Staging status checked with Supabase `list_projects/get_project`: **ACTIVE_HEALTHY** (not paused). Supplied Vite preview URL and publishable key match the staging reference; therefore `ERR_CONNECTION_CLOSED` is **not evidence of a paused project**. Terminal `curl` to `https://uapviogjpcxhotqfayvj.supabase.co/rest/v1/rpc/jamals_claim` returned HTTP `000`, `curl: (35) OpenSSL SSL_connect: SSL_ERROR_SYSCALL` before HTTP due the sandbox outbound host restriction. No direct REST response or CORS proof is claimed.
- Replaced global 10/min throttle with principal+code 10/min and principal 50/min; staging verified `SELECT n,(jamals_claim('ZZZZZZ22'))->>'error' FROM generate_series(1,11)n`: first 10 CODE_NOT_FOUND, 11th RATE_LIMITED. Eleven distinct guesses from one simulated IP all returned CODE_NOT_FOUND. After 50 distinct failed claims, 51st RATE_LIMITED. A different `request.headers.x-forwarded-for` was then CODE_NOT_FOUND. This **proves the anonymous SQL header can be spoofed in simulation**; production must not rely on it until gateway provenance is tested/secured. Fake failures cleared afterwards; fresh demo code remained unused.
- Candidate SQL at `supabase/migrations/202611300001_v3_CANDIDATE.sql`: `pglast.parse_sql` parses 110 top-level statements (~28 KB). This is a syntax-only parser check, **not** a fresh schema/RPC execution. The management connector accepts inline SQL, not a workspace file path; no reliable one-file apply channel was available from this sandbox. Therefore **staging-1 was not wiped**: dropping its working schema first without a verified reapplication channel would destroy the live staging demo. Candidate has NOT been renamed VERIFIED.

## 2026-11-30: connector-backed end-to-end **database RPC** flow (not browser/curl)

The Supabase staging project was `ACTIVE_HEALTHY`; direct sandbox `curl`/Chromium requests to its domain failed TLS before HTTP because the sandbox cannot reach that host. The **Supabase SQL connector**, which reaches staging through its management API, performed this full RPC flow for a separate, now-used fake Demo Ali code. Bearer token was returned by `jamals_claim` but is redacted here (never commit session credentials). We used the real RPCs, not client mocks; the **timer was advanced only by privileged staging fixture updates**, not by waiting 2 hours 24 minutes.

1. `INSERT INTO public.jamals_codes(code_hash,exam_id,student_name) VALUES (extensions.digest(:test_code,'sha256'),:exam_id,'Demo Ali'); SELECT public.jamals_claim(:test_code);` → `ok:true`, `attempt_id=64170513-fed2-4b74-a0b2-64c79b566c9b`, `name=Demo Ali`, `group=Foundation-A`, `module=eng1`. This test code is consumed; the manager's separate code remains unused.
2. `SELECT p,public.jamals_question(:bearer,p) FROM generate_series(0,1)p;` → RW M1 `count=2`, one library arithmetic prompt and one literal XSS-fixture prompt; each returned exactly four options, no correct index or explanation. `SELECT public.jamals_answer(:bearer,0,1); SELECT public.jamals_answer(:bearer,1,3);` → privileged verification counted **2 selected**.
3. For each stage, privileged fixture `UPDATE public.jamals_attempts SET module_started_at=now()-interval '33 minutes' WHERE id=:attempt_id` then `SELECT public.jamals_advance(:bearer);` → `eng2`; answered option 0. Repeated → `break`; backdated **11 minutes**, advanced → `math1`; RPC question was `Solve: 2x + 3 = 11`, selected option 2 (`4`). Backdated 36 minutes, advanced → `math2`; RPC question was `A square has side 3 cm. What is its area?`, selected option 1 (`9`). The unmodified server RPC rejected premature advance in earlier tests.
4. Backdated only the staging fixture's final timer 36 minutes, `SELECT public.jamals_submit(:bearer);` → submitted. Follow-up privileged query:
```sql
SELECT student_name, reading_pct, writing_pct, math_pct, result, status
FROM public.jamals_attempts WHERE id='64170513-fed2-4b74-a0b2-64c79b566c9b';
-- Demo Ali | 100.0000000000000000 | 100.0000000000000000 |
-- 100.0000000000000000 | PASS | submitted
```
5. This does **not** prove authenticated Admin UI sign-in or Results/Monitoring browser navigation. No actual direct REST response was received inside this sandbox; no screenshot of a live backend browser session exists. The active demo code was verified unused again afterward.

**Single-file status:** `supabase/migrations/202611300001_v3_CANDIDATE.sql` parses as 110 top-level PostgreSQL statements; it has NOT been wiped-and-reapplied verbatim. It remains a candidate rather than being renamed VERIFIED. The connector has no workspace-file upload parameter, and this sandbox cannot open a direct database connection. Destroying the only working staging schema without a reliable way to apply the full 28 KB file would be unsafe; no wipe occurred. Project `jamals-exam-staging-2` was not retried or created.

## Native Windows student build — 2026-11-30

- CI run `46340482948` built .NET 8 WPF self-contained win-x64 executable and WiX MSI successfully on `windows-latest` after resolving WPF/WinForms implicit namespace collisions. Subsequent run `46340715519` succeeded with recorded artifact hashes. Latest native Core Audio and media-token probe changes require their own CI run to finish before claiming final hashes.
- Native source scan `rg -ni 'WebView|html|react|vite' apps/student-native` returned zero matches; folder contains C#/XAML/WiX, no Node project. This source check does not prove absence of a runtime dependency in a binary; Windows build uses standard .NET WPF and no browser package.
- Device and UI hardware testing: NOT RUN. Linux sandbox has no .NET SDK or Windows desktop; GitHub Actions verified compile/publish/MSI packaging, not interactive exam, MediaCapture, anti-cheat, camera, or streaming. Camera and native LiveKit tracks are not implemented. `docs/NATIVE-WINDOWS.md` records scope exactly.

Latest native CI run `46340952125` (commit `fc852f4`) **PASS**: .NET WPF build, self-contained win-x64 publish, WiX MSI and artifact upload. EXE 53,456,896 bytes SHA-256 `7ED734630C51CEBEC8B38F4EA7E83B85D611D46547B4B8632B91163A391921AC`; MSI 153,606,997 bytes SHA-256 `02AE6C6BECC0588F22472D1D35BBE2F2B4FBC881E0580CB35469F2024E8CC3EE`. [Download ZIP artifact](https://github.com/asilxojaqodirov-art/Jamals-exam/actions/runs/46340952125/artifacts/15341733256). Windows runner compiled/package only; no installation/interactive camera/microphone/Notepad test.

After run `46340952125`, source review found that the local timer only advanced when the student had reached the final question; the next source revision corrects this and permits skipping a question. A configurable auth-key override was also removed to prevent injecting a service-role JWT into the student binary. The previous artifact hashes are not hashes of the corrected source; await the next green CI run.

Current source `bba03fe` passed Windows CI run `46341156840`: EXE 53,460,992 bytes SHA-256 `C9C6C955A2AD5A83FBD610A2B09B7A1A9F0266A8D9A79C88AF3B5A5D6AFC7A88`; MSI 153,606,997 bytes SHA-256 `70C5A3E2A877EC59525D7064D4C9F9562B543650C9FA8B3AB3B1EBE0817EAC3A`. Artifact: https://github.com/asilxojaqodirov-art/Jamals-exam/actions/runs/46341156840/artifacts/15341932444 . Sizes/hashes are CI-runner output, not independently verified locally. Build, publish, WiX, upload passed; no interactive or device testing.

### v4 tool changes: pending build/hardware verification

Added unlimited-page WPF InkCanvas with per-question ISF isolated-storage saves and WPF native arithmetic/graph window. **NOT TESTED** interactively: draw→erase→undo→zoom→expand, crash-resume drawing, calculator examples, graph parabola/level gating, blackboard export/upload. No Windows device available here. CI build for new source pending; historical artifacts above do not contain these changes. LiveKit, MediaCapture and Notepad-kill PASS are **not present** and must not be inserted into a fabricated CI log. Headless exam flow still has no live Windows run.

v4 tools source `a6a837e` passed Windows CI `46342393531`: build, publish, WiX MSI, artifact upload. EXE 53,460,992 bytes, SHA-256 `7DEDF3D3821AD64A41343A9E96995A2F94E2C716AF99DF328EED998CD252F0A3`; MSI 153,631,573 bytes, SHA-256 `8583FBD17BECD337803C144E634B119192C58AD345A1B2D3AE1E8FDADA249304`. [Unsigned ZIP artifact](https://github.com/asilxojaqodirov-art/Jamals-exam/actions/runs/46342393531/artifacts/15342945678). Hashes are Windows runner notices, not local recomputations. No CI tests asserting MediaCapture, Notepad kill, LiveKit, blackboard interactions, calculator examples, five level-gates, or headless live flow; those requested PASS logs do not exist. All are pending or unimplemented as documented.

### v5 headless native test (run 46343390523)

Windows CI built the app, packaged WiX, executed the published EXE with `--test-mode` and uploaded its `TEST-LOG.txt` with the binary. CI step returned success and checks for `: FAIL`. Assertions cover calculator precedence (14), parentheses (20), square root (4), division-by-zero error, graph five-level gate including Pre-SAT hidden, `2x+1`, parabola table values and WPF control construction. The redirected Actions logs and binary artifact are not fetchable from this sandbox; this is a CI exit-status observation, not a copied line-by-line test log. [Artifact and TEST-LOG.txt](https://github.com/asilxojaqodirov-art/Jamals-exam/actions/runs/46343390523/artifacts/15343406355). EXE 53,477,376 bytes SHA-256 `3DF95D1CA3F51131F03C5EAC327008C1AA8A19E761C0D043C02092C07C3405AB`; MSI 153,631,573 bytes SHA-256 `291A9A0CD63799D6E5FD2EA2359F876FFA20AD61075726680167E4E650AC2809`. No credential or camera was provided to CI, so live exam, media, selfie, upload and whitelist assertions are absent; no synthetic PASS is recorded.

### CI secret enforcement and test isolation (2026-11-30)

Windows workflow now passes `STAGING_SUPABASE_URL`, `STAGING_SUPABASE_ANON_KEY`, and `STAGING_TEST_CODE` from GitHub Actions secrets. `--test-mode` exits nonzero and writes `Live exam: FAIL` when any are absent. Run `46344097172` failed the native test step (exit 1) while build/packaging/artifact upload passed. The redirected job log and ZIP could not be downloaded from this sandbox; the exact line causing the failure could not be independently read. `gh secret list` returned HTTP 403 `Resource not accessible by integration`, so this GitHub integration cannot inspect or set repository Actions secrets; do not hardcode a staging code in the workflow as a workaround. A claim consumes the single-use code; the test does not attempt privileged module-timer backdating, so even with a code it cannot honestly emit a 2h24m completion PASS in minutes. No selfie/blackboard Storage policy or upload endpoint is installed for anonymous clients; do not add public-write policies without designing token-bound authorization. Later revision adds isolated synthetic-JPEG encode and kill of *its own spawned* Notepad only; neither is a camera upload nor a global whitelist test. These checks require a new CI run.

Latest revision CI run `46344247875` also **FAILED** headless test step (exit 1), although WPF build and WiX packaging passed and artifact upload ran. It includes the synthetic JPEG encode and owned-child Notepad checks, but the unavailable redirected TEST-LOG prevents individually confirming their outcomes. Treat the run as RED; no claim of PASS for any new integration. The last green test-mode artifact remains run `46343390523`, which predates required-secret enforcement.

### Student-reported exam crash / navigation fix (2026-11-30)

User reports an option-selection prompt followed by repeated crashes and no Back button. Source review found `SetBlackboard(false)` could make `Exam` visible while switching to pre-exam checks/result because it unconditionally re-shown a collapsed Exam screen. Fixed visibility restoration to run **only when opening** the panel. Added Previous question (within current module; prior module remains inaccessible), prevented position/session-store updates if loading the adjacent question fails, added sanitized local diagnostics to `%LOCALAPPDATA%\\JamalsExam\\client-errors.log` (exception type and operation only), and protected dispatcher UI with a recovery message. Headless regression checks checks/break/result isolation. Windows CI run `46401496786` compiled/published/packaged these changes but its required-secret headless step exited 1. The Actions logs/artifact redirect cannot be read here, so this is **not** proof that the student's specific crash is gone. Request the local diagnostic log (with personal data redacted) and the exact screen/button if crashes continue. Do not put exam tokens/codes in diagnostics.

### Three critical user-reported regressions — 2026-11-30

1. **Windows shell termination:** Found the reported `External app closed` string in the *legacy Tauri* `src/App.jsx`; its Rust `enforce_whitelist_apps` called `taskkill /F /IM <name>` on every process outside an incomplete name whitelist. Changed the tracked Rust command to **never kill** (fail-safe log-only) and limited log-only candidate names to explicit user-app names, excluding ShellHost and SmartScreen. The C# WPF client never called taskkill for ambient processes; its separate CI-owned Notepad test only kills its own child. An older installed Tauri binary still contains the dangerous command until replaced. No real Windows Start-menu test was run; **do not ship** pending that test. No path/owner verification or Kill mode is offered because `tasklist /FO CSV` does not supply trustworthy path/owner identity.
2. **Option selection:** Staging `jamals_question` returns four options already shuffled into *display order*, `selected` is a 0–3 display index, and `jamals_answer(p_selected)` expects that index. There is no option_id in this RPC; inventing/sending one would be wrong. Added null/length/index guards before saving, left the current question visible on invalid data, and log the question ID locally. CI independent WPF test exercises 40 synthetic questions × four clicks × three selection changes; this does **not** establish live answer persistence or the exact cause of the user's crash.
3. **Back/navigation:** Previous question and numbered in-module navigator now exist. At module position 0, Back is disabled; server only fetches by the current module and position. The selected answer is rendered from the server response on return. CI UI regression checks Q1→Q3→Q2 rendering, but no live staging transition test has passed.

CI run `46403305656` passed build, WiX packaging, and independent UI regressions; the separate required-secret live headless test still failed, so the **overall run is RED**. Do not issue its artifact as a released exam client. There is no verified Windows Start/taskbar test, no real 40-question answer-write test, and no evidence that previously installed binaries are fixed by source changes. Sanitized exception type and stack (not exception message, token, or code) are appended locally to `%LOCALAPPDATA%\\JamalsExam\\TEST-LOG.txt` and `client-errors.log`.

### Five-bug gate run `46409325818` (2026-11-30)

Build, WiX MSI packaging and independent WPF pre-exam/navigation regressions passed. **Overall CI failed.** Exact red annotation emitted from `TEST-LOG.txt`: `Live exam: FAIL - InvalidOperationException`. The test code deliberately suppresses the exception message, so the annotation does not identify whether URL validation, code claim, or another step failed. Do not assume secrets are missing or burn/retry a single-use code automatically. CI UI annotation: `Pre-exam back and screen isolation: PASS` is a synthetic state test, **not** a verified login→camera→start with staging. The Rust legacy-client log-only process change has no installed-binary/Start-menu test. Alt+F4 and hard-kill abandonment, LiveKit publish/teardown and server stale participant eviction are **not implemented or proven**; see the new live broadcast staging contract and release-split decision. PR #1 remains DO NOT MERGE/SHIP, production untouched.
