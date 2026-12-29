"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuestionImportService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma.service");
const XLSX = __importStar(require("xlsx"));
const mammoth = __importStar(require("mammoth"));
const LETTERS = 'ABCDEFGH';
const clean = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
let QuestionImportService = class QuestionImportService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async preview(file) {
        if (!file)
            throw new common_1.BadRequestException('Upload a .docx, .xlsx, .xls or .csv file.');
        const ext = file.originalname.toLowerCase().split('.').pop();
        let rows = [];
        if (['xlsx', 'xls', 'csv'].includes(ext || '')) {
            const wb = XLSX.read(file.buffer, { type: 'buffer' });
            const sheet = wb.Sheets[wb.SheetNames[0]];
            rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
            const questions = rows.map((r, i) => this.fromColumns(r, i + 2));
            return this.result(ext, questions);
        }
        if (ext === 'docx') {
            const extracted = await mammoth.extractRawText({ buffer: file.buffer });
            return this.result('docx', this.fromWordText(extracted.value));
        }
        throw new common_1.BadRequestException('Unsupported file type. Use DOCX, XLSX, XLS or CSV. Legacy .doc files are not supported; save them as .docx first.');
    }
    result(format, questions) {
        const usable = questions.filter(q => q.question || q.errors.length);
        return { format, total: usable.length, valid: usable.filter(q => !q.errors.length).length, invalid: usable.filter(q => q.errors.length).length, questions: usable };
    }
    fromColumns(row, rowNumber) {
        const get = (...keys) => { for (const key of keys) {
            const found = Object.keys(row).find(k => k.trim().toLowerCase() === key.toLowerCase());
            if (found)
                return clean(row[found]);
        } return ''; };
        const question = get('Question', 'question text', 'question');
        const options = {};
        for (const letter of LETTERS) {
            const v = get(`Option ${letter}`, `Option${letter}`, letter);
            if (v)
                options[letter] = v;
        }
        const answer = get('Correct Answer', 'Answer', 'CorrectAnswer').toUpperCase().replace(/[^A-H]/g, '');
        const marksText = get('Marks', 'Mark');
        const marks = marksText ? Number(marksText) : 1;
        const errors = [];
        if (!question)
            errors.push('Question is empty');
        if (Object.keys(options).length < 2)
            errors.push('At least two options are required');
        if (!answer || !options[answer])
            errors.push('Correct Answer must match an existing option (A–H)');
        if (!Number.isFinite(marks) || marks <= 0)
            errors.push('Marks must be a positive number');
        return { rowNumber, question, options, correctAnswer: answer, marks, explanation: get('Explanation'), topic: get('Topic'), errors };
    }
    fromWordText(input) {
        const lines = input.split(/\r?\n/).map(clean).filter(Boolean);
        const blocks = [];
        let current = null;
        const startRe = /^(?:Q(?:uestion)?\s*)?\d+[.)]\s*/i;
        for (let i = 0; i < lines.length; i++) {
            if (startRe.test(lines[i])) {
                if (current)
                    blocks.push(current);
                current = { start: i + 1, lines: [lines[i].replace(startRe, '')] };
            }
            else if (current)
                current.lines.push(lines[i]);
        }
        if (current)
            blocks.push(current);
        return blocks.map((b, index) => {
            let questionParts = [];
            const options = {};
            let answer = '';
            let explanation = '';
            let inExplanation = false;
            for (const line of b.lines) {
                const opt = line.match(/^\(?([A-H])\)?[.)]\s*(.+)$/i);
                const ans = line.match(/^(?:correct\s+)?answer\s*[:=-]\s*\(?([A-H])\)?\s*$/i);
                const exp = line.match(/^explanation\s*[:=-]\s*(.*)$/i);
                if (ans) {
                    answer = ans[1].toUpperCase();
                    continue;
                }
                if (exp) {
                    inExplanation = true;
                    if (exp[1])
                        explanation += exp[1] + ' ';
                    continue;
                }
                if (opt) {
                    options[opt[1].toUpperCase()] = opt[2];
                    inExplanation = false;
                    continue;
                }
                if (inExplanation)
                    explanation += line + ' ';
                else if (Object.keys(options).length) {
                    const last = Object.keys(options).sort().at(-1);
                    options[last] += ' ' + line;
                }
                else
                    questionParts.push(line);
            }
            const question = questionParts.join(' ').trim();
            const errors = [];
            if (!question)
                errors.push('Question text is missing');
            if (Object.keys(options).length < 2)
                errors.push('Could not find at least two options; use A. / B. / C.');
            if (!answer || !options[answer])
                errors.push('Add an Answer: B line matching an option');
            return { rowNumber: index + 1, question, options, correctAnswer: answer, marks: 1, explanation: explanation.trim() || undefined, errors };
        });
    }
    async import(subjectId, questions) {
        if (!subjectId)
            throw new common_1.BadRequestException('subjectId is required');
        if (!Array.isArray(questions) || !questions.length)
            throw new common_1.BadRequestException('No questions supplied');
        const subject = await this.prisma.subject.findUnique({ where: { id: subjectId } });
        if (!subject)
            throw new common_1.NotFoundException('Subject not found');
        const invalid = questions.filter(q => q.errors?.length);
        if (invalid.length)
            throw new common_1.BadRequestException({ message: 'Correct invalid rows before importing.', invalidRows: invalid.map(q => ({ rowNumber: q.rowNumber, errors: q.errors })) });
        let created = 0, duplicates = 0;
        await this.prisma.$transaction(async (tx) => {
            for (const q of questions) {
                const existing = await tx.question.findFirst({ where: { subjectId, prompt: { equals: q.question, mode: 'insensitive' } } });
                if (existing) {
                    duplicates++;
                    continue;
                }
                await tx.question.create({ data: { subjectId, type: 'SINGLE_CHOICE', prompt: q.question, marks: q.marks, options: q.options, correctAnswer: q.correctAnswer, explanation: q.explanation, topic: q.topic, isActive: true } });
                created++;
            }
        });
        return { created, duplicates, received: questions.length };
    }
};
exports.QuestionImportService = QuestionImportService;
exports.QuestionImportService = QuestionImportService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], QuestionImportService);
//# sourceMappingURL=question-import.service.js.map