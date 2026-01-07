import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuditLogService } from '../services/audit-log.service';

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(private auditLogService: AuditLogService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { user, method, url, ip, headers } = request;

    if (!user) {
      return next.handle();
    }

    const action = `${method} ${url}`;
    const resource = url.split('/')[1] || 'unknown';
    const resourceId = request.params?.id || null;
    const ipAddress = ip || request.connection.remoteAddress || 'unknown';
    const userAgent = headers['user-agent'] || 'unknown';

    return next.handle().pipe(
      tap(() => {
        this.auditLogService.log(
          user.id,
          action,
          resource,
          resourceId,
          ipAddress,
          userAgent,
          {
            method,
            url,
          },
        );
      }),
    );
  }
}

