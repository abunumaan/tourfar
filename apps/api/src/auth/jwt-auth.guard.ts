
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const authorization = request.headers?.authorization;

    let token: string | undefined;

    // Existing Bearer-token clients remain supported.
    if (typeof authorization === 'string') {
      const parts = authorization.split(' ');

      if (
        parts.length === 2 &&
        parts[0] === 'Bearer' &&
        parts[1]
      ) {
        token = parts[1];
      }
    }

    // Otherwise, use the HttpOnly session cookie.
    if (!token) {
      const cookieHeader = request.headers?.cookie;

      if (typeof cookieHeader === 'string') {
        const sessionCookie = cookieHeader
          .split(';')
          .map((item: string) => item.trim())
          .find((item: string) =>
            item.startsWith('iqa_session='),
          );

        if (sessionCookie) {
          token = decodeURIComponent(
            sessionCookie.substring('iqa_session='.length),
          );
        }
      }
    }

    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    try {
      request.user = await this.jwt.verifyAsync(token);
      return true;
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired token',
      );
    }
  }
}
