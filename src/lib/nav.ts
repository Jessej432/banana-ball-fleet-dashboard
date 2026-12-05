export type NavItem = {
  href: string;
  label: string;
  short: string;
};

/** Thumb-friendly primary sections — order matches product surfaces. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/todos", label: "Dispatcher", short: "Todos" },
  { href: "/routes", label: "Routes", short: "Routes" },
  { href: "/vehicles", label: "Vehicles", short: "Fleet" },
  { href: "/drivers", label: "Drivers", short: "Drivers" },
  { href: "/invoicing", label: "Invoicing", short: "Pay" },
  { href: "/notes", label: "Notes", short: "Ink" },
];
