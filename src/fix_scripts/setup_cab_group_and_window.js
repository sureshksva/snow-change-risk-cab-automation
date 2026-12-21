/**
 * Fix Script: CAB setup – group, maintenance window, properties
 *
 * Creates (if missing) the CAB group and the "Change Maintenance Window"
 * schedule (Sat + Sun 00:00–06:00), then points the x.change.* properties at
 * them. Groups and schedules are data, not application files, so they are
 * created here rather than shipped in the update set. Safe to run again.
 */
(function setupCab() {

    // 1. CAB group: reuse the demo "CAB Approval" group if present.
    var group = new GlideRecord('sys_user_group');
    if (!group.get('name', 'CAB Approval') && !group.get('name', 'Change Advisory Board')) {
        group.initialize();
        group.name = 'Change Advisory Board';
        group.description = 'Reviews moderate and high risk changes (weekly CAB).';
        group.insert();
        gs.info('Created group: Change Advisory Board');
    }
    var groupId = group.getUniqueValue();

    // 2. Maintenance window schedule.
    var sched = new GlideRecord('cmn_schedule');
    if (!sched.get('name', 'Change Maintenance Window')) {
        sched.initialize();
        sched.name = 'Change Maintenance Window';
        sched.description = 'Approved change window: Saturday and Sunday 00:00–06:00.';
        sched.insert();
        gs.info('Created schedule: Change Maintenance Window');
    }
    var schedId = sched.getUniqueValue();

    var span = new GlideRecord('cmn_schedule_span');
    span.addQuery('schedule', schedId);
    span.query();
    if (!span.hasNext()) {
        span.initialize();
        span.schedule = schedId;
        span.name = 'Weekend maintenance';
        span.start_date_time = '20261226T000000';   // a Saturday
        span.end_date_time = '20261226T060000';
        span.repeat_type = 'weekly';
        span.repeat_count = 1;
        span.days_of_week = '67';                  // 6 = Saturday, 7 = Sunday
        span.insert();
        gs.info('Created schedule entry: Sat + Sun 00:00–06:00');
    }

    // 3. Properties.
    setProp('x.change.maintenance_schedule', schedId);
    setProp('x.change.cab_group', groupId);

    function setProp(name, value) {
        var p = new GlideRecord('sys_properties');
        if (!p.get('name', name)) {
            p.initialize();
            p.name = name;
            p.type = 'string';
        }
        p.value = value;
        p.update();
        gs.info('Property ' + name + ' = ' + value);
    }
})();
