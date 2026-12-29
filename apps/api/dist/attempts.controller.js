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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AttemptsController = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("./prisma.service");
const jwt_auth_guard_1 = require("./auth/jwt-auth.guard");
let AttemptsController = class AttemptsController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async start(examId, req) {
        if (req.user.role !== 'STUDENT')
            throw new common_1.BadRequestException('Student account required');
        const student = await this.prisma.student.findUnique({ where: { userId: req.user.sub } });
        if (!student)
            throw new common_1.BadRequestException('Student profile is not linked to this account');
        const exam = await this.prisma.exam.findUnique({ where: { id: examId }, include: { questions: { select: { questionId: true } } } });
        if (!exam || !['PUBLISHED', 'IN_PROGRESS'].includes(exam.status))
            throw new common_1.BadRequestException('Exam is not available');
        if (exam.classId !== student.classId)
            throw new common_1.BadRequestException('This examination is not assigned to your class');
        const now = new Date();
        if (now < exam.startsAt || now > exam.endsAt)
            throw new common_1.BadRequestException('Outside examination window');
        const existing = await this.prisma.examAttempt.findUnique({ where: { examId_studentId: { examId, studentId: student.id } } });
        if (existing)
            return existing;
        return this.prisma.$transaction(async (tx) => {
            const attempt = await tx.examAttempt.create({ data: { examId, studentId: student.id, originServerId: process.env.SERVER_ID ?? 'IQA-LOCAL-DEV' } });
            await tx.syncOutbox.create({ data: { eventType: 'ATTEMPT_STARTED', entityType: 'ExamAttempt', entityId: attempt.id, originServerId: attempt.originServerId, entityVersion: attempt.version, payload: { id: attempt.id, examId, studentId: student.id, status: attempt.status, startedAt: attempt.startedAt.toISOString() } } });
            return attempt;
        });
    }
    async getAttempt(attemptId, req) {
        const student = await this.prisma.student.findUnique({ where: { userId: req.user.sub } });
        const attempt = await this.prisma.examAttempt.findUnique({ where: { id: attemptId }, include: { exam: { include: { questions: { include: { question: true }, orderBy: { position: 'asc' } } } }, answers: true } });
        if (!attempt || req.user.role !== 'STUDENT' || !student || attempt.studentId !== student.id)
            throw new common_1.BadRequestException('Attempt not found');
        const deadline = new Date(Math.min(attempt.startedAt.getTime() + attempt.exam.durationMinutes * 60000, attempt.exam.endsAt.getTime()));
        return { ...attempt, deadline, exam: { ...attempt.exam, questions: attempt.exam.questions.map(x => ({ ...x, question: { id: x.question.id, type: x.question.type, prompt: x.question.prompt, options: x.question.options } })) } };
    }
    async saveAnswer(attemptId, questionId, body, req) {
        const student = await this.prisma.student.findUnique({ where: { userId: req.user.sub } });
        return this.prisma.$transaction(async (tx) => {
            const attempt = await tx.examAttempt.findUnique({ where: { id: attemptId }, include: { exam: true } });
            if (!attempt || req.user.role !== 'STUDENT' || !student || attempt.studentId !== student.id || attempt.status !== 'IN_PROGRESS')
                throw new common_1.ConflictException('Attempt is not editable');
            const deadline = Math.min(attempt.startedAt.getTime() + attempt.exam.durationMinutes * 60000, attempt.exam.endsAt.getTime());
            if (Date.now() >= deadline)
                throw new common_1.ConflictException('Examination time has expired');
            const validQuestion = await tx.examQuestion.findUnique({ where: { examId_questionId: { examId: attempt.examId, questionId } } });
            if (!validQuestion)
                throw new common_1.BadRequestException('Question does not belong to this examination');
            const answer = await tx.attemptAnswer.upsert({ where: { attemptId_questionId: { attemptId, questionId } }, create: { attemptId, questionId, answer: body.answer }, update: { answer: body.answer, version: { increment: 1 }, savedAt: new Date() } });
            await tx.examAttempt.update({ where: { id: attemptId }, data: { version: { increment: 1 } } });
            await tx.syncOutbox.create({ data: { eventType: 'ANSWER_SAVED', entityType: 'AttemptAnswer', entityId: answer.id, originServerId: attempt.originServerId, entityVersion: answer.version, payload: {
                        attemptId,
                        questionId,
                        answer: body.answer,
                        savedAt: answer.savedAt.toISOString()
                    } } });
            return { saved: true, savedAt: answer.savedAt };
        });
    }
    async submit(attemptId, req) {
        const student = await this.prisma.student.findUnique({ where: { userId: req.user.sub } });
        return this.prisma.$transaction(async (tx) => {
            const attempt = await tx.examAttempt.findUnique({ where: { id: attemptId }, include: { answers: true, exam: { include: { questions: { include: { question: true } } } } } });
            if (!attempt || req.user.role !== 'STUDENT' || !student || attempt.studentId !== student.id)
                throw new common_1.BadRequestException('Attempt not found');
            if (attempt.status !== 'IN_PROGRESS')
                return attempt;
            let score = 0;
            for (const item of attempt.exam.questions) {
                const submitted = attempt.answers.find(a => a.questionId === item.questionId);
                const correct = item.question.correctAnswer;
                if (submitted && item.question.type === 'SINGLE_CHOICE' && JSON.stringify(submitted.answer) === JSON.stringify(correct))
                    score += Number(item.marks);
                if (submitted && item.question.type === 'TRUE_FALSE' && JSON.stringify(submitted.answer) === JSON.stringify(correct))
                    score += Number(item.marks);
                if (submitted && item.question.type === 'MULTIPLE_CHOICE' && Array.isArray(submitted.answer) && Array.isArray(correct) && [...submitted.answer].sort().join('|') === [...correct].sort().join('|'))
                    score += Number(item.marks);
            }
            const total = Number(attempt.exam.totalMarks), percentage = total > 0 ? (score / total) * 100 : 0;
            const deadline = Math.min(attempt.startedAt.getTime() + attempt.exam.durationMinutes * 60000, attempt.exam.endsAt.getTime());
            const auto = Date.now() >= deadline;
            const updated = await tx.examAttempt.update({ where: { id: attemptId }, data: { status: auto ? 'AUTO_SUBMITTED' : 'SUBMITTED', submittedAt: new Date(), score, percentage, version: { increment: 1 } } });
            await tx.syncOutbox.create({ data: { eventType: auto ? 'ATTEMPT_AUTO_SUBMITTED' : 'ATTEMPT_SUBMITTED', entityType: 'ExamAttempt', entityId: attemptId, originServerId: attempt.originServerId, entityVersion: updated.version, payload: { id: attemptId, status: updated.status, submittedAt: updated.submittedAt?.toISOString(), score, percentage } } });
            return updated;
        });
    }
};
exports.AttemptsController = AttemptsController;
__decorate([
    (0, common_1.Post)('exams/:examId/attempts'),
    __param(0, (0, common_1.Param)('examId')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AttemptsController.prototype, "start", null);
__decorate([
    (0, common_1.Get)('attempts/:attemptId'),
    __param(0, (0, common_1.Param)('attemptId')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AttemptsController.prototype, "getAttempt", null);
__decorate([
    (0, common_1.Put)('attempts/:attemptId/answers/:questionId'),
    __param(0, (0, common_1.Param)('attemptId')),
    __param(1, (0, common_1.Param)('questionId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object]),
    __metadata("design:returntype", Promise)
], AttemptsController.prototype, "saveAnswer", null);
__decorate([
    (0, common_1.Post)('attempts/:attemptId/submit'),
    __param(0, (0, common_1.Param)('attemptId')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AttemptsController.prototype, "submit", null);
exports.AttemptsController = AttemptsController = __decorate([
    (0, common_1.Controller)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AttemptsController);
//# sourceMappingURL=attempts.controller.js.map