/**
 * User Feedback System - Comprehensive feedback collection and display
 */

'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare,
  ThumbsUp,
  Star,
  Send,
  X,
  AlertCircle,
  CheckCircle,
  Info,
  Lightbulb,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNotifications } from './NotificationSystem';
import { useReducedMotion } from '@/hooks/useAnimations';
import { cn } from '@/lib/utils';
import {
  fadeVariants,
  slideVariants,
  scaleVariants,
} from '@/lib/utils/animations';

interface FeedbackData {
  type: 'bug' | 'feature' | 'improvement' | 'general';
  rating?: number;
  message: string;
  email?: string;
  category?: string;
  errorId?: string;
  timestamp: number;
  userAgent: string;
  url: string;
}

interface FeedbackWidgetProps {
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  showRating?: boolean;
  categories?: string[];
  onSubmit?: (feedback: FeedbackData) => void;
  className?: string;
}

interface QuickFeedbackProps {
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  onAction?: () => void;
  actionLabel?: string;
  duration?: number;
}

interface ErrorFeedbackProps {
  errorId: string;
  errorMessage: string;
  onRetry?: () => void;
  onReport?: (feedback: string) => void;
}

// Main feedback widget
export function FeedbackWidget({
  position = 'bottom-right',
  showRating = true,
  categories = ['Bug Report', 'Feature Request', 'General Feedback'],
  onSubmit,
  className,
}: FeedbackWidgetProps) {
  const [step, setStep] = useState<'trigger' | 'form' | 'success'>('trigger');
  const [formData, setFormData] = useState({
    type: 'general' as FeedbackData['type'],
    rating: 0,
    message: '',
    email: '',
    category: categories[0],
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { showSuccess, showError } = useNotifications();
  const prefersReducedMotion = useReducedMotion();

  const positionClasses = {
    'bottom-right': 'fixed bottom-6 right-6',
    'bottom-left': 'fixed bottom-6 left-6',
    'top-right': 'fixed top-6 right-6',
    'top-left': 'fixed top-6 left-6',
  };

  const handleSubmit = async () => {
    if (!formData.message.trim()) {
      showError('Please provide feedback message');
      return;
    }

    setIsSubmitting(true);

    try {
      const feedbackData: FeedbackData = {
        ...formData,
        timestamp: Date.now(),
        userAgent: navigator.userAgent,
        url: window.location.href,
      };

      if (onSubmit) {
        await onSubmit(feedbackData);
      } else {
        // Default submission (log to console in development)
        console.log('Feedback submitted:', feedbackData);
      }

      setStep('success');
      showSuccess('Thank you for your feedback!');

      // Reset form after success
      setTimeout(() => {
        setStep('trigger');
        setFormData({
          type: 'general',
          rating: 0,
          message: '',
          email: '',
          category: categories[0],
        });
      }, 2000);
    } catch (error) {
      showError('Failed to submit feedback. Please try again.');
      console.error('Feedback submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStars = () => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <motion.button
            key={star}
            type="button"
            onClick={() => setFormData((prev) => ({ ...prev, rating: star }))}
            whileHover={prefersReducedMotion ? {} : { scale: 1.1 }}
            whileTap={prefersReducedMotion ? {} : { scale: 0.9 }}
            className={cn(
              'p-1 rounded transition-colors',
              star <= formData.rating
                ? 'text-yellow-500'
                : 'text-muted-foreground hover:text-yellow-400'
            )}
          >
            <Star
              className={cn(
                'w-5 h-5',
                star <= formData.rating && 'fill-current'
              )}
            />
          </motion.button>
        ))}
      </div>
    );
  };

  return (
    <div className={cn(positionClasses[position], 'z-50', className)}>
      <AnimatePresence mode="wait">
        {step === 'trigger' && (
          <motion.button
            key="trigger"
            variants={prefersReducedMotion ? {} : scaleVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            onClick={() => {
              setStep('form');
            }}
            className="w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg hover:bg-primary/90 transition-colors flex items-center justify-center"
            aria-label="Open feedback form"
          >
            <MessageSquare className="w-6 h-6" />
          </motion.button>
        )}

        {step === 'form' && (
          <motion.div
            key="form"
            variants={prefersReducedMotion ? {} : slideVariants.up}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="bg-card border border-border rounded-lg shadow-xl p-6 w-80 max-w-[calc(100vw-2rem)]"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Send Feedback</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStep('trigger');
                }}
                className="h-auto p-1"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="space-y-4">
              {/* Feedback Type */}
              <div>
                <label className="text-sm font-medium mb-2 block">
                  What type of feedback is this?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'bug', label: 'Bug Report', icon: AlertCircle },
                    { value: 'feature', label: 'Feature', icon: Lightbulb },
                    {
                      value: 'improvement',
                      label: 'Improvement',
                      icon: ThumbsUp,
                    },
                    { value: 'general', label: 'General', icon: MessageSquare },
                  ].map(({ value, label, icon: Icon }) => (
                    <motion.button
                      key={value}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          type: value as FeedbackData['type'],
                        }))
                      }
                      whileHover={prefersReducedMotion ? {} : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? {} : { scale: 0.98 }}
                      className={cn(
                        'p-2 rounded-md border text-sm flex items-center gap-2 transition-colors',
                        formData.type === value
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border hover:border-primary/50'
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {label}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Rating */}
              {showRating && (
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    How would you rate your experience?
                  </label>
                  {renderStars()}
                </div>
              )}

              {/* Category */}
              <div>
                <label className="text-sm font-medium mb-2 block">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      category: e.target.value,
                    }))
                  }
                  className="w-full p-2 border border-border rounded-md bg-background"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              {/* Message */}
              <div>
                <label className="text-sm font-medium mb-2 block">
                  Your feedback *
                </label>
                <textarea
                  value={formData.message}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      message: e.target.value,
                    }))
                  }
                  placeholder="Tell us what you think..."
                  className="w-full p-2 border border-border rounded-md bg-background resize-none"
                  rows={4}
                  required
                />
              </div>

              {/* Email (optional) */}
              <div>
                <label className="text-sm font-medium mb-2 block">
                  Email (optional)
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="your@email.com"
                  className="w-full p-2 border border-border rounded-md bg-background"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  We&apos;ll only use this to follow up on your feedback
                </p>
              </div>

              {/* Submit Button */}
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting || !formData.message.trim()}
                className="w-full"
              >
                {isSubmitting ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 1,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                    className="w-4 h-4 border-2 border-current border-t-transparent rounded-full"
                  />
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Send Feedback
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        )}

        {step === 'success' && (
          <motion.div
            key="success"
            variants={prefersReducedMotion ? {} : scaleVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="bg-card border border-border rounded-lg shadow-xl p-6 w-80 max-w-[calc(100vw-2rem)] text-center"
          >
            <motion.div
              initial={prefersReducedMotion ? {} : { scale: 0 }}
              animate={prefersReducedMotion ? {} : { scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="w-12 h-12 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-4"
            >
              <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
            </motion.div>
            <h3 className="text-lg font-semibold mb-2">Thank You!</h3>
            <p className="text-sm text-muted-foreground">
              Your feedback has been submitted successfully.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Quick feedback for specific actions
export function QuickFeedback({
  message,
  type,
  onAction,
  actionLabel = 'Action',
  duration = 5000,
}: QuickFeedbackProps) {
  const [isVisible, setIsVisible] = useState(true);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        setIsVisible(false);
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [duration]);

  const icons = {
    success: CheckCircle,
    error: AlertCircle,
    warning: AlertCircle,
    info: Info,
  };

  const styles = {
    success:
      'border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-200',
    error:
      'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200',
    warning:
      'border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-950 dark:text-yellow-200',
    info: 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200',
  };

  const Icon = icons[type];

  if (!isVisible) return null;

  return (
    <motion.div
      variants={prefersReducedMotion ? {} : fadeVariants}
      initial="hidden"
      animate="visible"
      exit="hidden"
      className={cn(
        'fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50',
        'flex items-center gap-3 p-4 rounded-lg border shadow-lg backdrop-blur-sm',
        'max-w-md w-full mx-4',
        styles[type]
      )}
    >
      <Icon className="w-5 h-5 flex-shrink-0" />
      <p className="flex-1 text-sm">{message}</p>
      {onAction && (
        <Button
          onClick={onAction}
          variant="ghost"
          size="sm"
          className="h-auto p-1 text-xs hover:bg-black/10 dark:hover:bg-white/10"
        >
          {actionLabel}
        </Button>
      )}
      <Button
        onClick={() => setIsVisible(false)}
        variant="ghost"
        size="sm"
        className="h-auto p-1 opacity-70 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10"
      >
        <X className="w-4 h-4" />
      </Button>
    </motion.div>
  );
}

// Error-specific feedback component
export function ErrorFeedback({
  errorId,
  errorMessage,
  onRetry,
  onReport,
}: ErrorFeedbackProps) {
  const [reportText, setReportText] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const { showSuccess, showError } = useNotifications();
  const prefersReducedMotion = useReducedMotion();

  const handleReport = async () => {
    if (!reportText.trim()) {
      showError('Please describe what happened');
      return;
    }

    setIsReporting(true);
    try {
      if (onReport) {
        await onReport(reportText);
      }
      showSuccess('Error report submitted. Thank you!');
      setReportText('');
    } catch {
      showError('Failed to submit error report');
    } finally {
      setIsReporting(false);
    }
  };

  return (
    <motion.div
      variants={prefersReducedMotion ? {} : slideVariants.up}
      initial="hidden"
      animate="visible"
      className="bg-card border border-border rounded-lg p-4 space-y-4"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h4 className="font-medium text-sm mb-1">Error Occurred</h4>
          <p className="text-sm text-muted-foreground mb-2">{errorMessage}</p>
          <p className="text-xs text-muted-foreground">Error ID: {errorId}</p>
        </div>
      </div>

      <div className="flex gap-2">
        {onRetry && (
          <Button onClick={onRetry} size="sm" variant="outline">
            Try Again
          </Button>
        )}
        <Button
          onClick={() => navigator.clipboard.writeText(errorId)}
          size="sm"
          variant="ghost"
        >
          Copy Error ID
        </Button>
      </div>

      <div className="border-t border-border pt-4">
        <label className="text-sm font-medium mb-2 block">
          Help us fix this issue (optional)
        </label>
        <textarea
          value={reportText}
          onChange={(e) => setReportText(e.target.value)}
          placeholder="What were you trying to do when this error occurred?"
          className="w-full p-2 border border-border rounded-md bg-background resize-none text-sm"
          rows={3}
        />
        <Button
          onClick={handleReport}
          disabled={isReporting}
          size="sm"
          className="mt-2"
        >
          {isReporting ? 'Submitting...' : 'Submit Report'}
        </Button>
      </div>
    </motion.div>
  );
}

// Hook for programmatic feedback
export function useFeedback() {
  const { showSuccess, showError, showWarning, showInfo } = useNotifications();

  const showQuickFeedback = (
    message: string,
    type: QuickFeedbackProps['type'] = 'info',
    action?: { label: string; handler: () => void }
  ) => {
    // This would render a QuickFeedback component
    // In a real implementation, you might use a portal or global state
    console.log('Quick feedback:', { message, type, action });
  };

  const collectErrorFeedback = (errorId: string, errorMessage: string) => {
    // This would show an ErrorFeedback component
    console.log('Collect error feedback:', { errorId, errorMessage });
  };

  return {
    showQuickFeedback,
    collectErrorFeedback,
    showSuccess,
    showError,
    showWarning,
    showInfo,
  };
}
