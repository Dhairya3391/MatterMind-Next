/**
 * ViewportManager - Manages canvas viewport state and coordinate transformations
 * Handles viewport bounds, coordinate conversions, and auto-pan functionality
 */

import { Position, Size } from '@/lib/types';

export interface ViewportBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  center: Position;
}

export interface ViewportState {
  center: Position;
  zoom: number;
  canvasSize: Size;
  bounds: ViewportBounds;
}

class ViewportManager {
  private state: ViewportState = {
    center: { x: 0, y: 0 },
    zoom: 1,
    canvasSize: { width: 800, height: 600 },
    bounds: {
      left: -400,
      right: 400,
      top: -300,
      bottom: 300,
      width: 800,
      height: 600,
      center: { x: 0, y: 0 },
    },
  };

  private canvas: HTMLCanvasElement | null = null;
  private animationId: number | null = null;

  /**
   * Initialize viewport manager with canvas reference
   */
  initialize(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.updateCanvasSize();
  }

  /**
   * Update canvas size and recalculate viewport bounds with pixel ratio consideration
   */
  updateCanvasSize(): void {
    if (!this.canvas) return;

    const devicePixelRatio = window.devicePixelRatio || 1;

    // Use the actual canvas dimensions (which account for pixel ratio)
    const newSize = {
      width: this.canvas.width / devicePixelRatio,
      height: this.canvas.height / devicePixelRatio,
    };

    // Only update if size actually changed
    if (
      newSize.width !== this.state.canvasSize.width ||
      newSize.height !== this.state.canvasSize.height
    ) {
      console.log('Canvas size updated:', {
        oldSize: this.state.canvasSize,
        newSize,
        devicePixelRatio,
        canvasDimensions: {
          width: this.canvas.width,
          height: this.canvas.height,
        },
      });

      this.state.canvasSize = newSize;
      this.updateViewportBounds();
    }
  }

  /**
   * Update viewport bounds based on current center, zoom, and canvas size
   */
  private updateViewportBounds(): void {
    const { center, zoom, canvasSize } = this.state;
    const halfWidth = canvasSize.width / 2 / zoom;
    const halfHeight = canvasSize.height / 2 / zoom;

    this.state.bounds = {
      left: center.x - halfWidth,
      right: center.x + halfWidth,
      top: center.y - halfHeight,
      bottom: center.y + halfHeight,
      width: halfWidth * 2,
      height: halfHeight * 2,
      center: { ...center },
    };
  }

  /**
   * Get current viewport bounds
   */
  getViewportBounds(): ViewportBounds {
    return { ...this.state.bounds };
  }

  /**
   * Get current viewport state
   */
  getViewportState(): ViewportState {
    return {
      center: { ...this.state.center },
      zoom: this.state.zoom,
      canvasSize: { ...this.state.canvasSize },
      bounds: { ...this.state.bounds },
    };
  }

  /**
   * Set viewport center position
   */
  setViewportCenter(position: Position): void {
    this.state.center = { ...position };
    this.updateViewportBounds();
  }

  /**
   * Set viewport zoom level
   */
  setViewportZoom(zoom: number): void {
    this.state.zoom = Math.max(0.1, Math.min(5, zoom));
    this.updateViewportBounds();
  }

  /**
   * Convert screen coordinates to world coordinates with proper pixel ratio handling
   */
  screenToWorld(screenPos: Position): Position {
    if (!this.canvas) return screenPos;

    // Handle test scenarios where getBoundingClientRect might not be available
    let rect = { left: 0, top: 0 };
    if (typeof this.canvas.getBoundingClientRect === 'function') {
      rect = this.canvas.getBoundingClientRect();
    }

    const { center, zoom, canvasSize } = this.state;
    const devicePixelRatio = window.devicePixelRatio || 1;

    // Convert screen position to canvas-relative position
    const canvasX = (screenPos.x - rect.left) * devicePixelRatio;
    const canvasY = (screenPos.y - rect.top) * devicePixelRatio;

    // Convert to world coordinates using the viewport transformation
    const worldX = center.x + (canvasX - canvasSize.width / 2) / zoom;
    const worldY = center.y + (canvasY - canvasSize.height / 2) / zoom;

    return { x: worldX, y: worldY };
  }

