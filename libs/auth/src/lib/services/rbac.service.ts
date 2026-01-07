import { Injectable } from '@nestjs/common';
import { RoleType, PermissionType } from '@turbovets/data';

@Injectable()
export class RbacService {
  /**
   * Check if user has permission to access a resource
   */
  hasPermission(
    userPermissions: PermissionType[],
    requiredPermission: PermissionType,
  ): boolean {
    return userPermissions.includes(requiredPermission);
  }

  /**
   * Check if user has any of the required permissions
   */
  hasAnyPermission(
    userPermissions: PermissionType[],
    requiredPermissions: PermissionType[],
  ): boolean {
    return requiredPermissions.some((permission) =>
      userPermissions.includes(permission),
    );
  }

  /**
   * Check if user can access organization resource
   * Users can access resources from their own org or child orgs
   */
  canAccessOrganization(
    userOrgId: string,
    resourceOrgId: string,
    userRole: RoleType,
    orgHierarchy: Map<string, string[]>,
  ): boolean {
    // Owner and Admin can access their org and child orgs
    if (userRole === RoleType.OWNER || userRole === RoleType.ADMIN) {
      if (userOrgId === resourceOrgId) {
        return true;
      }
      const childOrgs = orgHierarchy.get(userOrgId) || [];
      return childOrgs.includes(resourceOrgId);
    }

    // Viewer can only access their own org
    return userOrgId === resourceOrgId;
  }

  /**
   * Check if user can modify a task
   * Users can modify tasks they created or tasks in their org (if they have permission)
   */
  canModifyTask(
    userId: string,
    taskCreatedById: string,
    userOrgId: string,
    taskOrgId: string,
    userRole: RoleType,
    hasUpdatePermission: boolean,
  ): boolean {
    if (!hasUpdatePermission) {
      return false;
    }

    // Can modify own tasks
    if (userId === taskCreatedById) {
      return true;
    }

    // Owner and Admin can modify tasks in their org
    if (userRole === RoleType.OWNER || userRole === RoleType.ADMIN) {
      return userOrgId === taskOrgId;
    }

    return false;
  }
}

