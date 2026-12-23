import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { toByteArray } from 'base64-js';
import { decode } from 'jpeg-js';
import jsQR from 'jsqr';
import { readVietQR } from '@/utils/vietqr';

export async function pickVietQR() {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (picked.canceled) return null;
    const asset = picked.assets[0];
    const limit = 1200;
    const context = ImageManipulator.manipulate(asset.uri, { maxWidth: limit, maxHeight: limit });
    let payload: string | undefined;
    try {
        if (Math.max(asset.width, asset.height) > limit) {
            context.resize(asset.width > asset.height ? { width: limit } : { height: limit });
        }
        const image = await context.renderAsync();
        try {
            const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.95, base64: true });
            if (result.base64) {
                const { data, width, height } = decode(toByteArray(result.base64), {
                    useTArray: true, maxResolutionInMP: 2, maxMemoryUsageInMB: 64,
                });
                payload = jsQR(new Uint8ClampedArray(data), width, height)?.data;
            }
        } finally {
            image.release();
        }
    } finally {
        context.release();
    }
    if (!payload) throw new Error('Không đọc được mã. Hãy chọn ảnh rõ nét, đủ bốn góc của một mã VietQR.');
    return readVietQR(payload);
}
