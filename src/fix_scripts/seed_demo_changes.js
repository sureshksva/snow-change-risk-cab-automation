/**
 * Background Script: seed demo changes on a PDI.
 * Creates two failed changes in the past on one server, plus two overlapping
 * changes next week on that same server (a conflict), and one low-risk change.
 */
(function seed() {

    var server = new GlideRecord('cmdb_ci_linux_server');
    server.setLimit(1);
    server.query();
    if (!server.next()) { gs.error('No Linux server CI found.'); return; }
    var ciId = server.getUniqueValue();

    var low = new GlideRecord('cmdb_ci_win_server');
    low.setLimit(1);
    low.query();
    low.next();

    function makeChange(desc, ci, startDaysFromNow, hours, closeCode) {
        var start = new GlideDateTime();
        start.addDaysUTC(startDaysFromNow);
        var end = new GlideDateTime(start);
        end.addSeconds(hours * 3600);

        var c = new GlideRecord('change_request');
        c.initialize();
        c.type = 'normal';
        c.short_description = desc;
        c.cmdb_ci = ci;
        c.start_date = start;
        c.end_date = end;
        if (closeCode) {
            c.setWorkflow(false); // historic record: skip the approval flow
            c.state = 3;          // Closed
            c.close_code = closeCode;
            c.close_notes = 'Demo history';
            c.closed_at = end;
        }
        return c.insert();
    }

    makeChange('Demo – kernel patch (failed)', ciId, -60, 2, 'unsuccessful');
    makeChange('Demo – storage driver update (failed)', ciId, -20, 2, 'unsuccessful');
    makeChange('Demo – OS patching next week', ciId, 8, 4, null);
    makeChange('Demo – app deployment overlapping', ciId, 8, 2, null);
    if (low.isValidRecord()) makeChange('Demo – low-risk config change', low.getUniqueValue(), 9, 1, null);

    gs.info('Demo changes created.');
})();
