import { SyncService } from './sync.service';
export declare class SyncController {
    private readonly sync;
    constructor(sync: SyncService);
    receive(body: {
        events: any[];
    }, timestamp: string, signature: string): Promise<{
        accepted: number;
        duplicates: number;
        durable: boolean;
    }>;
    distribution(body: {
        since?: string;
    }, timestamp: string, signature: string, serverId: string): Promise<{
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
    reconcile(): Promise<{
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
    retry(id: string): Promise<{
        retried: boolean;
        direction: string;
    }>;
    resolve(id: string, body: {
        note?: string;
    }): Promise<{
        resolved: boolean;
        note: string;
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
}
