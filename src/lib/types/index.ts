// Core type definitions
export * from './common';
export * from './physics';
export * from './ui';

// Re-export commonly used types for convenience
export type {
  PhysicsObject,
  ObjectProperties,
  ObjectConfig,
  SimulationState,
  PhysicsEngineConfig,
} from './physics';

export type {
  Result,
  ValidationResult,
  AppError,
  LoadingState,
} from './common';

export type { UIState, ViewportState, Notification, GestureData } from './ui';

export type { ObjectType } from './physics';
export { MaterialType } from './physics';

export { ErrorType } from './common';

export {
  ToolType,
  SidebarTab,
  ThemeType,
  NotificationType,
  GestureType,
  Breakpoint,
} from './ui';
