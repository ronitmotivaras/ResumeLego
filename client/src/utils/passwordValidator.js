export function sanitizePasswordInput(value) {
  return value.replace(/[^A-Za-z0-9@]/g, '');
}

export function getPasswordRules(password) {
  return [
    {
      label: 'At least 6 characters (maximum 14)',
      met: password.length >= 6 && password.length <= 14,
    },
    {
      label: 'Only letters (A-Z, a-z), numbers (0-9) and @',
      met: password.length > 0 && /^[A-Za-z0-9@]+$/.test(password),
    },
    {
      label: 'No spaces',
      met: password.length > 0 && !/\s/.test(password),
    },
  ];
}

export function validatePassword(password) {
  if (!password) return 'Password is required';
  if (/\s/.test(password)) return 'Spaces are not allowed';
  if (!/^[A-Za-z0-9@]+$/.test(password)) {
    return 'Password can only contain letters, numbers and @';
  }
  if (password.length < 6) return 'Password must be at least 6 characters';
  if (password.length > 14) return 'Password must be at most 14 characters';
  return '';
}
