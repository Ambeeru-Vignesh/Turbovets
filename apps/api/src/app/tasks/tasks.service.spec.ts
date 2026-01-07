import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TasksService } from './tasks.service';
import { Task } from '../entities/task.entity';
import { Organization } from '../entities/organization.entity';
import { User, RoleType } from '../entities/user.entity';
import { RbacService } from '@turbovets/auth';
import { PermissionType } from '@turbovets/data';

describe('TasksService', () => {
  let service: TasksService;
  let taskRepository: Repository<Task>;
  let organizationRepository: Repository<Organization>;
  let rbacService: RbacService;

  const mockTaskRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  };

  const mockOrganizationRepository = {
    findOne: jest.fn(),
  };

  const mockRbacService = {
    hasPermission: jest.fn(),
    canModifyTask: jest.fn(),
    canAccessOrganization: jest.fn(),
  };

  const mockUser: User = {
    id: 'user1',
    email: 'test@example.com',
    password: 'hashed',
    firstName: 'Test',
    lastName: 'User',
    organizationId: 'org1',
    roleId: 'role1',
    role: {
      id: 'role1',
      name: RoleType.ADMIN,
      permissions: [
        { id: 'perm1', name: PermissionType.CREATE_TASK, description: '' },
        { id: 'perm2', name: PermissionType.READ_TASK, description: '' },
        { id: 'perm3', name: PermissionType.UPDATE_TASK, description: '' },
        { id: 'perm4', name: PermissionType.DELETE_TASK, description: '' },
      ],
    },
    organization: { id: 'org1', name: 'Test Org' },
    createdAt: new Date(),
    updatedAt: new Date(),
  } as User;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        {
          provide: getRepositoryToken(Task),
          useValue: mockTaskRepository,
        },
        {
          provide: getRepositoryToken(Organization),
          useValue: mockOrganizationRepository,
        },
        {
          provide: RbacService,
          useValue: mockRbacService,
        },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
    taskRepository = module.get<Repository<Task>>(getRepositoryToken(Task));
    organizationRepository = module.get<Repository<Organization>>(
      getRepositoryToken(Organization),
    );
    rbacService = module.get<RbacService>(RbacService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new task', async () => {
      const createTaskDto = {
        title: 'Test Task',
        description: 'Test Description',
        status: 'todo' as const,
        category: 'Work' as const,
      };

      const mockTask = {
        id: 'task1',
        ...createTaskDto,
        organizationId: mockUser.organizationId,
        createdById: mockUser.id,
        order: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockTaskRepository.create.mockReturnValue(mockTask);
      mockTaskRepository.save.mockResolvedValue(mockTask);

      const result = await service.create(createTaskDto, mockUser);

      expect(result).toBeDefined();
      expect(result.title).toBe('Test Task');
      expect(result.organizationId).toBe(mockUser.organizationId);
      expect(result.createdById).toBe(mockUser.id);
    });
  });

  describe('findAll', () => {
    it('should return tasks accessible to user', async () => {
      const mockTasks = [
        {
          id: 'task1',
          title: 'Task 1',
          organizationId: 'org1',
          createdById: 'user1',
        },
      ];

      mockRbacService.hasPermission.mockReturnValue(true);
      mockTaskRepository.find.mockResolvedValue(mockTasks);
      mockOrganizationRepository.findOne.mockResolvedValue({
        id: 'org1',
        children: [],
      });

      const result = await service.findAll(mockUser);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });
});

