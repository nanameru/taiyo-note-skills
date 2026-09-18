export function isAuthorized(login: unknown, allowlist: string): boolean {
  return typeof login === 'string' && allowlist.split(',').map(s => s.trim().toLowerCase()).filter(Boolean).includes(login.toLowerCase());
}
