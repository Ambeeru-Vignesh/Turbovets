import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Task, TaskStatus, TaskCategory } from '../entities/task.entity';
import { User } from '../entities/user.entity';
import { RoleType } from '../entities/role.entity';
import { Organization } from '../entities/organization.entity';
import { CreateTaskDto, UpdateTaskDto, PermissionType } from '@turbovets/data';
import { RbacService } from '@turbovets/auth';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private taskRepository: Repository<Task>,
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
    private rbacService: RbacService,
  ) {}

  async create(createTaskDto: CreateTaskDto, user: User): Promise<Task> {
    const task = this.taskRepository.create({
      ...createTaskDto,
      organizationId: user.organizationId,
      createdById: user.id,
      status: createTaskDto.status || TaskStatus.TODO,
      category: createTaskDto.category || TaskCategory.WORK,
      order: 0,
    });

    return this.taskRepository.save(task);
  }

  async findAll(user: User): Promise<Task[]> {
    try {
      const userPermissions = user.role?.permissions?.map((p: any) => p.name) || [];

      if (
        !this.rbacService.hasPermission(
          userPermissions,
          PermissionType.READ_TASK,
        )
      ) {
        throw new ForbiddenException('Insufficient permissions to read tasks');
      }

      // Get user's organization and child organizations
      const orgHierarchy = await this.getOrganizationHierarchy(
        user.organizationId,
      );
      const accessibleOrgIds = [user.organizationId, ...orgHierarchy];

      const tasks = await this.taskRepository.find({
        where: {
          organizationId: In(accessibleOrgIds),
        },
        relations: ['createdBy', 'assignedTo', 'organization'],
        order: { order: 'ASC', createdAt: 'DESC' },
      });

      return tasks || [];
    } catch (error) {
      console.error('Error in findAll:', error);
      throw error;
    }
  }

  async findOne(id: string, user: User): Promise<Task> {
    const task = await this.taskRepository.findOne({
      where: { id },
      relations: ['createdBy', 'assignedTo', 'organization'],
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    // Check if user can access this task's organization
    const orgHierarchy = await this.getOrganizationHierarchy(
      user.organizationId,
    );
    const accessibleOrgIds = [user.organizationId, ...orgHierarchy];

    if (!accessibleOrgIds.includes(task.organizationId)) {
      throw new ForbiddenException('Access denied to this task');
    }

    return task;
  }

  async update(id: string, updateTaskDto: UpdateTaskDto, user: User): Promise<Task> {
    const task = await this.findOne(id, user);

    const userPermissions = user.role.permissions.map((p: any) => p.name);

    if (
      !this.rbacService.hasPermission(
        userPermissions,
        PermissionType.UPDATE_TASK,
      )
    ) {
      throw new ForbiddenException('Insufficient permissions to update tasks');
    }

    // Check if user can modify this task
    const orgHierarchy = await this.getOrganizationHierarchy(
      user.organizationId,
    );
    const orgHierarchyMap = new Map<string, string[]>();
    orgHierarchyMap.set(user.organizationId, orgHierarchy);

    const canModify = this.rbacService.canModifyTask(
      user.id,
      task.createdById,
      user.organizationId,
      task.organizationId,
      user.role.name,
      true,
    );

    if (!canModify && task.organizationId !== user.organizationId) {
      throw new ForbiddenException('Cannot modify tasks from other organizations');
    }

    Object.assign(task, updateTaskDto);
    return this.taskRepository.save(task);
  }

  async remove(id: string, user: User): Promise<void> {
    const task = await this.findOne(id, user);

    const userPermissions = user.role.permissions.map((p: any) => p.name);

    if (
      !this.rbacService.hasPermission(
        userPermissions,
        PermissionType.DELETE_TASK,
      )
    ) {
      throw new ForbiddenException('Insufficient permissions to delete tasks');
    }

    // Check if user can modify this task
    const canModify = this.rbacService.canModifyTask(
      user.id,
      task.createdById,
      user.organizationId,
      task.organizationId,
      user.role.name,
      true,
    );

    if (!canModify && task.organizationId !== user.organizationId) {
      throw new ForbiddenException('Cannot delete tasks from other organizations');
    }

    await this.taskRepository.remove(task);
  }

  private async getOrganizationHierarchy(
    orgId: string,
  ): Promise<string[]> {
    try {
      const children: string[] = [];
      const org = await this.organizationRepository.findOne({
        where: { id: orgId },
        relations: ['children'],
      });

      if (org && org.children && org.children.length > 0) {
        for (const child of org.children) {
          children.push(child.id);
          const grandChildren = await this.getOrganizationHierarchy(child.id);
          children.push(...grandChildren);
        }
      }

      return children;
    } catch (error) {
      console.error('Error getting organization hierarchy:', error);
      return [];
    }
  }
}

