import { z } from 'zod';

// shared email field schema
export const emailSchema = z.email({
  error: (iss) => {
    if (iss.input === undefined) {
      return 'Email address is required.';
    }
    if (iss.code === 'invalid_format') {
      return 'Email address must be valid.';
    }
    // defer to Zod's default message (e.g. for non-string inputs)
    return undefined;
  }
});

export const startYearSchema = z
  .string({
    error: (iss) => (iss.input === undefined ? 'Start year is required.' : undefined)
  })
  .refine((startYear) => {
    const num = Number(startYear);
    return !isNaN(num) && startYear.length === 4 && num >= 2000;
  }, 'Invalid start year format.');

export const catalogSchema = z
  .string({
    error: (iss) => (iss.input === undefined ? 'Catalog is required.' : undefined)
  })
  .refine((catalog) => {
    const parts = catalog.split('-').map((part) => Number(part));
    return (
      catalog.length === 9 &&
      !isNaN(parts[0]) &&
      !isNaN(parts[1]) &&
      parts[0] >= 2000 &&
      parts[1] >= 2000 &&
      parts[1] > parts[0]
    );
  }, 'Invalid catalog format.');
