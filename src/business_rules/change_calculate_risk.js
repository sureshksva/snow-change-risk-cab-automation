/**
 * Business Rule: Change – Calculate Risk
 * Table:    change_request
 * When:     before, Insert + Update, Order 300
 * Condition: current.type == 'normal' &&
 *            (current.operation() == 'insert' || current.cmdb_ci.changes() ||
 *             current.start_date.changes() || current.end_date.changes())
 *
 * Standard changes are pre-approved from a template and emergency changes go
 * to the ECAB, so only normal changes are scored here.
 */
(function executeRule(current, previous) {

    var result = new ChangeRiskCalculator().calculate(current);
    current.risk = result.risk;

    var conflicts = new ChangeConflictChecker().find(current);
    var conflictText = conflicts.length === 0 ? 'No schedule conflicts.' :
        'Conflicts with: ' + conflicts.map(function (c) {
            return c.number + ' (' + c.start + ' → ' + c.end + ')';
        }).join(', ');

    // conflict_status is an out-of-box field on change_request.
    current.conflict_status = conflicts.length ? 'Conflict' : 'No Conflict';

    // Low risk with no conflicts → technical approval only; anything else → CAB.
    current.cab_required = !(result.risk == '4' && conflicts.length === 0);

    current.work_notes = '[Risk assessment] ' + result.explanation + '\n' + conflictText +
        '\nCAB required: ' + (current.cab_required ? 'Yes' : 'No – technical approval only');

})(current, previous);
