import { PrismaService } from './prisma.service';
export declare class HealthController {
    private readonly prisma;
    constructor(prisma: PrismaService);
    health(): Promise<{
        status: string;
        database: string;
        service: string;
        serverId: string;
        checkedAt: string;
    }>;
}
