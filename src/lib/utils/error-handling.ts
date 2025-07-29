/**
 * Error Handling Utilities - Comprehensive error logging and debugging
 */

export enum ErrorLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
  FATAL = 'fatal',
}

export enum ErrorCategory {
  PHYSICS = 'physics',
  CANVAS = 'canvas',
  VALIDATION = 'validation',
  NETWORK = 'network',
  USER_INPUT = 'user_input',
  PERFORMANCE = 'performance',
  ACCESSIBILITY = 'accessibility',
  UNKNOWN = 'unknown',
}

export interface ErrorContext {
  category: ErrorCategory;
  level: ErrorLevel;
  timestamp: number;
  userAgent?: string;
  url?: string;
  userId?: string;
  sessionId?: string;
  additionalData?: Record<string, unknown>;
}

export interface ErrorReport {
  id: string;
  message: string;
  stack?: string;
  context: ErrorContext;
  resolved: boolean;
  retryCount: number;
}

class ErrorLogger {
  private errors: ErrorReport[] = [];
  private maxErrors = 100;
  private sessionId: string;

  constructor() {
    this.sessionId = this.generateSessionId();
    this.setupGlobalErrorHandlers();
  }

  private generateSessionId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }

  private setupGlobalErrorHandlers(): void {
    // Only set up global error handlers on the client side
    if (typeof window === 'undefined') return;

    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.logError(new Error(`Unhandled Promise Rejection: ${event.reason}`), {
        category: ErrorCategory.UNKNOWN,
        level: ErrorLevel.ERROR,
        additionalData: {
          reason: event.reason,
          promise: event.promise,
        },
      });
    });

    // Handle global JavaScript errors
    window.addEventListener('error', (event) => {
      this.logError(new Error(event.message), {
        category: ErrorCategory.UNKNOWN,
        level: ErrorLevel.ERROR,
        additionalData: {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
        },
      });
    });
  }

  public logError(
    error: Error,
    contextOverrides: Partial<ErrorContext> = {}
  ): string {
    const errorId = `error-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;

    const context: ErrorContext = {
      category: ErrorCategory.UNKNOWN,
      level: ErrorLevel.ERROR,
      timestamp: Date.now(),
      userAgent: navigator.userAgent,
      url: window.location.href,
      sessionId: this.sessionId,
      ...contextOverrides,
    };

    const errorReport: ErrorReport = {
      id: errorId,
      message: error.message,
      context,
      resolved: false,
      retryCount: 0,
    };

    if (error.stack) {
      errorReport.stack = error.stack;
    }

    this.errors.push(errorReport);

    // Keep only the most recent errors
    if (this.errors.length > this.maxErrors) {
      this.errors = this.errors.slice(-this.maxErrors);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      this.logToConsole(errorReport);
    }

    // Send to external service in production
    if (process.env.NODE_ENV === 'production') {
      this.sendToExternalService(errorReport);
    }

    return errorId;
  }

  private logToConsole(errorReport: ErrorReport): void {
    const { context, message, stack } = errorReport;
    const logMethod = this.getConsoleMethod(context.level);

    logMethod(`[${context.category.toUpperCase()}] ${message}`, {
      errorId: errorReport.id,
      timestamp: new Date(context.timestamp).toISOString(),
      stack,
      context: context.additionalData,
    });
  }

  private getConsoleMethod(level: ErrorLevel): (...args: unknown[]) => void {
    switch (level) {
      case ErrorLevel.DEBUG:
        return console.debug;
      case ErrorLevel.INFO:
        return console.info;
      case ErrorLevel.WARN:
        return console.warn;
      case ErrorLevel.ERROR:
      case ErrorLevel.FATAL:
        return console.error;
      default:
        return console.log;
    }
  }

  private async sendToExternalService(errorReport: ErrorReport): Promise<void> {
    try {
      // In a real application, you would send this to your error tracking service
      // Example: Sentry, LogRocket, Bugsnag, etc.

      const payload = {
        ...errorReport,
        environment: process.env.NODE_ENV,
        version: process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0',
      };

      // Example API call (replace with your actual service)
      // await fetch('/api/errors', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(payload),
      // });

      console.log('Error would be sent to external service:', payload);
    } catch (sendError) {
      console.error('Failed to send error to external service:', sendError);
    }
  }

  public getErrors(category?: ErrorCategory): ErrorReport[] {
    if (category) {
      return this.errors.filter((error) => error.context.category === category);
    }
    return [...this.errors];
  }

  public getErrorById(id: string): ErrorReport | undefined {
    return this.errors.find((error) => error.id === id);
  }

  public markErrorAsResolved(id: string): boolean {
    const error = this.getErrorById(id);
    if (error) {
      error.resolved = true;
      return true;
    }
    return false;
  }

  public incrementRetryCount(id: string): boolean {
    const error = this.getErrorById(id);
    if (error) {
      error.retryCount++;
      return true;
    }
    return false;
  }

  public clearErrors(category?: ErrorCategory): void {
    if (category) {
      this.errors = this.errors.filter(
        (error) => error.context.category !== category
      );
    } else {
      this.errors = [];
    }
  }

  public getErrorStats(): {
    total: number;
    byCategory: Record<ErrorCategory, number>;
    byLevel: Record<ErrorLevel, number>;
    resolved: number;
    unresolved: number;
  } {
    const stats = {
      total: this.errors.length,
      byCategory: {} as Record<ErrorCategory, number>,
      byLevel: {} as Record<ErrorLevel, number>,
      resolved: 0,
      unresolved: 0,
    };

    // Initialize counters
    Object.values(ErrorCategory).forEach((category) => {
      stats.byCategory[category] = 0;
    });
    Object.values(ErrorLevel).forEach((level) => {
      stats.byLevel[level] = 0;
    });

    // Count errors
    this.errors.forEach((error) => {
      stats.byCategory[error.context.category]++;
      stats.byLevel[error.context.level]++;
      if (error.resolved) {
        stats.resolved++;
      } else {
        stats.unresolved++;
      }
    });

    return stats;
  }
}

// Singleton instance
export const errorLogger = new ErrorLogger();

// Utility functions for common error scenarios
export const logPhysicsError = (
  error: Error,
  additionalData?: Record<string, unknown>
) => {
  return errorLogger.logError(error, {
    category: ErrorCategory.PHYSICS,
    level: ErrorLevel.ERROR,
    ...(additionalData && { additionalData }),
  });
};

export const logCanvasError = (
  error: Error,
  additionalData?: Record<string, unknown>
) => {
  return errorLogger.logError(error, {
    category: ErrorCategory.CANVAS,
    level: ErrorLevel.ERROR,
    ...(additionalData && { additionalData }),
  });
};

export const logValidationError = (
  error: Error,
  additionalData?: Record<string, unknown>
) => {
  return errorLogger.logError(error, {
    category: ErrorCategory.VALIDATION,
    level: ErrorLevel.WARN,
    ...(additionalData && { additionalData }),
  });
};

export const logNetworkError = (
  error: Error,
  additionalData?: Record<string, unknown>
) => {
  return errorLogger.logError(error, {
    category: ErrorCategory.NETWORK,
    level: ErrorLevel.ERROR,
    ...(additionalData && { additionalData }),
  });
};

export const logUserInputError = (
  error: Error,
  additionalData?: Record<string, unknown>
) => {
  return errorLogger.logError(error, {
    category: ErrorCategory.USER_INPUT,
    level: ErrorLevel.WARN,
    ...(additionalData && { additionalData }),
  });
};

export const logPerformanceWarning = (
  message: string,
  additionalData?: Record<string, unknown>
) => {
  return errorLogger.logError(new Error(message), {
    category: ErrorCategory.PERFORMANCE,
    level: ErrorLevel.WARN,
    ...(additionalData && { additionalData }),
  });
};

export const logAccessibilityWarning = (
  message: string,
  additionalData?: Record<string, unknown>
) => {
  return errorLogger.logError(new Error(message), {
    category: ErrorCategory.ACCESSIBILITY,
    level: ErrorLevel.WARN,
    ...(additionalData && { additionalData }),
  });
};

// Result type for better error handling
export type Result<T, E = Error> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      error: E;
      errorId?: string;
    };

export const createSuccessResult = <T>(data: T): Result<T> => ({
  success: true,
  data,
});

export const createErrorResult = <E = Error>(
  error: E,
  category?: ErrorCategory,
  additionalData?: Record<string, unknown>
): Result<never, E> => {
  let errorId: string | undefined;

  if (error instanceof Error) {
    errorId = errorLogger.logError(error, {
      category: category || ErrorCategory.UNKNOWN,
      ...(additionalData && { additionalData }),
    });
  }

  const result: Result<never, E> = {
    success: false,
    error,
  };

  if (errorId) {
    result.errorId = errorId;
  }

  return result;
};

// Async wrapper with error handling
export const withErrorHandling = async <T>(
  asyncFn: () => Promise<T>,
  category: ErrorCategory = ErrorCategory.UNKNOWN,
  additionalData?: Record<string, unknown>
): Promise<Result<T>> => {
  try {
    const data = await asyncFn();
    return createSuccessResult(data);
  } catch (error) {
    return createErrorResult(
      error instanceof Error ? error : new Error(String(error)),
      category,
      additionalData
    );
  }
};

// Performance monitoring utilities
export const measurePerformance = <T>(
  fn: () => T,
  operationName: string,
  warningThreshold: number = 100
): T => {
  const startTime = performance.now();
  const result = fn();
  const endTime = performance.now();
  const duration = endTime - startTime;

  if (duration > warningThreshold) {
    logPerformanceWarning(`Slow operation detected: ${operationName}`, {
      duration,
      threshold: warningThreshold,
      operationName,
    });
  }

  return result;
};

export const measureAsyncPerformance = async <T>(
  asyncFn: () => Promise<T>,
  operationName: string,
  warningThreshold: number = 100
): Promise<T> => {
  const startTime = performance.now();
  const result = await asyncFn();
  const endTime = performance.now();
  const duration = endTime - startTime;

  if (duration > warningThreshold) {
    logPerformanceWarning(`Slow async operation detected: ${operationName}`, {
      duration,
      threshold: warningThreshold,
      operationName,
    });
  }

  return result;
};

// Debug utilities
export const debugLog = (message: string, data?: unknown) => {
  if (process.env.NODE_ENV === 'development') {
    console.debug(`[DEBUG] ${message}`, data);
  }
};

export const debugTime = (label: string) => {
  if (process.env.NODE_ENV === 'development') {
    console.time(label);
  }
};

export const debugTimeEnd = (label: string) => {
  if (process.env.NODE_ENV === 'development') {
    console.timeEnd(label);
  }
};

// Error recovery utilities
export const retryWithBackoff = async <T>(
  asyncFn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000,
  category: ErrorCategory = ErrorCategory.UNKNOWN
): Promise<Result<T>> => {
  let lastError: Error;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await asyncFn();
      return createSuccessResult(result);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt === maxRetries) {
        break;
      }

      // Exponential backoff
      const delay = baseDelay * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  return createErrorResult(lastError!, category, {
    maxRetries,
    finalAttempt: true,
  });
};
