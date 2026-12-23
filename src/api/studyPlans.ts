import axios, { aiRequestConfig } from './axios-customize';
import { responseData } from './response';
import type { IBackendRes } from '@/types/backend';

type StudyTask = { day: number; topic: string; reason: string; activity: string; minutes: number; done: boolean };
export type WeekPlan = {
    week: string;
    plan: { source: 'ai' | 'template'; tasks: StudyTask[] } | null;
    insufficient: boolean;
};

export const fetchWeekPlan = () =>
    axios.get<unknown, IBackendRes<WeekPlan>>('/study-plans/current').then(responseData);
export const createWeekPlan = () =>
    axios.post<unknown, IBackendRes<WeekPlan>>('/study-plans/current', undefined, aiRequestConfig).then(responseData);
export const markStudyTask = (index: number, body: { week: string; done: boolean }) =>
    axios.patch<unknown, IBackendRes<WeekPlan>>(`/study-plans/current/tasks/${index}`, body).then(responseData);
