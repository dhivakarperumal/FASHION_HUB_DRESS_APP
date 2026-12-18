const ADMIN_ROLES = new Set(['admin', 'superadmin']);

export function isAdminRole(role) {
  return ADMIN_ROLES.has(String(role || '').trim().toLowerCase());
}
