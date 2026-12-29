import { PrismaService } from './prisma.service';
import { Prisma } from '@prisma/client';
export declare class AttemptsController {
    private readonly prisma;
    constructor(prisma: PrismaService);
    start(examId: string, req: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.AttemptStatus;
        version: number;
        examId: string;
        studentId: string;
        originServerId: string;
        startedAt: Date;
        submittedAt: Date | null;
        score: Prisma.Decimal | null;
        percentage: Prisma.Decimal | null;
        resultReleased: boolean;
    }>;
    getAttempt(attemptId: string, req: any): Promise<{
        deadline: Date;
        exam: {
            questions: {
                question: {
                    id: string;
                    type: import("@prisma/client").$Enums.QuestionType;
                    prompt: string;
                    options: Prisma.JsonValue;
                };
                marks: Prisma.Decimal;
                position: number;
                questionId: string;
                examId: string;
            }[];
            id: string;
            classId: string;
            createdAt: Date;
            updatedAt: Date;
            title: string;
            instructions: string | null;
            subjectId: string;
            durationMinutes: number;
            totalMarks: Prisma.Decimal;
            startsAt: Date;
            endsAt: Date;
            status: import("@prisma/client").$Enums.ExamStatus;
            shuffleQuestions: boolean;
            shuffleOptions: boolean;
            createdById: string;
            version: number;
        };
        answers: {
            id: string;
            version: number;
            questionId: string;
            attemptId: string;
            answer: Prisma.JsonValue;
            savedAt: Date;
        }[];
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.AttemptStatus;
        version: number;
        examId: string;
        studentId: string;
        originServerId: string;
        startedAt: Date;
        submittedAt: Date | null;
        score: Prisma.Decimal | null;
        percentage: Prisma.Decimal | null;
        resultReleased: boolean;
    }>;
    saveAnswer(attemptId: string, questionId: string, body: {
        answer: unknown;
    }, req: any): Promise<{
        saved: boolean;
        savedAt: Date;
    }>;
    submit(attemptId: string, req: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.AttemptStatus;
        version: number;
        examId: string;
        studentId: string;
        originServerId: string;
        startedAt: Date;
        submittedAt: Date | null;
        score: Prisma.Decimal | null;
        percentage: Prisma.Decimal | null;
        resultReleased: boolean;
    }>;
}
