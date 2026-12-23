import React, { useMemo } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { toQR } from 'toqr';

export function VietQRCode({ value }: { value: string }) {
    const { width } = useWindowDimensions();
    const { path, size } = useMemo(() => {
        const pixels = toQR(value);
        const side = Math.sqrt(pixels.length);
        let path = '';
        pixels.forEach((bit, i) => {
            if (bit) path += 'M' + (i % side + 4) + ' ' + (Math.floor(i / side) + 4) + 'h1v1h-1z';
        });
        return { path, size: side + 8 };
    }, [value]);
    const dimension = Math.min(264, width - 92);
    return <View accessible accessibilityRole="image" accessibilityLabel="Mã QR chuyển khoản học phí"
        className="self-center bg-white">
        <Svg width={dimension} height={dimension} viewBox={'0 0 ' + size + ' ' + size}>
            <Path d={path} fill="#000000" />
        </Svg>
    </View>;
}
