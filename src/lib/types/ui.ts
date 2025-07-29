/**
 * UI-related type definitions for MatterMind
 */

/**
 * Available tools in the application
 */
export enum ToolType {
  SELECT = 'select',
  RECTANGLE = 'rectangle',
  CIRCLE = 'circle',
  POLYGON = 'polygon',
  TRIANGLE = 'triangle',
  PENTAGON = 'pentagon',
  STAR = 'star',
  ROPE = 'rope',
  PAN = 'pan',
  ZOOM = 'zoom',
}

/**
 * Sidebar tab options
 */
export enum SidebarTab {
  OBJECTS = 'objects',
  PROPERTIES = 'properties',
  SETTINGS = 'settings',
  MATERIALS = 'materials',
}

/**
 * Theme types
 */
export enum ThemeType {
  LIGHT = 'light',
  DARK = 'dark',
  SYSTEM = 'system',
}

/**
 * Responsive breakpoints
 */
export enum Breakpoint {
  SM = 'sm',
  MD = 'md',
  LG = 'lg',
  XL = 'xl',
}

/**
 * UI state interface
 */
export interface UIState {
  activeTool: ToolType;
  sidebarTab: SidebarTab;
  isSidebarOpen: boolean;
  isToolbarVisible: boolean;
  theme: ThemeType;
  currentBreakpoint: Breakpoint;
  isModalOpen: boolean;
  modalType?: string;
}

/**
 * Notification types
 */
export enum NotificationType {
  SUCCESS = 'success',
  ERROR = 'error',
  WARNING = 'warning',
  INFO = 'info',
}

/**
 * Notification interface
 */
export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  duration?: number;
  timestamp: number;
  actions?: NotificationAction[];
}

/**
 * Notification action
 */
export interface NotificationAction {
  label: string;
  action: () => void;
  variant?: 'primary' | 'secondary';
}

/**
 * Canvas viewport state
 */
export interface ViewportState {
  zoom: number;
  pan: { x: number; y: number };
  bounds: {
    left: number;
    top: number;
    right: number;
    bottom: number;
  };
}

/**
 * Touch gesture types
 */
export enum GestureType {
  TAP = 'tap',
  DOUBLE_TAP = 'double_tap',
  LONG_PRESS = 'long_press',
  PINCH = 'pinch',
  PAN = 'pan',
  SWIPE = 'swipe',
  ROTATE = 'rotate',
}

/**
 * Touch gesture data
 */
export interface GestureData {
  type: GestureType;
  position: { x: number; y: number };
  scale?: number;
  velocity?: { x: number; y: number };
  direction?: 'up' | 'down' | 'left' | 'right';
  rotation?: number;
  // Enhanced pinch gesture data
  distance?: number;
  deltaDistance?: number;
  angle?: number;
  // Multi-touch data
  touches?: Array<{ x: number; y: number; id: number }>;
  // Gesture timing
  duration?: number;
  timestamp?: number;
}

/**
 * Loading state types
 */
export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

/**
 * Animation variants for Framer Motion
 */
export interface AnimationVariants {
  initial?: Record<string, unknown>;
  animate?: Record<string, unknown>;
  exit?: Record<string, unknown>;
  hover?: Record<string, unknown>;
  tap?: Record<string, unknown>;
  focus?: Record<string, unknown>;
}

/**
 * Theme configuration
 */
export interface ThemeConfig {
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    foreground: string;
    muted: string;
    border: string;
  };
  animations: {
    duration: {
      fast: number;
      normal: number;
      slow: number;
    };
    easing: {
      default: string;
      smooth: string;
      bounce: string;
    };
  };
}
