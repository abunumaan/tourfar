import { BadRequestException, Controller, Get, Headers, Post, Body, UseGuards, UnauthorizedException, Param } from '@nestjs/common';
import { SyncService } from './sync.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('sync')
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  @Post('events')
  async receive(@Body() body: { events: any[] }, @Headers('x-iqa-timestamp') timestamp: string, @Headers('x-iqa-signature') signature: string) {
    const secret = process.env.CLOUD_SYNC_SECRET;
    if (!secret || !timestamp || !signature || !this.sync.verify(timestamp, body, signature, secret)) throw new UnauthorizedException('Invalid sync signature');
    try { return await this.sync.receive(body?.events); } catch (e: any) { throw new BadRequestException(e?.message ?? 'Invalid sync batch'); }
  }

  @Post('distribution')
  async distribution(@Body() body: { since?: string }, @Headers('x-iqa-timestamp') timestamp: string, @Headers('x-iqa-signature') signature: string, @Headers('x-iqa-server-id') serverId: string) {
    const secret = process.env.CLOUD_SYNC_SECRET;
    if (process.env.SYNC_ROLE !== 'cloud') throw new UnauthorizedException('This server does not publish cloud examination data');
    if (!serverId || !secret || !timestamp || !signature || !this.sync.verify(timestamp, body, signature, secret)) throw new UnauthorizedException('Invalid sync signature');
    try { return await this.sync.exportDistribution(body?.since); } catch (e: any) { throw new BadRequestException(e?.message ?? 'Unable to create distribution bundle'); }
  }

  @Post('reconcile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER')
  reconcile() { return this.sync.processInbox(); }


  @Get('issues')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER')
  issues() { return this.sync.issues(); }

  @Post('issues/:id/retry')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER')
  async retry(@Param('id') id: string) {
    try { return await this.sync.retryIssue(id); } catch (e: any) { throw new BadRequestException(e?.message ?? 'Unable to retry sync item'); }
  }

  @Post('issues/:id/resolve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'SCHOOL_ADMIN')
  async resolve(@Param('id') id: string, @Body() body: { note?: string }) {
    try { return await this.sync.resolveInboxIssue(id, body?.note ?? ''); } catch (e: any) { throw new BadRequestException(e?.message ?? 'Unable to resolve sync issue'); }
  }

  @Get('status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER')
  status() { return this.sync.status(); }
}
