export type RepositoryErrorCode = 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION_ERROR';

/**
 * Base error class for all repository-layer failures.
 */
export class RepositoryError extends Error {
  readonly code: RepositoryErrorCode;

  constructor(code: RepositoryErrorCode, message: string) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

export interface ForbiddenErrorDetails {
  principalId?: string;
  requiredPermission?: string;
  projectId?: string;
}

/**
 * Thrown when a principal lacks permission to perform an operation.
 */
export class ForbiddenError extends RepositoryError {
  readonly principalId?: string;
  readonly requiredPermission?: string;
  readonly projectId?: string;

  constructor(message: string, details: ForbiddenErrorDetails = {}) {
    super('FORBIDDEN', message);
    this.principalId = details.principalId;
    this.requiredPermission = details.requiredPermission;
    this.projectId = details.projectId;
  }
}

/**
 * Thrown when a requested entity does not exist or does not belong to the specified scope.
 */
export class NotFoundError extends RepositoryError {
  readonly entity: string;
  readonly entityId: string;

  constructor(entity: string, entityId: string, message?: string) {
    super('NOT_FOUND', message ?? `${entity} '${entityId}' was not found.`);
    this.entity = entity;
    this.entityId = entityId;
  }
}

/**
 * Thrown when input data fails domain or repository validation.
 */
export class ValidationError extends RepositoryError {
  constructor(message: string) {
    super('VALIDATION_ERROR', message);
  }
}
