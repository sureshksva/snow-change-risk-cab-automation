# Change Risk Assessment & CAB Automation

![ServiceNow](https://img.shields.io/badge/ServiceNow-Change_Management-62d84e?style=flat-square)
![CAB](https://img.shields.io/badge/CAB-Automated_Agenda-1f6feb?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-lightgrey?style=flat-square)

Every change gets a **risk score** built from CI criticality, the CI's recent failed changes and whether the planned window sits inside a maintenance window. Changes that overlap on the same CI are flagged as **conflicts**. **Low-risk changes with no conflicts skip CAB**, and the **CAB agenda is built automatically** each week.

> Built on a ServiceNow Personal Developer Instance (PDI) with generic demo data. It contains no client code or data.

---

## 🎯 Business problem

Requesters pick a risk level by hand, so CAB meetings spend time on low-risk work while risky changes get through. This app:

- calculates risk the same way every time, from data
- shows the requester **why** the change got its score
- keeps CAB focused on high and moderate risk changes
- builds the agenda with no manual list-making

## 🏗️ Architecture

```mermaid
flowchart TB
    A[Change saved<br/>Assess state] --> B[ChangeRiskCalculator]
    B --> C1[CI criticality<br/>0–40 pts]
    B --> C2[Failed changes on CI<br/>last 180 days, 0–30 pts]
    B --> C3[Outside maintenance<br/>window, 0–20 pts]
    B --> C4[Impacted services<br/>count, 0–10 pts]
    C1 & C2 & C3 & C4 --> D[Score 0–100 → Risk<br/>High / Moderate / Low]
    D --> E[ChangeConflictChecker<br/>overlapping windows on same CI]
    E --> F{Low risk AND<br/>no conflicts?}
    F -- yes --> G[Technical approval only<br/>CAB not required]
    F -- no --> H[cab_required = true]
    H --> I[Weekly scheduled job<br/>CABAgendaBuilder]
    I --> J[CAB meeting + agenda items<br/>ordered by risk]
    I --> K[Agenda email to CAB members]
```

## 🧩 Components

| Type | Name | Purpose |
|---|---|---|
| Script Include | [`ChangeRiskCalculator`](src/script_includes/ChangeRiskCalculator.js) | Weighted 0–100 score, returns risk and an explanation |
| Script Include | [`ChangeConflictChecker`](src/script_includes/ChangeConflictChecker.js) | Finds active changes on the same CI with an overlapping planned window |
| Business Rule | [`Change – Calculate Risk`](src/business_rules/change_calculate_risk.js) | *before insert/update* when CI, dates or type change |
| Script Include | [`CABAgendaBuilder`](src/script_includes/CABAgendaBuilder.js) | Builds next week's agenda, ordered by risk then start date |
| Scheduled Job | [`Weekly CAB Agenda`](src/scheduled_jobs/weekly_cab_agenda.js) | Runs every Thursday at 14:00 for the following week |
| Event + Notification | `change.cab.agenda` | Emails the HTML agenda to the CAB group |
| Fix Script | [`CAB setup`](src/fix_scripts/setup_cab_group_and_window.js) | Creates the CAB group and the weekend maintenance window, and sets the properties |
| System Properties | `x.change.*` | Weights, thresholds, maintenance schedule – see [docs/risk-model.md](docs/risk-model.md) |

## 📊 Risk model

| Factor | Max points | Rule |
|---|---|---|
| CI business criticality | 40 | 1-most critical = 40, 2 = 25, 3 = 10, 4 = 0 |
| Failed changes on this CI (180 days) | 30 | 10 points each, capped at 30 |
| Outside maintenance window | 20 | Planned start or end falls outside the `cmn_schedule` |
| Impacted business services | 10 | 2 points per affected service, capped at 10 |

**Score ≥ 60 → High · 30–59 → Moderate · < 30 → Low.** The breakdown is written to work notes, for example:
`Risk 65 (High): criticality 40, failed changes 20, outside window 0, services 5`

## 📦 Install

**Option 1 – Update set (recommended)**
1. Download the XML from [`update-set/`](update-set).
2. In your instance: **System Update Sets ▸ Retrieved Update Sets ▸ Import Update Set from XML**, then **Preview** and **Commit**.
3. Run the Fix Script **CAB setup – group, maintenance window, properties**. It creates the CAB group and the weekend *Change Maintenance Window* schedule, and points the properties at them.
4. Run the Fix Script **Seed demo changes** to create sample changes, including a failed history and a schedule conflict.

The update set contains the Script Includes, Business Rule, scheduled job, system properties, Fix Scripts, and the `change.cab.agenda` event with its notification.

**Option 2 – Build from source:** create the records listed under *Components* using the code in [`src/`](src). Configuration is in [docs/risk-model.md](docs/risk-model.md).

If the CAB Workbench plugin (`com.snc.change_management.cab`) is active, agenda items are also created on `cab_meeting`. Otherwise only the email is sent.

## ✅ Testing

See [tests/atf-test-plan.md](tests/atf-test-plan.md).

## 📸 Screenshots

Screenshots of the PDI build are in [docs/screenshots](docs/screenshots).

## 🛠️ Skills shown

Change Management · Risk Assessment · GlideSchedule · GlideAggregate · CAB Workbench · Scheduled Jobs · Events & Notifications · System Properties · ATF

---
**Author:** [Suresh Kumar](https://github.com/sureshksva) · Lead ServiceNow Architect
