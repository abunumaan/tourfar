import { PrismaService } from '../prisma.service';
type ParsedQuestion = {
    rowNumber: number;
    question: string;
    options: Record<string, string>;
    correctAnswer: string;
    marks: number;
    explanation?: string;
    topic?: string;
    errors: string[];
};
export declare class QuestionImportService {
    private prisma;
    constructor(prisma: PrismaService);
    preview(file: Express.Multer.File): Promise<{
        format: string;
        total: number;
        valid: number;
        invalid: number;
        questions: ParsedQuestion[];
    }>;
    private result;
    private fromColumns;
    private fromWordText;
    import(subjectId: string, questions: ParsedQuestion[]): Promise<{
        created: number;
        duplicates: number;
        received: number;
    }>;
}
export {};
