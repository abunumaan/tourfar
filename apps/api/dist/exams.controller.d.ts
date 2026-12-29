import { PrismaService } from './prisma.service';
export declare class ExamsController {
    private readonly prisma;
    constructor(prisma: PrismaService);
    list(req: any): Promise<{
        schoolClass: {
            name: string;
        };
        subject: {
            name: string;
            code: string;
        };
        id: string;
        title: string;
        instructions: string | null;
        durationMinutes: number;
        totalMarks: import("@prisma/client/runtime/library").Decimal;
        startsAt: Date;
        endsAt: Date;
        status: import("@prisma/client").$Enums.ExamStatus;
        _count: {
            questions: number;
        };
    }[]>;
    create(req: any, body: any): Promise<{
        schoolClass: {
            id: string;
            name: string;
            level: string | null;
        };
        subject: {
            id: string;
            name: string;
            code: string;
        };
        _count: {
            questions: number;
        };
    } & {
        id: string;
        classId: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        instructions: string | null;
        subjectId: string;
        durationMinutes: number;
        totalMarks: import("@prisma/client/runtime/library").Decimal;
        startsAt: Date;
        endsAt: Date;
        status: import("@prisma/client").$Enums.ExamStatus;
        shuffleQuestions: boolean;
        shuffleOptions: boolean;
        createdById: string;
        version: number;
    }>;
    publish(id: string): Promise<{
        id: string;
        classId: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        instructions: string | null;
        subjectId: string;
        durationMinutes: number;
        totalMarks: import("@prisma/client/runtime/library").Decimal;
        startsAt: Date;
        endsAt: Date;
        status: import("@prisma/client").$Enums.ExamStatus;
        shuffleQuestions: boolean;
        shuffleOptions: boolean;
        createdById: string;
        version: number;
    }>;
    get(id: string, req: any): Promise<{
        questions: {
            question: {
                id: string;
                type: import("@prisma/client").$Enums.QuestionType;
                prompt: string;
                options: import("@prisma/client/runtime/library").JsonValue;
                marks: import("@prisma/client/runtime/library").Decimal;
            };
            marks: import("@prisma/client/runtime/library").Decimal;
            position: number;
            questionId: string;
            examId: string;
        }[];
        schoolClass: {
            id: string;
            name: string;
            level: string | null;
        };
        subject: {
            id: string;
            name: string;
            code: string;
        };
        id: string;
        classId: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        instructions: string | null;
        subjectId: string;
        durationMinutes: number;
        totalMarks: import("@prisma/client/runtime/library").Decimal;
        startsAt: Date;
        endsAt: Date;
        status: import("@prisma/client").$Enums.ExamStatus;
        shuffleQuestions: boolean;
        shuffleOptions: boolean;
        createdById: string;
        version: number;
    }>;
}
