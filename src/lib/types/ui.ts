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
  LONG_PRESS = 'long_press',
  PINCH = 'pinch',
  PAN = 'pan',
  SWIPE = 'swipe',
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
}
