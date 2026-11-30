# Jamals Exam v3 — staging development, NOT RELEASED

**Student (new Windows-native path):** `apps/student-native/JamalsExam.Student` is C# 12/.NET 8 WPF and builds on Windows without a browser control. See [native build and honest feature status](docs/NATIVE-WINDOWS.md). **Admin remains web-based** in `apps/admin`. Existing root/v2 and `apps/student` web scaffolds are not the native student deliverable; the legacy Windows workflow still builds the older app and must not be confused with the new native CI artifact.


Two isolated frontend build roots under one repository: `apps/student` and `apps/admin`. Do **not** deploy the legacy root `index.html`/`src/App.jsx` as v3.

```bash
npm ci
npm run build:student
npm run build:admin
```

Production use is BLOCKED: the staging SQL is not applied, source questions and answer keys have not been verified/imported, staff demo account and active codes are absent, and admin functionality is incomplete. Read `DECISIONS.md`, `SPLIT-ARCHITECTURE.md`, `SECURITY-REPORT.md`, `TEST-REPORT.md`, `MAINTENANCE.md`, `DRIVE-SHEETS-MAP.md`, and `MANAGER-DEMO.md` before proceeding. Speech Guide requires a separate manual-grading backend, not the current scored modules.
