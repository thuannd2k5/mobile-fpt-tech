export type Destination = { bankId: string; accountNumber: string };

export function isDestination({ bankId, accountNumber }: Destination) {
    return /^\d{6}$/.test(bankId) && /^\d{4,19}$/.test(accountNumber);
}

export function tuitionTransfer(invoiceId: string, input: string, outstanding: number) {
    const amount = Number(input);
    if (!/^[a-z\d]{8,}$/i.test(invoiceId) || !/^\d{1,13}$/.test(input) ||
        amount <= 0 || !(amount <= outstanding)) return null;
    return { amount, memo: 'HOCPHI ' + invoiceId.slice(-8).toUpperCase() };
}

// EMVCo CRC-16/CCITT-FALSE includes the final tag and its length (6304).
export function checksum(text: string) {
    let crc = 0xffff;
    for (const byte of new TextEncoder().encode(text)) {
        crc ^= byte << 8;
        for (let i = 0; i < 8; i++) {
            crc = ((crc << 1) ^ ((crc & 0x8000) ? 0x1021 : 0)) & 0xffff;
        }
    }
    return crc.toString(16).padStart(4, '0').toUpperCase();
}

// All generated values are ASCII. A preview has no fixed amount or purpose.
function field(tag: string, value: string) {
    return tag + String(value.length).padStart(2, '0') + value;
}

export function vietQR(destination: Destination, transfer?: NonNullable<ReturnType<typeof tuitionTransfer>>) {
    if (!isDestination(destination)) throw new Error('Thông tin nhận tiền không hợp lệ.');
    const beneficiary = field('00', destination.bankId) + field('01', destination.accountNumber);
    const provider = field('00', 'A000000727') + field('01', beneficiary) + field('02', 'QRIBFTTA');
    const body = '000201' + field('01', transfer ? '12' : '11') + field('38', provider) + '5303704'
        + (transfer ? field('54', String(transfer.amount)) : '') + '5802VN'
        + (transfer ? field('62', field('08', transfer.memo)) : '') + '6304';
    return body + checksum(body);
}

const invalid = 'Ảnh không chứa VietQR chuyển khoản đến số tài khoản hợp lệ.';

function fields(data = '') {
    const result = new Map<string, string>();
    let pos = 0;
    while (pos < data.length) {
        const header = data.slice(pos, pos + 4);
        const tag = header.slice(0, 2);
        const size = Number(header.slice(2));
        pos += 4;
        if (!/^\d{4}$/.test(header) || !size || pos + size > data.length || result.has(tag)) {
            throw new Error(invalid);
        }
        result.set(tag, data.slice(pos, pos + size));
        pos += size;
    }
    return result;
}

// Import only the beneficiary. An old amount or memo must never reach another invoice.
export function readVietQR(data: string): Destination {
    if (!/6304[\da-f]{4}$/i.test(data) || checksum(data.slice(0, -4)) !== data.slice(-4).toUpperCase()) {
        throw new Error(invalid);
    }
    const qr = fields(data);
    const provider = fields(qr.get('38'));
    const account = fields(provider.get('01'));
    const result = { bankId: account.get('00') ?? '', accountNumber: account.get('01') ?? '' };
    if (qr.get('00') !== '01' || qr.get('58') !== 'VN' || qr.get('53') !== '704' ||
        qr.get('63') !== data.slice(-4) || provider.get('00') !== 'A000000727' ||
        provider.get('02') !== 'QRIBFTTA' || !isDestination(result)) throw new Error(invalid);
    return result;
}
