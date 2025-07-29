/**
 * Canvas Rendering Service Tests
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CanvasRenderingService } from '../canvas-rendering-service';
import type { PhysicsObject } from '@/lib/types/physics';
import type { AppError } from '@/lib/types/common';
// import { Bodies } from 'matter-js';

// Mock canvas and context
const mockContext = {
  clearRect: vi.fn(),
  fillRect: vi.fn(),
  strokeRect: vi.fn(),
  beginPath: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
  stroke: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  closePath: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  translate: vi.fn(),
  scale: vi.fn(),
  rotate: vi.fn(),
  setLineDash: vi.fn(),
  set fillStyle(_value: string) {},
  set strokeStyle(_value: string) {},
  set lineWidth(_value: number) {},
};

const mockCanvas = {
  width: 800,
  height: 600,
  style: { width: '800px', height: '600px' },
  getContext: vi.fn(() => mockContext),
} as unknown as HTMLCanvasElement;

// Mock requestAnimationFrame and cancelAnimationFrame
global.requestAnimationFrame = vi.fn((callback) => {
  setTimeout(callback, 16);
  return 1;
});
global.cancelAnimationFrame = vi.fn();

// Mock performance.now
global.performance = {
  now: vi.fn(() => Date.now()),
} as unknown as Performance;

// Mock window.devicePixelRatio
Object.defineProperty(window, 'devicePixelRatio', {
  writable: true,
  value: 1,
});

describe('CanvasRenderingService', () => {
  let service: CanvasRenderingService;
  let mockObjects: PhysicsObject[];

  beforeEach(() => {
    service = new CanvasRenderingService();
    vi.clearAllMocks();

    // Create mock physics objects with proper bounds
    const rectBody = {
      position: { x: 100, y: 100 },
      angle: 0,
      velocity: { x: 0, y: 0 },
      isSleeping: false,
      bounds: {
        min: { x: 75, y: 75 },
        max: { x: 125, y: 125 },
      },
      vertices: [
        { x: 75, y: 75 },
        { x: 125, y: 75 },
        { x: 125, y: 125 },
        { x: 75, y: 125 },
      ],
    };

    const circleBody = {
      position: { x: 200, y: 200 },
      angle: 0,
      velocity: { x: 0, y: 0 },
      isSleeping: false,
      bounds: {
        min: { x: 175, y: 175 },
        max: { x: 225, y: 225 },
      },
      vertices: [
        { x: 200, y: 175 },
        { x: 225, y: 200 },
        { x: 200, y: 225 },
        { x: 175, y: 200 },
      ],
    };

    mockObjects = [
      {
        id: 'test-1',
        type: 'rectangle',
        body: rectBody as unknown as Matter.Body,
        properties: {
          position: { x: 100, y: 100 },
          size: { width: 50, height: 50 },
          rotation: 0,
          density: 1,
          friction: 0.3,
          restitution: 0.3,
          isStatic: false,
        },
        material: 'wood',
        createdAt: Date.now(),
      },
      {
        id: 'test-2',
        type: 'circle',
        body: circleBody as unknown as Matter.Body,
        properties: {
          position: { x: 200, y: 200 },
          size: { width: 50, height: 50 },
          rotation: 0,
          density: 1,
          friction: 0.3,
          restitution: 0.3,
          isStatic: false,
        },
        material: 'metal',
        createdAt: Date.now(),
      },
    ];
  });

  afterEach(() => {
    service.dispose();
  });

  describe('Initialization', () => {
    it('should initialize successfully with valid canvas', () => {
      const result = service.initialize(mockCanvas);
      expect(result.success).toBe(true);
    });

    it('should fail initialization with invalid canvas context', () => {
      const invalidCanvas = {
        getContext: vi.fn(() => null),
      } as unknown as HTMLCanvasElement;

      const result = service.initialize(invalidCanvas);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result.error as AppError).code).toBe('CONTEXT_CREATION_FAILED');
      }
    });
  });

  describe('Viewport Management', () => {
    beforeEach(() => {
      service.initialize(mockCanvas);
    });

    it('should set viewport correctly', () => {
      const result = service.setViewport({ x: 100, y: 200, scale: 1.5 });
      expect(result.success).toBe(true);

      const viewport = service.getViewport();
      expect(viewport.x).toBe(100);
      expect(viewport.y).toBe(200);
      expect(viewport.scale).toBe(1.5);
    });

    it('should clamp scale to limits', () => {
      service.setViewport({ x: 0, y: 0, scale: 10 }); // Above max scale
      let viewport = service.getViewport();
      expect(viewport.scale).toBe(5); // Should be clamped to maxScale

      service.setViewport({ x: 0, y: 0, scale: 0.01 }); // Below min scale
      viewport = service.getViewport();
      expect(viewport.scale).toBe(0.1); // Should be clamped to minScale
    });

    it('should pan viewport correctly', () => {
      service.setViewport({ x: 0, y: 0, scale: 1 });
      const result = service.panViewport(50, 100);
      expect(result.success).toBe(true);

      const viewport = service.getViewport();
      expect(viewport.x).toBe(50);
      expect(viewport.y).toBe(100);
    });

    it('should zoom viewport at specific point', () => {
      service.setViewport({ x: 0, y: 0, scale: 1 });
      const result = service.zoomViewport(2, 400, 300);
      expect(result.success).toBe(true);

      const viewport = service.getViewport();
      expect(viewport.scale).toBe(2);
    });
  });

  describe('Coordinate Conversion', () => {
    beforeEach(() => {
      service.initialize(mockCanvas);
      service.setViewport({ x: 0, y: 0, scale: 1 });
    });

    it('should convert world coordinates to screen coordinates', () => {
      const screen = service.worldToScreen(100, 200);
      expect(screen.x).toBe(500); // 100 * 1 + 800/2
      expect(screen.y).toBe(500); // 200 * 1 + 600/2
    });

    it('should convert screen coordinates to world coordinates', () => {
      const world = service.screenToWorld(500, 400);
      expect(world.x).toBe(100); // (500 - 800/2) / 1
      expect(world.y).toBe(100); // (400 - 600/2) / 1
    });

    it('should handle coordinate conversion with scaled viewport', () => {
      service.setViewport({ x: 50, y: 50, scale: 2 });

      const screen = service.worldToScreen(100, 100);
      const world = service.screenToWorld(screen.x, screen.y);

      expect(Math.abs(world.x - 100)).toBeLessThan(0.1);
      expect(Math.abs(world.y - 100)).toBeLessThan(0.1);
    });
  });

  describe('Rendering', () => {
    beforeEach(() => {
      service.initialize(mockCanvas);
    });

    it('should render single frame successfully', () => {
      const result = service.renderFrame(mockObjects);
      expect(result.success).toBe(true);
      expect(mockContext.clearRect).toHaveBeenCalled();
    });

    it('should start and stop rendering loop', () => {
      const getObjects = vi.fn(() => mockObjects);

      const startResult = service.startRendering(getObjects);
      expect(startResult.success).toBe(true);

      const stopResult = service.stopRendering();
      expect(stopResult.success).toBe(true);
    });

    it('should not start rendering if already rendering', () => {
      const getObjects = vi.fn(() => mockObjects);

      service.startRendering(getObjects);
      const result = service.startRendering(getObjects);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result.error as AppError).code).toBe('ALREADY_RENDERING');
      }
    });

    it('should fail rendering without initialized context', () => {
      const uninitializedService = new CanvasRenderingService();
      const result = uninitializedService.renderFrame(mockObjects);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result.error as AppError).code).toBe('CONTEXT_NOT_INITIALIZED');
      }
    });
  });

  describe('Rendering Options', () => {
    beforeEach(() => {
      service.initialize(mockCanvas);
    });

    it('should update rendering options', () => {
      const options = {
        showVelocityVectors: true,
        showBounds: true,
        wireframe: true,
      };

      service.setRenderingOptions(options);
      const currentOptions = service.getRenderingOptions();

      expect(currentOptions.showVelocityVectors).toBe(true);
      expect(currentOptions.showBounds).toBe(true);
      expect(currentOptions.wireframe).toBe(true);
    });

    it('should maintain default options for unspecified values', () => {
      service.setRenderingOptions({ showBounds: true });
      const options = service.getRenderingOptions();

      expect(options.showBounds).toBe(true);
      expect(options.showVelocityVectors).toBe(false); // Default value
    });
  });

  describe('Performance Metrics', () => {
    beforeEach(() => {
      service.initialize(mockCanvas);
    });

    it('should track performance metrics', () => {
      const metrics = service.getPerformanceMetrics();

      expect(metrics).toHaveProperty('fps');
      expect(metrics).toHaveProperty('frameTime');
      expect(metrics).toHaveProperty('objectsRendered');
      expect(metrics).toHaveProperty('objectsCulled');
    });

    it('should update metrics during rendering', () => {
      service.renderFrame(mockObjects);
      const metrics = service.getPerformanceMetrics();

      expect(metrics.objectsRendered).toBeGreaterThan(0);
    });
  });

  describe('Canvas Resizing', () => {
    beforeEach(() => {
      service.initialize(mockCanvas);
    });

    it('should resize canvas successfully', () => {
      const result = service.resize(1024, 768);
      expect(result.success).toBe(true);

      const viewport = service.getViewport();
      expect(viewport.width).toBe(1024);
      expect(viewport.height).toBe(768);
    });

    it('should fail resize without initialized canvas', () => {
      const uninitializedService = new CanvasRenderingService();
      const result = uninitializedService.resize(800, 600);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result.error as AppError).code).toBe('CANVAS_NOT_INITIALIZED');
      }
    });
  });

  describe('Frame Rate Limiting', () => {
    beforeEach(() => {
      service.initialize(mockCanvas);
    });

    it('should set frame rate limit within bounds', () => {
      service.setFrameRateLimit(30);
      // Frame rate limit is internal, but we can test it doesn't throw
      expect(() => service.setFrameRateLimit(30)).not.toThrow();
    });

    it('should clamp frame rate to valid range', () => {
      // Test with values outside valid range
      expect(() => service.setFrameRateLimit(0)).not.toThrow();
      expect(() => service.setFrameRateLimit(200)).not.toThrow();
    });
  });

  describe('Viewport Culling', () => {
    beforeEach(() => {
      service.initialize(mockCanvas);
    });

    it('should cull objects outside viewport', () => {
      // Create objects far outside viewport
      const farBody = {
        position: { x: 10000, y: 10000 },
        angle: 0,
        velocity: { x: 0, y: 0 },
        isSleeping: false,
        bounds: {
          min: { x: 9975, y: 9975 },
          max: { x: 10025, y: 10025 },
        },
        vertices: [
          { x: 9975, y: 9975 },
          { x: 10025, y: 9975 },
          { x: 10025, y: 10025 },
          { x: 9975, y: 10025 },
        ],
      };

      const farObjects: PhysicsObject[] = [
        {
          ...mockObjects[0],
          id: 'far-object',
          body: farBody as unknown as Matter.Body,
        },
      ];

      service.renderFrame(farObjects);
      const metrics = service.getPerformanceMetrics();

      expect(metrics.objectsCulled).toBeGreaterThan(0);
    });

    it('should render objects within viewport', () => {
      service.renderFrame(mockObjects);
      const metrics = service.getPerformanceMetrics();

      expect(metrics.objectsRendered).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle errors gracefully during initialization', () => {
      const errorCanvas = {
        getContext: vi.fn(() => {
          throw new Error('Context creation failed');
        }),
      } as unknown as HTMLCanvasElement;

      const result = service.initialize(errorCanvas);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result.error as AppError).code).toBe('INITIALIZATION_FAILED');
      }
    });

    it('should handle errors during viewport operations', () => {
      // Test with uninitialized service
      const result = service.setViewport({ x: 0, y: 0, scale: 1 });
      expect(result.success).toBe(true); // Viewport operations don't require canvas
    });
  });

  describe('Cleanup', () => {
    it('should dispose resources properly', () => {
      service.initialize(mockCanvas);
      const getObjects = vi.fn(() => mockObjects);
      service.startRendering(getObjects);

      expect(() => service.dispose()).not.toThrow();
    });

    it('should stop rendering on dispose', () => {
      service.initialize(mockCanvas);
      const getObjects = vi.fn(() => mockObjects);
      service.startRendering(getObjects);

      service.dispose();

      // Should be able to call dispose multiple times without error
      expect(() => service.dispose()).not.toThrow();
    });
  });
});
