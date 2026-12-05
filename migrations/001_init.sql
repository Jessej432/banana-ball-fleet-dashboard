-- Banana Ball Fleet Dashboard schema (additive foundations)

create table if not exists trucks (
  id text primary key,
  name text not null,
  unit_number text not null,
  truck_type text not null check (truck_type in ('box', 'semi')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists drivers (
  id text primary key,
  full_name text not null,
  phone text not null default '',
  email text not null default '',
  truck_id text references trucks(id),
  driver_type text not null check (driver_type in ('box', 'semi')),
  license_number text not null default '',
  license_expires_on date,
  dot_physical_expires_on date,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists route_weeks (
  id text primary key,
  label text not null,
  week_start date not null,
  week_end date not null,
  status text not null default 'upcoming' check (status in ('current', 'upcoming', 'past')),
  created_at timestamptz not null default now()
);

create table if not exists routes (
  id text primary key,
  week_id text not null references route_weeks(id),
  truck_id text not null references trucks(id),
  driver_id text references drivers(id),
  route_date date not null,
  origin text not null,
  destination text not null,
  distance_miles numeric(8,1) not null default 0,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists vehicle_compliance (
  id text primary key,
  truck_id text not null references trucks(id),
  item_type text not null,
  title text not null,
  due_on date not null,
  status text not null default 'upcoming' check (status in ('upcoming', 'due_soon', 'overdue', 'complete')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists driver_documents (
  id text primary key,
  driver_id text not null references drivers(id),
  doc_type text not null,
  title text not null,
  expires_on date,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists file_assets (
  id text primary key,
  owner_kind text not null check (owner_kind in ('route_week', 'vehicle_compliance', 'driver_document', 'expense')),
  owner_id text not null,
  file_name text not null,
  mime_type text not null default 'application/octet-stream',
  storage_backend text not null default 'local_stub' check (storage_backend in ('local_stub', 'google_drive')),
  local_path text,
  drive_file_id text,
  drive_web_view_link text,
  uploaded_at timestamptz not null default now()
);

create table if not exists expenses (
  id text primary key,
  truck_id text references trucks(id),
  driver_id text references drivers(id),
  category text not null,
  description text not null,
  amount_cents integer not null,
  expense_date date not null,
  scope text not null default 'all' check (scope in ('all', 'box', 'semi', 'driver')),
  created_at timestamptz not null default now()
);

create table if not exists pay_period_configs (
  id text primary key,
  name text not null,
  driver_type text not null check (driver_type in ('box', 'semi')),
  cadence text not null check (cadence in ('bi_monthly', 'every_other_wednesday')),
  expense_cutoff_rule text not null default '',
  payroll_submit_rule text not null default '',
  anchor_date date,
  is_active boolean not null default true,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists pay_periods (
  id text primary key,
  config_id text not null references pay_period_configs(id),
  label text not null,
  period_start date not null,
  period_end date not null,
  expense_cutoff_on date,
  payroll_submit_on date,
  status text not null default 'open' check (status in ('open', 'cutoff', 'submitted', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists webauthn_credentials (
  id text primary key,
  credential_id text not null unique,
  public_key text not null,
  counter bigint not null default 0,
  transports text not null default '',
  label text not null default 'iPhone',
  created_at timestamptz not null default now()
);

-- Dispatcher / fleet coordinator todos
-- source: 'manual' for Jesse-authored; 'compliance' for auto from vehicle_compliance (etc.)
create table if not exists todos (
  id text primary key,
  title text not null,
  notes text not null default '',
  source text not null check (source in ('manual', 'compliance')),
  item_type text not null default 'general',
  priority integer not null default 3 check (priority between 1 and 5),
  due_on date,
  status text not null default 'open' check (status in ('open', 'done', 'cancelled')),
  truck_id text references trucks(id),
  driver_id text references drivers(id),
  source_table text,
  source_id text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_todos_compliance_source
  on todos(source, source_table, source_id)
  where source <> 'manual' and source_id is not null;

-- Ink notebooks (iPhone Duo: finger/stylus via touch + Pointer Events)
-- notebooks → pages → strokes (strokes stored as JSON on each page)
create table if not exists ink_notebooks (
  id text primary key,
  title text not null default 'Untitled notebook',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists ink_pages (
  id text primary key,
  notebook_id text not null references ink_notebooks(id) on delete cascade,
  page_index integer not null default 0,
  title text not null default '',
  -- Serialized stroke payload: { version, strokes: [{ points: [{x,y,p,t}], color, width }] }
  strokes_json text not null default '{"version":1,"strokes":[]}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (notebook_id, page_index)
);

create index if not exists idx_ink_notebooks_updated on ink_notebooks(updated_at desc);
create index if not exists idx_ink_pages_notebook on ink_pages(notebook_id, page_index);

create index if not exists idx_routes_week on routes(week_id);
create index if not exists idx_routes_date on routes(route_date);
create index if not exists idx_vehicle_compliance_due on vehicle_compliance(due_on);
create index if not exists idx_driver_documents_expires on driver_documents(expires_on);
create index if not exists idx_expenses_date on expenses(expense_date);
create index if not exists idx_pay_periods_range on pay_periods(period_start, period_end);
create index if not exists idx_file_assets_owner on file_assets(owner_kind, owner_id);
create index if not exists idx_todos_due_priority on todos(status, due_on, priority);
