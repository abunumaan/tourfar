import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma.service';
import * as argon2 from 'argon2';

@Injectable()
export class AuthService {
  constructor(private db: PrismaService, private jwt: JwtService) {}
  async login(username: string, password: string) {
    const user = await this.db.user.findUnique({ where: { username } });
    if (!user || !user.isActive || !(await argon2.verify(user.passwordHash, password))) throw new UnauthorizedException('Invalid username or password');
    const payload = { sub: user.id, username: user.username, role: user.role };
    return { accessToken: await this.jwt.signAsync(payload), tokenType: 'Bearer', expiresIn: '8h', user: { id: user.id, username: user.username, email: user.email, role: user.role } };
  }
}
