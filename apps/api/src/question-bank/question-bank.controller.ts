import { BadRequestException, Body, Controller, Get, Post, Query, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { PrismaService } from '../prisma.service';
import { QuestionImportService } from './question-import.service';

@Controller('question-bank')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN','SCHOOL_ADMIN','EXAM_OFFICER','TEACHER')
export class QuestionBankController {
  constructor(private prisma:PrismaService, private importer:QuestionImportService) {}
  @Get('subjects') subjects(){ return this.prisma.subject.findMany({select:{id:true,code:true,name:true},orderBy:{name:'asc'}}); }
  @Get() list(@Query('subjectId') subjectId?:string){
    return this.prisma.question.findMany({where:subjectId?{subjectId}:undefined,select:{id:true,subjectId:true,type:true,prompt:true,marks:true,options:true,explanation:true,isActive:true,createdAt:true},orderBy:{createdAt:'desc'},take:200});
  }
  @Post('import/preview') @UseInterceptors(FileInterceptor('file',{storage:memoryStorage(),limits:{fileSize:10*1024*1024}}))
  preview(@UploadedFile() file:Express.Multer.File){ return this.importer.preview(file); }
  @Post('import/commit') commit(@Body() body:{subjectId:string;questions:any[]}){ return this.importer.import(body.subjectId,body.questions); }
  @Post() async create(@Body() body:any){
    if(!body.subjectId || !body.prompt || !body.correctAnswer || !body.options || Object.keys(body.options).length<2) throw new BadRequestException('subjectId, prompt, at least two options and correctAnswer are required');
    if(!body.options[body.correctAnswer]) throw new BadRequestException('Correct answer must match an option key');
    return this.prisma.question.create({data:{subjectId:body.subjectId,type:body.type||'SINGLE_CHOICE',prompt:body.prompt,options:body.options,correctAnswer:body.correctAnswer,marks:body.marks||1,explanation:body.explanation,isActive:true}});
  }
}
