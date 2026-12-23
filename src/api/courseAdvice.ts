import axios, { aiRequestConfig } from './axios-customize';
import { responseData } from './response';
import type { CourseSeat } from './waitlist';
import type { IBackendRes } from '@/types/backend';

export type CourseCriteria = { topic?: string; days?: string[]; earliest?: string; latest?: string; maxFee?: number };
export type CourseAdviceRow = CourseSeat & { course_name: string; price: number; level?: string };
type AdviceResponse = { source: 'ai' | 'filters' | 'manual'; criteria: CourseCriteria; result: CourseAdviceRow[] };

export function findCourseAdvice(input: { query: string } | { criteria: CourseCriteria }) {
    return axios.post<unknown, IBackendRes<AdviceResponse>>('/course-advice/search', input, aiRequestConfig).then(responseData);
}
