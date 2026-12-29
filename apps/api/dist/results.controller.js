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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResultsController = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("./prisma.service");
const jwt_auth_guard_1 = require("./auth/jwt-auth.guard");
const roles_guard_1 = require("./auth/roles.guard");
const roles_decorator_1 = require("./auth/roles.decorator");
const pdfkit_1 = __importDefault(require("pdfkit"));
const nodemailer_1 = __importDefault(require("nodemailer"));
const ADMINS = ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER'];
let ResultsController = class ResultsController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getStudentAttempt(id, req) { const s = await this.prisma.student.findUnique({ where: { userId: req.user.sub } }); const a = await this.prisma.examAttempt.findUnique({ where: { id }, include: { student: { include: { schoolClass: true, guardians: { include: { guardian: true } } } }, exam: { include: { subject: true, schoolClass: true } } } }); if (!a || req.user.role !== 'STUDENT' || !s || a.studentId !== s.id)
        throw new common_1.NotFoundException('Result not found'); if (!a.resultReleased)
        throw new common_1.BadRequestException('Result has not been released'); if (!['SUBMITTED', 'AUTO_SUBMITTED'].includes(a.status))
        throw new common_1.BadRequestException('Examination is not complete'); return a; }
    shape(a) { return { attemptId: a.id, student: { name: [a.student.firstName, a.student.otherNames, a.student.lastName].filter(Boolean).join(' '), admissionNo: a.student.admissionNo, class: a.student.schoolClass.name }, exam: a.exam.title, subject: a.exam.subject.name, status: a.status, submittedAt: a.submittedAt, score: Number(a.score ?? 0), totalMarks: Number(a.exam.totalMarks), percentage: Number(a.percentage ?? 0) }; }
    async history(req) { if (req.user.role !== 'STUDENT')
        throw new common_1.BadRequestException('Student account required'); const s = await this.prisma.student.findUnique({ where: { userId: req.user.sub } }); if (!s)
        throw new common_1.NotFoundException('Student profile not found'); const rows = await this.prisma.examAttempt.findMany({ where: { studentId: s.id, resultReleased: true, status: { in: ['SUBMITTED', 'AUTO_SUBMITTED'] } }, include: { exam: { include: { subject: true } } }, orderBy: { submittedAt: 'desc' } }); return rows.map(a => ({ id: a.id, exam: a.exam.title, subject: a.exam.subject.name, submittedAt: a.submittedAt, score: a.score, totalMarks: a.exam.totalMarks, percentage: a.percentage })); }
    async studentResult(id, req) { return this.shape(await this.getStudentAttempt(id, req)); }
    async studentPdf(id, req, res) { return this.sendPdf(await this.getStudentAttempt(id, req), res); }
    async list(examId, classId, subjectId) { const rows = await this.prisma.examAttempt.findMany({ where: { ...(examId ? { examId } : {}), ...((classId || subjectId) ? { exam: { ...(classId ? { classId } : {}), ...(subjectId ? { subjectId } : {}) } } : {}), status: { in: ['SUBMITTED', 'AUTO_SUBMITTED'] } }, include: { student: { include: { schoolClass: true } }, exam: { include: { subject: true } } }, orderBy: { submittedAt: 'desc' } }); return rows.map(a => ({ attemptId: a.id, student: `${a.student.firstName} ${a.student.lastName}`, admissionNo: a.student.admissionNo, class: a.student.schoolClass.name, exam: a.exam.title, subject: a.exam.subject.name, score: Number(a.score ?? 0), totalMarks: Number(a.exam.totalMarks), percentage: Number(a.percentage ?? 0), released: a.resultReleased, submittedAt: a.submittedAt })); }
    async release(id) { const a = await this.prisma.examAttempt.findUnique({ where: { id } }); if (!a || !['SUBMITTED', 'AUTO_SUBMITTED'].includes(a.status))
        throw new common_1.BadRequestException('Only completed attempts can be released'); return this.prisma.examAttempt.update({ where: { id }, data: { resultReleased: true, version: { increment: 1 } } }); }
    async withhold(id) { if (!await this.prisma.examAttempt.findUnique({ where: { id } }))
        throw new common_1.NotFoundException('Result not found'); return this.prisma.examAttempt.update({ where: { id }, data: { resultReleased: false, version: { increment: 1 } } }); }
    async classReport(id) { if (!id)
        throw new common_1.BadRequestException('examId is required'); const e = await this.prisma.exam.findUnique({ where: { id }, include: { subject: true, schoolClass: true } }); if (!e)
        throw new common_1.NotFoundException('Exam not found'); const rows = await this.prisma.examAttempt.findMany({ where: { examId: id, status: { in: ['SUBMITTED', 'AUTO_SUBMITTED'] } }, include: { student: true } }); const v = rows.map(x => Number(x.percentage ?? 0)); return { exam: e.title, class: e.schoolClass.name, subject: e.subject.name, candidates: v.length, averagePercentage: v.length ? Number((v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)) : 0, highestPercentage: v.length ? Math.max(...v) : 0, lowestPercentage: v.length ? Math.min(...v) : 0, passCount: v.filter(x => x >= 50).length, below50Count: v.filter(x => x < 50).length, results: rows.map(x => ({ student: `${x.student.firstName} ${x.student.lastName}`, admissionNo: x.student.admissionNo, score: Number(x.score ?? 0), percentage: Number(x.percentage ?? 0) })) }; }
    async subjectReport(id) { if (!id)
        throw new common_1.BadRequestException('subjectId is required'); const rows = await this.prisma.examAttempt.findMany({ where: { exam: { subjectId: id }, status: { in: ['SUBMITTED', 'AUTO_SUBMITTED'] } }, include: { exam: true } }); const m = new Map(); for (const r of rows) {
        const a = m.get(r.exam.title) ?? [];
        a.push(Number(r.percentage ?? 0));
        m.set(r.exam.title, a);
    } return { subjectId: id, candidates: rows.length, averagePercentage: rows.length ? Number((rows.reduce((s, r) => s + Number(r.percentage ?? 0), 0) / rows.length).toFixed(2)) : 0, examinations: [...m].map(([exam, a]) => ({ exam, candidates: a.length, averagePercentage: Number((a.reduce((x, y) => x + y, 0) / a.length).toFixed(2)), highest: Math.max(...a), lowest: Math.min(...a) })) }; }
    async adminPdf(id, res) { const a = await this.prisma.examAttempt.findUnique({ where: { id }, include: { student: { include: { schoolClass: true } }, exam: { include: { subject: true, schoolClass: true } } } }); if (!a || !['SUBMITTED', 'AUTO_SUBMITTED'].includes(a.status))
        throw new common_1.NotFoundException('Completed result not found'); return this.sendPdf(a, res); }
    async email(id) { const a = await this.prisma.examAttempt.findUnique({ where: { id }, include: { student: { include: { guardians: { include: { guardian: true } } } }, exam: { include: { subject: true, schoolClass: true } } } }); if (!a || !a.resultReleased || !['SUBMITTED', 'AUTO_SUBMITTED'].includes(a.status))
        throw new common_1.BadRequestException('Release a completed result before emailing'); const recipients = [...(a.student.email ? [{ email: a.student.email, type: 'STUDENT' }] : []), ...a.student.guardians.map(g => ({ email: g.guardian.email, type: 'GUARDIAN' }))]; if (!recipients.length)
        throw new common_1.BadRequestException('No student or guardian email is recorded'); const configured = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.MAIL_FROM); const mail = configured ? nodemailer_1.default.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT ?? 587), secure: process.env.SMTP_SECURE === 'true', auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } }) : null; const pdf = await this.pdfBuffer(a); const deliveries = []; for (const r of recipients) {
        const row = await this.prisma.emailDelivery.create({ data: { attemptId: id, recipient: r.email, recipientType: r.type, status: configured ? 'QUEUED' : 'PENDING_CONFIG' } });
        if (mail) {
            try {
                const info = await mail.sendMail({ from: process.env.MAIL_FROM, to: r.email, subject: `IQA Examination Result - ${a.exam.title}`, text: `Examination: ${a.exam.title}\nSubject: ${a.exam.subject.name}\nScore: ${a.score}/${a.exam.totalMarks}\nPercentage: ${a.percentage}%\nINTELLIGENCE QUOTIENT ACADEMY`, attachments: [{ filename: 'IQA-Result.pdf', content: pdf }] });
                await this.prisma.emailDelivery.update({ where: { id: row.id }, data: { status: 'SENT', providerId: info.messageId, sentAt: new Date() } });
                deliveries.push({ recipient: r.email, status: 'SENT' });
            }
            catch (err) {
                await this.prisma.emailDelivery.update({ where: { id: row.id }, data: { status: 'FAILED', lastError: String(err?.message ?? err).slice(0, 500) } });
                deliveries.push({ recipient: r.email, status: 'FAILED' });
            }
        }
        else
            deliveries.push({ recipient: r.email, status: 'PENDING_CONFIG' });
    } return { message: configured ? 'Email delivery attempted' : 'SMTP is not configured; delivery records are pending', deliveries }; }
    draw(doc, a) { doc.fontSize(18).fillColor('#167344').text('INTELLIGENCE QUOTIENT ACADEMY', { align: 'center' }); doc.moveDown(.3); doc.fontSize(11).fillColor('#333').text('OFFICIAL EXAMINATION RESULT SLIP', { align: 'center' }); doc.moveDown(2); const name = [a.student.firstName, a.student.otherNames, a.student.lastName].filter(Boolean).join(' '); const fields = [['Student Name', name], ['Admission Number', a.student.admissionNo], ['Class', a.student.schoolClass?.name ?? a.exam.schoolClass?.name], ['Examination', a.exam.title], ['Subject', a.exam.subject.name], ['Submitted', a.submittedAt ? new Date(a.submittedAt).toLocaleString('en-NG') : '']]; for (const [k, v] of fields) {
        doc.font('Helvetica-Bold').text(`${k}: `, { continued: true });
        doc.font('Helvetica').text(String(v ?? ''));
        doc.moveDown(.6);
    } doc.moveDown().fontSize(15).fillColor('#167344').font('Helvetica-Bold').text(`SCORE: ${Number(a.score ?? 0)} / ${Number(a.exam.totalMarks)}`); doc.text(`PERCENTAGE: ${Number(a.percentage ?? 0).toFixed(2)}%`); doc.moveDown(2).fontSize(9).fillColor('#555').font('Helvetica').text('Computer-generated result slip issued by INTELLIGENCE QUOTIENT ACADEMY.'); }
    pdfBuffer(a) { return new Promise((resolve, reject) => { const d = new pdfkit_1.default({ size: 'A4', margin: 52 }), chunks = []; d.on('data', (c) => chunks.push(c)); d.on('end', () => resolve(Buffer.concat(chunks))); d.on('error', reject); this.draw(d, a); d.end(); }); }
    async sendPdf(a, res) { const b = await this.pdfBuffer(a); res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="IQA-result-${a.student.admissionNo}.pdf"`, 'Content-Length': String(b.length) }); res.end(b); }
};
exports.ResultsController = ResultsController;
__decorate([
    (0, common_1.Get)('students/me/results'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ResultsController.prototype, "history", null);
__decorate([
    (0, common_1.Get)('students/me/results/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], ResultsController.prototype, "studentResult", null);
__decorate([
    (0, common_1.Get)('students/me/results/:id/pdf'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], ResultsController.prototype, "studentPdf", null);
__decorate([
    (0, common_1.Get)('admin/results'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(...ADMINS),
    __param(0, (0, common_1.Query)('examId')),
    __param(1, (0, common_1.Query)('classId')),
    __param(2, (0, common_1.Query)('subjectId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], ResultsController.prototype, "list", null);
__decorate([
    (0, common_1.Post)('admin/results/:id/release'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(...ADMINS),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ResultsController.prototype, "release", null);
__decorate([
    (0, common_1.Post)('admin/results/:id/withhold'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(...ADMINS),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ResultsController.prototype, "withhold", null);
__decorate([
    (0, common_1.Get)('admin/reports/class-performance'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(...ADMINS),
    __param(0, (0, common_1.Query)('examId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ResultsController.prototype, "classReport", null);
__decorate([
    (0, common_1.Get)('admin/reports/subject-performance'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(...ADMINS),
    __param(0, (0, common_1.Query)('subjectId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ResultsController.prototype, "subjectReport", null);
__decorate([
    (0, common_1.Get)('admin/results/:id/pdf'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(...ADMINS),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], ResultsController.prototype, "adminPdf", null);
__decorate([
    (0, common_1.Post)('admin/results/:id/email'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(...ADMINS),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ResultsController.prototype, "email", null);
exports.ResultsController = ResultsController = __decorate([
    (0, common_1.Controller)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ResultsController);
//# sourceMappingURL=results.controller.js.map