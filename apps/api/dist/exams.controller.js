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
exports.ExamsController = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("./prisma.service");
const jwt_auth_guard_1 = require("./auth/jwt-auth.guard");
const roles_guard_1 = require("./auth/roles.guard");
const roles_decorator_1 = require("./auth/roles.decorator");
let ExamsController = class ExamsController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(req) {
        const user = req.user;
        if (user.role === 'STUDENT') {
            const student = await this.prisma.student.findUnique({
                where: { userId: user.sub },
            });
            if (!student) {
                throw new common_1.BadRequestException('Student profile is not linked to this account');
            }
            return this.prisma.exam.findMany({
                where: {
                    status: { in: ['PUBLISHED', 'IN_PROGRESS'] },
                    classId: student.classId,
                },
                select: {
                    id: true,
                    title: true,
                    instructions: true,
                    durationMinutes: true,
                    totalMarks: true,
                    startsAt: true,
                    endsAt: true,
                    status: true,
                    subject: { select: { name: true, code: true } },
                    schoolClass: { select: { name: true } },
                    _count: { select: { questions: true } },
                },
                orderBy: { startsAt: 'asc' },
            });
        }
        return this.prisma.exam.findMany({
            where: {
                status: { in: ['PUBLISHED', 'IN_PROGRESS'] },
            },
            select: {
                id: true,
                title: true,
                instructions: true,
                durationMinutes: true,
                totalMarks: true,
                startsAt: true,
                endsAt: true,
                status: true,
                subject: { select: { name: true, code: true } },
                schoolClass: { select: { name: true } },
                _count: { select: { questions: true } },
            },
            orderBy: { startsAt: 'asc' },
        });
    }
    async create(req, body) {
        const user = req.user;
        const { title, instructions, subjectId, classId, durationMinutes, startsAt, endsAt, questionIds, shuffleQuestions, shuffleOptions } = body;
        if (!title || !subjectId || !classId || !Array.isArray(questionIds) || questionIds.length < 1)
            throw new common_1.BadRequestException('Title, subject, class and at least one question are required');
        const duration = Number(durationMinutes);
        const start = new Date(startsAt), end = new Date(endsAt);
        if (!Number.isInteger(duration) || duration < 1 || isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start)
            throw new common_1.BadRequestException('Invalid duration or examination window');
        const questions = await this.prisma.question.findMany({ where: { id: { in: questionIds }, subjectId, isActive: true }, select: { id: true, marks: true } });
        if (questions.length !== new Set(questionIds).size)
            throw new common_1.BadRequestException('One or more selected questions are invalid, inactive or belong to another subject');
        const totalMarks = questions.reduce((sum, q) => sum + Number(q.marks), 0);
        return this.prisma.exam.create({ data: { title, instructions, subjectId, classId, durationMinutes: duration, startsAt: start, endsAt: end, totalMarks, shuffleQuestions: !!shuffleQuestions, shuffleOptions: !!shuffleOptions, createdById: user.sub, questions: { create: questions.map((q, i) => ({ questionId: q.id, position: i + 1, marks: q.marks })) } }, include: { subject: true, schoolClass: true, _count: { select: { questions: true } } } });
    }
    async publish(id) {
        const exam = await this.prisma.exam.findUnique({ where: { id }, include: { _count: { select: { questions: true } } } });
        if (!exam || exam._count.questions === 0)
            throw new common_1.BadRequestException('Exam not found or has no questions');
        if (exam.status !== 'DRAFT' && exam.status !== 'SCHEDULED')
            throw new common_1.BadRequestException('Only draft or scheduled exams can be published');
        return this.prisma.exam.update({ where: { id }, data: { status: 'PUBLISHED' } });
    }
    async get(id, req) {
        const exam = await this.prisma.exam.findUnique({ where: { id }, include: { subject: true, schoolClass: true, questions: { include: { question: true }, orderBy: { position: 'asc' } } } });
        if (!exam)
            throw new common_1.BadRequestException('Exam not found');
        if (req.user.role === 'STUDENT') {
            const student = await this.prisma.student.findUnique({ where: { userId: req.user.sub } });
            if (!student || student.classId !== exam.classId || !['PUBLISHED', 'IN_PROGRESS'].includes(exam.status))
                throw new common_1.BadRequestException('Exam is not available to this student');
        }
        // Never send answer keys or explanations to the student browser.
        return { ...exam, questions: exam.questions.map(item => ({ ...item, question: { id: item.question.id, type: item.question.type, prompt: item.question.prompt, options: item.question.options, marks: item.marks } })) };
    }
};
exports.ExamsController = ExamsController;
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)(),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ExamsController.prototype, "list", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER', 'TEACHER'),
    (0, common_1.Post)(),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ExamsController.prototype, "create", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER'),
    (0, common_1.Post)(':id/publish'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ExamsController.prototype, "publish", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], ExamsController.prototype, "get", null);
exports.ExamsController = ExamsController = __decorate([
    (0, common_1.Controller)('exams'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ExamsController);
//# sourceMappingURL=exams.controller.js.map