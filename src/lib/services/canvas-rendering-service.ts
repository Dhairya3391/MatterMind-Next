/**
 * Canvas Rendering Service - Optimized canvas operations for physics simulation
 * Handles viewport management, rendering, and performance optimizations
 */

import type { PhysicsObject, Position } from '@/lib/types/physics';
import type { Result, AppError } from '@/lib/types/common';

/**
 * Viewport configuration for canvas rendering
 */
export interface ViewportConfig {
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
  minScale: number;
  maxScale: number;
}

/**
 * Rendering options for objects
 */
export interface RenderingOptions {
  showVelocityVectors: boolean;
  showBounds: boolean;
  showConstraints: boolean;
  showSleeping: boolean;
  wireframe: boolean;
  showDebugInfo: boolean;
}

/**
 * Performance metrics for monitoring
 */
export interface PerformanceMetrics {
  fps: number;
  frameTime: number;
  objectsRendered: number;
  objectsCulled: number;
  lastFrameTimestamp: number;
}

/**
 * Canvas Rendering Service Class
 * Manages optimized canvas rendering with viewport management and performance optimizations
 */
export class CanvasRenderingService {
  private canvas: HTMLCanvasElement | null = null;
  private context: CanvasRenderingContext2D | null = null;
  private viewport: ViewportConfig = {
    x: 0,
    y: 0,
    width: 800,
    height: 600,
    scale: 1,
    minScale: 0.1,
    maxScale: 5,
  };
  private renderingOptions: RenderingOptions = {
    showVelocityVectors: false,
    showBounds: false,
    showConstraints: false,
    showSleeping: true,
    wireframe: false,
    showDebugInfo: false,
  };
  private performanceMetrics: PerformanceMetrics = {
    fps: 0,
    frameTime: 0,
    objectsRendered: 0,
    objectsCulled: 0,
    lastFrameTimestamp: 0,
  };
  private animationFrameId: number | null = null;
  private isRendering = false;
  private frameRateLimit = 60;
  private lastFrameTime = 0;

