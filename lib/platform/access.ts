export type Role = 'consulta' | 'investigador' | 'administrador';
export interface Principal {
  id: string; email: string; role: Role; active: boolean;
  can_export: boolean; reservoirs: string[];
}
export type Action = 'view' | 'export' | 'publish' | 'manage_users';
export function allowed(user: Principal, action: Action, reservoir?: string): boolean {
  if (!user.active || !['consulta','investigador','administrador'].includes(user.role)) return false;
  if (reservoir && !user.reservoirs.includes(reservoir)) return false;
  if (action === 'view') return true;
  if (action === 'export') return user.role === 'administrador' || (user.role === 'investigador' && user.can_export);
  return user.role === 'administrador';
}
