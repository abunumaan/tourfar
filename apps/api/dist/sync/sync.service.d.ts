import { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
export declare class SyncService implements OnModuleInit, OnModuleDestroy {
    private readonly prisma;
    private readonly logger;
    private timer?;
    private busy;
    private inboxBusy;
    constructor(prisma: PrismaService);
    onModuleInit(): void;
    private runPullSafely;
    onModuleDestroy(): void;
    signature(timestamp: string, body: unknown, secret: string): string;
    verify(timestamp: string, body: unknown, supplied: string, secret: string): boolean;
    receive(events: any[]): Promise<{
        accepted: number;
        duplicates: number;
        durable: boolean;
    }>;
    exportDistribution(sinceValue?: string): Promise<{
        generatedAt: string;
        nextCursor: string;
        hasMore: boolean;
        subjects: {
            id: string;
            name: string;
            code: string;
        }[];
        classes: {
            id: string;
            name: string;
            level: string | null;
        }[];
        questions: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            subjectId: string;
            version: number;
            type: import("@prisma/client").$Enums.QuestionType;
            prompt: string;
            explanation: string | null;
            topic: string | null;
            marks: import("@prisma/client/runtime/library").Decimal;
            options: import("@prisma/client/runtime/library").JsonValue | null;
            correctAnswer: import("@prisma/client/runtime/library").JsonValue;
            isActive: boolean;
        }[];
        exams: {
            id: string;
            title: string;
            instructions: string | null;
            subjectId: string;
            classId: string;
            durationMinutes: number;
            totalMarks: import("@prisma/client/runtime/library").Decimal;
            startsAt: Date;
            endsAt: Date;
            status: import("@prisma/client").$Enums.ExamStatus;
            shuffleQuestions: boolean;
            shuffleOptions: boolean;
            createdById: string;
            version: number;
            createdAt: Date;
            updatedAt: Date;
            questions: {
                questionId: string;
                position: number;
                marks: import("@prisma/client/runtime/library").Decimal;
            }[];
        }[];
    }>;
    applyDistribution(bundle: any): Promise<{
        applied: number;
        skipped: number;
        nextCursor: any;
        hasMore: boolean;
    }>;
    pullDistribution(): Promise<void>;
    private processInboxSafely;
    /** Apply durable local events to cloud records. Inbox event IDs make receipt idempotent;
     * entity versions prevent stale retries from rolling records backwards. */
    processInbox(): Promise<{
        processed: number;
        failed: number;
        skipped: boolean;
        busy?: undefined;
    } | {
        processed: number;
        failed: number;
        busy: boolean;
        skipped?: undefined;
    } | {
        processed: number;
        failed: number;
        skipped?: undefined;
        busy?: undefined;
    }>;
    status(): Promise<{
        role: string;
        serverId: string;
        pending: number;
        failed: number;
        processing: number;
        synced: number;
        inboxUnprocessed: number;
        inboxFailed: number;
        lastSyncedAt: Date | null;
        oldestPendingAt: Date | null;
        database: string;
        cloudConfigured: boolean;
    }>;
    issues(): Promise<{
        inbox: {
            id: string;
            originServerId: string;
            eventType: string;
            entityType: string;
            entityId: string;
            entityVersion: number;
            receivedAt: Date;
            processingError: string | null;
        }[];
        outbox: {
            id: string;
            createdAt: Date;
            attempts: number;
            originServerId: string;
            eventType: string;
            entityType: string;
            entityId: string;
            entityVersion: number;
            nextAttemptAt: Date;
            lastError: string | null;
        }[];
    }>;
    retryIssue(id: string): Promise<{
        retried: boolean;
        direction: string;
    }>;
    resolveInboxIssue(id: string, note: string): Promise<{
        resolved: boolean;
        note: string;
    }>;
    flushOutbox(): Promise<void>;
}
