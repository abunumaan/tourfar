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
exports.SyncController = void 0;
const common_1 = require("@nestjs/common");
const sync_service_1 = require("./sync.service");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const roles_guard_1 = require("../auth/roles.guard");
const roles_decorator_1 = require("../auth/roles.decorator");
let SyncController = class SyncController {
    sync;
    constructor(sync) {
        this.sync = sync;
    }
    async receive(body, timestamp, signature) {
        const secret = process.env.CLOUD_SYNC_SECRET;
        if (!secret || !timestamp || !signature || !this.sync.verify(timestamp, body, signature, secret))
            throw new common_1.UnauthorizedException('Invalid sync signature');
        try {
            return await this.sync.receive(body?.events);
        }
        catch (e) {
            throw new common_1.BadRequestException(e?.message ?? 'Invalid sync batch');
        }
    }
    async distribution(body, timestamp, signature, serverId) {
        const secret = process.env.CLOUD_SYNC_SECRET;
        if (process.env.SYNC_ROLE !== 'cloud')
            throw new common_1.UnauthorizedException('This server does not publish cloud examination data');
        if (!serverId || !secret || !timestamp || !signature || !this.sync.verify(timestamp, body, signature, secret))
            throw new common_1.UnauthorizedException('Invalid sync signature');
        try {
            return await this.sync.exportDistribution(body?.since);
        }
        catch (e) {
            throw new common_1.BadRequestException(e?.message ?? 'Unable to create distribution bundle');
        }
    }
    reconcile() { return this.sync.processInbox(); }
    issues() { return this.sync.issues(); }
    async retry(id) {
        try {
            return await this.sync.retryIssue(id);
        }
        catch (e) {
            throw new common_1.BadRequestException(e?.message ?? 'Unable to retry sync item');
        }
    }
    async resolve(id, body) {
        try {
            return await this.sync.resolveInboxIssue(id, body?.note ?? '');
        }
        catch (e) {
            throw new common_1.BadRequestException(e?.message ?? 'Unable to resolve sync issue');
        }
    }
    status() { return this.sync.status(); }
};
exports.SyncController = SyncController;
__decorate([
    (0, common_1.Post)('events'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Headers)('x-iqa-timestamp')),
    __param(2, (0, common_1.Headers)('x-iqa-signature')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], SyncController.prototype, "receive", null);
__decorate([
    (0, common_1.Post)('distribution'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Headers)('x-iqa-timestamp')),
    __param(2, (0, common_1.Headers)('x-iqa-signature')),
    __param(3, (0, common_1.Headers)('x-iqa-server-id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", Promise)
], SyncController.prototype, "distribution", null);
__decorate([
    (0, common_1.Post)('reconcile'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SyncController.prototype, "reconcile", null);
__decorate([
    (0, common_1.Get)('issues'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SyncController.prototype, "issues", null);
__decorate([
    (0, common_1.Post)('issues/:id/retry'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SyncController.prototype, "retry", null);
__decorate([
    (0, common_1.Post)('issues/:id/resolve'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('SUPER_ADMIN', 'SCHOOL_ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], SyncController.prototype, "resolve", null);
__decorate([
    (0, common_1.Get)('status'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], SyncController.prototype, "status", null);
exports.SyncController = SyncController = __decorate([
    (0, common_1.Controller)('sync'),
    __metadata("design:paramtypes", [sync_service_1.SyncService])
], SyncController);
//# sourceMappingURL=sync.controller.js.map