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

export function validateOptionalWebLink(raw) {
  if (!raw || typeof raw !== 'string') return { valid: true, value: '', error: '' };
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, value: '', error: '' };
  if (trimmed.length > 300) {
    return { valid: false, value: trimmed, error: 'Enter a valid link' };
  }
  if (/\s/.test(trimmed)) {
    return { valid: false, value: trimmed, error: 'Enter a valid link' };
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return { valid: false, value: trimmed, error: 'Enter a valid link' };
  }
  const norm = normalizeLink('custom', trimmed);
  if (!norm.valid) {
    return { valid: false, value: trimmed, error: 'Enter a valid link' };
  }
  return { valid: true, value: norm.href, error: '' };
}

export function resolveProjectLinks(project) {
  if (!project) return { githubLink: '', liveLink: '' };
  const githubLink = (project.githubLink || '').trim();
  const liveLink = (project.liveLink || '').trim();
  if (githubLink || liveLink) {
    return { githubLink, liveLink };
  }
  const legacy = (project.link || '').trim();
  if (!legacy) return { githubLink: '', liveLink: '' };
  if (legacy.toLowerCase().includes('github.com')) {
    return { githubLink: legacy, liveLink: '' };
  }
  return { githubLink: '', liveLink: legacy };
}
