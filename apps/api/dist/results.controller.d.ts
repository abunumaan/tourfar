import { Response } from 'express';
import { PrismaService } from './prisma.service';
export declare class ResultsController {
    private prisma;
    constructor(prisma: PrismaService);
    private getStudentAttempt;
    private shape;
    history(req: any): Promise<{
        id: string;
        exam: string;
        subject: string;
        submittedAt: Date | null;
        score: import("@prisma/client/runtime/library").Decimal | null;
        totalMarks: import("@prisma/client/runtime/library").Decimal;
        percentage: import("@prisma/client/runtime/library").Decimal | null;
    }[]>;
    studentResult(id: string, req: any): Promise<{
        attemptId: any;
        student: {
            name: string;
            admissionNo: any;
            class: any;
        };
        exam: any;
        subject: any;
        status: any;
        submittedAt: any;
        score: number;
        totalMarks: number;
        percentage: number;
    }>;
    studentPdf(id: string, req: any, res: Response): Promise<void>;
    list(examId?: string, classId?: string, subjectId?: string): Promise<{
        attemptId: string;
        student: string;
        admissionNo: string;
        class: string;
        exam: string;
        subject: string;
        score: number;
        totalMarks: number;
        percentage: number;
        released: boolean;
        submittedAt: Date | null;
    }[]>;
    release(id: string): Promise<{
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
        score: import("@prisma/client/runtime/library").Decimal | null;
        percentage: import("@prisma/client/runtime/library").Decimal | null;
        resultReleased: boolean;
    }>;
    withhold(id: string): Promise<{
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
        score: import("@prisma/client/runtime/library").Decimal | null;
        percentage: import("@prisma/client/runtime/library").Decimal | null;
        resultReleased: boolean;
    }>;
    classReport(id: string): Promise<{
        exam: string;
        class: string;
        subject: string;
        candidates: number;
        averagePercentage: number;
        highestPercentage: number;
        lowestPercentage: number;
        passCount: number;
        below50Count: number;
        results: {
            student: string;
            admissionNo: string;
            score: number;
            percentage: number;
        }[];
    }>;
    subjectReport(id: string): Promise<{
        subjectId: string;
        candidates: number;
        averagePercentage: number;
        examinations: {
            exam: string;
            candidates: number;
            averagePercentage: number;
            highest: number;
            lowest: number;
        }[];
    }>;
    adminPdf(id: string, res: Response): Promise<void>;
    email(id: string): Promise<{
        message: string;
        deliveries: {
            recipient: string;
            status: string;
        }[];
    }>;
    private draw;
    private pdfBuffer;
    private sendPdf;
}
