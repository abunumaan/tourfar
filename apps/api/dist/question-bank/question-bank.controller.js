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
exports.QuestionBankController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const roles_guard_1 = require("../auth/roles.guard");
const roles_decorator_1 = require("../auth/roles.decorator");
const prisma_service_1 = require("../prisma.service");
const question_import_service_1 = require("./question-import.service");
let QuestionBankController = class QuestionBankController {
    prisma;
    importer;
    constructor(prisma, importer) {
        this.prisma = prisma;
        this.importer = importer;
    }
    subjects() { return this.prisma.subject.findMany({ select: { id: true, code: true, name: true }, orderBy: { name: 'asc' } }); }
    list(subjectId) {
        return this.prisma.question.findMany({ where: subjectId ? { subjectId } : undefined, select: { id: true, subjectId: true, type: true, prompt: true, marks: true, options: true, explanation: true, isActive: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 200 });
    }
    preview(file) { return this.importer.preview(file); }
    commit(body) { return this.importer.import(body.subjectId, body.questions); }
    async create(body) {
        if (!body.subjectId || !body.prompt || !body.correctAnswer || !body.options || Object.keys(body.options).length < 2)
            throw new common_1.BadRequestException('subjectId, prompt, at least two options and correctAnswer are required');
        if (!body.options[body.correctAnswer])
            throw new common_1.BadRequestException('Correct answer must match an option key');
        return this.prisma.question.create({ data: { subjectId: body.subjectId, type: body.type || 'SINGLE_CHOICE', prompt: body.prompt, options: body.options, correctAnswer: body.correctAnswer, marks: body.marks || 1, explanation: body.explanation, isActive: true } });
    }
};
exports.QuestionBankController = QuestionBankController;
__decorate([
    (0, common_1.Get)('subjects'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], QuestionBankController.prototype, "subjects", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)('subjectId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], QuestionBankController.prototype, "list", null);
__decorate([
    (0, common_1.Post)('import/preview'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', { storage: (0, multer_1.memoryStorage)(), limits: { fileSize: 10 * 1024 * 1024 } })),
    __param(0, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], QuestionBankController.prototype, "preview", null);
__decorate([
    (0, common_1.Post)('import/commit'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], QuestionBankController.prototype, "commit", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], QuestionBankController.prototype, "create", null);
exports.QuestionBankController = QuestionBankController = __decorate([
    (0, common_1.Controller)('question-bank'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER', 'TEACHER'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, question_import_service_1.QuestionImportService])
], QuestionBankController);
//# sourceMappingURL=question-bank.controller.js.map