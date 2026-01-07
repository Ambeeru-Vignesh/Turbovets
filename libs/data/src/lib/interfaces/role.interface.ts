import { IPermission } from './permission.interface';

export enum RoleType {
  OWNER = 'Owner',
  ADMIN = 'Admin',
  VIEWER = 'Viewer',
}

export interface IRole {
  id: string;
  name: RoleType;
  permissions: IPermission[];
  createdAt: Date;
  updatedAt: Date;
}

