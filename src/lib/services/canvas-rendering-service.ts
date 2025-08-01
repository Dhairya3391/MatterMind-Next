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
  showSelectionIndicators: boolean;
  showHoverStates: boolean;
}

/**
 * Visual feedback state for objects
 */
export interface VisualFeedbackState {
  selectedObjectIds: string[];
  hoveredObjectId: string | null;
  creationPreview?: {
    isActive: boolean;
    type: string;
    startPosition: Position;
    currentPosition: Position;
  };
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
    showSelectionIndicators: true,
    showHoverStates: true,
  };
  private visualFeedbackState: VisualFeedbackState = {
    selectedObjectIds: [],
    hoveredObjectId: null,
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
  private isMobileOptimized = false;

  /**
   * Initialize the canvas rendering service
   */
  public initialize(canvas: HTMLCanvasElement): Result<void> {
    try {
      // Return success if already initialized with the same canvas
      if (this.canvas === canvas && this.context) {
        console.log(
          'Canvas rendering service already initialized with same canvas'
        );
        return { success: true, data: undefined };
      }

      // Stop any existing rendering before reinitializing
      if (this.isRendering) {
        console.log('Stopping existing rendering before reinitializing');
        this.stopRendering();
      }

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

      console.log('Canvas rendering service initialized successfully');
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
   * Update visual feedback state
   */
  public setVisualFeedbackState(state: Partial<VisualFeedbackState>): void {
    this.visualFeedbackState = { ...this.visualFeedbackState, ...state };
  }

  /**
   * Get current visual feedback state
   */
  public getVisualFeedbackState(): VisualFeedbackState {
    return { ...this.visualFeedbackState };
  }

  /**
   * Start the rendering loop
   */
  public startRendering(
    getObjects: () => PhysicsObject[],
    onFrame?: (metrics: PerformanceMetrics) => void
  ): Result<void> {
    try {
      if (!this.context || !this.canvas) {
        return {
          success: false,
          error: this.createError(
            'Canvas not initialized',
            'CANVAS_NOT_INITIALIZED'
          ),
        };
      }

      if (this.isRendering) {
        console.log('Rendering already started, returning success');
        return { success: true, data: undefined };
      }

      console.log('Starting canvas rendering loop');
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

          // Render visual feedback overlays
          this.renderVisualFeedback(objects);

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
      if (!this.isRendering) {
        console.log('Rendering already stopped');
        return { success: true, data: undefined };
      }

      console.log('Stopping canvas rendering loop');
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
      this.renderVisualFeedback(objects);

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
   * Enable or disable mobile optimizations
   */
  public setMobileOptimization(enabled: boolean): void {
    this.isMobileOptimized = enabled;

    // Apply mobile-specific optimizations
    if (enabled) {
      // Reduce frame rate on mobile for better battery life
      this.setFrameRateLimit(30);

      // Simplify rendering for better performance
      this.setRenderingOptions({
        showVelocityVectors: false,
        showBounds: false,
        showConstraints: false,
        wireframe: false,
        showDebugInfo: false,
      });
    } else {
      // Reset to desktop defaults
      this.setFrameRateLimit(60);
    }
  }

  /**
   * Check if mobile optimization is enabled
   */
  public isMobileOptimizationEnabled(): boolean {
    return this.isMobileOptimized;
  }

  /**
   * Set viewport configuration directly
   */
  public setViewport(config: Partial<ViewportConfig>): Result<void> {
    try {
      // Apply valid properties from config
      if (config.x !== undefined) this.viewport.x = config.x;
      if (config.y !== undefined) this.viewport.y = config.y;
      if (config.width !== undefined) this.viewport.width = config.width;
      if (config.height !== undefined) this.viewport.height = config.height;

      // Clamp scale to limits
      if (config.scale !== undefined) {
        this.viewport.scale = Math.max(
          this.viewport.minScale,
          Math.min(this.viewport.maxScale, config.scale)
        );
      }

      // Update scale limits if provided
      if (config.minScale !== undefined)
        this.viewport.minScale = config.minScale;
      if (config.maxScale !== undefined)
        this.viewport.maxScale = config.maxScale;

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
   * Handle resize with viewport and object position preservation
   */
  public handleResize(
    newWidth: number,
    newHeight: number,
    preserveViewport = true
  ): Result<void> {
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

      const oldViewport = { ...this.viewport };

      // Update canvas and viewport dimensions
      const resizeResult = this.resize(newWidth, newHeight);
      if (!resizeResult.success) {
        return resizeResult;
      }

      // Preserve viewport state if requested
      if (preserveViewport && oldViewport.width > 0 && oldViewport.height > 0) {
        // Calculate how the viewport should adjust to maintain the same view
        const widthRatio = newWidth / oldViewport.width;
        const heightRatio = newHeight / oldViewport.height;

        // Keep the same center point and scale
        // The coordinate system will automatically adjust to the new canvas size
        console.log('Preserving viewport during resize', {
          oldViewport,
          newDimensions: { width: newWidth, height: newHeight },
          ratios: { width: widthRatio, height: heightRatio },
        });
      }

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to handle resize: ${error}`,
          'RESIZE_HANDLING_FAILED'
        ),
      };
    }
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

      // Store old viewport dimensions for coordinate system preservation
      const oldViewport = { ...this.viewport };

      // Update canvas dimensions
      this.canvas.width = width;
      this.canvas.height = height;

      // Update viewport dimensions
      this.viewport.width = width;
      this.viewport.height = height;

      // Preserve coordinate system by maintaining the same world-to-screen ratio
      // This ensures objects stay in the same relative positions
      if (oldViewport.width > 0 && oldViewport.height > 0) {
        // Calculate scale factors
        const scaleX = width / oldViewport.width;
        const scaleY = height / oldViewport.height;

        // Use the smaller scale factor to maintain aspect ratio
        const scaleFactor = Math.min(scaleX, scaleY);

        // Only adjust if the scale factor is reasonable
        if (scaleFactor > 0.1 && scaleFactor < 10) {
          // Keep the viewport center the same, but adjust scale if needed
          // This maintains the same view of the world while adapting to new canvas size
          console.log('Preserving coordinate system during resize', {
            oldSize: { width: oldViewport.width, height: oldViewport.height },
            newSize: { width, height },
            scaleFactor,
          });
        }
      }

      // Configure for high DPI displays
      this.configureHighDPI();

      console.log('Canvas resized successfully', {
        width,
        height,
        viewport: this.viewport,
      });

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
    if (!this.context || !this.canvas) {
      console.warn('Canvas context not available for clearing');
      return;
    }

    try {
      this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);

      // Set background color
      this.context.fillStyle = '#1a1a1a';
      this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
    } catch (error) {
      console.error('Error clearing canvas:', error);
    }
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

    const { body, material, id } = obj;
    const isSleeping = body.isSleeping;
    const isSelected = this.visualFeedbackState.selectedObjectIds.includes(id);
    const isHovered = this.visualFeedbackState.hoveredObjectId === id;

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

    // Adjust for hover state
    if (isHovered && this.renderingOptions.showHoverStates) {
      fillColor = this.adjustColorBrightness(fillColor, 1.2);
      strokeColor = '#FFD700'; // Gold color for hover
    }

    // Adjust for selection state
    if (isSelected && this.renderingOptions.showSelectionIndicators) {
      strokeColor = '#00BFFF'; // Deep sky blue for selection
    }

    // Adjust for sleeping objects
    if (isSleeping && this.renderingOptions.showSleeping) {
      fillColor = this.adjustColorOpacity(fillColor, 0.5);
      if (!isSelected && !isHovered) {
        strokeColor = this.adjustColorOpacity(strokeColor, 0.5);
      }
    }

    // Wireframe mode
    if (this.renderingOptions.wireframe) {
      this.context.fillStyle = 'transparent';
      this.context.strokeStyle = strokeColor;
      this.context.lineWidth = isSelected ? 3 : isHovered ? 2 : 1;
    } else {
      this.context.fillStyle = fillColor;
      this.context.strokeStyle = strokeColor;
      this.context.lineWidth = isSelected ? 3 : isHovered ? 2 : 1;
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
   * Adjust color brightness
   */
  private adjustColorBrightness(color: string, factor: number): string {
    if (color.startsWith('#')) {
      const hex = color.slice(1);
      const r = Math.min(
        255,
        Math.floor(parseInt(hex.slice(0, 2), 16) * factor)
      );
      const g = Math.min(
        255,
        Math.floor(parseInt(hex.slice(2, 4), 16) * factor)
      );
      const b = Math.min(
        255,
        Math.floor(parseInt(hex.slice(4, 6), 16) * factor)
      );
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }
    return color;
  }

  /**
   * Render visual feedback overlays (selection indicators, creation preview, etc.)
   */
  private renderVisualFeedback(objects: PhysicsObject[]): void {
    if (!this.context) return;

    this.context.save();

    // Apply viewport transformation
    this.context.translate(
      -this.viewport.x * this.viewport.scale + this.viewport.width / 2,
      -this.viewport.y * this.viewport.scale + this.viewport.height / 2
    );
    this.context.scale(this.viewport.scale, this.viewport.scale);

    // Render selection indicators
    if (this.renderingOptions.showSelectionIndicators) {
      this.renderSelectionIndicators(objects);
    }

    // Render creation preview
    if (this.visualFeedbackState.creationPreview?.isActive) {
      this.renderCreationPreview();
    }

    this.context.restore();
  }

  /**
   * Render selection indicators around selected objects
   */
  private renderSelectionIndicators(objects: PhysicsObject[]): void {
    if (!this.context) return;

    const selectedObjects = objects.filter((obj) =>
      this.visualFeedbackState.selectedObjectIds.includes(obj.id)
    );

    for (const obj of selectedObjects) {
      this.renderSelectionIndicator(obj);
    }
  }

  /**
   * Render selection indicator for a single object
   */
  private renderSelectionIndicator(obj: PhysicsObject): void {
    if (!this.context) return;

    const { body } = obj;
    const bounds = body.bounds;
    const padding = 8; // Padding around the object

    this.context.save();

    // Selection indicator style
    this.context.strokeStyle = '#00BFFF';
    this.context.lineWidth = 2;
    this.context.setLineDash([8, 4]);

    // Draw selection rectangle
    this.context.strokeRect(
      bounds.min.x - padding,
      bounds.min.y - padding,
      bounds.max.x - bounds.min.x + padding * 2,
      bounds.max.y - bounds.min.y + padding * 2
    );

    // Draw corner handles
    this.context.setLineDash([]);
    this.context.fillStyle = '#00BFFF';
    const handleSize = 6;
    const corners = [
      { x: bounds.min.x - padding, y: bounds.min.y - padding },
      { x: bounds.max.x + padding, y: bounds.min.y - padding },
      { x: bounds.max.x + padding, y: bounds.max.y + padding },
      { x: bounds.min.x - padding, y: bounds.max.y + padding },
    ];

    for (const corner of corners) {
      this.context.fillRect(
        corner.x - handleSize / 2,
        corner.y - handleSize / 2,
        handleSize,
        handleSize
      );
    }

    this.context.restore();
  }

  /**
   * Render creation preview
   */
  private renderCreationPreview(): void {
    if (!this.context || !this.visualFeedbackState.creationPreview) return;

    const { startPosition, currentPosition, type } =
      this.visualFeedbackState.creationPreview;

    this.context.save();

    // Preview style
    this.context.strokeStyle = '#FFD700';
    this.context.fillStyle = 'rgba(255, 215, 0, 0.2)';
    this.context.lineWidth = 2;
    this.context.setLineDash([4, 4]);

    // Calculate preview dimensions
    const centerX = (startPosition.x + currentPosition.x) / 2;
    const centerY = (startPosition.y + currentPosition.y) / 2;
    const width = Math.abs(currentPosition.x - startPosition.x);
    const height = Math.abs(currentPosition.y - startPosition.y);

    // Render preview based on type
    switch (type) {
      case 'rectangle':
        this.context.fillRect(
          centerX - width / 2,
          centerY - height / 2,
          width,
          height
        );
        this.context.strokeRect(
          centerX - width / 2,
          centerY - height / 2,
          width,
          height
        );
        break;

      case 'circle':
        const radius = Math.min(width, height) / 2;
        this.context.beginPath();
        this.context.arc(centerX, centerY, radius, 0, Math.PI * 2);
        this.context.fill();
        this.context.stroke();
        break;

      default:
        // Default to rectangle for other shapes
        this.context.fillRect(
          centerX - width / 2,
          centerY - height / 2,
          width,
          height
        );
        this.context.strokeRect(
          centerX - width / 2,
          centerY - height / 2,
          width,
          height
        );
        break;
    }

    this.context.restore();
  }

  /**
   * Create standardized error object
   */
  private createError(message: string, code: string): AppError {
    return {
      name: 'CanvasRenderingError',
      message,
      type: 'canvas_rendering' as const,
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
