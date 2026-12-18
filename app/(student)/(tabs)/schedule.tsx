import MySchedule from '@/features/academic/MySchedule';
import { RoleScreen } from '@/components/common/RoleScreen';

export default function StudentSchedule() {
    return (
        <RoleScreen eyebrow="Học viên" title="Lịch học"
            subtitle="Lịch hiển thị các lớp đã thanh toán đầy đủ học phí.">
            <MySchedule />
        </RoleScreen>
    );
}
