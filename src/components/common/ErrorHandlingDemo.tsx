/**
 * Error Handling Demo - Example component demonstrating error handling features
 * This component is for demonstration purposes and can be removed in production
 */

'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Bug, Zap, TestTube } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorBoundary, PhysicsErrorBoundary } from './ErrorBoundary';
import { FeedbackWidget, ErrorFeedback } from './UserFeedback';
import { useNotifications } from './NotificationSystem';
import {
  logPhysicsError,
  logCanvasError,
  logValidationError,
  withErrorHandling,
  ErrorCategory,
} from '@/lib/utils/error-handling';
import { fadeVariants } from '@/lib/utils/animations';

// Component that throws an error for testing
function ErrorThrowingComponent({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('This is a test error from ErrorThrowingComponent');
  }

  return (
    <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
      <p className="text-green-800 dark:text-green-200">
        ✅ Component rendered successfully!
      </p>
    </div>
  );
}

// Physics simulation mock component
function PhysicsSimulationMock({ shouldFail }: { shouldFail: boolean }) {
  if (shouldFail) {
    throw new Error('Physics engine initialization failed');
  }

  return (
    <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
      <p className="text-blue-800 dark:text-blue-200">
        🎯 Physics simulation running smoothly
      </p>
    </div>
  );
}

export function ErrorHandlingDemo() {
  const [shouldThrowError, setShouldThrowError] = useState(false);
  const [shouldFailPhysics, setShouldFailPhysics] = useState(false);
  const [errorId, setErrorId] = useState<string | null>(null);

  const {
    showSuccess,
    showError,
    showWarning,
    showInfo,
    showErrorWithId,
    showPhysicsError,
    showCanvasError,
    showValidationError,
  } = useNotifications();

  const handleAsyncError = async () => {
    const result = await withErrorHandling(
      async () => {
        // Simulate async operation that fails
        await new Promise((resolve) => setTimeout(resolve, 500));
        throw new Error('Async operation failed');
      },
      ErrorCategory.NETWORK,
      { operation: 'demo-async-call' }
    );

    if (!result.success) {
      showErrorWithId(result.error, result.errorId, 'Async Operation Failed', {
        actions: [
          {
            label: 'Retry',
            action: () =>
              showInfo('Retry functionality would be implemented here'),
            variant: 'primary',
          },
        ],
      });
    }
  };

  const handlePhysicsError = () => {
    const error = new Error('Physics engine crashed during object creation');
    const errorId = logPhysicsError(error, {
      objectCount: 25,
      memoryUsage: '45MB',
      lastOperation: 'createRectangle',
    });

    setErrorId(errorId);
    showPhysicsError(
      'Failed to create physics object. The engine may be overloaded.',
      () => showInfo('Physics engine restart would be implemented here')
    );
  };

  const handleCanvasError = () => {
    const error = new Error('WebGL context lost');
    logCanvasError(error, {
      canvasSize: '1920x1080',
      webglVersion: '2.0',
      gpuInfo: 'Mock GPU',
    });

    showCanvasError(
      'Canvas rendering failed. Your browser may not support WebGL.',
      () => window.location.reload()
    );
  };

  const handleValidationError = () => {
    const error = new Error('Invalid object properties');
    logValidationError(error, {
      field: 'density',
      value: -5,
      expectedRange: '0.1 - 10',
    });

    showValidationError(
      'Density must be between 0.1 and 10',
      'Object Properties'
    );
  };

  return (
    <motion.div
      variants={fadeVariants}
      initial="hidden"
      animate="visible"
      className="max-w-4xl mx-auto p-6 space-y-6"
    >
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Error Handling System Demo</h1>
        <p className="text-muted-foreground">
          Test the comprehensive error handling and user feedback system
        </p>
      </div>

      {/* Error Boundary Demo */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Bug className="w-5 h-5" />
          Error Boundary Demo
        </h2>
        <div className="space-y-4">
          <div className="flex gap-2">
            <Button
              onClick={() => setShouldThrowError(!shouldThrowError)}
              variant={shouldThrowError ? 'destructive' : 'default'}
            >
              {shouldThrowError ? 'Fix Component' : 'Break Component'}
            </Button>
          </div>

          <ErrorBoundary
            level="component"
            showDetails={true}
            onError={(error, errorInfo) => {
              console.log('Error caught by boundary:', error, errorInfo);
            }}
          >
            <ErrorThrowingComponent shouldThrow={shouldThrowError} />
          </ErrorBoundary>
        </div>
      </Card>

      {/* Physics Error Boundary Demo */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5" />
          Physics Error Boundary Demo
        </h2>
        <div className="space-y-4">
          <div className="flex gap-2">
            <Button
              onClick={() => setShouldFailPhysics(!shouldFailPhysics)}
              variant={shouldFailPhysics ? 'destructive' : 'default'}
            >
              {shouldFailPhysics ? 'Fix Physics' : 'Break Physics'}
            </Button>
          </div>

          <PhysicsErrorBoundary>
            <PhysicsSimulationMock shouldFail={shouldFailPhysics} />
          </PhysicsErrorBoundary>
        </div>
      </Card>

      {/* Notification System Demo */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <TestTube className="w-5 h-5" />
          Notification System Demo
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <Button
            onClick={() => showSuccess('Operation completed successfully!')}
          >
            Success
          </Button>
          <Button onClick={() => showError('Something went wrong!')}>
            Error
          </Button>
          <Button onClick={() => showWarning('Please check your input')}>
            Warning
          </Button>
          <Button onClick={() => showInfo('Here is some information')}>
            Info
          </Button>
        </div>

        <div className="mt-4 space-y-2">
          <h3 className="font-medium">Specialized Error Notifications:</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <Button onClick={handlePhysicsError} variant="outline">
              Physics Error
            </Button>
            <Button onClick={handleCanvasError} variant="outline">
              Canvas Error
            </Button>
            <Button onClick={handleValidationError} variant="outline">
              Validation Error
            </Button>
            <Button onClick={handleAsyncError} variant="outline">
              Async Error
            </Button>
          </div>
        </div>
      </Card>

      {/* Error Feedback Demo */}
      {errorId && (
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Error Feedback Demo
          </h2>
          <ErrorFeedback
            errorId={errorId}
            errorMessage="Physics engine crashed during object creation"
            onRetry={() => {
              setErrorId(null);
              showInfo('Retry functionality triggered');
            }}
            onReport={(feedback) => {
              console.log('Error report submitted:', feedback);
              showSuccess('Error report submitted successfully');
            }}
          />
        </Card>
      )}

      {/* Feedback Widget */}
      <FeedbackWidget
        position="bottom-right"
        showRating={true}
        categories={[
          'Bug Report',
          'Feature Request',
          'General Feedback',
          'Performance Issue',
        ]}
        onSubmit={(feedback) => {
          console.log('Feedback submitted:', feedback);
          return Promise.resolve();
        }}
      />
    </motion.div>
  );
}
