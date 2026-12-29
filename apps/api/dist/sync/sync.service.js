"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var SyncService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SyncService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const prisma_service_1 = require("../prisma.service");
let SyncService = SyncService_1 = class SyncService {
    prisma;
    logger = new common_1.Logger(SyncService_1.name);
    timer;
    busy = false;
    inboxBusy = false;
    constructor(prisma) {
        this.prisma = prisma;
    }
    onModuleInit() { this.timer = setInterval(() => { void this.flushOutbox(); void this.runPullSafely(); void this.processInboxSafely(); }, Number(process.env.SYNC_INTERVAL_MS ?? 5000)); void this.flushOutbox(); void this.runPullSafely(); void this.processInboxSafely(); }
    async runPullSafely() { if (process.env.SYNC_ROLE !== 'local')
        return; try {
        await this.pullDistribution();
    }
    catch (e) {
        this.logger.warn(`Cloud distribution pull failed: ${e?.message ?? 'unknown error'}`);
    } }
    onModuleDestroy() { if (this.timer)
        clearInterval(this.timer); }
    signature(timestamp, body, secret) {
        return (0, node_crypto_1.createHmac)('sha256', secret).update(`${timestamp}.${JSON.stringify(body)}`).digest('hex');
    }
    verify(timestamp, body, supplied, secret) {
        const ts = Number(timestamp);
        if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > 5 * 60_000)
            return false;
        const expected = Buffer.from(this.signature(timestamp, body, secret), 'hex');
        let actual;
        try {
            actual = Buffer.from(supplied, 'hex');
        }
        catch {
            return false;
        }
        return expected.length === actual.length && (0, node_crypto_1.timingSafeEqual)(expected, actual);
    }
    async receive(events) {
        if (!Array.isArray(events) || events.length > 100)
            throw new Error('A sync batch may contain at most 100 events');
        let accepted = 0, duplicates = 0;
        for (const e of events) {
            if (!e?.eventId || !e?.originServerId || !e?.entityType || !e?.entityId || !Number.isInteger(e?.entityVersion) || !e?.eventType || !e?.payload)
                throw new Error('Invalid sync event envelope');
            try {
                await this.prisma.syncInbox.create({ data: { eventId: e.eventId, originServerId: e.originServerId, eventType: e.eventType, entityType: e.entityType, entityId: e.entityId, entityVersion: e.entityVersion, occurredAt: new Date(e.occurredAt ?? Date.now()), payload: e.payload } });
                accepted++;
            }
            catch (err) {
                if (err?.code === 'P2002')
                    duplicates++;
                else
                    throw err;
            }
        }
        return { accepted, duplicates, durable: true };
    }
    async exportDistribution(sinceValue) {
        const since = sinceValue ? new Date(sinceValue) : new Date(0);
        if (Number.isNaN(since.getTime()))
            throw new Error('Invalid distribution cursor');
        const exams = await this.prisma.exam.findMany({
            where: { status: { in: ['PUBLISHED', 'IN_PROGRESS', 'COMPLETED'] }, updatedAt: { gt: since } },
            include: { subject: true, schoolClass: true, questions: { include: { question: true }, orderBy: { position: 'asc' } } },
            orderBy: { updatedAt: 'asc' }, take: 100,
        });
        const examIds = exams.map(e => e.id);
        const subjectIds = [...new Set(exams.map(e => e.subjectId))];
        const classIds = [...new Set(exams.map(e => e.classId))];
        const questions = exams.flatMap(e => e.questions.map(q => q.question));
        const watermark = exams.reduce((max, e) => Math.max(max, e.updatedAt.getTime()), since.getTime());
        return {
            generatedAt: new Date().toISOString(),
            nextCursor: new Date(watermark).toISOString(),
            hasMore: exams.length === 100,
            subjects: await this.prisma.subject.findMany({ where: { id: { in: subjectIds } } }),
            classes: await this.prisma.schoolClass.findMany({ where: { id: { in: classIds } }, select: { id: true, name: true, level: true } }),
            questions: [...new Map(questions.map(q => [q.id, q])).values()],
            exams: exams.map(e => ({
                id: e.id, title: e.title, instructions: e.instructions, subjectId: e.subjectId, classId: e.classId,
                durationMinutes: e.durationMinutes, totalMarks: e.totalMarks, startsAt: new Date(e.startsAt), endsAt: new Date(e.endsAt),
                status: e.status, shuffleQuestions: e.shuffleQuestions, shuffleOptions: e.shuffleOptions,
                createdById: e.createdById, version: e.version, createdAt: new Date(e.createdAt), updatedAt: new Date(e.updatedAt),
                questions: e.questions.map(q => ({ questionId: q.questionId, position: q.position, marks: q.marks })),
            })),
        };
    }
    async applyDistribution(bundle) {
        if (!bundle || !Array.isArray(bundle.exams) || !Array.isArray(bundle.questions) || !Array.isArray(bundle.subjects) || !Array.isArray(bundle.classes))
            throw new Error('Invalid distribution bundle');
        if (bundle.exams.length > 100 || bundle.questions.length > 5000)
            throw new Error('Distribution bundle exceeds limits');
        const localCreatorId = process.env.SYNC_SERVICE_USER_ID;
        let applied = 0, skipped = 0;
        await this.prisma.$transaction(async (tx) => {
            for (const c of bundle.classes)
                await tx.schoolClass.upsert({ where: { id: c.id }, create: { id: c.id, name: c.name, level: c.level }, update: { name: c.name, level: c.level } });
            for (const s of bundle.subjects)
                await tx.subject.upsert({ where: { id: s.id }, create: { id: s.id, code: s.code, name: s.name }, update: { code: s.code, name: s.name } });
            for (const q of bundle.questions) {
                await tx.question.upsert({ where: { id: q.id }, create: { id: q.id, subjectId: q.subjectId, type: q.type, prompt: q.prompt, explanation: q.explanation, topic: q.topic, marks: q.marks, options: q.options ?? undefined, correctAnswer: q.correctAnswer, isActive: q.isActive, version: q.version, createdAt: new Date(q.createdAt), updatedAt: new Date(q.updatedAt) }, update: { subjectId: q.subjectId, type: q.type, prompt: q.prompt, explanation: q.explanation, topic: q.topic, marks: q.marks, options: q.options ?? undefined, correctAnswer: q.correctAnswer, isActive: q.isActive, version: q.version, updatedAt: new Date(q.updatedAt) } });
            }
            for (const e of bundle.exams) {
                const existing = await tx.exam.findUnique({ where: { id: e.id } });
                if (existing && existing.version > e.version) {
                    skipped++;
                    continue;
                }
                const creatorId = existing?.createdById ?? localCreatorId ?? e.createdById;
                const creator = await tx.user.findUnique({ where: { id: creatorId } });
                if (!creator)
                    throw new Error(`Configure SYNC_SERVICE_USER_ID to an existing local administrator before importing exam ${e.id}`);
                await tx.exam.upsert({ where: { id: e.id }, create: { id: e.id, title: e.title, instructions: e.instructions, subjectId: e.subjectId, classId: e.classId, durationMinutes: e.durationMinutes, totalMarks: e.totalMarks, startsAt: new Date(e.startsAt), endsAt: new Date(e.endsAt), status: e.status, shuffleQuestions: e.shuffleQuestions, shuffleOptions: e.shuffleOptions, createdById: creatorId, version: e.version, createdAt: new Date(e.createdAt), updatedAt: new Date(e.updatedAt) }, update: { title: e.title, instructions: e.instructions, subjectId: e.subjectId, classId: e.classId, durationMinutes: e.durationMinutes, totalMarks: e.totalMarks, startsAt: new Date(e.startsAt), endsAt: new Date(e.endsAt), status: e.status, shuffleQuestions: e.shuffleQuestions, shuffleOptions: e.shuffleOptions, version: e.version, updatedAt: new Date(e.updatedAt) } });
                await tx.examQuestion.deleteMany({ where: { examId: e.id } });
                if (e.questions.length)
                    await tx.examQuestion.createMany({ data: e.questions.map((q) => ({ examId: e.id, questionId: q.questionId, position: q.position, marks: q.marks })) });
                applied++;
            }
            await tx.syncCursor.upsert({ where: { id: 'cloud-exams' }, create: { id: 'cloud-exams', lastPulledAt: new Date(bundle.nextCursor) }, update: { lastPulledAt: new Date(bundle.nextCursor) } });
        });
        return { applied, skipped, nextCursor: bundle.nextCursor, hasMore: !!bundle.hasMore };
    }
    async pullDistribution() {
        const cursor = await this.prisma.syncCursor.findUnique({ where: { id: 'cloud-exams' } });
        const since = cursor?.lastPulledAt.toISOString() ?? new Date(0).toISOString();
        const body = { since };
        const timestamp = String(Date.now());
        const secret = process.env.CLOUD_SYNC_SECRET;
        const base = process.env.CLOUD_SYNC_BASE_URL;
        if (!secret || !base)
            return;
        const response = await fetch(`${base.replace(/\/$/, '')}/api/v1/sync/distribution`, {
            method: 'POST', headers: { 'content-type': 'application/json', 'x-iqa-timestamp': timestamp, 'x-iqa-signature': this.signature(timestamp, body, secret), 'x-iqa-server-id': process.env.SERVER_ID ?? 'IQA-LOCAL-DEV' },
            body: JSON.stringify(body), signal: AbortSignal.timeout(20000),
        });
        if (!response.ok)
            throw new Error(`Cloud distribution returned HTTP ${response.status}`);
        const bundle = await response.json();
        const result = await this.applyDistribution(bundle);
        if (result.hasMore)
            await this.pullDistribution();
    }
    async processInboxSafely() {
        if (process.env.SYNC_ROLE !== 'cloud')
            return;
        try {
            await this.processInbox();
        }
        catch (e) {
            this.logger.error(`Cloud result reconciliation failed: ${e?.message ?? 'unknown error'}`);
        }
    }
    /** Apply durable local events to cloud records. Inbox event IDs make receipt idempotent;
     * entity versions prevent stale retries from rolling records backwards. */
    async processInbox() {
        if (process.env.SYNC_ROLE !== 'cloud')
            return { processed: 0, failed: 0, skipped: true };
        if (this.inboxBusy)
            return { processed: 0, failed: 0, busy: true };
        this.inboxBusy = true;
        try {
            const rows = await this.prisma.syncInbox.findMany({ where: { processedAt: null }, orderBy: [{ occurredAt: 'asc' }, { receivedAt: 'asc' }], take: 100 });
            let processed = 0, failed = 0;
            for (const row of rows) {
                try {
                    await this.prisma.$transaction(async (tx) => {
                        const p = row.payload;
                        if (row.entityType === 'ExamAttempt' && row.eventType === 'ATTEMPT_STARTED') {
                            const existing = await tx.examAttempt.findUnique({ where: { id: p.id } });
                            if (!existing)
                                await tx.examAttempt.create({ data: { id: p.id, examId: p.examId, studentId: p.studentId, originServerId: row.originServerId, status: 'IN_PROGRESS', startedAt: new Date(p.startedAt), version: row.entityVersion } });
                        }
                        else if (row.entityType === 'AttemptAnswer' && row.eventType === 'ANSWER_SAVED') {
                            const attempt = await tx.examAttempt.findUnique({ where: { id: p.attemptId } });
                            if (!attempt)
                                throw new Error(`Attempt ${p.attemptId} has not arrived yet`);
                            const prior = await tx.attemptAnswer.findUnique({ where: { attemptId_questionId: { attemptId: p.attemptId, questionId: p.questionId } } });
                            if (!prior || row.entityVersion > prior.version)
                                await tx.attemptAnswer.upsert({
                                    where: { attemptId_questionId: { attemptId: p.attemptId, questionId: p.questionId } },
                                    create: { id: row.entityId, attemptId: p.attemptId, questionId: p.questionId, answer: p.answer, savedAt: new Date(p.savedAt), version: row.entityVersion },
                                    update: { answer: p.answer, savedAt: new Date(p.savedAt), version: row.entityVersion },
                                });
                        }
                        else if (row.entityType === 'ExamAttempt' && ['ATTEMPT_SUBMITTED', 'ATTEMPT_AUTO_SUBMITTED'].includes(row.eventType)) {
                            const attempt = await tx.examAttempt.findUnique({ where: { id: p.id } });
                            if (!attempt)
                                throw new Error(`Attempt ${p.id} has not arrived yet`);
                            if (row.entityVersion > attempt.version)
                                await tx.examAttempt.update({ where: { id: p.id }, data: { status: p.status, submittedAt: p.submittedAt ? new Date(p.submittedAt) : new Date(row.occurredAt), score: p.score, percentage: p.percentage, version: row.entityVersion } });
                        }
                        else {
                            throw new Error(`Unsupported reconciliation event: ${row.eventType}/${row.entityType}`);
                        }
                        await tx.syncInbox.update({ where: { id: row.id }, data: { processedAt: new Date(), processingError: null } });
                    });
                    processed++;
                }
                catch (e) {
                    failed++;
                    await this.prisma.syncInbox.update({ where: { id: row.id }, data: { processingError: String(e?.message ?? e).slice(0, 1000) } });
                }
            }
            return { processed, failed };
        }
        finally {
            this.inboxBusy = false;
        }
    }
    async status() {
        const [pending, failed, processing, synced, inboxUnprocessed, inboxFailed, lastSynced, oldestPending, db] = await Promise.all([
            this.prisma.syncOutbox.count({ where: { status: 'PENDING' } }),
            this.prisma.syncOutbox.count({ where: { status: 'FAILED' } }),
            this.prisma.syncOutbox.count({ where: { status: 'PROCESSING' } }),
            this.prisma.syncOutbox.count({ where: { status: 'SYNCED' } }),
            this.prisma.syncInbox.count({ where: { processedAt: null } }),
            this.prisma.syncInbox.count({ where: { processedAt: null, processingError: { not: null } } }),
            this.prisma.syncOutbox.findFirst({ where: { status: 'SYNCED', syncedAt: { not: null } }, orderBy: { syncedAt: 'desc' }, select: { syncedAt: true } }),
            this.prisma.syncOutbox.findFirst({ where: { status: { in: ['PENDING', 'FAILED'] } }, orderBy: { createdAt: 'asc' }, select: { createdAt: true } }),
            this.prisma.$queryRawUnsafe('SELECT 1 AS ok').then(() => 'connected'),
        ]);
        return { role: process.env.SYNC_ROLE ?? 'unset', serverId: process.env.SERVER_ID ?? 'IQA-LOCAL-DEV', pending, failed, processing, synced, inboxUnprocessed, inboxFailed, lastSyncedAt: lastSynced?.syncedAt ?? null, oldestPendingAt: oldestPending?.createdAt ?? null, database: db, cloudConfigured: Boolean(process.env.CLOUD_SYNC_BASE_URL && process.env.CLOUD_SYNC_SECRET) };
    }
    async issues() {
        const [inbox, outbox] = await Promise.all([
            this.prisma.syncInbox.findMany({ where: { processedAt: null, processingError: { not: null } }, orderBy: { receivedAt: 'asc' }, take: 100, select: { id: true, originServerId: true, eventType: true, entityType: true, entityId: true, entityVersion: true, receivedAt: true, processingError: true } }),
            this.prisma.syncOutbox.findMany({ where: { status: 'FAILED' }, orderBy: { createdAt: 'asc' }, take: 100, select: { id: true, originServerId: true, eventType: true, entityType: true, entityId: true, entityVersion: true, createdAt: true, attempts: true, lastError: true, nextAttemptAt: true } }),
        ]);
        return { inbox, outbox };
    }
    async retryIssue(id) {
        if (process.env.SYNC_ROLE === 'cloud') {
            const row = await this.prisma.syncInbox.findUnique({ where: { id } });
            if (!row || row.processedAt)
                throw new Error('Unresolved cloud inbox issue not found');
            await this.prisma.syncInbox.update({ where: { id }, data: { processingError: null } });
            return { retried: true, direction: 'cloud-inbox' };
        }
        const row = await this.prisma.syncOutbox.findUnique({ where: { id } });
        if (!row || row.status !== 'FAILED')
            throw new Error('Failed local outbox event not found');
        await this.prisma.syncOutbox.update({ where: { id }, data: { status: 'PENDING', nextAttemptAt: new Date(), lastError: null } });
        void this.flushOutbox();
        return { retried: true, direction: 'local-outbox' };
    }
    async resolveInboxIssue(id, note) {
        if (process.env.SYNC_ROLE !== 'cloud')
            throw new Error('Manual inbox resolution is available on the cloud server only');
        if (!note?.trim() || note.trim().length > 500)
            throw new Error('A resolution note of 1–500 characters is required');
        const row = await this.prisma.syncInbox.findUnique({ where: { id } });
        if (!row || row.processedAt)
            throw new Error('Unresolved cloud inbox issue not found');
        await this.prisma.syncInbox.update({ where: { id }, data: { processedAt: new Date(), processingError: `MANUALLY PARKED: ${note.trim()}` } });
        return { resolved: true, note: note.trim() };
    }
    async flushOutbox() {
        if (process.env.SYNC_ROLE !== 'local' || this.busy || !process.env.CLOUD_SYNC_BASE_URL || !process.env.CLOUD_SYNC_SECRET)
            return;
        this.busy = true;
        let batch = [];
        try {
            const rows = await this.prisma.syncOutbox.findMany({ where: { status: { in: ['PENDING', 'FAILED'] }, nextAttemptAt: { lte: new Date() } }, orderBy: { createdAt: 'asc' }, take: 50 });
            if (!rows.length)
                return;
            batch = rows;
            const events = rows.map(r => ({ eventId: r.id, originServerId: r.originServerId, entityType: r.entityType, entityId: r.entityId, entityVersion: r.entityVersion, eventType: r.eventType, occurredAt: r.createdAt.toISOString(), payload: r.payload }));
            const body = { events };
            const timestamp = String(Date.now());
            const secret = process.env.CLOUD_SYNC_SECRET;
            const response = await fetch(`${process.env.CLOUD_SYNC_BASE_URL.replace(/\/$/, '')}/api/v1/sync/events`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-iqa-timestamp': timestamp, 'x-iqa-signature': this.signature(timestamp, body, secret), 'x-iqa-server-id': process.env.SERVER_ID ?? 'IQA-LOCAL-DEV' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
            if (!response.ok)
                throw new Error(`Cloud returned HTTP ${response.status}`);
            const ack = await response.json();
            if (ack?.durable !== true)
                throw new Error('Cloud did not confirm durable receipt');
            await this.prisma.syncOutbox.updateMany({ where: { id: { in: rows.map(r => r.id) } }, data: { status: 'SYNCED', syncedAt: new Date(), lastError: null } });
        }
        catch (error) {
            this.logger.warn(`Sync delivery failed: ${error?.message ?? 'unknown error'}`);
            for (const row of batch) {
                const attempts = row.attempts + 1;
                const delay = Math.min(60 * 60_000, 5000 * (2 ** Math.min(attempts, 10))) + Math.floor(Math.random() * 3000);
                await this.prisma.syncOutbox.update({ where: { id: row.id }, data: { status: 'FAILED', attempts, nextAttemptAt: new Date(Date.now() + delay), lastError: String(error?.message ?? error).slice(0, 1000) } });
            }
        }
        finally {
            this.busy = false;
        }
    }
};
exports.SyncService = SyncService;
exports.SyncService = SyncService = SyncService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], SyncService);
//# sourceMappingURL=sync.service.js.map