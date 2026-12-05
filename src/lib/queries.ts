import { sql } from "./db";
import type {
  Driver,
  DriverDocument,
  Expense,
  FileAsset,
  PayPeriod,
  PayPeriodConfig,
  RouteRow,
  RouteWeek,
  Truck,
  VehicleCompliance,
} from "./types";

export async function getTrucks(): Promise<Truck[]> {
  return sql<Truck>(
    `select id, name, unit_number, truck_type, notes from trucks order by truck_type, name`,
  );
}

export async function getDrivers(): Promise<Driver[]> {
  return sql<Driver>(
    `select id, full_name, phone, email, truck_id, driver_type, license_number,
            license_expires_on::text as license_expires_on,
            dot_physical_expires_on::text as dot_physical_expires_on, notes
     from drivers order by full_name`,
  );
}

export async function getRouteWeeks(): Promise<RouteWeek[]> {
  return sql<RouteWeek>(
    `select id, label, week_start::text as week_start, week_end::text as week_end, status
     from route_weeks
     order by week_start`,
  );
}

export async function getRoutesForWeek(weekId: string): Promise<RouteRow[]> {
  return sql<RouteRow>(
    `select r.id, r.week_id, r.truck_id, r.driver_id,
            r.route_date::text as route_date, r.origin, r.destination,
            r.distance_miles, r.notes,
            t.name as truck_name, t.unit_number, d.full_name as driver_name
     from routes r
     join trucks t on t.id = r.truck_id
     left join drivers d on d.id = r.driver_id
     where r.week_id = $1
     order by r.route_date, t.name`,
    [weekId],
  );
}

export async function getVehicleCompliance(): Promise<VehicleCompliance[]> {
  return sql<VehicleCompliance>(
    `select v.id, v.truck_id, v.item_type, v.title, v.due_on::text as due_on,
            v.status, v.notes, t.name as truck_name, t.unit_number
     from vehicle_compliance v
     join trucks t on t.id = v.truck_id
     order by v.due_on`,
  );
}

export async function getDriverDocuments(): Promise<DriverDocument[]> {
  return sql<DriverDocument>(
    `select dd.id, dd.driver_id, dd.doc_type, dd.title,
            dd.expires_on::text as expires_on, dd.notes, d.full_name as driver_name
     from driver_documents dd
     join drivers d on d.id = dd.driver_id
     order by dd.expires_on nulls last`,
  );
}

export async function getExpenses(filter?: {
  scope?: string;
}): Promise<Expense[]> {
  if (filter?.scope && filter.scope !== "all") {
    return sql<Expense>(
      `select e.id, e.truck_id, e.driver_id, e.category, e.description, e.amount_cents,
              e.expense_date::text as expense_date, e.scope,
              t.name as truck_name, d.full_name as driver_name
       from expenses e
       left join trucks t on t.id = e.truck_id
       left join drivers d on d.id = e.driver_id
       where e.scope = $1
       order by e.expense_date desc`,
      [filter.scope],
    );
  }
  return sql<Expense>(
    `select e.id, e.truck_id, e.driver_id, e.category, e.description, e.amount_cents,
            e.expense_date::text as expense_date, e.scope,
            t.name as truck_name, d.full_name as driver_name
     from expenses e
     left join trucks t on t.id = e.truck_id
     left join drivers d on d.id = e.driver_id
     order by e.expense_date desc`,
  );
}

export async function getPayPeriodConfigs(): Promise<PayPeriodConfig[]> {
  return sql<PayPeriodConfig>(
    `select id, name, driver_type, cadence, expense_cutoff_rule, payroll_submit_rule,
            anchor_date::text as anchor_date, is_active, notes
     from pay_period_configs
     order by driver_type`,
  );
}

export async function getPayPeriods(): Promise<PayPeriod[]> {
  return sql<PayPeriod>(
    `select p.id, p.config_id, p.label,
            p.period_start::text as period_start, p.period_end::text as period_end,
            p.expense_cutoff_on::text as expense_cutoff_on,
            p.payroll_submit_on::text as payroll_submit_on, p.status,
            c.name as config_name, c.driver_type
     from pay_periods p
     join pay_period_configs c on c.id = p.config_id
     order by p.period_start`,
  );
}

export async function getFileAssets(
  ownerKind: string,
  ownerId: string,
): Promise<FileAsset[]> {
  return sql<FileAsset>(
    `select id, owner_kind, owner_id, file_name, mime_type, storage_backend,
            local_path, drive_file_id, drive_web_view_link,
            uploaded_at::text as uploaded_at
     from file_assets
     where owner_kind = $1 and owner_id = $2
     order by uploaded_at desc`,
    [ownerKind, ownerId],
  );
}
