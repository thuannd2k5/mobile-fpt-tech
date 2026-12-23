import axios, { aiRequestConfig } from './axios-customize';
import { responseData } from './response';
import type { IBackendRes } from '@/types/backend';

export type PolicyDraft = { title: string; section: string; body: string; published: boolean };
export type PolicyArticle = PolicyDraft & { _id: string };
export type PolicyAnswer = {
    source: 'ai' | 'sources' | 'unanswered' | 'empty';
    answer: string;
    sources: { id: string; title: string; section: string; quote: string }[];
};

export const fetchPolicies = () => axios.get<unknown, IBackendRes<PolicyArticle[]>>('/policies').then(responseData);
export const savePolicy = (draft: PolicyDraft, id?: string) => id
    ? axios.patch<unknown, IBackendRes<PolicyArticle>>(`/policies/${id}`, draft).then(responseData)
    : axios.post<unknown, IBackendRes<PolicyArticle>>('/policies', draft).then(responseData);
export const askPolicy = (question: string) =>
    axios.post<unknown, IBackendRes<PolicyAnswer>>('/policies/ask', { question }, aiRequestConfig).then(responseData);
