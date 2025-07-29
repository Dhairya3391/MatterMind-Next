/**
 * Error Handling Utilities Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  errorLogger,
  ErrorLevel,
  ErrorCategory,
  logPhysicsError,
  logCanvasError,
  logValidationError,
  createSuccessResult,
  createErrorResult,
  withErrorHandling,
  measurePerformance,
  retryWithBackoff,
} from '../error-handling';

// Mock console methods
const mockConsole = {
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  log: vi.fn(),
};

vi.stubGlobal('console', mockConsole);

describe('Error Handling Utilities', () => {
  beforeEach(() => {
    // Clear all mocks
    vi.clearAllMocks();
    // Clear error logger
    errorLogger.clearErrors();
  });

  describe('ErrorLogger', () => {
    it('should log errors with proper context', () => {
      // Mock development environment
      const originalEnv = process.env.NODE_ENV;
      (process.env as Record<string, string>).NODE_ENV = 'development';

      const testError = new Error('Test error');
      const errorId = errorLogger.logError(testError, {
        category: ErrorCategory.PHYSICS,
        level: ErrorLevel.ERROR,
      });

      expect(errorId).toMatch(/^error-\d+-[a-z0-9]+$/);
      expect(mockConsole.error).toHaveBeenCalled();

      // Restore environment
      (process.env as Record<string, string>).NODE_ENV = originalEnv;
    });

    it('should track error statistics', () => {
      const error1 = new Error('Physics error');
      const error2 = new Error('Canvas error');

      errorLogger.logError(error1, { category: ErrorCategory.PHYSICS });
      errorLogger.logError(error2, { category: ErrorCategory.CANVAS });

      const stats = errorLogger.getErrorStats();
      expect(stats.total).toBe(2);
      expect(stats.byCategory[ErrorCategory.PHYSICS]).toBe(1);
      expect(stats.byCategory[ErrorCategory.CANVAS]).toBe(1);
    });

    it('should mark errors as resolved', () => {
      const testError = new Error('Test error');
      const errorId = errorLogger.logError(testError);

      const resolved = errorLogger.markErrorAsResolved(errorId);
      expect(resolved).toBe(true);

      const error = errorLogger.getErrorById(errorId);
      expect(error?.resolved).toBe(true);
    });

    it('should increment retry count', () => {
      const testError = new Error('Test error');
      const errorId = errorLogger.logError(testError);

      errorLogger.incrementRetryCount(errorId);
      const error = errorLogger.getErrorById(errorId);
      expect(error?.retryCount).toBe(1);
    });
  });

  describe('Specialized Error Loggers', () => {
    it('should log physics errors with correct category', () => {
      const testError = new Error('Physics simulation failed');
      const errorId = logPhysicsError(testError, { objectCount: 50 });

      const error = errorLogger.getErrorById(errorId);
      expect(error?.context.category).toBe(ErrorCategory.PHYSICS);
      expect(error?.context.additionalData?.objectCount).toBe(50);
    });

    it('should log canvas errors with correct category', () => {
      const testError = new Error('Canvas rendering failed');
      const errorId = logCanvasError(testError, { canvasSize: '800x600' });

      const error = errorLogger.getErrorById(errorId);
      expect(error?.context.category).toBe(ErrorCategory.CANVAS);
      expect(error?.context.additionalData?.canvasSize).toBe('800x600');
    });

    it('should log validation errors with warning level', () => {
      const testError = new Error('Invalid input');
      const errorId = logValidationError(testError);

      const error = errorLogger.getErrorById(errorId);
      expect(error?.context.category).toBe(ErrorCategory.VALIDATION);
      expect(error?.context.level).toBe(ErrorLevel.WARN);
    });
  });

  describe('Result Type', () => {
    it('should create success results', () => {
      const result = createSuccessResult({ value: 42 });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.value).toBe(42);
      }
    });

    it('should create error results', () => {
      const testError = new Error('Test error');
      const result = createErrorResult(testError, ErrorCategory.PHYSICS);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBe(testError);
        expect(result.errorId).toMatch(/^error-\d+-[a-z0-9]+$/);
      }
    });
  });

  describe('withErrorHandling', () => {
    it('should handle successful async operations', async () => {
      const asyncFn = async () => 'success';
      const result = await withErrorHandling(asyncFn, ErrorCategory.PHYSICS);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('success');
      }
    });

    it('should handle failed async operations', async () => {
      const asyncFn = async () => {
        throw new Error('Async error');
      };
      const result = await withErrorHandling(asyncFn, ErrorCategory.PHYSICS);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Async error');
        expect(result.errorId).toBeDefined();
      }
    });
  });

  describe('Performance Monitoring', () => {
    it('should measure performance and warn on slow operations', () => {
      // Mock development environment
      const originalEnv = process.env.NODE_ENV;
      (process.env as Record<string, string>).NODE_ENV = 'development';

      const slowFn = () => {
        // Simulate slow operation
        const start = Date.now();
        while (Date.now() - start < 150) {
          // Busy wait
        }
        return 'result';
      };

      const result = measurePerformance(slowFn, 'test-operation', 100);
      expect(result).toBe('result');
      expect(mockConsole.warn).toHaveBeenCalled();

      // Restore environment
      (process.env as Record<string, string>).NODE_ENV = originalEnv;
    });

    it('should not warn on fast operations', () => {
      const fastFn = () => 'result';
      const result = measurePerformance(fastFn, 'test-operation', 100);

      expect(result).toBe('result');
      expect(mockConsole.warn).not.toHaveBeenCalled();
    });
  });

  describe('Retry with Backoff', () => {
    it('should succeed on first try', async () => {
      const successFn = async () => 'success';
      const result = await retryWithBackoff(successFn, 3, 100);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('success');
      }
    });

    it('should retry on failure and eventually succeed', async () => {
      let attempts = 0;
      const eventualSuccessFn = async () => {
        attempts++;
        if (attempts < 3) {
          throw new Error('Temporary failure');
        }
        return 'success';
      };

      const result = await retryWithBackoff(eventualSuccessFn, 3, 10);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('success');
      }
      expect(attempts).toBe(3);
    });

    it('should fail after max retries', async () => {
      const alwaysFailFn = async () => {
        throw new Error('Persistent failure');
      };

      const result = await retryWithBackoff(alwaysFailFn, 2, 10);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Persistent failure');
        expect(result.error).toBeDefined();
      }
    });
  });

  describe('Error Filtering and Clearing', () => {
    it('should filter errors by category', () => {
      logPhysicsError(new Error('Physics error 1'));
      logPhysicsError(new Error('Physics error 2'));
      logCanvasError(new Error('Canvas error'));

      const physicsErrors = errorLogger.getErrors(ErrorCategory.PHYSICS);
      expect(physicsErrors).toHaveLength(2);

      const canvasErrors = errorLogger.getErrors(ErrorCategory.CANVAS);
      expect(canvasErrors).toHaveLength(1);
    });

    it('should clear errors by category', () => {
      logPhysicsError(new Error('Physics error'));
      logCanvasError(new Error('Canvas error'));

      errorLogger.clearErrors(ErrorCategory.PHYSICS);

      const physicsErrors = errorLogger.getErrors(ErrorCategory.PHYSICS);
      expect(physicsErrors).toHaveLength(0);

      const canvasErrors = errorLogger.getErrors(ErrorCategory.CANVAS);
      expect(canvasErrors).toHaveLength(1);
    });

    it('should clear all errors', () => {
      logPhysicsError(new Error('Physics error'));
      logCanvasError(new Error('Canvas error'));

      errorLogger.clearErrors();

      const allErrors = errorLogger.getErrors();
      expect(allErrors).toHaveLength(0);
    });
  });
});
