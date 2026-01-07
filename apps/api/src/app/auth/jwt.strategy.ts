import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { Role } from '../entities/role.entity';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    });
  }

  async validate(payload: any) {
    try {
      if (!payload || !payload.sub) {
        throw new UnauthorizedException('Invalid token payload');
      }

      const user = await this.userRepository.findOne({
        where: { id: payload.sub },
        relations: ['role', 'role.permissions', 'organization'],
      });

      if (!user) {
        console.error('User not found for ID:', payload.sub);
        throw new UnauthorizedException('User not found');
      }

      // Ensure role and permissions are loaded
      if (!user.role) {
        console.error('User role not loaded for user:', user.id);
        throw new UnauthorizedException('User role not found');
      }

      // Load permissions if not already loaded
      if (!user.role.permissions || user.role.permissions.length === 0) {
        console.warn('User role has no permissions:', user.role.name);
      }

      return user;
    } catch (error) {
      console.error('JWT validation error:', error);
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid token');
    }
  }
}

