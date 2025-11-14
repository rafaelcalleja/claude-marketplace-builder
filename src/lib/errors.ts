/**
 * Base error class for all Curator errors
 * Provides type safety and error categorization
 */
export class CuratorError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
    this.name = 'CuratorError';
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Registry-related errors (loading, saving, validation)
 */
export class RegistryError extends CuratorError {
  constructor(message: string, code?: string) {
    super(message, code);
    this.name = 'RegistryError';
  }
}

/**
 * Git operation errors (clone, pull, validation)
 */
export class GitError extends CuratorError {
  constructor(message: string, code?: string) {
    super(message, code);
    this.name = 'GitError';
  }
}

/**
 * Filesystem operation errors (read, write, permissions)
 */
export class FilesystemError extends CuratorError {
  constructor(message: string, code?: string) {
    super(message, code);
    this.name = 'FilesystemError';
  }
}

/**
 * Plugin discovery errors (parsing, validation)
 */
export class DiscoveryError extends CuratorError {
  constructor(message: string, code?: string) {
    super(message, code);
    this.name = 'DiscoveryError';
  }
}
