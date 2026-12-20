# ATF test plan

| # | Test | Setup | Expected |
|---|---|---|---|
| 1 | High risk from history | CI "1 - most critical" with 2 failed changes in 180 days | Score ≥ 60, risk = High, CAB required |
| 2 | Low risk | CI "4 - not critical", no history, inside maintenance window | Score < 30, risk = Low, CAB not required |
| 3 | Outside window | Low-risk CI, planned on a Tuesday at 14:00 | +20 points in the work note |
| 4 | Lookback limit | Failed change closed 200 days ago | Not counted |
| 5 | Conflict detected | Two active changes on same CI, overlapping by 1 h | `conflict_status` = Conflict; numbers listed in work note |
| 6 | Back-to-back is not a conflict | Change A ends 10:00, change B starts 10:00 | No conflict |
| 7 | Low risk + conflict → CAB | Low-risk change that overlaps another | CAB required |
| 8 | Standard change skipped | Create standard change from template | Business rule does not run; risk unchanged |
| 9 | Agenda build | 3 CAB-required changes next week | Event `change.cab.agenda` queued; High risk listed first |
| 10 | Empty agenda | No CAB-required changes | No event; info message in log |
