export enum Action {
  Create = 'create',
  Read = 'read',
  Update = 'update',
  Delete = 'delete',
}

// Subjects that are not schema classes.
export enum CaslSubject {
  // The staff-only `/dashboard/*` routes.
  Dashboard = 'Dashboard',
}

export enum CaslMetadataKey {
  CheckPolicy = 'casl_check_policy',
}
