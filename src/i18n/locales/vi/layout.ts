import { DeepStringRecord } from '../../types';
import { enLayout } from '../en/layout';

export const viLayout: DeepStringRecord<typeof enLayout> = {
  brandName: 'SEO Workspace',
  demoMode: 'Chế độ Demo',
  demoTooltip: 'Tất cả chỉ số SEO và biểu đồ GSC được mô phỏng cục bộ trên trình duyệt của bạn',
  nav: {
    mainNavigation: 'Điều hướng chính',
    closeMenu: 'Đóng menu điều hướng',
    openMenu: 'Mở menu điều hướng',
    breadcrumb: 'Đường dẫn trang',
    activeWebsite: 'Website đang chọn',
    noWebsitesShort: 'Chưa có website',
    noWebsitesWorkspace: 'Chưa có website nào',
    noWebsitesTooltip: 'Chưa có website nào',
    activeProjectPrefix: 'Dự án đang chọn: {{name}}',
    sections: {
      workspace: 'Không gian làm việc',
      seoManagement: 'Quản lý SEO',
      seoAnalysis: 'Phân tích SEO',
      productivity: 'Năng suất',
      system: 'Hệ thống',
    },
    items: {
      dashboard: 'Bảng điều khiển',
      projects: 'Dự án',
      'keyword-research': 'Nghiên cứu từ khóa',
      'keyword-mapping': 'Ánh xạ từ khóa',
      'content-studio': 'Xưởng nội dung',
      'technical-audit': 'Kiểm tra Technical SEO',
      'onpage-checker': 'Kiểm tra On-page SEO',
      'competitor-analysis': 'Phân tích đối thủ',
      'seo-performance': 'Hiệu suất SEO',
      'seo-planner': 'Kế hoạch SEO',
      settings: 'Cài đặt',
    },
    collapseSidebar: 'Thu gọn thanh bên',
    expandSidebar: 'Mở rộng thanh bên',
  },
  pageMeta: {
    dashboard: {
      title: 'Bảng điều khiển',
      description: 'Tổng quan hiệu suất tự nhiên, xu hướng từ khóa và danh sách việc cần làm',
    },
    projects: {
      title: 'Dự án',
      description: 'Quản lý tài sản SEO, tên miền, cấu hình thu thập dữ liệu và đối thủ',
    },
    'keyword-research': {
      title: 'Nghiên cứu từ khóa',
      description: 'Ý định tìm kiếm, lượng tìm kiếm, độ khó, nhóm từ khóa và mức độ ưu tiên',
    },
    'keyword-mapping': {
      title: 'Ánh xạ từ khóa',
      description: 'Gán URL đích cho từ khóa chính và phụ để tránh ăn thịt từ khóa',
    },
    'content-studio': {
      title: 'Xưởng nội dung',
      description: 'Lập kế hoạch xuất bản, soạn brief SEO và xây dựng dàn ý H1/H2/H3',
    },
    'technical-audit': {
      title: 'Kiểm tra Technical SEO',
      description: 'Lỗi thu thập dữ liệu, khả năng lập chỉ mục, chuyển hướng, siêu dữ liệu và điểm sức khỏe',
    },
    'onpage-checker': {
      title: 'Kiểm tra On-page SEO',
      description: 'Đánh giá thẻ meta, tiêu đề, độ dài nội dung và bản xem trước SERP Google',
    },
    'competitor-analysis': {
      title: 'Phân tích đối thủ',
      description: 'So sánh mức độ hiển thị tên miền và tìm cơ hội khoảng trống từ khóa',
    },
    'seo-performance': {
      title: 'Hiệu suất SEO',
      description: 'Mô phỏng lượt nhấp, lượt hiển thị, CTR và vị trí trung bình từ Google Search Console',
    },
    'seo-planner': {
      title: 'Kế hoạch SEO',
      description: 'Không gian thực thi Kanban, Danh sách và Lịch cho tác vụ kỹ thuật và nội dung',
    },
    settings: {
      title: 'Cài đặt',
      description: 'Thông tin chung, giao diện, mặc định dự án và quản lý dữ liệu không gian làm việc',
    },
  },
  topbar: {
    switchProject: 'Chọn dự án hiện tại',
    activeProject: 'Dự án đang chọn',
    manageAllProjects: 'Quản lý tất cả dự án',
    searchPlaceholder: 'Tìm dự án, từ khóa, nội dung, công việc...',
    searchAria: 'Tìm kiếm toàn bộ không gian làm việc',
    clearSearchAria: 'Xóa tìm kiếm toàn cục',
    noSearchMatches: 'Không tìm thấy dự án, từ khóa, nội dung, công việc hoặc lỗi kỹ thuật nào khớp.',
    resultsCount: '{{count}} kết quả trong SEO Workspace',
    searchGroups: {
      projects: 'Dự án',
      keywords: 'Từ khóa',
      content: 'Nội dung',
      tasks: 'Công việc SEO',
      issues: 'Lỗi Technical SEO',
    },
    searchMeta: {
      intentOnly: '{{intent}}',
      intentVolume: '{{intent}} · {{volume}} lượt tìm',
      priorityMeta: '{{status}} · Ưu tiên {{priority}}',
    },
    toggleTheme: 'Chuyển giao diện sáng/tối',
    switchToLight: 'Chuyển sang giao diện sáng',
    switchToDark: 'Chuyển sang giao diện tối',
    languageLabel: 'Ngôn ngữ giao diện',
    switchLanguage: 'Chuyển ngôn ngữ giao diện',
    notifications: 'Thông báo',
    openNotifications: 'Mở thông báo',
    markAllRead: 'Đánh dấu đã đọc tất cả',
    noNotifications: 'Chưa có thông báo nào.',
  },
};
