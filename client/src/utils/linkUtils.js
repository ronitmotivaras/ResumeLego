export function normalizeLink(type, raw) {
  if (!raw || typeof raw !== 'string') {
    return { valid: false, href: '', display: '', error: '' };
  }
  let cleaned = raw.trim().replace(/^@+/, '').replace(/\/+$/, '');
  if (!cleaned) {
    return { valid: false, href: '', display: '', error: '' };
  }

  if (/\s/.test(cleaned)) {
    return {
      valid: false,
      href: '',
      display: cleaned,
      error: 'Link cannot contain spaces',
    };
  }

  if (type === 'linkedin') {
    if (!cleaned.includes('.') && !cleaned.includes('/')) {
      const display = `linkedin.com/in/${cleaned}`;
      return { valid: true, href: `https://${display}`, display, error: '' };
    }
    const href = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
    const display = href.replace(/^https?:\/\//i, '');
    return { valid: true, href, display, error: '' };
  }

  if (type === 'github') {
    if (!cleaned.includes('.') && !cleaned.includes('/')) {
      const display = `github.com/${cleaned}`;
      return { valid: true, href: `https://${display}`, display, error: '' };
    }
    const href = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
    const display = href.replace(/^https?:\/\//i, '');
    return { valid: true, href, display, error: '' };
  }

  // Portfolio or custom link: must look like a domain/URL
  const withoutProto = cleaned.replace(/^https?:\/\//i, '');
  if (!withoutProto.includes('.') || withoutProto.startsWith('.') || withoutProto.endsWith('.')) {
    return {
      valid: false,
      href: '',
      display: cleaned,
      error: 'Enter a valid web address (e.g. example.com)',
    };
  }
  const href = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  const display = href.replace(/^https?:\/\//i, '');
  return { valid: true, href, display, error: '' };
}
