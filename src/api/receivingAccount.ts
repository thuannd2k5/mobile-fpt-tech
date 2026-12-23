import type { IBackendRes } from '@/types/backend';
import type { Destination } from '@/utils/vietqr';
import axios from './axios-customize';
import { responseData } from './response';

export type ReceivingSettings = {
    revision: number;
    account: (Destination & { bankName: string; accountName: string }) | null;
    banks?: Record<string, string>;
};

const path = '/payments/receiving-account';

export async function fetchReceivingAccount() {
    return responseData(await axios.get<unknown, IBackendRes<ReceivingSettings>>(path));
}

export async function saveReceivingAccount(input: Destination & { accountName: string; revision: number }) {
    return responseData(await axios.patch<unknown, IBackendRes<ReceivingSettings>>(path, input));
}
