# Risk model and configuration

## Why a weighted score instead of a questionnaire

The out-of-box Risk Assessment questionnaire relies on what the requester answers. This model uses **data already in the CMDB and the change history**, so two changes to the same CI in the same window always get the same score. The two can work together: the higher of the questionnaire risk and the calculated risk can be kept.

## System properties

| Property | Default | Description |
|---|---|---|
| `x.change.failed_lookback_days` | `180` | Days of change history to check for failures |
| `x.change.high_threshold` | `60` | Score at or above this is High |
| `x.change.moderate_threshold` | `30` | Score at or above this is Moderate |
| `x.change.maintenance_schedule` | *(sys_id)* | `cmn_schedule` for approved maintenance windows |
| `x.change.cab_group` | *(sys_id)* | Group that receives the agenda email |

## Approval routing

| Risk | Conflicts | Path |
|---|---|---|
| Low | None | Technical approval (assignment group manager) → Scheduled |
| Low | Yes | CAB |
| Moderate | Any | Technical approval → CAB |
| High | Any | Technical approval → CAB → Change Manager |

In the change model or approval policy, the CAB step's condition is `cab_required = true`.

## Tuning

After a month of use, compare the scores with actual outcomes. Report: *closed changes by risk, grouped by close code*. If many "Low" changes fail, raise the failed-change weight or lower the moderate threshold.
