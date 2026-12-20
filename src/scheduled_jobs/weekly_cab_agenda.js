/**
 * Scheduled Script Execution: Weekly CAB Agenda
 * Run: Weekly, Thursday 14:00 (time zone of the CAB group)
 */
var count = new CABAgendaBuilder().build();
gs.info('[Weekly CAB Agenda] Agenda built with ' + count + ' change(s).');
