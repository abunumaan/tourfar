import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  // Readiness check: a healthy process with an unavailable database is NOT ready.
  @Get()
  async health() {
    const checkedAt = new Date().toISOString();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'ok',
        database: 'reachable',
        service: 'iqa-cbt-api',
        serverId: process.env.SERVER_ID ?? 'IQA-LOCAL-DEV',
        checkedAt,
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'degraded',
        database: 'unreachable',
        service: 'iqa-cbt-api',
        serverId: process.env.SERVER_ID ?? 'IQA-LOCAL-DEV',
        checkedAt,
      });
    }
  }
}
