import { PrismaService } from '../prisma.service';
import { QuestionImportService } from './question-import.service';
export declare class QuestionBankController {
    private prisma;
    private importer;
    constructor(prisma: PrismaService, importer: QuestionImportService);
    subjects(): import("@prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        code: string;
    }[]>;
    list(subjectId?: string): import("@prisma/client").Prisma.PrismaPromise<{
        id: string;
        createdAt: Date;
        subjectId: string;
        type: import("@prisma/client").$Enums.QuestionType;
        prompt: string;
        explanation: string | null;
        marks: import("@prisma/client/runtime/library").Decimal;
        options: import("@prisma/client/runtime/library").JsonValue;
        isActive: boolean;
    }[]>;
    preview(file: Express.Multer.File): Promise<{
        format: string;
        total: number;
        valid: number;
        invalid: number;
        questions: {
            rowNumber: number;
            question: string;
            options: Record<string, string>;
            correctAnswer: string;
            marks: number;
            explanation?: string;
            topic?: string;
            errors: string[];
        }[];
    }>;
    commit(body: {
        subjectId: string;
        questions: any[];
    }): Promise<{
        created: number;
        duplicates: number;
        received: number;
    }>;
    create(body: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        subjectId: string;
        version: number;
        type: import("@prisma/client").$Enums.QuestionType;
        prompt: string;
        explanation: string | null;
        topic: string | null;
        marks: import("@prisma/client/runtime/library").Decimal;
        options: import("@prisma/client/runtime/library").JsonValue | null;
        correctAnswer: import("@prisma/client/runtime/library").JsonValue;
        isActive: boolean;
    }>;
}
