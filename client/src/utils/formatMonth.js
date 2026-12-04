const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatMonth(value) {
  if (!value) return '';
  const match = String(value).match(/^(\d{4})-(\d{2})(?:-\d{2})?$/);
  if (match) {
    const monthIndex = Number(match[2]) - 1;
    const monthName = MONTHS[monthIndex];
    if (monthName) return `${monthName} ${match[1]}`;
  }
  return value;
}
