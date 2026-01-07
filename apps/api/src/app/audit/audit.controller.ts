import { Controller, Get, UseGuards, Request, Query } from '@nestjs/common';
import { AuditLogService } from '../services/audit-log.service';
import { JwtAuthGuard, RolesGuard, Roles } from '@turbovets/auth';
import { RoleType, PermissionType } from '@turbovets/data';
import { RequirePermissions, PermissionsGuard } from '@turbovets/auth';

@Controller('audit-log')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(RoleType.OWNER, RoleType.ADMIN)
@RequirePermissions(PermissionType.VIEW_AUDIT_LOG)
export class AuditController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @Get()
  findAll(@Request() req, @Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit, 10) : 100;
    return this.auditLogService.findAll(req.user.id, limitNum);
  }
}

