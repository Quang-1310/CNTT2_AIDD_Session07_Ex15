const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

export function formatDate(isoDate, includeYear = false) {
  const [year, month, day] = isoDate.split('-');
  const weekday = WEEKDAYS[new Date(`${isoDate}T00:00:00Z`).getUTCDay()];
  return `${weekday}, ${day}/${month}${includeYear ? `/${year}` : ''}`;
}
