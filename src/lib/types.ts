export type TruckType = "box" | "semi";
export type TodoSource = "manual" | "compliance";
export type TodoStatus = "open" | "done" | "cancelled";

export type Truck = {
  id: string;
  name: string;
  unit_number: string;
  truck_type: TruckType;
  notes: string;
};

export type Driver = {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  truck_id: string | null;
  driver_type: TruckType;
  license_number: string;
  license_expires_on: string | null;
  dot_physical_expires_on: string | null;
  notes: string;
};

export type RouteWeek = {
  id: string;
  label: string;
  week_start: string;
  week_end: string;
  status: "current" | "upcoming" | "past";
};

export type RouteRow = {
  id: string;
  week_id: string;
  truck_id: string;
  driver_id: string | null;
  route_date: string;
  origin: string;
  destination: string;
  distance_miles: string | number;
  notes: string;
  truck_name?: string;
  unit_number?: string;
  driver_name?: string;
};

export type VehicleCompliance = {
  id: string;
  truck_id: string;
  item_type: string;
  title: string;
  due_on: string;
  status: "upcoming" | "due_soon" | "overdue" | "complete";
  notes: string;
  truck_name?: string;
  unit_number?: string;
};

export type DriverDocument = {
  id: string;
  driver_id: string;
  doc_type: string;
  title: string;
  expires_on: string | null;
  notes: string;
  driver_name?: string;
};

export type Expense = {
  id: string;
  truck_id: string | null;
  driver_id: string | null;
  category: string;
  description: string;
  amount_cents: number;
  expense_date: string;
  scope: "all" | "box" | "semi" | "driver";
  truck_name?: string;
  driver_name?: string;
};

export type PayPeriodConfig = {
  id: string;
  name: string;
  driver_type: TruckType;
  cadence: "bi_monthly" | "every_other_wednesday";
  expense_cutoff_rule: string;
  payroll_submit_rule: string;
  anchor_date: string | null;
  is_active: boolean;
  notes: string;
};

export type PayPeriod = {
  id: string;
  config_id: string;
  label: string;
  period_start: string;
  period_end: string;
  expense_cutoff_on: string | null;
  payroll_submit_on: string | null;
  status: "open" | "cutoff" | "submitted" | "closed";
  config_name?: string;
  driver_type?: TruckType;
};

export type Todo = {
  id: string;
  title: string;
  notes: string;
  source: TodoSource;
  item_type: string;
  priority: number;
  due_on: string | null;
  status: TodoStatus;
  truck_id: string | null;
  driver_id: string | null;
  source_table: string | null;
  source_id: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  truck_name?: string;
  unit_number?: string;
};

export type FileAsset = {
  id: string;
  owner_kind:
    | "route_week"
    | "vehicle_compliance"
    | "driver_document"
    | "expense";
  owner_id: string;
  file_name: string;
  mime_type: string;
  storage_backend: "local_stub" | "google_drive";
  local_path: string | null;
  drive_file_id: string | null;
  drive_web_view_link: string | null;
  uploaded_at: string;
};
