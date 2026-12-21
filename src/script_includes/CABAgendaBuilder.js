/**
 * Script Include: CABAgendaBuilder
 *
 * Collects next week's CAB-required changes, orders them by risk then planned
 * start, creates CAB Workbench agenda items (when that plugin is active) and
 * fires an event carrying an HTML agenda for the CAB email.
 */
var CABAgendaBuilder = Class.create();
CABAgendaBuilder.prototype = {

    initialize: function () {
        this.cabGroup = gs.getProperty('x.change.cab_group', '');
    },

    build: function () {
        var from = gs.beginningOfNextWeek();
        var to = gs.endOfNextWeek();
        var changes = this._collect(from, to);

        if (changes.length === 0) {
            gs.info('[CABAgendaBuilder] No CAB-required changes for next week.');
            return 0;
        }

        if (gs.tableExists('cab_meeting')) {
            this._createWorkbenchMeeting(changes, from);
        }

        // The first change on the agenda carries the event, so the notification
        // on change_request fires. parm1 holds the full HTML agenda.
        var first = new GlideRecord('change_request');
        first.get(changes[0].sys_id);
        gs.eventQueue('change.cab.agenda', first, this._html(changes, from, to), this.cabGroup);
        return changes.length;
    },

    _collect: function (from, to) {
        var list = [];
        var chg = new GlideRecord('change_request');
        chg.addQuery('cab_required', true);
        chg.addQuery('state', 'IN', '-4,-3'); // Assess, Authorize
        chg.addQuery('start_date', '>=', from);
        chg.addQuery('start_date', '<=', to);
        chg.orderBy('risk');        // 2 High before 3 Moderate
        chg.orderBy('start_date');
        chg.query();
        while (chg.next()) {
            list.push({
                sys_id: chg.getUniqueValue(),
                number: chg.getValue('number'),
                short: chg.getValue('short_description'),
                risk: chg.risk.getDisplayValue(),
                ci: chg.cmdb_ci.getDisplayValue(),
                start: chg.start_date.getDisplayValue(),
                requester: chg.requested_by.getDisplayValue(),
                conflict: chg.getValue('conflict_status')
            });
        }
        return list;
    },

    _createWorkbenchMeeting: function (changes, from) {
        var mtg = new GlideRecord('cab_meeting');
        mtg.initialize();
        mtg.name = 'Weekly CAB – week of ' + new GlideDateTime(from).getDate().getDisplayValue();
        var meetingId = mtg.insert();

        changes.forEach(function (c, i) {
            var item = new GlideRecord('cab_agenda_item');
            item.initialize();
            item.cab_meeting = meetingId;
            item.task = c.sys_id;
            item.order = (i + 1) * 100;
            item.insert();
        });
    },

    _html: function (changes, from, to) {
        var rows = changes.map(function (c, i) {
            return '<tr><td>' + (i + 1) + '</td><td>' + c.number + '</td><td>' + c.risk +
                '</td><td>' + c.short + '</td><td>' + c.ci + '</td><td>' + c.start +
                '</td><td>' + c.requester + '</td><td>' + c.conflict + '</td></tr>';
        }).join('');
        return '<h3>CAB agenda: ' + from + ' – ' + to + '</h3>' +
            '<table border="1" cellpadding="4" cellspacing="0">' +
            '<tr><th>#</th><th>Change</th><th>Risk</th><th>Summary</th><th>CI</th>' +
            '<th>Planned start</th><th>Requested by</th><th>Conflict</th></tr>' +
            rows + '</table>';
    },

    type: 'CABAgendaBuilder'
};
