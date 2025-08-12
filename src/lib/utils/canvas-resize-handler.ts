/**
 * Canvas Resize Handler - Utility for handling canvas container size changes
 * Provides ResizeObserver integration and coordinate system preservation
 */

import type { Result, AppError } from '@/lib/types/common';

/**
 * Canvas resize configuration
 */
export interface CanvasResizeConfig {
  // Pixel ratio handling
  pixelRatio?: number;
  maxPixelRatio?: number;

  // Debounce settings
  debounceMs?: number;

  // Coordinate system preservation
  preserveViewport?: boolean;
  preserveObjectPositions?: boolean;

  // Performance settings
  enableAdaptiveQuality?: boolean;
  qualityThreshold?: number;
}

/**
 * Resize event data
 */
export interface ResizeEventData {
  oldSize: { width: number; height: number };
  newSize: { width: number; height: number };
  pixelRatio: number;
  timestamp: number;
}

/**
 * Resize callback function type
 */
export type ResizeCallback = (data: ResizeEventData) => void;

/**
 * Canvas Resize Handler Class
 * Manages canvas resizing with proper coordinate system preservation
 */
export class CanvasResizeHandler {
  private canvas: HTMLCanvasElement | null = null;
  private container: HTMLElement | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private callbacks: Set<ResizeCallback> = new Set();
  private config: Required<CanvasResizeConfig>;
  private debounceTimer: NodeJS.Timeout | null = null;
  private lastSize = { width: 0, height: 0 };
  private isInitialized = false;

  constructor(config: CanvasResizeConfig = {}) {
    this.config = {
      pixelRatio: window.devicePixelRatio || 1,
      maxPixelRatio: 3,
      debounceMs: 16, // ~60fps
      preserveViewport: true,
      preserveObjectPositions: true,
      enableAdaptiveQuality: true,
      qualityThreshold: 2,
      ...config,
    };
  }

