import axios, { aiRequestConfig } from './axios-customize';
import { responseData } from './response';
import type { IBackendRes } from '@/types/backend';

export type Question = { prompt: string; topic: string; choices: string[]; answer: number; explanation: string; quote: string };
export type QuizDraft = { title: string; material: string; questions: Question[]; revision: number };
export type QuizSummary = { _id: string; title: string; published: boolean; score?: number };
export type QuizDetail = QuizSummary & {
    material?: string;
    revision: number;
    questions: (Pick<Question, 'prompt' | 'topic' | 'choices'> & Partial<Question>)[];
    attempt?: { answers: number[]; correct: boolean[]; score: number };
    results?: { attempts: number; errors: number[] };
};

const base = (id: string) => `/class-quizzes/${id}`;
export type StudentQuiz = Pick<QuizSummary, '_id' | 'title' | 'score'> & { classId: string; className?: string };
export const fetchStudentQuizzes = () =>
    axios.get<unknown, IBackendRes<StudentQuiz[]>>('/student-quizzes').then(responseData);
export const fetchQuizzes = (classId: string) =>
    axios.get<unknown, IBackendRes<QuizSummary[]>>(base(classId)).then(responseData);
export const fetchQuiz = (classId: string, id: string) =>
    axios.get<unknown, IBackendRes<QuizDetail>>(`${base(classId)}/${id}`).then(responseData);
export const generateQuiz = (classId: string, draft: Pick<QuizDraft, 'title' | 'material'>) =>
    axios.post<unknown, IBackendRes<Question[]>>(`${base(classId)}/generate`, draft, aiRequestConfig).then(responseData);
export const saveQuiz = (classId: string, draft: QuizDraft, published: boolean, id?: string) => {
    const data = { ...draft, published };
    return id ? axios.patch<unknown, IBackendRes<QuizDetail>>(`${base(classId)}/${id}`, data).then(responseData)
        : axios.post<unknown, IBackendRes<QuizDetail>>(base(classId), data).then(responseData);
};
export const submitQuiz = (classId: string, id: string, answers: number[]) =>
    axios.post<unknown, IBackendRes<NonNullable<QuizDetail['attempt']>>>(`${base(classId)}/${id}/submit`, { answers }).then(responseData);
