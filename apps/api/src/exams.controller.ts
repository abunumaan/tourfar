import { BadRequestException, Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { Roles } from './auth/roles.decorator';

@Controller('exams')
export class ExamsController {
  constructor(private readonly prisma: PrismaService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async list(@Req() req: any) {
    const user = req.user;

    if (user.role === 'STUDENT') {
      const student = await this.prisma.student.findUnique({
        where: { userId: user.sub },
      });

      if (!student) {
        throw new BadRequestException(
          'Student profile is not linked to this account',
        );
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

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN','SCHOOL_ADMIN','EXAM_OFFICER','TEACHER')
  @Post()
  async create(@Req() req: any, @Body() body: any) {
    const user = req.user;
    const { title, instructions, subjectId, classId, durationMinutes, startsAt, endsAt, questionIds, shuffleQuestions, shuffleOptions } = body;
    if (!title || !subjectId || !classId || !Array.isArray(questionIds) || questionIds.length < 1) throw new BadRequestException('Title, subject, class and at least one question are required');
    const duration = Number(durationMinutes);
    const start = new Date(startsAt), end = new Date(endsAt);
    if (!Number.isInteger(duration) || duration < 1 || isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) throw new BadRequestException('Invalid duration or examination window');
    const questions = await this.prisma.question.findMany({ where:{ id:{in:questionIds}, subjectId, isActive:true }, select:{id:true,marks:true} });
    if (questions.length !== new Set(questionIds).size) throw new BadRequestException('One or more selected questions are invalid, inactive or belong to another subject');
    const totalMarks = questions.reduce((sum,q)=>sum+Number(q.marks),0);
    return this.prisma.exam.create({ data:{ title, instructions, subjectId, classId, durationMinutes:duration, startsAt:start, endsAt:end, totalMarks, shuffleQuestions:!!shuffleQuestions, shuffleOptions:!!shuffleOptions, createdById:user.sub, questions:{create:questions.map((q,i)=>({questionId:q.id,position:i+1,marks:q.marks}))} }, include:{subject:true,schoolClass:true,_count:{select:{questions:true}}} });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN','SCHOOL_ADMIN','EXAM_OFFICER')
  @Post(':id/publish')
  async publish(@Param('id') id:string) {
    const exam=await this.prisma.exam.findUnique({where:{id},include:{_count:{select:{questions:true}}}});
    if(!exam || exam._count.questions===0) throw new BadRequestException('Exam not found or has no questions');
    if(exam.status!=='DRAFT' && exam.status!=='SCHEDULED') throw new BadRequestException('Only draft or scheduled exams can be published');
    return this.prisma.exam.update({where:{id},data:{status:'PUBLISHED'}});
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async get(@Param('id') id: string, @Req() req:any) {
    const exam = await this.prisma.exam.findUnique({ where: { id }, include: { subject:true, schoolClass:true, questions: { include: { question: true }, orderBy: { position: 'asc' } } } });
    if(!exam) throw new BadRequestException('Exam not found');
    if(req.user.role==='STUDENT') {
      const student=await this.prisma.student.findUnique({where:{userId:req.user.sub}});
      if(!student || student.classId!==exam.classId || !['PUBLISHED','IN_PROGRESS'].includes(exam.status)) throw new BadRequestException('Exam is not available to this student');
    }
    // Never send answer keys or explanations to the student browser.
    return {...exam,questions:exam.questions.map(item=>({...item,question:{id:item.question.id,type:item.question.type,prompt:item.question.prompt,options:item.question.options,marks:item.marks}}))};
  }
}
