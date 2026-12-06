const MATRIX = {
  admin: new Set([
    'view:home',
    'view:projects',
    'view:kanban',
    'view:tasks',
    'view:contacts',
    'contacts:create',
    'contacts:edit',
    'contacts:delete',
    'projects:create',
    'projects:edit',
    'projects:delete',
    'projects:stage',
    'projects:technical',
    'commercial:view',
    'commercial:edit',
    'tasks:manage',
    'stages:manage',
    'users:manage',
  ]),
  ventas: new Set([
    'view:home',
    'view:projects',
    'view:kanban',
    'view:tasks',
    'view:contacts',
    'contacts:create',
    'contacts:edit',
    'projects:create',
    'projects:edit',
    'projects:stage',
    'projects:technical',
    'commercial:view',
    'commercial:edit',
    'tasks:manage',
  ]),
  produccion: new Set([
    'view:home',
    'view:projects',
    'view:kanban',
    'view:tasks',
    'view:contacts',
    'projects:stage',
    'projects:technical',
    'tasks:manage',
  ]),
};

export function can(role, action) {
  const perms = MATRIX[role];
  return perms ? perms.has(action) : false;
}
