/**
 * Services module exports
 */

export { MaterialService } from './material-service';
export { ValidationService } from './validation-service';
export {
  CanvasRenderingService,
  canvasRenderingService,
} from './canvas-rendering-service';
export type { ValidationError, ValidationResult } from './validation-service';
export type {
  ViewportConfig,
  RenderingOptions,
  PerformanceMetrics,
} from './canvas-rendering-service';
