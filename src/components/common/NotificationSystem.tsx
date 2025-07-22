/**
 * Notification System - Animated toast notifications with Framer Motion
 */

'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useUIStore } from '@/lib/stores/ui-store';
import { useReducedMotion } from '@/hooks/useAnimations';
import { Button } from '@/components/ui/button';
import {
  notificationVariants,
  durations,
  getMotionVariants,
} from '@/lib/utils/animations';
import { cn } from '@/lib/utils';
import type { Notification } from '@/lib/types';
import { NotificationType } from '@/lib/types';

const notificationIcons = {
  [NotificationType.SUCCESS]: CheckCircle,
  [NotificationType.ERROR]: AlertCircle,
  [NotificationType.WARNING]: AlertTriangle,
  [NotificationType.INFO]: Info,
};

const notificationStyles = {
  [NotificationType.SUCCESS]:
    'border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-200',
  [NotificationType.ERROR]:
    'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200',
  [NotificationType.WARNING]:
    'border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-950 dark:text-yellow-200',
  [NotificationType.INFO]:
    'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200',
};

interface NotificationItemProps {
  notification: Notification;
  onRemove: (id: string) => void;
}

function NotificationItem({ notification, onRemove }: NotificationItemProps) {
  const Icon = notificationIcons[notification.type];
  const prefersReducedMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (notification.duration && notification.duration > 0) {
      const timer = setTimeout(() => {
        onRemove(notification.id);
      }, notification.duration);

      return () => clearTimeout(timer);
    }
  }, [notification.id, notification.duration, onRemove]);

  return (
    <motion.div
      layout
      variants={getMotionVariants(notificationVariants, prefersReducedMotion)}
      initial="initial"
      animate="animate"
      exit="exit"
      whileHover={
        prefersReducedMotion
          ? {}
          : {
              scale: 1.02,
              y: -2,
              transition: { duration: durations.fast },
            }
      }
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className={cn(
        'relative flex items-start gap-3 rounded-lg border p-4 shadow-lg backdrop-blur-sm',
        'transition-shadow duration-200',
        isHovered && 'shadow-xl',
        notificationStyles[notification.type]
      )}
      role="alert"
      aria-live={
        notification.type === NotificationType.ERROR ? 'assertive' : 'polite'
      }
    >
      <motion.div
        initial={prefersReducedMotion ? {} : { scale: 0, rotate: -180 }}
        animate={prefersReducedMotion ? {} : { scale: 1, rotate: 0 }}
        transition={{
          type: 'spring',
          stiffness: 300,
          damping: 20,
          delay: 0.1,
        }}
      >
        <Icon className="h-5 w-5 flex-shrink-0 mt-0.5" />
      </motion.div>

      <div className="flex-1 min-w-0">
        {notification.title && (
          <h4 className="font-medium text-sm mb-1">{notification.title}</h4>
        )}
        <p className="text-sm opacity-90">{notification.message}</p>
        {notification.actions && notification.actions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: durations.normal }}
            className="mt-2 flex gap-2"
          >
            {notification.actions.map((action, index) => (
              <Button
                key={index}
                variant={action.variant === 'primary' ? 'default' : 'ghost'}
                size="sm"
                onClick={action.action}
                className="h-auto p-1 text-xs font-medium hover:bg-black/10 dark:hover:bg-white/10"
              >
                {action.label}
              </Button>
            ))}
          </motion.div>
        )}
      </div>

      <motion.div
        whileHover={prefersReducedMotion ? {} : { scale: 1.1 }}
        whileTap={prefersReducedMotion ? {} : { scale: 0.9 }}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onRemove(notification.id)}
          className="h-auto p-1 opacity-70 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </Button>
      </motion.div>

      {/* Progress bar for timed notifications */}
      {notification.duration && notification.duration > 0 && (
        <motion.div
          className="absolute bottom-0 left-0 h-1 bg-current opacity-30 rounded-b-lg"
          initial={{ width: '100%' }}
          animate={{ width: '0%' }}
          transition={{
            duration: notification.duration / 1000,
            ease: 'linear',
          }}
        />
      )}
    </motion.div>
  );
}

