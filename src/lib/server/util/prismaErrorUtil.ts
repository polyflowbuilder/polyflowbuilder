// Prisma 7 runs queries through a driver adapter, so database-native error details
// are no longer flattened onto `meta` like they were with the legacy query engine
// (v5 put the MySQL error code in `meta.code` and foreign-key constraint field
// names in `meta.field_name`). Instead they hang off `meta.driverAdapterError.cause`,
// a discriminated union keyed by `kind`, e.g.:
//   - unmapped MySQL errors:         { kind: 'mysql', code, message, state, ... }
//   - foreign key violations:        { kind: 'ForeignKeyConstraintViolation', constraint?: { fields, ... } }
// The predicates below encapsulate that unwrapping so callers can detect specific
// database errors by intent instead of matching error codes and shapes inline.

import type { Prisma } from '#prisma-generated';

interface DriverErrorCause {
  kind: string;
  [key: string]: unknown;
}

// MySQL server error code for syntax errors, which MySQL throws for invalid
// fulltext boolean-mode search queries (e.g. '++data').
// see https://dev.mysql.com/doc/mysql-errors/8.0/en/server-error-reference.html
const MYSQL_ER_SYNTAX_ERROR = 1064;

// Prisma error code for foreign key constraint violations.
// see https://www.prisma.io/docs/orm/reference/error-reference
const PRISMA_FOREIGN_KEY_CONSTRAINT_VIOLATION = 'P2003';

function getDriverErrorCause(
  error: Prisma.PrismaClientKnownRequestError
): DriverErrorCause | undefined {
  const adapterError: unknown = error.meta?.driverAdapterError;
  if (typeof adapterError !== 'object' || adapterError === null || !('cause' in adapterError)) {
    return undefined;
  }

  const cause: unknown = adapterError.cause;
  if (typeof cause !== 'object' || cause === null || !('kind' in cause)) {
    return undefined;
  }

  return cause as DriverErrorCause;
}

// true if the error wraps a MySQL syntax error (code 1064), which MySQL throws
// for invalid fulltext boolean-mode search queries
export function isMySqlSyntaxError(error: Prisma.PrismaClientKnownRequestError): boolean {
  const cause = getDriverErrorCause(error);
  return cause?.kind === 'mysql' && cause.code === MYSQL_ER_SYNTAX_ERROR;
}

// true if the error is a Prisma foreign key constraint violation (P2003) on the
// given field, e.g. inserting a row that references a nonexistent parent record
export function isForeignKeyViolationOnField(
  error: Prisma.PrismaClientKnownRequestError,
  field: string
): boolean {
  if (error.code !== PRISMA_FOREIGN_KEY_CONSTRAINT_VIOLATION) {
    return false;
  }

  const cause = getDriverErrorCause(error);
  if (cause?.kind !== 'ForeignKeyConstraintViolation') {
    return false;
  }

  const constraint: unknown = cause.constraint;
  if (typeof constraint !== 'object' || constraint === null || !('fields' in constraint)) {
    return false;
  }

  const fields = constraint.fields;
  return Array.isArray(fields) && fields.includes(field);
}
