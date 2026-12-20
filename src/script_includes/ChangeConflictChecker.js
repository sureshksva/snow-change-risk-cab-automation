/**
 * Script Include: ChangeConflictChecker
 *
 * Finds other active changes on the same CI whose planned window overlaps
 * this change's window. Two windows overlap when
 *     otherStart < thisEnd  AND  otherEnd > thisStart
 *
 *   var conflicts = new ChangeConflictChecker().find(current);
 *   // [ { sys_id, number, start, end } ]
 */
var ChangeConflictChecker = Class.create();
ChangeConflictChecker.prototype = {

    // New, Assess, Authorize, Scheduled, Implement
    ACTIVE_STATES: '-5,-4,-3,-2,-1',

    initialize: function () {},

    find: function (chg) {
        var conflicts = [];
        if (chg.cmdb_ci.nil() || chg.start_date.nil() || chg.end_date.nil()) return conflicts;

        var other = new GlideRecord('change_request');
        other.addQuery('cmdb_ci', chg.getValue('cmdb_ci'));
        other.addQuery('sys_id', '!=', chg.getUniqueValue());
        other.addQuery('state', 'IN', this.ACTIVE_STATES);
        other.addQuery('start_date', '<', chg.getValue('end_date'));
        other.addQuery('end_date', '>', chg.getValue('start_date'));
        other.orderBy('start_date');
        other.query();

        while (other.next()) {
            conflicts.push({
                sys_id: other.getUniqueValue(),
                number: other.getValue('number'),
                start: other.start_date.getDisplayValue(),
                end: other.end_date.getDisplayValue()
            });
        }
        return conflicts;
    },

    type: 'ChangeConflictChecker'
};
