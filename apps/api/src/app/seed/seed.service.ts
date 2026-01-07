import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Role, RoleType } from '../entities/role.entity';
import { Permission, PermissionType } from '../entities/permission.entity';
import { Organization } from '../entities/organization.entity';
import { User } from '../entities/user.entity';

@Injectable()
export class SeedService {
  constructor(
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private permissionRepository: Repository<Permission>,
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async seed() {
    console.log('🌱 Starting database seed...');

    // Create Permissions
    const permissions = await this.createPermissions();
    console.log('✅ Permissions created');

    // Create Roles
    const roles = await this.createRoles(permissions);
    console.log('✅ Roles created');

    // Create Organizations
    const organizations = await this.createOrganizations();
    console.log('✅ Organizations created');

    // Create Users
    await this.createUsers(roles, organizations);
    console.log('✅ Users created');

    console.log('🎉 Database seed completed!');
  }

  private async createPermissions(): Promise<Permission[]> {
    const permissionData = [
      {
        name: PermissionType.CREATE_TASK,
        description: 'Create new tasks',
      },
      {
        name: PermissionType.READ_TASK,
        description: 'Read/view tasks',
      },
      {
        name: PermissionType.UPDATE_TASK,
        description: 'Update existing tasks',
      },
      {
        name: PermissionType.DELETE_TASK,
        description: 'Delete tasks',
      },
      {
        name: PermissionType.VIEW_AUDIT_LOG,
        description: 'View audit logs',
      },
    ];

    const permissions: Permission[] = [];
    for (const data of permissionData) {
      let permission = await this.permissionRepository.findOne({
        where: { name: data.name },
      });
      if (!permission) {
        permission = this.permissionRepository.create(data);
        permission = await this.permissionRepository.save(permission);
      }
      permissions.push(permission);
    }

    return permissions;
  }

  private async createRoles(
    permissions: Permission[],
  ): Promise<Map<RoleType, Role>> {
    const roleData = [
      {
        name: RoleType.OWNER,
        permissionNames: [
          PermissionType.CREATE_TASK,
          PermissionType.READ_TASK,
          PermissionType.UPDATE_TASK,
          PermissionType.DELETE_TASK,
          PermissionType.VIEW_AUDIT_LOG,
        ],
      },
      {
        name: RoleType.ADMIN,
        permissionNames: [
          PermissionType.CREATE_TASK,
          PermissionType.READ_TASK,
          PermissionType.UPDATE_TASK,
          PermissionType.DELETE_TASK,
          PermissionType.VIEW_AUDIT_LOG,
        ],
      },
      {
        name: RoleType.VIEWER,
        permissionNames: [PermissionType.READ_TASK],
      },
    ];

    const rolesMap = new Map<RoleType, Role>();

    for (const data of roleData) {
      let role = await this.roleRepository.findOne({
        where: { name: data.name },
        relations: ['permissions'],
      });

      if (!role) {
        role = this.roleRepository.create({
          name: data.name,
          permissions: permissions.filter((p) =>
            data.permissionNames.includes(p.name),
          ),
        });
        role = await this.roleRepository.save(role);
      } else {
        // Update permissions if they changed
        role.permissions = permissions.filter((p) =>
          data.permissionNames.includes(p.name),
        );
        role = await this.roleRepository.save(role);
      }

      rolesMap.set(data.name, role);
    }

    return rolesMap;
  }

  private async createOrganizations(): Promise<Organization[]> {
    const orgData = [
      { name: 'Acme Corp', parentId: null },
      { name: 'Acme Engineering', parentId: null }, // Will be set after parent creation
      { name: 'Acme Sales', parentId: null }, // Will be set after parent creation
    ];

    const organizations: Organization[] = [];

    // Create parent organization
    let parentOrg = await this.organizationRepository.findOne({
      where: { name: orgData[0].name },
    });
    if (!parentOrg) {
      parentOrg = this.organizationRepository.create({
        name: orgData[0].name,
        parentId: null,
      });
      parentOrg = await this.organizationRepository.save(parentOrg);
    }
    organizations.push(parentOrg);

    // Create child organizations
    for (let i = 1; i < orgData.length; i++) {
      let org = await this.organizationRepository.findOne({
        where: { name: orgData[i].name },
      });
      if (!org) {
        org = this.organizationRepository.create({
          name: orgData[i].name,
          parentId: parentOrg.id,
        });
        org = await this.organizationRepository.save(org);
      }
      organizations.push(org);
    }

    return organizations;
  }

  private async createUsers(
    roles: Map<RoleType, Role>,
    organizations: Organization[],
  ) {
    const userData = [
      {
        email: 'owner@acme.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Owner',
        role: RoleType.OWNER,
        organization: organizations[0],
      },
      {
        email: 'admin@acme.com',
        password: 'password123',
        firstName: 'Jane',
        lastName: 'Admin',
        role: RoleType.ADMIN,
        organization: organizations[0],
      },
      {
        email: 'viewer@acme.com',
        password: 'password123',
        firstName: 'Bob',
        lastName: 'Viewer',
        role: RoleType.VIEWER,
        organization: organizations[0],
      },
      {
        email: 'admin@engineering.com',
        password: 'password123',
        firstName: 'Alice',
        lastName: 'Engineer',
        role: RoleType.ADMIN,
        organization: organizations[1],
      },
    ];

    for (const data of userData) {
      const existingUser = await this.userRepository.findOne({
        where: { email: data.email },
      });

      if (!existingUser) {
        const hashedPassword = await bcrypt.hash(data.password, 10);
        const user = this.userRepository.create({
          email: data.email,
          password: hashedPassword,
          firstName: data.firstName,
          lastName: data.lastName,
          roleId: roles.get(data.role)!.id,
          organizationId: data.organization.id,
        });
        await this.userRepository.save(user);
      }
    }
  }
}