  /**
   * Initialize the canvas rendering service
   */
  public initialize(canvas: HTMLCanvasElement): Result<void> {
    try {
      this.canvas = canvas;
      this.context = canvas.getContext('2d');

      if (!this.context) {
        return {
          success: false,
          error: this.createError(
            'Failed to get 2D rendering context',
            'CONTEXT_CREATION_FAILED'
          ),
        };
      }

      // Set initial viewport size
      this.updateViewportSize();

      // Configure canvas for high DPI displays
      this.configureHighDPI();

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to initialize canvas: ${error}`,
          'INITIALIZATION_FAILED'
        ),
      };
    }
  }

  /**
   * Start the rendering loop
   */
  public startRendering(
    getObjects: () => PhysicsObject[],
    onFrame?: (metrics: PerformanceMetrics) => void
  ): Result<void> {
    try {
      if (this.isRendering) {
        return {
          success: false,
          error: this.createError(
            'Rendering already started',
            'ALREADY_RENDERING'
          ),
        };
      }

      this.isRendering = true;
      const frameInterval = 1000 / this.frameRateLimit;

      const renderLoop = (timestamp: number) => {
        if (!this.isRendering) return;

        // Frame rate limiting
        if (timestamp - this.lastFrameTime >= frameInterval) {
          const frameStart = performance.now();

          // Clear canvas
          this.clear();

          // Get objects and render
          const objects = getObjects();
          this.renderObjects(objects);

          // Update performance metrics
          const frameEnd = performance.now();
          this.updatePerformanceMetrics(timestamp, frameEnd - frameStart);

          // Call frame callback if provided
          if (onFrame) {
            onFrame(this.performanceMetrics);
          }

          this.lastFrameTime = timestamp;
        }

        this.animationFrameId = requestAnimationFrame(renderLoop);
      };

      this.animationFrameId = requestAnimationFrame(renderLoop);

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to start rendering: ${error}`,
          'RENDER_START_FAILED'
        ),
      };
    }
  }

  /**
   * Stop the rendering loop
   */
  public stopRendering(): Result<void> {
    try {
      this.isRendering = false;

      if (this.animationFrameId !== null) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to stop rendering: ${error}`,
          'RENDER_STOP_FAILED'
        ),
      };
    }
  }

  /**
   * Render a single frame with objects
   */
  public renderFrame(objects: PhysicsObject[]): Result<void> {
    try {
      if (!this.context || !this.canvas) {
        return {
          success: false,
          error: this.createError(
            'Canvas context not initialized',
            'CONTEXT_NOT_INITIALIZED'
          ),
        };
      }

      this.clear();
      this.renderObjects(objects);

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to render frame: ${error}`,
          'RENDER_FRAME_FAILED'
        ),
      };
    }
  }

  /**
   * Set viewport position and scale
   */
  public setViewport(x: number, y: number, scale: number): Result<void> {
    try {
      // Clamp scale to limits
      const clampedScale = Math.max(
        this.viewport.minScale,
        Math.min(this.viewport.maxScale, scale)
      );

      this.viewport.x = x;
      this.viewport.y = y;
      this.viewport.scale = clampedScale;

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to set viewport: ${error}`,
          'VIEWPORT_UPDATE_FAILED'
        ),
      };
    }
  }

  /**
   * Pan the viewport by delta amounts
   */
  public panViewport(deltaX: number, deltaY: number): Result<void> {
    try {
      this.viewport.x += deltaX / this.viewport.scale;
      this.viewport.y += deltaY / this.viewport.scale;

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to pan viewport: ${error}`,
          'VIEWPORT_PAN_FAILED'
        ),
      };
    }
  }

  /**
   * Zoom the viewport at a specific point
   */
  public zoomViewport(
    scale: number,
    centerX: number,
    centerY: number
  ): Result<void> {
    try {
      const oldScale = this.viewport.scale;
      const newScale = Math.max(
        this.viewport.minScale,
        Math.min(this.viewport.maxScale, scale)
      );

      if (newScale === oldScale) {
        return { success: true, data: undefined };
      }

      // Convert screen coordinates to world coordinates
      const worldX = this.screenToWorldX(centerX);
      const worldY = this.screenToWorldY(centerY);

      // Update scale
      this.viewport.scale = newScale;

      // Adjust viewport position to keep zoom center fixed
      const newScreenX = this.worldToScreenX(worldX);
      const newScreenY = this.worldToScreenY(worldY);

      this.viewport.x += (centerX - newScreenX) / this.viewport.scale;
      this.viewport.y += (centerY - newScreenY) / this.viewport.scale;

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to zoom viewport: ${error}`,
          'VIEWPORT_ZOOM_FAILED'
        ),
      };
    }
  }

  /**
   * Convert world coordinates to screen coordinates
   */
  public worldToScreen(worldX: number, worldY: number): Position {
    return {
      x: this.worldToScreenX(worldX),
      y: this.worldToScreenY(worldY),
    };
  }

  /**
   * Convert screen coordinates to world coordinates
   */
  public screenToWorld(screenX: number, screenY: number): Position {
    return {
      x: this.screenToWorldX(screenX),
      y: this.screenToWorldY(screenY),
    };
  }

  /**
   * Update rendering options
   */
  public setRenderingOptions(options: Partial<RenderingOptions>): void {
    this.renderingOptions = { ...this.renderingOptions, ...options };
  }

  /**
   * Get current rendering options
   */
  public getRenderingOptions(): RenderingOptions {
    return { ...this.renderingOptions };
  }

  /**
   * Get current viewport configuration
   */
  public getViewport(): ViewportConfig {
    return { ...this.viewport };
  }

  /**
   * Get current performance metrics
   */
  public getPerformanceMetrics(): PerformanceMetrics {
    return { ...this.performanceMetrics };
  }

  /**
   * Set frame rate limit
   */
  public setFrameRateLimit(fps: number): void {
    this.frameRateLimit = Math.max(1, Math.min(120, fps));
  }

  /**
   * Resize canvas and update viewport
   */
  public resize(width: number, height: number): Result<void> {
    try {
      if (!this.canvas) {
        return {
          success: false,
          error: this.createError(
            'Canvas not initialized',
            'CANVAS_NOT_INITIALIZED'
          ),
        };
      }

      this.canvas.width = width;
      this.canvas.height = height;
      this.viewport.width = width;
      this.viewport.height = height;

      this.configureHighDPI();

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to resize canvas: ${error}`,
          'RESIZE_FAILED'
        ),
      };
    }
  }

  /**
   * Clear the canvas
   */
  private clear(): void {
    if (!this.context || !this.canvas) return;

    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Set background color
    this.context.fillStyle = '#1a1a1a';
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Render all physics objects with viewport culling
   */
  private renderObjects(objects: PhysicsObject[]): void {
    if (!this.context) return;

    let rendered = 0;
    let culled = 0;

    // Save context state
    this.context.save();

    // Apply viewport transformation
    this.context.translate(
      -this.viewport.x * this.viewport.scale + this.viewport.width / 2,
      -this.viewport.y * this.viewport.scale + this.viewport.height / 2
    );
    this.context.scale(this.viewport.scale, this.viewport.scale);

    for (const obj of objects) {
      // Viewport culling - check if object is visible
      if (this.isObjectInViewport(obj)) {
        this.renderObject(obj);
        rendered++;
      } else {
        culled++;
      }
    }

    // Restore context state
    this.context.restore();

    // Update metrics
    this.performanceMetrics.objectsRendered = rendered;
    this.performanceMetrics.objectsCulled = culled;
  }

  /**
   * Render a single physics object
   */
  private renderObject(obj: PhysicsObject): void {
    if (!this.context) return;

    const { body } = obj;
    const { position, angle } = body;

    this.context.save();

    // Transform to object position and rotation
    this.context.translate(position.x, position.y);
    this.context.rotate(angle);

    // Set rendering style based on material and state
    this.setObjectStyle(obj);

    // Render based on object type
    this.renderObjectShape(obj);

    // Render additional features if enabled
    if (this.renderingOptions.showBounds) {
      this.renderObjectBounds(obj);
    }

    if (this.renderingOptions.showVelocityVectors) {
      this.renderVelocityVector(obj);
    }

    this.context.restore();
  }

  /**
   * Set rendering style for object based on material and state
   */
  private setObjectStyle(obj: PhysicsObject): void {
    if (!this.context) return;

    const { body, material } = obj;
    const isSleeping = body.isSleeping;

    // Material colors
    const materialColors = {
      wood: '#8B4513',
      metal: '#708090',
      rubber: '#2F4F4F',
      plastic: '#FF6347',
      stone: '#696969',
    };

    let fillColor = materialColors[material] || '#FFFFFF';
    let strokeColor = '#FFFFFF';

    // Adjust for sleeping objects
    if (isSleeping && this.renderingOptions.showSleeping) {
      fillColor = this.adjustColorOpacity(fillColor, 0.5);
      strokeColor = this.adjustColorOpacity(strokeColor, 0.5);
    }

    // Wireframe mode
    if (this.renderingOptions.wireframe) {
      this.context.fillStyle = 'transparent';
      this.context.strokeStyle = strokeColor;
      this.context.lineWidth = 2;
    } else {
      this.context.fillStyle = fillColor;
      this.context.strokeStyle = strokeColor;
      this.context.lineWidth = 1;
    }
  }

  /**
   * Render object shape based on type
   */
  private renderObjectShape(obj: PhysicsObject): void {
    if (!this.context) return;

    const { type, properties } = obj;
    const { size } = properties;

    switch (type) {
      case 'rectangle':
        this.context.fillRect(
          -size.width / 2,
          -size.height / 2,
          size.width,
          size.height
        );
        this.context.strokeRect(
          -size.width / 2,
          -size.height / 2,
          size.width,
          size.height
        );
        break;

      case 'circle':
        const radius = Math.min(size.width, size.height) / 2;
        this.context.beginPath();
        this.context.arc(0, 0, radius, 0, Math.PI * 2);
        this.context.fill();
        this.context.stroke();
        break;

      case 'triangle':
      case 'pentagon':
      case 'polygon':
      case 'star':
        this.renderPolygon(obj);
        break;

      case 'rope':
        this.context.fillRect(-size.width / 2, -5, size.width, 10);
        this.context.strokeRect(-size.width / 2, -5, size.width, 10);
        break;
    }
  }

  /**
   * Render polygon shapes using vertices
   */
  private renderPolygon(obj: PhysicsObject): void {
    if (!this.context) return;

    const { body } = obj;
    const vertices = body.vertices;

    if (vertices.length < 3) return;

    this.context.beginPath();
    this.context.moveTo(
      vertices[0].x - body.position.x,
      vertices[0].y - body.position.y
    );

    for (let i = 1; i < vertices.length; i++) {
      this.context.lineTo(
        vertices[i].x - body.position.x,
        vertices[i].y - body.position.y
      );
    }

    this.context.closePath();
    this.context.fill();
    this.context.stroke();
  }

  /**
   * Render object bounds
   */
  private renderObjectBounds(obj: PhysicsObject): void {
    if (!this.context) return;

    const { body } = obj;
    const bounds = body.bounds;

    this.context.save();
    this.context.strokeStyle = '#00FF00';
    this.context.lineWidth = 1;
    this.context.setLineDash([5, 5]);

    this.context.strokeRect(
      bounds.min.x - body.position.x,
      bounds.min.y - body.position.y,
      bounds.max.x - bounds.min.x,
      bounds.max.y - bounds.min.y
    );

    this.context.restore();
  }

  /**
   * Render velocity vector
   */
  private renderVelocityVector(obj: PhysicsObject): void {
    if (!this.context) return;

    const { body } = obj;
    const velocity = body.velocity;
    const scale = 10; // Scale factor for visibility

    if (Math.abs(velocity.x) < 0.1 && Math.abs(velocity.y) < 0.1) return;

    this.context.save();
    this.context.strokeStyle = '#FF0000';
    this.context.lineWidth = 2;

    this.context.beginPath();
    this.context.moveTo(0, 0);
    this.context.lineTo(velocity.x * scale, velocity.y * scale);
    this.context.stroke();

    // Arrow head
    const angle = Math.atan2(velocity.y, velocity.x);
    const headLength = 10;

    this.context.beginPath();
    this.context.moveTo(velocity.x * scale, velocity.y * scale);
    this.context.lineTo(
      velocity.x * scale - headLength * Math.cos(angle - Math.PI / 6),
      velocity.y * scale - headLength * Math.sin(angle - Math.PI / 6)
    );
    this.context.moveTo(velocity.x * scale, velocity.y * scale);
    this.context.lineTo(
      velocity.x * scale - headLength * Math.cos(angle + Math.PI / 6),
      velocity.y * scale - headLength * Math.sin(angle + Math.PI / 6)
    );
    this.context.stroke();

    this.context.restore();
  }

  /**
   * Check if object is within viewport (culling)
   */
  private isObjectInViewport(obj: PhysicsObject): boolean {
    const { body } = obj;
    const bounds = body.bounds;

    // Calculate viewport bounds in world coordinates
    const viewportLeft =
      this.viewport.x - this.viewport.width / (2 * this.viewport.scale);
    const viewportRight =
      this.viewport.x + this.viewport.width / (2 * this.viewport.scale);
    const viewportTop =
      this.viewport.y - this.viewport.height / (2 * this.viewport.scale);
    const viewportBottom =
      this.viewport.y + this.viewport.height / (2 * this.viewport.scale);

    // Check if object bounds intersect with viewport
    return !(
      bounds.max.x < viewportLeft ||
      bounds.min.x > viewportRight ||
      bounds.max.y < viewportTop ||
      bounds.min.y > viewportBottom
    );
  }

  /**
   * Convert world X coordinate to screen X coordinate
   */
  private worldToScreenX(worldX: number): number {
    return (
      (worldX - this.viewport.x) * this.viewport.scale + this.viewport.width / 2
    );
  }

  /**
   * Convert world Y coordinate to screen Y coordinate
   */
  private worldToScreenY(worldY: number): number {
    return (
      (worldY - this.viewport.y) * this.viewport.scale +
      this.viewport.height / 2
    );
  }

  /**
   * Convert screen X coordinate to world X coordinate
   */
  private screenToWorldX(screenX: number): number {
    return (
      (screenX - this.viewport.width / 2) / this.viewport.scale +
      this.viewport.x
    );
  }

  /**
   * Convert screen Y coordinate to world Y coordinate
   */
  private screenToWorldY(screenY: number): number {
    return (
      (screenY - this.viewport.height / 2) / this.viewport.scale +
      this.viewport.y
    );
  }

  /**
   * Update viewport size based on canvas dimensions
   */
  private updateViewportSize(): void {
    if (!this.canvas) return;

    this.viewport.width = this.canvas.width;
    this.viewport.height = this.canvas.height;
  }

  /**
   * Configure canvas for high DPI displays
   */
  private configureHighDPI(): void {
    if (!this.canvas || !this.context) return;

    const devicePixelRatio = window.devicePixelRatio || 1;
    const backingStoreRatio = 1; // Modern browsers typically have this as 1

    const ratio = devicePixelRatio / backingStoreRatio;

    if (devicePixelRatio !== backingStoreRatio) {
      const oldWidth = this.canvas.width;
      const oldHeight = this.canvas.height;

      this.canvas.width = oldWidth * ratio;
      this.canvas.height = oldHeight * ratio;

      this.canvas.style.width = oldWidth + 'px';
      this.canvas.style.height = oldHeight + 'px';

      this.context.scale(ratio, ratio);
    }
  }

  /**
   * Update performance metrics
   */
  private updatePerformanceMetrics(timestamp: number, frameTime: number): void {
    this.performanceMetrics.frameTime = frameTime;
    this.performanceMetrics.lastFrameTimestamp = timestamp;

    // Calculate FPS (smoothed over multiple frames)
    const deltaTime = timestamp - this.performanceMetrics.lastFrameTimestamp;
    if (deltaTime > 0) {
      const currentFps = 1000 / deltaTime;
      this.performanceMetrics.fps =
        this.performanceMetrics.fps * 0.9 + currentFps * 0.1;
    }
  }

  /**
   * Adjust color opacity
   */
  private adjustColorOpacity(color: string, opacity: number): string {
    // Simple implementation - convert hex to rgba
    if (color.startsWith('#')) {
      const hex = color.slice(1);
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    }
    return color;
  }

  /**
   * Create standardized error object
   */
  private createError(message: string, code: string): AppError {
    return {
      name: 'CanvasRenderingError',
      message,
      type: 'canvas_rendering' as any,
      code,
      timestamp: Date.now(),
    };
  }

  /**
   * Dispose of resources and cleanup
   */
  public dispose(): void {
    this.stopRendering();
    this.canvas = null;
    this.context = null;
  }
}

/**
 * Singleton instance for global access
 */
export const canvasRenderingService = new CanvasRenderingService();
