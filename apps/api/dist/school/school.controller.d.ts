import { PrismaService } from '../prisma.service';
declare class ClassDto {
    name: string;
    level?: string;
}
declare class SubjectDto {
    code: string;
    name: string;
}
declare class StudentDto {
    admissionNo: string;
    firstName: string;
    lastName: string;
    otherNames?: string;
    email?: string;
    classId: string;
}
declare class SessionDto {
    name: string;
    startsAt: string;
    endsAt: string;
}
export declare class SchoolController {
    private db;
    constructor(db: PrismaService);
    classes(): import("@prisma/client").Prisma.PrismaPromise<({
        _count: {
            students: number;
        };
    } & {
        id: string;
        name: string;
        level: string | null;
    })[]>;
    createClass(dto: ClassDto): import("@prisma/client").Prisma.Prisma__SchoolClassClient<{
        id: string;
        name: string;
        level: string | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    subjects(): import("@prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        code: string;
    }[]>;
    createSubject(dto: SubjectDto): import("@prisma/client").Prisma.Prisma__SubjectClient<{
        id: string;
        name: string;
        code: string;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    students(): import("@prisma/client").Prisma.PrismaPromise<({
        schoolClass: {
            id: string;
            name: string;
            level: string | null;
        };
    } & {
        id: string;
        admissionNo: string;
        userId: string | null;
        firstName: string;
        lastName: string;
        otherNames: string | null;
        email: string | null;
        classId: string;
        createdAt: Date;
        updatedAt: Date;
    })[]>;
    createStudent(dto: StudentDto): import("@prisma/client").Prisma.Prisma__StudentClient<{
        schoolClass: {
            id: string;
            name: string;
            level: string | null;
        };
    } & {
        id: string;
        admissionNo: string;
        userId: string | null;
        firstName: string;
        lastName: string;
        otherNames: string | null;
        email: string | null;
        classId: string;
        createdAt: Date;
        updatedAt: Date;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    sessions(): import("@prisma/client").Prisma.PrismaPromise<({
        terms: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            startsAt: Date;
            endsAt: Date;
            isCurrent: boolean;
            sessionId: string;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        startsAt: Date;
        endsAt: Date;
        isCurrent: boolean;
    })[]>;
    createSession(dto: SessionDto): import("@prisma/client").Prisma.Prisma__AcademicSessionClient<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        startsAt: Date;
        endsAt: Date;
        isCurrent: boolean;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
}
export {};
