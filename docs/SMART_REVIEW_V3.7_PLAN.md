# Study Assistant 3.7 — Smart Review Center Implementation Plan

## Baseline and release safety
- Base branch: `main`
- Base commit: `c59bc5a7d5da72bbaa13a623a2a65548b1b68eec`
- Working branch: `version-3.7-review-center`
- Target Android version: `3.7.0`, `versionCode 6` (current main is 3.6 / code 5).
- Do not merge to `main` or publish an APK until validation and signing checks pass.
- Preserve the existing package ID, release keystore/signing secrets, notification bridge, school timetable, silent breathing feature, PNG report saver, streak, coach, exams and all existing task data.

## Product decisions (approved)
1. Every subject can contain multiple independent review topics.
2. Topics are created automatically only when a study task has an explicit, non-empty topic title; otherwise ask the student to choose or enter a topic. Never infer a topic from subject/time alone.
3. Manual topic creation is also supported.
4. Review completion is self-assessed: Difficult / Moderate / Mastered. No quiz is required.
5. The existing exam records are used to prioritize weak topics before the matching exam.
6. The home/planning screen shows only one compact card: the most urgent due review (overdue first, then due today, then nearest future). All management and history live in the dedicated Review Center.
7. Keep existing review-task history readable during migration; do not silently delete or duplicate it.

## Data model
Add optional top-level `reviewTopics` and `reviewSessions` arrays to the persisted app state. Normalize and validate them with strict limits and unique IDs. Older backups without these arrays remain valid and normalize to empty arrays.

### reviewTopics
- `id`: stable unique ID
- `subjectId`: existing subject ID (or empty only if its subject was removed)
- `title`: explicit topic title, required and trimmed
- `source`: `study` or `manual`
- `sourceTaskIds`: bounded unique IDs linking source study tasks
- `status`: `active` or `archived`
- `createdAt`: ISO timestamp
- `mastery`: derived from recorded outcomes, not a manually fabricated score
- `intervalDays`, `nextReviewDate`, `lastReviewedAt`: scheduler state

### reviewSessions
- `id`, `topicId`, `dueDate`, `completedAt`, `result`, `stage`, `intervalDays`
- Results are `difficult`, `moderate`, or `mastered`.
- Preserve session history; rescheduling changes the next due session rather than rewriting completed history.

## Scheduling rules
- Initial intervals: 1, 3, 7, 30 days.
- Adaptive schedule: Difficult shortens to 1–3 days; Moderate uses a middle interval; Mastered advances to the next longer interval (capped at 30 days).
- Use local calendar date helpers consistently; avoid UTC date drift.
- A topic has at most one pending next-review session.
- Repeated study records attach to an existing matching topic (same subject + normalized title) rather than creating duplicate topic cycles.
- Missing topic title triggers a student prompt/selection flow; never create a generic topic such as "study session".
- Overdue sessions remain visible and are prioritized; do not silently drop them.
- Exam prioritization affects ordering and scheduling suggestions, not completed history. Never schedule a topic after its exam merely to satisfy an interval; explain when available days are insufficient.

## UI structure
- Add a dedicated Review Center tab/page without adding a long list to the home screen.
- Review Center sections: Overview; Today; Calendar/Future; My Topics; Progress/History.
- Add/edit topic flow: subject, explicit topic title, first review date.
- Review flow: topic context + self-rating + confirmation; update next due date.
- Home screen: one compact nearest-review card only; overdue first, then today, then future. Empty state links to Review Center.
- Keep layout responsive and Persian RTL, and reuse existing theme/tokens.

## Notifications
- Reuse the proven `NativeStudyAlarmBridge` and its current permission/channel implementation.
- Give each review reminder a deterministic stable notification ID derived from topic/session identity.
- Reconcile review notifications with existing study and school reminders; never cancel unrelated IDs.
- Completion, deletion, archive, date changes, backup restore and app initialization must trigger safe synchronization.
- If permission is unavailable, preserve the review schedule and show a clear in-app status; do not lose data.
- Respect the existing 60-day scheduling horizon and 450-notification cap while prioritizing overdue/near-term reviews.

## Backup and migration
- Extend `normalizeAppState` and `validateBackupData` for the two new arrays.
- Older 3.6 backups without review data must import successfully.
- New backups must round-trip all topics and sessions.
- Migration must be idempotent and must not manufacture topics from legacy generic review tasks without a meaningful title.
- Keep existing legacy review tasks visible until a deliberate, verified migration can link them safely.

## Validation checklist
- Syntax validation for every inline script and `native-alarms.js`.
- Unit tests for interval transitions, local-date boundaries, duplicate topic matching, unique pending session, overdue ordering, exam prioritization and notification ID stability.
- Backup tests: old 3.6 fixture import, 3.7 export/import round-trip, malformed data rejection.
- Regression tests for existing task CRUD, streak, coach, exam CRUD, school reminders, alarm test, PNG report saving and silent breathing.
- Android CI: npm ci, web build, tests, Capacitor sync, native helper registration, version/code update, signed APK build, signature/certificate verification and artifact upload.
- Device acceptance: update-install over 3.6 without uninstalling; verify data retention; create manual topic; create topic from titled study; test missing-title prompt; record each rating; verify home card; verify exam priority; test reminder with app closed and screen off; verify backup restore.

## Scope guard
No unrelated redesign, no sound/relaxation feature, no change to the permanent signing key, and no direct edits to `main` during development. Merge only after all automated checks pass and the user has verified the candidate APK on-device.
