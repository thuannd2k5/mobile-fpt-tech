import axios from './axios-customize';
import { responseData } from './response';
import type { IBackendRes, IUserSummary } from '@/types/backend';

export const skillLabels = { PRACTICING: 'Đang rèn luyện', ACHIEVED: 'Đạt', ADVANCED: 'Thành thạo' } as const;
export type SkillDraft = { topic: string; level: keyof typeof skillLabels; evidence: string };
export type SkillEvidence = SkillDraft & { _id: string; student_id?: string; class_id?: { class_name?: string } };
export type SkillRoster = { learners: { _id: string; student_id?: IUserSummary }[]; evidence: SkillEvidence[] };
export type SkillProfile = { skills: SkillEvidence[]; share: string | null };

export const fetchSkillRoster = (id: string) =>
    axios.get<unknown, IBackendRes<SkillRoster>>(`/skills/classes/${id}`).then(responseData);
export const saveSkill = (id: string, student: string, draft: SkillDraft) =>
    axios.post<unknown, IBackendRes<SkillEvidence>>(`/skills/classes/${id}/students/${student}`, draft).then(responseData);
export const fetchMySkills = () =>
    axios.get<unknown, IBackendRes<SkillProfile>>('/skills/mine').then(responseData);
export const shareMySkills = (enabled: boolean) =>
    axios.patch<unknown, IBackendRes<{ token: string | null }>>('/skills/share', { enabled }).then(responseData);
