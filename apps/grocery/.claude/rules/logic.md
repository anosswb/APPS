---
paths:
  - "src/logic/**"
  - "src/data/**"
  - "src/state/**"
---
# Logic rules
- `src/logic/` holds pure functions with tests and no UI imports.
- Storage changes need a schema version bump and a migration test.
- No silent `catch`. Timers use an end time.
- Code taken from open source is listed in THIRD_PARTY.md with its licence.
