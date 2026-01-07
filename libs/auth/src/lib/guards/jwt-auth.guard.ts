import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Observable } from 'rxjs';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    if (err) {
      console.error('JWT Auth Guard Error:', err);
      throw err;
    }
    if (!user) {
      console.error('JWT Auth Guard: No user found. Info:', info);
      throw new UnauthorizedException('Invalid or missing token');
    }
    console.log('JWT Auth Guard: User authenticated:', user.id, user.email);
    return user;
  }
}