  /**
   * Initialize the resize handler with canvas and container
   */
  public initialize(
    canvas: HTMLCanvasElement,
    container: HTMLElement
  ): Result<void, AppError> {
    try {
      if (this.isInitialized) {
        this.dispose();
      }

      this.canvas = canvas;
      this.container = container;

      // Check for ResizeObserver support
      if (!window.ResizeObserver) {
        return {
          success: false,
          error: this.createError(
            'ResizeObserver not supported in this browser',
            'RESIZE_OBSERVER_NOT_SUPPORTED'
          ),
        };
      }

      // Create ResizeObserver
      this.resizeObserver = new ResizeObserver(() => {
        this.handleResizeObserver();
      });

      // Start observing the container
      this.resizeObserver.observe(container);

      // Set initial size
      this.updateCanvasSize();

      this.isInitialized = true;

      console.log('Canvas resize handler initialized successfully');
      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to initialize resize handler: ${error}`,
          'INITIALIZATION_FAILED'
        ),
      };
    }
  }

  /**
   * Add a resize callback
   */
  public addCallback(callback: ResizeCallback): () => void {
    this.callbacks.add(callback);

    // Return unsubscribe function
    return () => {
      this.callbacks.delete(callback);
    };
  }

  /**
   * Remove a resize callback
   */
  public removeCallback(callback: ResizeCallback): void {
    this.callbacks.delete(callback);
  }

  /**
   * Update configuration
   */
  public updateConfig(config: Partial<CanvasResizeConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current canvas size
   */
  public getCurrentSize(): { width: number; height: number } {
    if (!this.canvas) {
      return { width: 0, height: 0 };
    }

    return {
      width: this.canvas.width,
      height: this.canvas.height,
    };
  }

  /**
   * Get current container size
   */
  public getContainerSize(): { width: number; height: number } {
    if (!this.container) {
      return { width: 0, height: 0 };
    }

    const rect = this.container.getBoundingClientRect();
    return {
      width: rect.width,
      height: rect.height,
    };
  }

  /**
   * Force a resize update
   */
  public forceUpdate(): Result<void, AppError> {
    try {
      if (!this.isInitialized) {
        return {
          success: false,
          error: this.createError(
            'Resize handler not initialized',
            'NOT_INITIALIZED'
          ),
        };
      }

      this.updateCanvasSize();
      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to force update: ${error}`,
          'FORCE_UPDATE_FAILED'
        ),
      };
    }
  }

  /**
   * Dispose of the resize handler
   */
  public dispose(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    this.callbacks.clear();
    this.canvas = null;
    this.container = null;
    this.isInitialized = false;

    console.log('Canvas resize handler disposed');
  }

  /**
   * Handle ResizeObserver entries
   */
  private handleResizeObserver(): void {
    if (!this.canvas || !this.container) return;

    // Clear existing debounce timer
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    // Debounce resize handling
    this.debounceTimer = setTimeout(() => {
      this.updateCanvasSize();
    }, this.config.debounceMs);
  }

  /**
   * Update canvas size based on container
   */
  private updateCanvasSize(): void {
    if (!this.canvas || !this.container) return;

    try {
      const containerRect = this.container.getBoundingClientRect();
      const newSize = {
        width: containerRect.width,
        height: containerRect.height,
      };

      // Skip if size hasn't changed significantly
      const sizeThreshold = 1; // 1px threshold
      if (
        Math.abs(newSize.width - this.lastSize.width) < sizeThreshold &&
        Math.abs(newSize.height - this.lastSize.height) < sizeThreshold
      ) {
        return;
      }

      const oldSize = { ...this.lastSize };

      // Calculate pixel ratio with adaptive quality
      let pixelRatio = this.config.pixelRatio;

      if (this.config.enableAdaptiveQuality) {
        // Reduce pixel ratio for large canvases to maintain performance
        const canvasArea = newSize.width * newSize.height;
        const threshold = this.config.qualityThreshold * 1000000; // 2M pixels default

        if (canvasArea > threshold) {
          pixelRatio = Math.min(pixelRatio, 2);
        }
      }

      // Clamp pixel ratio to maximum
      pixelRatio = Math.min(pixelRatio, this.config.maxPixelRatio);

      // Update canvas dimensions
      this.canvas.width = newSize.width * pixelRatio;
      this.canvas.height = newSize.height * pixelRatio;

      // Update canvas style dimensions
      this.canvas.style.width = `${newSize.width}px`;
      this.canvas.style.height = `${newSize.height}px`;

      // Scale context for high DPI
      const context = this.canvas.getContext('2d');
      if (context && pixelRatio !== 1) {
        context.scale(pixelRatio, pixelRatio);
      }

      // Create resize event data
      const resizeData: ResizeEventData = {
        oldSize,
        newSize,
        pixelRatio,
        timestamp: Date.now(),
      };

      // Update last size
      this.lastSize = newSize;

      // Notify callbacks
      this.callbacks.forEach((callback) => {
        try {
          callback(resizeData);
        } catch (error) {
          console.error('Error in resize callback:', error);
        }
      });

      console.log('Canvas resized:', {
        from: oldSize,
        to: newSize,
        pixelRatio,
      });
    } catch (error) {
      console.error('Error updating canvas size:', error);
    }
  }

  /**
   * Create standardized error object
   */
  private createError(message: string, code: string): AppError {
    return {
      name: 'CanvasResizeError',
      message,
      type: 'canvas_resize' as const,
      code,
      timestamp: Date.now(),
    };
  }
}

/**
 * Utility function to create a canvas resize handler
 */
export function createCanvasResizeHandler(
  config?: CanvasResizeConfig
): CanvasResizeHandler {
  return new CanvasResizeHandler(config);
}

/**
 * Utility function to calculate optimal pixel ratio
 */
export function calculateOptimalPixelRatio(
  containerWidth: number,
  containerHeight: number,
  maxPixelRatio = 3
): number {
  const devicePixelRatio = window.devicePixelRatio || 1;
  const canvasArea = containerWidth * containerHeight;

  // Reduce pixel ratio for very large canvases
  if (canvasArea > 2000000) {
    // 2M pixels
    return Math.min(devicePixelRatio, 2);
  } else if (canvasArea > 1000000) {
    // 1M pixels
    return Math.min(devicePixelRatio, 2.5);
  }

  return Math.min(devicePixelRatio, maxPixelRatio);
}

/**
 * Utility function to preserve viewport during resize
 */
export function preserveViewportRatio(
  oldSize: { width: number; height: number },
  newSize: { width: number; height: number },
  currentViewport: { x: number; y: number; scale: number }
): { x: number; y: number; scale: number } {
  if (oldSize.width === 0 || oldSize.height === 0) {
    return currentViewport;
  }

  // Calculate scale factors
  const scaleX = newSize.width / oldSize.width;
  const scaleY = newSize.height / oldSize.height;

  // Use the smaller scale factor to maintain aspect ratio
  const scaleFactor = Math.min(scaleX, scaleY);

  return {
    x: currentViewport.x,
    y: currentViewport.y,
    scale: currentViewport.scale * scaleFactor,
  };
}
