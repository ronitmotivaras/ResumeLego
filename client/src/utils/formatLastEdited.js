function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatFullDateTime(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';

  const day = pad2(d.getDate());
  const month = pad2(d.getMonth() + 1);
  const year = d.getFullYear();

  let hours = d.getHours();
  const minutes = pad2(d.getMinutes());
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;

  return `${day}-${month}-${year}, ${pad2(hours)}:${minutes} ${ampm}`;
}

export function formatLastEdited(dateInput, prefix = 'Edited') {
  if (!dateInput) return `${prefix} -`;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return `${prefix} -`;

  const now = new Date();
  const diffMs = now.getTime() - d.getTime();

  // Slightly in the future (clock skew) or < 1 minute
  if (diffMs < 60 * 1000) {
    return `${prefix} just now`;
  }

  const diffMins = Math.floor(diffMs / (60 * 1000));
  if (diffMins < 60) {
    return `${prefix} ${diffMins} min ago`;
  }

  const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
  if (diffHours < 24) {
    return `${prefix} ${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
  }

  // Check if yesterday (previous calendar day and >= 24h ago)
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();

  if (isYesterday) {
    return `${prefix} yesterday`;
  }

  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (diffDays <= 30) {
    return `${prefix} ${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
  }

  const day = pad2(d.getDate());
  const month = pad2(d.getMonth() + 1);
  const year = d.getFullYear();
  return `${prefix} ${day}-${month}-${year}`;
}
