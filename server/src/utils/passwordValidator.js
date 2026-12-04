import { z } from 'zod';

export const passwordSchema = z
  .string()
  .refine((val) => !/\s/.test(val), 'Spaces are not allowed')
  .refine(
    (val) => /^[A-Za-z0-9@]+$/.test(val),
    'Password can only contain letters, numbers and @'
  )
  .refine((val) => val.length >= 6, 'Password must be at least 6 characters')
  .refine((val) => val.length <= 14, 'Password must be at most 14 characters');