  /**
   * Convert world coordinates to screen coordinates with proper pixel ratio handling
   */
  worldToScreen(worldPos: Position): Position {
    if (!this.canvas) return worldPos;

    // Handle test scenarios where getBoundingClientRect might not be available
    let rect = { left: 0, top: 0 };
    if (typeof this.canvas.getBoundingClientRect === 'function') {
      rect = this.canvas.getBoundingClientRect();
    }

    const { center, zoom, canvasSize } = this.state;
    const devicePixelRatio = window.devicePixelRatio || 1;

    // Convert world coordinates to canvas coordinates using the viewport transformation
    const canvasX = (worldPos.x - center.x) * zoom + canvasSize.width / 2;
    const canvasY = (worldPos.y - center.y) * zoom + canvasSize.height / 2;

    // Convert to screen coordinates with pixel ratio correction
    const screenX = canvasX / devicePixelRatio + rect.left;
    const screenY = canvasY / devicePixelRatio + rect.top;

    return { x: screenX, y: screenY };
  }

  /**
   * Check if a position is visible within the current viewport
   */
  isPositionVisible(position: Position, margin: number = 0): boolean {
    const bounds = this.state.bounds;
    return (
      position.x >= bounds.left - margin &&
      position.x <= bounds.right + margin &&
      position.y >= bounds.top - margin &&
      position.y <= bounds.bottom + margin
    );
  }

  /**
   * Ensure a position is visible by panning the viewport if necessary
   */
  ensurePositionVisible(position: Position, animated: boolean = true): void {
    if (this.isPositionVisible(position)) return;

    if (animated) {
      this.panToPosition(position, true);
    } else {
      this.setViewportCenter(position);
    }
  }

  /**
   * Pan viewport to show a specific position
   */
  panToPosition(position: Position, animated: boolean = false): void {
    if (animated) {
      this.animatePanTo(position);
    } else {
      this.setViewportCenter(position);
    }
  }

  /**
   * Animate pan to position
   */
  private animatePanTo(targetPosition: Position): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }

    const startPosition = { ...this.state.center };
    const startTime = performance.now();
    const duration = 500; // 500ms animation

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Easing function (ease-out)
      const easeOut = 1 - Math.pow(1 - progress, 3);

      const currentPosition = {
        x: startPosition.x + (targetPosition.x - startPosition.x) * easeOut,
        y: startPosition.y + (targetPosition.y - startPosition.y) * easeOut,
      };

      this.setViewportCenter(currentPosition);

      if (progress < 1) {
        this.animationId = requestAnimationFrame(animate);
      } else {
        this.animationId = null;
      }
    };

    this.animationId = requestAnimationFrame(animate);
  }

  /**
   * Reset viewport to default state
   */
  resetViewport(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    this.state.center = { x: 0, y: 0 };
    this.state.zoom = 1;
    this.updateViewportBounds();
  }

  /**
   * Get default position for new objects (viewport center)
   */
  getDefaultObjectPosition(): Position {
    return { ...this.state.center };
  }

  /**
   * Adjust position to ensure it's within viewport bounds
   */
  constrainPositionToViewport(position: Position, objectSize?: Size): Position {
    const bounds = this.state.bounds;
    const margin = objectSize
      ? Math.max(objectSize.width, objectSize.height) / 2
      : 50;

    return {
      x: Math.max(
        bounds.left + margin,
        Math.min(bounds.right - margin, position.x)
      ),
      y: Math.max(
        bounds.top + margin,
        Math.min(bounds.bottom - margin, position.y)
      ),
    };
  }

  /**
   * Handle device pixel ratio changes (for high-DPI display support)
   */
  handlePixelRatioChange(): void {
    if (!this.canvas) return;

    // Force canvas size recalculation when pixel ratio changes
    this.updateCanvasSize();
  }

  /**
   * Get current device pixel ratio
   */
  getDevicePixelRatio(): number {
    return window.devicePixelRatio || 1;
  }

  /**
   * Check if the current display is high-DPI
   */
  isHighDPI(): boolean {
    return this.getDevicePixelRatio() > 1;
  }

  /**
   * Dispose of resources
   */
  dispose(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    this.canvas = null;
  }
}

// Export singleton instance
export const viewportManager = new ViewportManager();
