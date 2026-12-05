// Cursor app identity: simulated private-app viewer for local development.
// Invented only — never a real person. Published apps never read this file.

import type { DevViewer } from "./identity.js";

export const DEV_VIEWER: DevViewer | null = {
  sub: "user:dev",
  email: "dev@example.com",
  name: "Dev Viewer",
};
