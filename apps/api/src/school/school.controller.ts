import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { IsEmail, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';
import { PrismaService } from '../prisma.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

class ClassDto { @IsString() name!: string; @IsOptional() @IsString() level?: string; }
class SubjectDto { @IsString() code!: string; @IsString() name!: string; }
class StudentDto { @IsString() admissionNo!: string; @IsString() firstName!: string; @IsString() lastName!: string; @IsOptional() @IsString() otherNames?: string; @IsOptional() @IsEmail() email?: string; @IsUUID() classId!: string; }
class SessionDto { @IsString() name!: string; @IsString() startsAt!: string; @IsString() endsAt!: string; }
const ADMINS = ['SUPER_ADMIN','SCHOOL_ADMIN','EXAM_OFFICER'];
@Controller('school') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(...ADMINS)
export class SchoolController {
 constructor(private db: PrismaService) {}
 @Get('classes') classes() { return this.db.schoolClass.findMany({include:{_count:{select:{students:true}}},orderBy:{name:'asc'}}); }
 @Post('classes') createClass(@Body() dto: ClassDto) { return this.db.schoolClass.create({data:{name:dto.name,level:dto.level}}); }
 @Get('subjects') subjects() { return this.db.subject.findMany({orderBy:{name:'asc'}}); }
 @Post('subjects') createSubject(@Body() dto: SubjectDto) { return this.db.subject.create({data:dto}); }
 @Get('students') students() { return this.db.student.findMany({include:{schoolClass:true},orderBy:[{lastName:'asc'},{firstName:'asc'}]}); }
 @Post('students') createStudent(@Body() dto: StudentDto) { return this.db.student.create({data:dto,include:{schoolClass:true}}); }
 @Get('sessions') sessions() { return this.db.academicSession.findMany({include:{terms:true},orderBy:{startsAt:'desc'}}); }
 @Post('sessions') createSession(@Body() dto: SessionDto) { const startsAt=new Date(dto.startsAt), endsAt=new Date(dto.endsAt); if (!Number.isFinite(+startsAt)||!Number.isFinite(+endsAt)||endsAt<=startsAt) throw new Error('Session dates are invalid'); return this.db.academicSession.create({data:{name:dto.name,startsAt,endsAt}}); }
}
