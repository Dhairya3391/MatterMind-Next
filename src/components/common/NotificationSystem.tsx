/**
 * Notification System - Animated toast notifications with Framer Motion
 */

'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useUIStore } from '@/lib/stores/ui-store';
import { Button } from '@/components/ui/button';
import { notificationVariants, durations } from '@/lib/utils/animations';
import { cn } from '@/lib/utils';
import type { Notification } from '@/lib/types';

const notificationIcons = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const notificationStyles = {
  success:
    'border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-200',
  error:
    'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200',
  warning:
    'border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-950 dark:text-yellow-200',
  info: 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200',
};

interface NotificationItemProps {
  notification: Notification;
  onRemove: (id: string) => void;
}

function NotificationItem({ notification, onRemove }: NotificationItemProps) {
  const Icon = notificationIcons[notification.type];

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
      variants={notificationVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className={cn(
        'relative flex items-start gap-3 rounded-lg border p-4 shadow-lg backdrop-blur-sm',
        notificationStyles[notification.type]
      )}
      role="alert"
      aria-live={notification.type === 'error' ? 'assertive' : 'polite'}
    >
      <Icon className="h-5 w-5 flex-shrink-0 mt-0.5" />

      <div className="flex-1 min-w-0">
        {notification.title && (
          <h4 className="font-medium text-sm mb-1">{notification.title}</h4>
        )}
        <p className="text-sm opacity-90">{notification.message}</p>
        {notification.action && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: durations.normal }}
            className="mt-2"
          >
            <Button
              variant="ghost"
              size="sm"
              onClick={notification.action.onClick}
              className="h-auto p-1 text-xs font-medium hover:bg-black/10 dark:hover:bg-white/10"
            >
              {notification.action.label}
            </Button>
          </motion.div>
        )}
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => onRemove(notification.id)}
        className="h-auto p-1 opacity-70 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </Button>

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
      type: 'success',
      message,
      title,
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
      type: 'error',
      message,
      title,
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
      type: 'warning',
      message,
      title,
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
      type: 'info',
      message,
      title,
      duration: 4000,
      ...options,
    });
  };

  return {
    showSuccess,
    showError,
    showWarning,
    showInfo,
    addNotification,
  };
}
