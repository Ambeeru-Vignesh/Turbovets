export enum PermissionType {
  CREATE_TASK = 'create_task',
  READ_TASK = 'read_task',
  UPDATE_TASK = 'update_task',
  DELETE_TASK = 'delete_task',
  VIEW_AUDIT_LOG = 'view_audit_log',
}

export interface IPermission {
  id: string;
  name: PermissionType;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

