/**
 * Common type definitions for error handling and utilities
 */

/**
 * Generic Result type for error handling
 */
export type Result<T, E = Error> =
  | { success: true; data: T }
  | { success: false; error: E };

/**
 * Validation result with detailed error information
 */
export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings?: ValidationWarning[];
}

/**
 * Validation error details
 */
export interface ValidationError {
  field: string;
  message: string;
  code: string;
  value?: unknown;
}

/**
 * Validation warning details
 */
export interface ValidationWarning {
  field: string;
  message: string;
  code: string;
  value?: unknown;
}

/**
 * Application error types
 */
export type ErrorType =
  | 'validation'
  | 'physics_engine'
  | 'canvas_rendering'
  | 'canvas_resize'
  | 'network'
  | 'storage'
  | 'unknown';

/**
 * Application error interface
 */
export interface AppError extends Error {
  type: ErrorType;
  code: string;
  details?: Record<string, unknown>;
  timestamp: number;
}

/**
 * Loading state
 */
export type LoadingState = 'idle' | 'loading' | 'success' | 'error';
