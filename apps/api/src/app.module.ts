import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PrismaService } from './prisma.service';
import { HealthController } from './health.controller';
import { ExamsController } from './exams.controller';
import { AttemptsController } from './attempts.controller';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { SchoolController } from './school/school.controller';
import { QuestionBankController } from './question-bank/question-bank.controller';
import { QuestionImportService } from './question-bank/question-import.service';
import { ResultsController } from './results.controller';
import { SyncController } from './sync/sync.controller';
import { SyncService } from './sync/sync.service';
@Module({
 imports: [ConfigModule.forRoot({ isGlobal: true }), JwtModule.registerAsync({ global:true, imports:[ConfigModule], inject:[ConfigService], useFactory:(c:ConfigService)=>({secret:c.getOrThrow<string>('JWT_SECRET'),signOptions:{expiresIn:'8h'}}) })],
 controllers: [HealthController, ExamsController, AttemptsController, AuthController, SchoolController, QuestionBankController, ResultsController, SyncController],
 providers: [PrismaService, AuthService, JwtAuthGuard, RolesGuard, QuestionImportService, SyncService],
}) export class AppModule {}
