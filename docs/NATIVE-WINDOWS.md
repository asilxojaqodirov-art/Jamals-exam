# Native Windows student client — staging build

`apps/student-native/JamalsExam.Student` is a Windows-only C# 12 / .NET 8 WPF application. Its views are XAML with code-behind, and the Windows runner builds and publishes a self-contained x64 executable and a WiX 5 MSI. It does not use a browser control. The existing root/v2 student frontend and separate React admin remain in the repository for historical compatibility; do **not** present them as this native build.

## Actual integration

- Public staging anon JWT and staging URL are embedded; no service-role key or answer key is included. Direct HTTPS calls target the *existing* `jamals_claim`, `jamals_question`, `jamals_answer`, `jamals_advance`, `jamals_submit`, `jamals_resume`, and `jamals_heartbeat` RPCs. Those are the actual staging names; the requested `consume_exam_code` and other aliases do not exist in staging. Requesting a guessed alias would break login. Server computes scores and enforces timers; student receives no per-question correctness.
- Isolated storage saves an opaque session token, attempt ID, and position for same-question resume. Token is sensitive: isolated storage is per user but the token is **not encrypted at rest** in this draft. Avoid shared Windows accounts; encrypt with DPAPI and exercise crash-recovery tests before real students.
- Keyboard/context actions are restricted locally and a rotating 10-second watermark is rendered on a WPF Canvas. Global PrintScreen interception is attempted but not guaranteed. Multi-monitor/VM/Notepad detection is **log-only UI warning**; arbitrary process killing could destroy unsaved work or destabilize Windows and is not enabled. The old separate Tauri app's whitelist is not part of this build.
- Windows Core Audio peak-meter service supplies the native microphone level. The camera Image is currently a placeholder: **no MediaCapture frames, selfie, face match, or screen capture**. The token function is probed, but the configured staging function returns unavailable; there is **no LiveKit .NET room connection or track transmission**. The UI explicitly says heartbeat-only rather than faking video. A working native media pipeline requires a verified SDK, server tokens, privacy review, and device testing.
- No student-to-student audio subscription is implemented (there is no room connection). Admin remains the separate web project.

## Build and artifacts

Use a Windows machine with .NET 8 SDK and WiX 5:
```powershell
dotnet build apps/student-native/JamalsExam.Student/JamalsExam.Student.csproj -c Release
dotnet publish apps/student-native/JamalsExam.Student/JamalsExam.Student.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -o apps/student-native/publish
wix build apps/student-native/installer/JamalsExam.Student.wxs -arch x64 -d "PublishDir=$((Resolve-Path apps/student-native/publish).Path)" -o apps/student-native/publish/JamalsExam.Student.msi
```
The actual CI build on the current branch produced both artifacts; check the newest `Native Windows student build (staging only)` Actions run, not the legacy workflow. These are unsigned *staging* files: Windows SmartScreen may warn. There is no real-student Windows hardware test, installer launch test, camera preview test or Notepad-kill test. Do not issue this build as a production lockdown client.

### Latest verified Windows CI package (run `46340952125`, commit `fc852f4`)

