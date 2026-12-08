import { DeepStringRecord } from '../../types';
import { enCompetitors } from '../en/competitors';

export const viCompetitors: DeepStringRecord<typeof enCompetitors> = {
  heading: 'Phân tích đối thủ',
  subtitle: 'So sánh mức độ hiển thị tìm kiếm tự nhiên và tìm khoảng trống từ khóa so với {{domain}}.',
  addCompetitor: 'Thêm đối thủ',
  emptyTitle: 'Chưa theo dõi đối thủ nào',
  emptyDescription: 'Thêm tên miền đối thủ để so sánh lưu lượng truy cập tự nhiên ước tính và từ khóa chung với {{domain}}.',
  cardStats: {
    dr: 'DR {{dr}}',
    visits: '~{{count}}k truy cập/tháng',
    sharedKws: '{{count}} từ khóa chung',
    removeAria: 'Gỡ đối thủ {{name}}',
  },
  chart: {
    title: 'Lưu lượng tìm kiếm tự nhiên ước tính hằng tháng',
    subtitle: '{{name}} so với các đối thủ đang theo dõi',
    seriesName: 'Lưu lượng tháng ước tính',
  },
  gapSection: {
    heading: 'Cơ hội khoảng trống từ khóa',
    searchPlaceholder: 'Tìm từ khóa khoảng trống hoặc đối thủ...',
    emptyTitle: 'Chưa có khoảng trống từ khóa nào cho dự án này',
    emptyDescription: 'Thêm đối thủ ở trên hoặc nhập từ khóa trực tiếp trong mục Nghiên cứu từ khóa.',
    columns: {
      term: 'Từ khóa cơ hội',
      volume: 'Lượng tìm',
      kd: 'KD',
      competitor: 'Hạng đối thủ',
      ourRank: 'Hạng của ta',
      action: 'Thao tác',
    },
    notRanking: 'Chưa xếp hạng',
    inKeywordList: 'Đã trong danh sách',
    addToResearch: 'Thêm vào nghiên cứu',
  },
  modal: {
    title: 'Thêm tên miền đối thủ',
    nameLabel: 'Tên đối thủ',
    namePlaceholder: 'Ví dụ: Heap Analytics',
    domainLabel: 'Tên miền',
    domainPlaceholder: 'Ví dụ: heap.io',
    drLabel: 'DR (0–100)',
    trafficLabel: 'Lưu lượng ước tính',
    keywordsLabel: 'Số từ khóa',
    errors: {
      nameRequired: 'Vui lòng nhập tên thương hiệu đối thủ.',
      invalidDomain: 'Nhập tên miền hợp lệ (ví dụ: competitor.com).',
    },
  },
  deleteDialog: {
    title: 'Gỡ đối thủ',
    description: 'Ngừng theo dõi {{name}} ({{domain}}) trong dự án này?',
    confirmLabel: 'Gỡ bỏ',
  },
};
