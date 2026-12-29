import { BadRequestException, ConflictException, Controller, Get, Param, Post, Put, Body, Req, UseGuards } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { Prisma } from '@prisma/client';

@Controller()
@UseGuards(JwtAuthGuard)
export class AttemptsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('exams/:examId/attempts')
  async start(@Param('examId') examId: string, @Req() req:any) {
    if(req.user.role!=='STUDENT') throw new BadRequestException('Student account required');
    const student=await this.prisma.student.findUnique({where:{userId:req.user.sub}});
    if(!student) throw new BadRequestException('Student profile is not linked to this account');
    const exam = await this.prisma.exam.findUnique({ where: { id: examId }, include:{questions:{select:{questionId:true}}} });
    if (!exam || !['PUBLISHED', 'IN_PROGRESS'].includes(exam.status)) throw new BadRequestException('Exam is not available');
    if(exam.classId!==student.classId) throw new BadRequestException('This examination is not assigned to your class');
    const now = new Date();
    if (now < exam.startsAt || now > exam.endsAt) throw new BadRequestException('Outside examination window');
    const existing = await this.prisma.examAttempt.findUnique({ where: { examId_studentId: { examId, studentId: student.id } } });
    if (existing) return existing;
    return this.prisma.$transaction(async tx => {
      const attempt = await tx.examAttempt.create({data:{examId,studentId:student.id,originServerId:process.env.SERVER_ID??'IQA-LOCAL-DEV'}});
      await tx.syncOutbox.create({data:{eventType:'ATTEMPT_STARTED',entityType:'ExamAttempt',entityId:attempt.id,originServerId:attempt.originServerId,entityVersion:attempt.version,payload:{id:attempt.id,examId,studentId:student.id,status:attempt.status,startedAt:attempt.startedAt.toISOString()}}});
      return attempt;
    });
  }

  @Get('attempts/:attemptId')
  async getAttempt(@Param('attemptId') attemptId:string,@Req() req:any) {
    const student=await this.prisma.student.findUnique({where:{userId:req.user.sub}});
    const attempt=await this.prisma.examAttempt.findUnique({where:{id:attemptId},include:{exam:{include:{questions:{include:{question:true},orderBy:{position:'asc'}}}},answers:true}});
    if(!attempt || req.user.role!=='STUDENT' || !student || attempt.studentId!==student.id) throw new BadRequestException('Attempt not found');
    const deadline=new Date(Math.min(attempt.startedAt.getTime()+attempt.exam.durationMinutes*60000,attempt.exam.endsAt.getTime()));
    return {...attempt,deadline,exam:{...attempt.exam,questions:attempt.exam.questions.map(x=>({...x,question:{id:x.question.id,type:x.question.type,prompt:x.question.prompt,options:x.question.options}}))}};
  }

  @Put('attempts/:attemptId/answers/:questionId')
  async saveAnswer(@Param('attemptId') attemptId: string, @Param('questionId') questionId: string, @Body() body: { answer: unknown }, @Req() req:any) {
    const student=await this.prisma.student.findUnique({where:{userId:req.user.sub}});
    return this.prisma.$transaction(async tx => {
      const attempt = await tx.examAttempt.findUnique({ where: { id: attemptId }, include:{exam:true} });
      if (!attempt || req.user.role!=='STUDENT' || !student || attempt.studentId!==student.id || attempt.status !== 'IN_PROGRESS') throw new ConflictException('Attempt is not editable');
      const deadline=Math.min(attempt.startedAt.getTime()+attempt.exam.durationMinutes*60000,attempt.exam.endsAt.getTime());
      if(Date.now()>=deadline) throw new ConflictException('Examination time has expired');
      const validQuestion=await tx.examQuestion.findUnique({where:{examId_questionId:{examId:attempt.examId,questionId}}});
      if(!validQuestion) throw new BadRequestException('Question does not belong to this examination');
      const answer = await tx.attemptAnswer.upsert({where:{attemptId_questionId:{attemptId,questionId}},create:{attemptId,questionId,answer:body.answer as object},update:{answer:body.answer as object,version:{increment:1},savedAt:new Date()}});
      await tx.examAttempt.update({where:{id:attemptId},data:{version:{increment:1}}});
      await tx.syncOutbox.create({data:{eventType:'ANSWER_SAVED',entityType:'AttemptAnswer',entityId:answer.id,originServerId:attempt.originServerId,entityVersion:answer.version,payload: {
  attemptId,
  questionId,
  answer: body.answer as Prisma.InputJsonValue,
  savedAt: answer.savedAt.toISOString()
}}});
      return {saved:true,savedAt:answer.savedAt};
    });
  }

  @Post('attempts/:attemptId/submit')
  async submit(@Param('attemptId') attemptId: string, @Req() req:any) {
    const student=await this.prisma.student.findUnique({where:{userId:req.user.sub}});
    return this.prisma.$transaction(async tx => {
      const attempt = await tx.examAttempt.findUnique({where:{id:attemptId},include:{answers:true,exam:{include:{questions:{include:{question:true}}}}}});
      if (!attempt || req.user.role!=='STUDENT' || !student || attempt.studentId!==student.id) throw new BadRequestException('Attempt not found');
      if (attempt.status !== 'IN_PROGRESS') return attempt;
      let score=0;
      for(const item of attempt.exam.questions){const submitted=attempt.answers.find(a=>a.questionId===item.questionId);const correct=item.question.correctAnswer;
        if(submitted && item.question.type==='SINGLE_CHOICE' && JSON.stringify(submitted.answer)===JSON.stringify(correct)) score+=Number(item.marks);
        if(submitted && item.question.type==='TRUE_FALSE' && JSON.stringify(submitted.answer)===JSON.stringify(correct)) score+=Number(item.marks);
        if(submitted && item.question.type==='MULTIPLE_CHOICE' && Array.isArray(submitted.answer) && Array.isArray(correct) && [...submitted.answer].sort().join('|')===[...correct].sort().join('|')) score+=Number(item.marks);
      }
      const total=Number(attempt.exam.totalMarks), percentage=total>0?(score/total)*100:0;
      const deadline=Math.min(attempt.startedAt.getTime()+attempt.exam.durationMinutes*60000,attempt.exam.endsAt.getTime());
      const auto=Date.now()>=deadline;
      const updated=await tx.examAttempt.update({where:{id:attemptId},data:{status:auto?'AUTO_SUBMITTED':'SUBMITTED',submittedAt:new Date(),score,percentage,version:{increment:1}}});
      await tx.syncOutbox.create({data:{eventType:auto?'ATTEMPT_AUTO_SUBMITTED':'ATTEMPT_SUBMITTED',entityType:'ExamAttempt',entityId:attemptId,originServerId:attempt.originServerId,entityVersion:updated.version,payload:{id:attemptId,status:updated.status,submittedAt:updated.submittedAt?.toISOString(),score,percentage}}});
      return updated;
    });
  }
}
