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
exports.SchoolController = void 0;
const common_1 = require("@nestjs/common");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma.service");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const roles_guard_1 = require("../auth/roles.guard");
const roles_decorator_1 = require("../auth/roles.decorator");
class ClassDto {
    name;
    level;
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ClassDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ClassDto.prototype, "level", void 0);
class SubjectDto {
    code;
    name;
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SubjectDto.prototype, "code", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SubjectDto.prototype, "name", void 0);
class StudentDto {
    admissionNo;
    firstName;
    lastName;
    otherNames;
    email;
    classId;
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], StudentDto.prototype, "admissionNo", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], StudentDto.prototype, "firstName", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], StudentDto.prototype, "lastName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], StudentDto.prototype, "otherNames", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], StudentDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], StudentDto.prototype, "classId", void 0);
class SessionDto {
    name;
    startsAt;
    endsAt;
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SessionDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SessionDto.prototype, "startsAt", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SessionDto.prototype, "endsAt", void 0);
const ADMINS = ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER'];
let SchoolController = class SchoolController {
    db;
    constructor(db) {
        this.db = db;
    }
    classes() { return this.db.schoolClass.findMany({ include: { _count: { select: { students: true } } }, orderBy: { name: 'asc' } }); }
    createClass(dto) { return this.db.schoolClass.create({ data: { name: dto.name, level: dto.level } }); }
    subjects() { return this.db.subject.findMany({ orderBy: { name: 'asc' } }); }
    createSubject(dto) { return this.db.subject.create({ data: dto }); }
    students() { return this.db.student.findMany({ include: { schoolClass: true }, orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }] }); }
    createStudent(dto) { return this.db.student.create({ data: dto, include: { schoolClass: true } }); }
    sessions() { return this.db.academicSession.findMany({ include: { terms: true }, orderBy: { startsAt: 'desc' } }); }
    createSession(dto) { const startsAt = new Date(dto.startsAt), endsAt = new Date(dto.endsAt); if (!Number.isFinite(+startsAt) || !Number.isFinite(+endsAt) || endsAt <= startsAt)
        throw new Error('Session dates are invalid'); return this.db.academicSession.create({ data: { name: dto.name, startsAt, endsAt } }); }
};
exports.SchoolController = SchoolController;
__decorate([
    (0, common_1.Get)('classes'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SchoolController.prototype, "classes", null);
__decorate([
    (0, common_1.Post)('classes'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ClassDto]),
    __metadata("design:returntype", void 0)
], SchoolController.prototype, "createClass", null);
__decorate([
    (0, common_1.Get)('subjects'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SchoolController.prototype, "subjects", null);
__decorate([
    (0, common_1.Post)('subjects'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SubjectDto]),
    __metadata("design:returntype", void 0)
], SchoolController.prototype, "createSubject", null);
__decorate([
    (0, common_1.Get)('students'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SchoolController.prototype, "students", null);
__decorate([
    (0, common_1.Post)('students'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StudentDto]),
    __metadata("design:returntype", void 0)
], SchoolController.prototype, "createStudent", null);
__decorate([
    (0, common_1.Get)('sessions'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SchoolController.prototype, "sessions", null);
__decorate([
    (0, common_1.Post)('sessions'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SessionDto]),
    __metadata("design:returntype", void 0)
], SchoolController.prototype, "createSession", null);
exports.SchoolController = SchoolController = __decorate([
    (0, common_1.Controller)('school'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(...ADMINS),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], SchoolController);
//# sourceMappingURL=school.controller.js.map