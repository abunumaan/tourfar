"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const jwt_1 = require("@nestjs/jwt");
const prisma_service_1 = require("./prisma.service");
const health_controller_1 = require("./health.controller");
const exams_controller_1 = require("./exams.controller");
const attempts_controller_1 = require("./attempts.controller");
const auth_controller_1 = require("./auth/auth.controller");
const auth_service_1 = require("./auth/auth.service");
const jwt_auth_guard_1 = require("./auth/jwt-auth.guard");
const roles_guard_1 = require("./auth/roles.guard");
const school_controller_1 = require("./school/school.controller");
const question_bank_controller_1 = require("./question-bank/question-bank.controller");
const question_import_service_1 = require("./question-bank/question-import.service");
const results_controller_1 = require("./results.controller");
const sync_controller_1 = require("./sync/sync.controller");
const sync_service_1 = require("./sync/sync.service");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [config_1.ConfigModule.forRoot({ isGlobal: true }), jwt_1.JwtModule.registerAsync({ global: true, imports: [config_1.ConfigModule], inject: [config_1.ConfigService], useFactory: (c) => ({ secret: c.getOrThrow('JWT_SECRET'), signOptions: { expiresIn: '8h' } }) })],
        controllers: [health_controller_1.HealthController, exams_controller_1.ExamsController, attempts_controller_1.AttemptsController, auth_controller_1.AuthController, school_controller_1.SchoolController, question_bank_controller_1.QuestionBankController, results_controller_1.ResultsController, sync_controller_1.SyncController],
        providers: [prisma_service_1.PrismaService, auth_service_1.AuthService, jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard, question_import_service_1.QuestionImportService, sync_service_1.SyncService],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map