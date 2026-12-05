import type { QueryFn } from "./db";

let seeded = false;

export async function seedIfEmpty(query: QueryFn): Promise<void> {
  if (seeded) return;
  const existing = await query<{ count: string }>(
    "select count(*)::text as count from trucks",
  );
  if (Number(existing[0]?.count ?? 0) > 0) {
    seeded = true;
    return;
  }

  await query(
    `insert into trucks (id, name, unit_number, truck_type, notes) values
      ('trk_box_1', 'Bananas Box', 'BX-14', 'box', 'Primary bananas box truck'),
      ('trk_semi_1', 'Coast Semi', 'SM-07', 'semi', 'Long-haul semi')`,
  );

  await query(
    `insert into drivers (id, full_name, phone, email, truck_id, driver_type, license_number, license_expires_on, dot_physical_expires_on, notes) values
      ('drv_1', 'Maya Ortiz', '555-0142', 'maya@example.com', 'trk_box_1', 'box', 'CDL-BOX-441', '2027-03-15', '2026-08-01', 'Box route lead'),
      ('drv_2', 'Jordan Lee', '555-0198', 'jordan@example.com', 'trk_semi_1', 'semi', 'CDL-SEMI-902', '2026-11-20', '2026-06-12', 'Semi lead')`,
  );

  await query(
    `insert into route_weeks (id, label, week_start, week_end, status) values
      ('wk_current', 'Current week', '2026-12-01', '2026-12-07', 'current'),
      ('wk_next', 'Upcoming week', '2026-12-08', '2026-12-14', 'upcoming')`,
  );

  await query(
    `insert into routes (id, week_id, truck_id, driver_id, route_date, origin, destination, distance_miles, notes) values
      ('rt_1', 'wk_current', 'trk_box_1', 'drv_1', '2026-12-02', 'Warehouse A', 'Stadium Gate', 48.5, 'Game-day bananas drop'),
      ('rt_2', 'wk_current', 'trk_box_1', 'drv_1', '2026-12-04', 'Warehouse A', 'River Market', 36.0, 'Midweek refill'),
      ('rt_3', 'wk_current', 'trk_semi_1', 'drv_2', '2026-12-03', 'Depot', 'Regional Hub', 214.0, 'Semi trunk run'),
      ('rt_4', 'wk_next', 'trk_box_1', 'drv_1', '2026-12-09', 'Warehouse A', 'Coast Arena', 62.0, 'Upcoming series'),
      ('rt_5', 'wk_next', 'trk_semi_1', 'drv_2', '2026-12-10', 'Depot', 'North Yard', 188.0, '')`,
  );

  await query(
    `insert into vehicle_compliance (id, truck_id, item_type, title, due_on, status, notes) values
      ('vc_1', 'trk_box_1', 'inspection', 'Annual truck inspection', '2026-12-18', 'due_soon', 'Upload certificate when renewed'),
      ('vc_2', 'trk_box_1', 'registration', 'Box truck registration', '2027-01-10', 'upcoming', ''),
      ('vc_3', 'trk_semi_1', 'inspection', 'Semi DOT inspection', '2026-12-12', 'due_soon', 'Trailer included'),
      ('vc_4', 'trk_semi_1', 'insurance', 'Liability insurance renewal', '2027-02-01', 'upcoming', '')`,
  );

  await query(
    `insert into driver_documents (id, driver_id, doc_type, title, expires_on, notes) values
      ('dd_1', 'drv_1', 'dot_physical', 'DOT physical', '2026-08-01', ''),
      ('dd_2', 'drv_1', 'license', 'CDL', '2027-03-15', ''),
      ('dd_3', 'drv_2', 'dot_physical', 'DOT physical', '2026-06-12', 'Renew soon'),
      ('dd_4', 'drv_2', 'license', 'CDL', '2026-11-20', '')`,
  );

  await query(
    `insert into expenses (id, truck_id, driver_id, category, description, amount_cents, expense_date, scope) values
      ('ex_1', 'trk_box_1', 'drv_1', 'fuel', 'Diesel fill — Stadium run', 12850, '2026-12-02', 'box'),
      ('ex_2', 'trk_semi_1', 'drv_2', 'fuel', 'Semi fuel — Regional Hub', 28600, '2026-12-03', 'semi'),
      ('ex_3', null, 'drv_1', 'meals', 'Driver meal — road day', 2400, '2026-12-04', 'driver')`,
  );

  await query(
    `insert into pay_period_configs (id, name, driver_type, cadence, expense_cutoff_rule, payroll_submit_rule, anchor_date, is_active, notes) values
      ('ppc_semi', 'Semi bi-monthly', 'semi', 'bi_monthly', 'End of period', 'Two business days after period end', '2026-12-01', true, 'Configurable — not a fixed year calendar'),
      ('ppc_box', 'Box every other Wednesday', 'box', 'every_other_wednesday', 'Friday before pay Wednesday', 'Submit to payroll Monday', '2026-12-03', true, 'Expense cutoff Friday before; payroll Monday')`,
  );

  await query(
    `insert into pay_periods (id, config_id, label, period_start, period_end, expense_cutoff_on, payroll_submit_on, status) values
      ('pp_semi_1', 'ppc_semi', 'Semi Dec 1–15', '2026-12-01', '2026-12-15', '2026-12-15', '2026-12-17', 'open'),
      ('pp_box_1', 'ppc_box', 'Box pay Wed Dec 17', '2026-12-04', '2026-12-17', '2026-12-12', '2026-12-15', 'open'),
      ('pp_box_2', 'ppc_box', 'Box pay Wed Dec 31', '2026-12-18', '2026-12-31', '2026-12-26', '2026-12-29', 'open')`,
  );

  await query(
    `insert into todos (id, title, notes, source, item_type, priority, due_on, status, truck_id) values
      ('todo_manual_1', 'Confirm bananas box schedule upload', 'Jesse: chase latest PDF from ops', 'manual', 'ops', 2, '2026-12-06', 'open', 'trk_box_1'),
      ('todo_manual_2', 'Call insurance broker', 'Ask about semi liability renewal quote', 'manual', 'admin', 3, '2026-12-20', 'open', 'trk_semi_1')`,
  );

  await query(
    `insert into file_assets (id, owner_kind, owner_id, file_name, mime_type, storage_backend, local_path) values
      ('fa_1', 'route_week', 'wk_current', 'bananas-box-week-schedule.pdf', 'application/pdf', 'local_stub', 'uploads/stub/bananas-box-week-schedule.pdf')`,
  );

  await query(
    `insert into ink_notebooks (id, title) values
      ('nb_demo', 'Fleet scratch pad')`,
  );
  await query(
    `insert into ink_pages (id, notebook_id, page_index, title, strokes_json) values
      ('pg_demo_0', 'nb_demo', 0, 'Page 1', '{"version":1,"strokes":[]}'),
      ('pg_demo_1', 'nb_demo', 1, 'Page 2', '{"version":1,"strokes":[]}')`,
  );

  seeded = true;
}
