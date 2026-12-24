import { z } from 'zod/v3';
import { z as z4 } from 'zod';

// shared email field schema (zod v4)
// NOTE: v4 schema - can only be embedded in schemas already migrated to zod 4
export const emailSchema = z4.email({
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
    required_error: 'Start year is required.'
  })
  .refine((startYear) => {
    const num = Number(startYear);
    return !isNaN(num) && startYear.length === 4 && num >= 2000;
  }, 'Invalid start year format.');

export const catalogSchema = z
  .string({
    required_error: 'Catalog is required.'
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