export function NotificationSystem() {
  const { notifications, removeNotification } = useUIStore();

  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full">
      <AnimatePresence mode="popLayout">
        {notifications.map((notification) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            onRemove={removeNotification}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

// Hook for easy notification usage
export function useNotifications() {
  const { addNotification } = useUIStore();

  const showSuccess = (
    message: string,
    title?: string,
    options?: Partial<Notification>
  ) => {
    addNotification({
      type: NotificationType.SUCCESS,
      message,
      title: title || '',
      duration: 4000,
      ...options,
    });
  };

  const showError = (
    message: string,
    title?: string,
    options?: Partial<Notification>
  ) => {
    addNotification({
      type: NotificationType.ERROR,
      message,
      title: title || '',
      duration: 6000,
      ...options,
    });
  };

  const showWarning = (
    message: string,
    title?: string,
    options?: Partial<Notification>
  ) => {
    addNotification({
      type: NotificationType.WARNING,
      message,
      title: title || '',
      duration: 5000,
      ...options,
    });
  };

  const showInfo = (
    message: string,
    title?: string,
    options?: Partial<Notification>
  ) => {
    addNotification({
      type: NotificationType.INFO,
      message,
      title: title || '',
      duration: 4000,
      ...options,
    });
  };

  // Enhanced error notification with error ID and retry functionality
  const showErrorWithId = (
    error: Error,
    errorId?: string,
    title?: string,
    options?: Partial<Notification>
  ) => {
    const actions = [];

    if (options?.actions) {
      actions.push(...options.actions);
    }

    // Add copy error ID action if errorId is provided
    if (errorId) {
      actions.push({
        label: 'Copy Error ID',
        action: () => {
          navigator.clipboard.writeText(errorId);
          showInfo('Error ID copied to clipboard');
        },
        variant: 'secondary' as const,
      });
    }

    const notification: Omit<Notification, 'id' | 'timestamp'> = {
      type: NotificationType.ERROR,
      message: error.message,
      title: title || 'Error Occurred',
      duration: 8000, // Longer duration for errors with actions
      ...options,
    };

    if (actions.length > 0) {
      notification.actions = actions;
    }

    addNotification(notification);
  };

  // Physics-specific error notifications
  const showPhysicsError = (
    message: string,
    onRetry?: () => void,
    title: string = 'Physics Engine Error'
  ) => {
    const actions = [];

    if (onRetry) {
      actions.push({
        label: 'Retry',
        action: onRetry,
        variant: 'primary' as const,
      });
    }

    const notification: Omit<Notification, 'id' | 'timestamp'> = {
      type: NotificationType.ERROR,
      message,
      title,
      duration: 0, // Persistent until dismissed
    };

    if (actions.length > 0) {
      notification.actions = actions;
    }

    addNotification(notification);
  };

  // Canvas-specific error notifications
  const showCanvasError = (
    message: string,
    onReload?: () => void,
    title: string = 'Canvas Error'
  ) => {
    const actions = [];

    if (onReload) {
      actions.push({
        label: 'Reload Canvas',
        action: onReload,
        variant: 'primary' as const,
      });
    }

    const notification: Omit<Notification, 'id' | 'timestamp'> = {
      type: NotificationType.ERROR,
      message,
      title,
      duration: 0, // Persistent until dismissed
    };

    if (actions.length > 0) {
      notification.actions = actions;
    }

    addNotification(notification);
  };

  // Validation error notifications
  const showValidationError = (
    message: string,
    field?: string,
    title: string = 'Validation Error'
  ) => {
    addNotification({
      type: NotificationType.WARNING,
      message: field ? `${field}: ${message}` : message,
      title,
      duration: 5000,
    });
  };

  // Performance warning notifications
  const showPerformanceWarning = (
    message: string,
    duration: number = 4000,
    title: string = 'Performance Warning'
  ) => {
    addNotification({
      type: NotificationType.WARNING,
      message,
      title,
      duration,
    });
  };

  return {
    showSuccess,
    showError,
    showWarning,
    showInfo,
    showErrorWithId,
    showPhysicsError,
    showCanvasError,
    showValidationError,
    showPerformanceWarning,
    addNotification,
  };
}
