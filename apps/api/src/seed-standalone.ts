import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User } from './app/entities/user.entity';
import { Organization } from './app/entities/organization.entity';
import { Role, RoleType } from './app/entities/role.entity';
import { Permission, PermissionType } from './app/entities/permission.entity';
import * as bcrypt from 'bcrypt';

const AppDataSource = new DataSource({
  type: 'sqlite',
  database: 'task-management.db',
  entities: [User, Organization, Role, Permission],
  synchronize: true,
  logging: false,
});

async function seed() {
  console.log('🌱 Starting database seed...');

  await AppDataSource.initialize();

  // Create Permissions
  const permissionRepo = AppDataSource.getRepository(Permission);
  const permissions: Permission[] = [];

  for (const permType of Object.values(PermissionType)) {
    let permission = await permissionRepo.findOne({ where: { name: permType } });
    if (!permission) {
      permission = permissionRepo.create({
        name: permType,
        description: `Permission to ${permType.replace('_', ' ')}`,
      });
      permission = await permissionRepo.save(permission);
    }
    permissions.push(permission);
  }
  console.log('✅ Permissions created');

  // Create Roles
  const roleRepo = AppDataSource.getRepository(Role);
  const rolesMap = new Map<RoleType, Role>();

  const roleConfig = [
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

  for (const config of roleConfig) {
    let role = await roleRepo.findOne({
      where: { name: config.name },
      relations: ['permissions'],
    });

    if (!role) {
      role = roleRepo.create({
        name: config.name,
        permissions: permissions.filter((p) =>
          config.permissionNames.includes(p.name),
        ),
      });
      role = await roleRepo.save(role);
    } else {
      role.permissions = permissions.filter((p) =>
        config.permissionNames.includes(p.name),
      );
      role = await roleRepo.save(role);
    }
    rolesMap.set(config.name, role);
  }
  console.log('✅ Roles created');

  // Create Organizations
  const orgRepo = AppDataSource.getRepository(Organization);
  const organizations: Organization[] = [];

  let parentOrg = await orgRepo.findOne({ where: { name: 'Acme Corp' } });
  if (!parentOrg) {
    parentOrg = orgRepo.create({ name: 'Acme Corp', parentId: null });
    parentOrg = await orgRepo.save(parentOrg);
  }
  organizations.push(parentOrg);

  const childOrgs = [
    { name: 'Acme Engineering', parentId: parentOrg.id },
    { name: 'Acme Sales', parentId: parentOrg.id },
  ];

  for (const orgData of childOrgs) {
    let org = await orgRepo.findOne({ where: { name: orgData.name } });
    if (!org) {
      org = orgRepo.create(orgData);
      org = await orgRepo.save(org);
    }
    organizations.push(org);
  }
  console.log('✅ Organizations created');

  // Create Users
  const userRepo = AppDataSource.getRepository(User);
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
    const existingUser = await userRepo.findOne({ where: { email: data.email } });
    if (!existingUser) {
      const hashedPassword = await bcrypt.hash(data.password, 10);
      const user = userRepo.create({
        email: data.email,
        password: hashedPassword,
        firstName: data.firstName,
        lastName: data.lastName,
        roleId: rolesMap.get(data.role)!.id,
        organizationId: data.organization.id,
      });
      await userRepo.save(user);
    }
  }
  console.log('✅ Users created');

  console.log('🎉 Database seed completed!');
  await AppDataSource.destroy();
}

seed().catch((error) => {
  console.error('❌ Seed failed:', error);
  process.exit(1);
});