- [Download unsigned EXE + MSI ZIP artifact](https://github.com/asilxojaqodirov-art/Jamals-exam/actions/runs/46340952125/artifacts/15341733256) (GitHub login may be required; artifacts expire under the repository's retention policy).
- `JamalsExam.Student.exe`: **53,456,896 bytes**, SHA-256 `7ED734630C51CEBEC8B38F4EA7E83B85D611D46547B4B8632B91163A391921AC`.
- `JamalsExam.Student.msi`: **153,606,997 bytes**, SHA-256 `02AE6C6BECC0588F22472D1D35BBE2F2B4FBC881E0580CB35469F2024E8CC3EE`.

These are build hashes printed by the Windows runner; sandbox artifact download redirected to an unavailable host, so local independent hash verification was not possible. The CI run reports successful build, publish, WiX packaging and artifact upload. It did **not** run an interactive device test.

**Source moved after the run above:** timer-boundary handling and hardcoded staging-anon-only auth were corrected after run `46340952125`. Its hashes describe that *earlier* binary only. For the newest source, select the most recent green native workflow run and read its EXE/MSI `notice` checksums; never substitute these earlier hashes for a newer artifact.

### Current source build (run `46341156840`, commit `bba03fe`)

[Download current unsigned native ZIP artifact](https://github.com/asilxojaqodirov-art/Jamals-exam/actions/runs/46341156840/artifacts/15341932444) (GitHub account may be required).

- EXE: 53,460,992 bytes; runner SHA-256 `C9C6C955A2AD5A83FBD610A2B09B7A1A9F0266A8D9A79C88AF3B5A5D6AFC7A88`.
- MSI: 153,606,997 bytes; runner SHA-256 `70C5A3E2A877EC59525D7064D4C9F9562B543650C9FA8B3AB3B1EBE0817EAC3A`.

The earlier run's hashes above remain historical and **must not** be used to verify this current package. This run built/published/packaged/uploaded, but did not install, launch or test with Windows peripherals. The download host redirects outside this sandbox's outbound network allowance, so these hashes were read from the CI notices rather than independently computed from downloaded files.

## v4 native blackboard and calculator (source after the artifact hashes above)

The right-hand **Blackboard** toggle opens an isolated per-attempt, per-module, per-question WPF ink notebook. `+ New Page` creates unlimited pages rather than a fixed-size single sheet. Draw with the pen, choose five colors or highlighter, erase whole strokes or points, undo/redo on the current page, clear one page or all pages with confirmation, scroll through the page and zoom from 50% to 400%. `Expand` hides the question while drawing; `Back to Question` restores it. Each question's strokes are stored in per-user isolated storage and reopened on resume; no blackboard controls appear during the break or result. **Unimplemented:** text notes, durable undo history, PNG/PDF export, Supabase Storage upload, and Admin review. A compiled UI is not a successful blackboard interaction test.

The **Calculator** button is shown only during math modules. Basic mode is an offline C# expression parser supporting parentheses, precedence, square root and square, percent and division by zero errors. Only `Advanced SAT` gets an additional WPF Canvas Graph tab (three expressions, pan, zoom, grid, and first-function table from -5 to 5). Foundation/Bootcamp/Bootcamp 4 oylik/Pre-SAT do not get Graph. The graph is not Desmos; it is a small native function plotter. No camera/LiveKit/blackboard-export tests were run; use an isolated Windows test PC and verify behavior before any real exam. These source changes need a new green CI run and new hashes; historical artifact links above are not the v4 tools build.

### Latest v4 tools build (run `46342393531`, source `a6a837e`)

[Download unsigned native ZIP](https://github.com/asilxojaqodirov-art/Jamals-exam/actions/runs/46342393531/artifacts/15342945678). EXE **53,460,992 bytes**, CI SHA-256 `7DEDF3D3821AD64A41343A9E96995A2F94E2C716AF99DF328EED998CD252F0A3`; MSI **153,631,573 bytes**, CI SHA-256 `8583FBD17BECD337803C144E634B119192C58AD345A1B2D3AE1E8FDADA249304`. This supersedes older links and hashes for the current code. CI compiled and packaged but did not run the executable; interactive blackboard, camera, proctor, calculator and live exam checks remain **NOT RUN**. Source contains neither `WebView` nor the forbidden graph-embedding domain (case-insensitive source scan had no matches).

### v5 correction and headless CI run

Graph visibility is **Advanced SAT math only**; Pre-SAT math gets Basic only. The v5 source also validates code characters and presents bilingual generic error messages, and `--test-mode` runs WPF control-construction and offline math/graph assertions without displaying the main exam window. CI run [46343390523](https://github.com/asilxojaqodirov-art/Jamals-exam/actions/runs/46343390523) passed its native test step. [Download the current unsigned EXE + MSI + TEST-LOG.txt artifact](https://github.com/asilxojaqodirov-art/Jamals-exam/actions/runs/46343390523/artifacts/15343406355). CI-reported EXE: 53,477,376 bytes, SHA-256 `3DF95D1CA3F51131F03C5EAC327008C1AA8A19E761C0D043C02092C07C3405AB`; MSI: 153,631,573 bytes, SHA-256 `291A9A0CD63799D6E5FD2EA2359F876FFA20AD61075726680167E4E650AC2809`. Older binaries and hashes above are historical. The test does not exercise physical devices or Supabase; with no CI staging code, it deliberately does not claim a consumed exam or upload. Do not use with real students.

## Emergency process safety and in-module navigation

The legacy Tauri source had an unsafe by-name `taskkill /IM` enforcement path which could terminate Windows shell/security processes. This branch **disables killing completely** in that legacy command; it does not retrofit already installed builds. Native WPF has no ambient process killing; do not enable Kill mode until a separate trusted path/owner/PID policy and Start-menu test exist. Within a module, Previous and numbered question buttons retrieve that module's questions and restore the server-saved selection; previous modules remain inaccessible. `jamals_answer` accepts a 0–3 *shuffled display index*, not an option UUID. Neither a compilation nor a synthetic UI test proves live answer persistence. The current branch is not releasable: the latest overall CI is red because required live staging secrets are unavailable to this integration.
