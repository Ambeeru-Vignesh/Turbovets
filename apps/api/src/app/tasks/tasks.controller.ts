import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto, UpdateTaskDto, PermissionType } from '@turbovets/data';
import { JwtAuthGuard } from '@turbovets/auth';
import { RequirePermissions } from '@turbovets/auth';
import { PermissionsGuard } from '@turbovets/auth';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @UseGuards(PermissionsGuard)
  @RequirePermissions(PermissionType.CREATE_TASK)
  create(@Body() createTaskDto: CreateTaskDto, @Request() req) {
    return this.tasksService.create(createTaskDto, req.user);
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @RequirePermissions(PermissionType.READ_TASK)
  findAll(@Request() req) {
    console.log('GET /tasks - User:', req.user?.id, 'Email:', req.user?.email);
    return this.tasksService.findAll(req.user);
  }

  @Get(':id')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(PermissionType.READ_TASK)
  findOne(@Param('id') id: string, @Request() req) {
    return this.tasksService.findOne(id, req.user);
  }

  @Patch(':id')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(PermissionType.UPDATE_TASK)
  update(
    @Param('id') id: string,
    @Body() updateTaskDto: UpdateTaskDto,
    @Request() req,
  ) {
    return this.tasksService.update(id, updateTaskDto, req.user);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(PermissionType.DELETE_TASK)
  remove(@Param('id') id: string, @Request() req) {
    return this.tasksService.remove(id, req.user);
  }
}

