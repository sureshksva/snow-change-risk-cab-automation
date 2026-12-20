/**
 * Script Include: ChangeRiskCalculator
 *
 * Calculates a 0–100 risk score for a change_request and maps it to the
 * out-of-box risk choices (2 = High, 3 = Moderate, 4 = Low).
 *
 *   var r = new ChangeRiskCalculator().calculate(current);
 *   // { score: 65, risk: '2', label: 'High', parts: {...}, explanation: '...' }
 */
var ChangeRiskCalculator = Class.create();
ChangeRiskCalculator.prototype = {

    initialize: function () {
        this.lookbackDays = parseInt(gs.getProperty('x.change.failed_lookback_days', '180'), 10);
        this.highThreshold = parseInt(gs.getProperty('x.change.high_threshold', '60'), 10);
        this.moderateThreshold = parseInt(gs.getProperty('x.change.moderate_threshold', '30'), 10);
        this.scheduleId = gs.getProperty('x.change.maintenance_schedule', '');
    },

    calculate: function (chg) {
        var parts = {
            criticality: this._criticalityPoints(chg),
            failedChanges: this._failedChangePoints(chg),
            outsideWindow: this._windowPoints(chg),
            services: this._servicePoints(chg)
        };
        var score = parts.criticality + parts.failedChanges + parts.outsideWindow + parts.services;

        var risk, label;
        if (score >= this.highThreshold) { risk = '2'; label = 'High'; }
        else if (score >= this.moderateThreshold) { risk = '3'; label = 'Moderate'; }
        else { risk = '4'; label = 'Low'; }

        return {
            score: score,
            risk: risk,
            label: label,
            parts: parts,
            explanation: 'Risk ' + score + ' (' + label + '): criticality ' + parts.criticality +
                ', failed changes ' + parts.failedChanges +
                ', outside window ' + parts.outsideWindow +
                ', services ' + parts.services
        };
    },

    /** 0–40 from the CI's business criticality (1 = most critical). */
    _criticalityPoints: function (chg) {
        if (chg.cmdb_ci.nil()) return 20; // unknown CI is treated as medium risk
        var ci = chg.cmdb_ci.getRefRecord();
        // The out-of-box field name is spelled "busines_criticality".
        var crit = ci.isValidField('busines_criticality') ? ci.getValue('busines_criticality') : '';
        var map = { '1 - most critical': 40, '2 - somewhat critical': 25, '3 - less critical': 10, '4 - not critical': 0 };
        return map.hasOwnProperty(crit) ? map[crit] : 20;
    },

    /** 10 points per unsuccessful change on the same CI in the lookback period, max 30. */
    _failedChangePoints: function (chg) {
        if (chg.cmdb_ci.nil()) return 0;
        var ga = new GlideAggregate('change_request');
        ga.addQuery('cmdb_ci', chg.getValue('cmdb_ci'));
        ga.addQuery('close_code', 'unsuccessful');
        ga.addQuery('closed_at', '>=', gs.daysAgoStart(this.lookbackDays));
        ga.addQuery('sys_id', '!=', chg.getUniqueValue());
        ga.addAggregate('COUNT');
        ga.query();
        var count = ga.next() ? parseInt(ga.getAggregate('COUNT'), 10) : 0;
        return Math.min(count * 10, 30);
    },

    /** 20 points if planned start or end falls outside the maintenance schedule. */
    _windowPoints: function (chg) {
        if (!this.scheduleId || chg.start_date.nil() || chg.end_date.nil()) return 0;
        var sched = new GlideSchedule(this.scheduleId);
        var start = new GlideDateTime(chg.getValue('start_date'));
        var end = new GlideDateTime(chg.getValue('end_date'));
        var inside = sched.isInSchedule(start) && sched.isInSchedule(end);
        return inside ? 0 : 20;
    },

    /** 2 points per impacted business service (task_cmdb_ci_service), max 10. */
    _servicePoints: function (chg) {
        var ga = new GlideAggregate('task_cmdb_ci_service');
        ga.addQuery('task', chg.getUniqueValue());
        ga.addAggregate('COUNT');
        ga.query();
        var count = ga.next() ? parseInt(ga.getAggregate('COUNT'), 10) : 0;
        return Math.min(count * 2, 10);
    },

    type: 'ChangeRiskCalculator'
};
