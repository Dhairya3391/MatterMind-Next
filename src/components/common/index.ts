/**
 * Common Components - Shared UI components used throughout the application
 */

export {
  AnimatedButton,
  PhysicsButton,
  FloatingActionButton,
} from './AnimatedButton';
export { LoadingSpinner } from './LoadingSpinner';
export {
  Skeleton,
  SkeletonCard,
  SkeletonButton,
  SkeletonAvatar,
  SkeletonText,
  SkeletonList,
  SkeletonTable,
} from './SkeletonLoader';
export {
  LoadingOverlay,
  LoadingButton,
  LoadingCard,
  InlineLoader,
  ProgressBar,
  LoadingDots,
  PhysicsSkeletonLoader,
} from './LoadingStates';
export { ThemeProvider } from './ThemeProvider';
export { ThemeToggle } from './ThemeToggle';
export {
  ThemeTransition,
  ThemeAwareMotion,
  useColorTransition,
} from './ThemeTransition';
export { NotificationSystem, useNotifications } from './NotificationSystem';
export {
  MotionWrapper,
  PageTransition,
  ModalTransition,
  FadeTransition,
  SlideUpTransition,
  StaggerContainer,
  StaggerItem,
} from './MotionWrapper';
export {
  ErrorBoundary,
  withErrorBoundary,
  useErrorHandler,
  PhysicsErrorBoundary,
  CanvasErrorBoundary,
} from './ErrorBoundary';
export {
  FeedbackWidget,
  QuickFeedback,
  ErrorFeedback,
  useFeedback,
} from './UserFeedback';
export { ErrorHandlingDemo } from './ErrorHandlingDemo';
export {
  AccessibilityProvider,
  useAccessibility,
} from './AccessibilityProvider';
export { KeyboardShortcutsHelp } from './KeyboardShortcutsHelp';
export { SkipToContent } from './SkipToContent';
export { MobileOptimization } from './MobileOptimization';
export {
  MobileOptimizedMotion,
  MobileOptimizedItem,
} from './MobileOptimizedMotion';
export { TouchFeedback } from './TouchFeedback';
export {
  GestureRecognizer,
  SwipeableContainer,
  PinchZoomContainer,
} from './GestureRecognizer';
export { MobileIntegration, useMobileIntegration } from './MobileIntegration';
export { HapticInitializer } from './HapticInitializer';
