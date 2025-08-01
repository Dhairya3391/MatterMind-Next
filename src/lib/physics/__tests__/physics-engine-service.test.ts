/**
 * Unit tests for PhysicsEngineService
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { PhysicsEngineService } from '../physics-engine-service';
import type { ObjectConfig, MaterialType } from '@/lib/types/physics';
import type { AppError } from '@/lib/types/common';

describe('PhysicsEngineService', () => {
  let service: PhysicsEngineService;

  beforeEach(() => {
    service = new PhysicsEngineService();
    vi.clearAllMocks();
  });

  afterEach(() => {
    service.dispose();
  });

  describe('Initialization', () => {
    it('should initialize successfully with default config', () => {
      const result = service.initialize();

      expect(result.success).toBe(true);
      expect(service.getEngine()).toBeTruthy();
    });

    it('should initialize with custom config', () => {
      const customConfig = {
        gravity: { x: 0, y: 0.5 },
        enableSleeping: false,
      };

      const result = service.initialize(customConfig);

      expect(result.success).toBe(true);
    });

    it('should handle multiple initialization calls gracefully', () => {
      const firstResult = service.initialize();
      const secondResult = service.initialize();

      expect(firstResult.success).toBe(true);
      expect(secondResult.success).toBe(true);
    });
  });

  describe('Object Creation', () => {
    beforeEach(() => {
      service.initialize();
    });

    it('should create a rectangle object successfully', () => {
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'wood' as MaterialType,
        properties: {
          position: { x: 100, y: 100 },
          size: { width: 50, height: 30 },
        },
      };

      const result = service.createObject(config);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.type).toBe('rectangle');
        expect(result.data.material).toBe('wood');
        expect(result.data.id).toBeTruthy();
        expect(result.data.createdAt).toBeTruthy();
      }
    });

    it('should create a circle object successfully', () => {
      const config: ObjectConfig = {
        type: 'circle',
        material: 'metal' as MaterialType,
        properties: {
          position: { x: 200, y: 200 },
          size: { width: 40, height: 40 },
        },
      };

      const result = service.createObject(config);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.type).toBe('circle');
        expect(result.data.material).toBe('metal');
      }
    });

    it('should apply material properties correctly', () => {
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'rubber' as MaterialType,
        properties: {},
      };

      const result = service.createObject(config);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.properties.density).toBe(0.9);
        expect(result.data.properties.friction).toBe(0.8);
        expect(result.data.properties.restitution).toBe(0.9);
      }
    });

    it('should fail to create object without initialized engine', () => {
      const uninitializedService = new PhysicsEngineService();
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'wood' as MaterialType,
        properties: {},
      };

      const result = uninitializedService.createObject(config);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result.error as AppError).code).toBe('ENGINE_NOT_INITIALIZED');
      }
    });

    it('should validate object configuration', () => {
      const invalidConfig: ObjectConfig = {
        type: 'invalid' as never,
        material: 'wood' as MaterialType,
        properties: {
          size: { width: -10, height: 20 },
          density: 150,
          friction: 2,
        },
      };

      const result = service.createObject(invalidConfig);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result.error as AppError).code).toBe('VALIDATION_FAILED');
      }
    });
  });

  describe('Object Management', () => {
    beforeEach(() => {
      service.initialize();
    });

    it('should track created objects', () => {
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'wood' as MaterialType,
        properties: {},
      };

      const result = service.createObject(config);
      expect(result.success).toBe(true);

      const objects = service.getObjects();
      expect(objects).toHaveLength(1);

      if (result.success) {
        const retrievedObject = service.getObject(result.data.id);
        expect(retrievedObject).toBeTruthy();
        expect(retrievedObject?.id).toBe(result.data.id);
      }
    });

    it('should remove objects successfully', () => {
      const config: ObjectConfig = {
        type: 'circle',
        material: 'metal' as MaterialType,
        properties: {},
      };

      const createResult = service.createObject(config);
      expect(createResult.success).toBe(true);

      if (createResult.success) {
        const removeResult = service.removeObject(createResult.data.id);
        expect(removeResult.success).toBe(true);

        const objects = service.getObjects();
        expect(objects).toHaveLength(0);

        const retrievedObject = service.getObject(createResult.data.id);
        expect(retrievedObject).toBeUndefined();
      }
    });

    it('should fail to remove non-existent object', () => {
      const result = service.removeObject('non-existent-id');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result.error as AppError).code).toBe('OBJECT_NOT_FOUND');
      }
    });
  });

  describe('Simulation Controls', () => {
    beforeEach(() => {
      service.initialize();
    });

    it('should start simulation successfully', () => {
      const result = service.start();

      expect(result.success).toBe(true);

      const state = service.getSimulationState();
      expect(state.isRunning).toBe(true);
      expect(state.isPaused).toBe(false);
    });

    it('should stop simulation successfully', () => {
      service.start();
      const result = service.stop();

      expect(result.success).toBe(true);

      const state = service.getSimulationState();
      expect(state.isRunning).toBe(false);
      expect(state.isPaused).toBe(false);
    });

    it('should fail to start already running simulation', () => {
      service.start();
      const result = service.start();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result.error as AppError).code).toBe('ALREADY_RUNNING');
      }
    });

    it('should pause simulation successfully', () => {
      service.start();
      const result = service.pause();

      expect(result.success).toBe(true);

      const state = service.getSimulationState();
      expect(state.isRunning).toBe(true);
      expect(state.isPaused).toBe(true);
    });

    it('should resume simulation successfully', () => {
      service.start();
      service.pause();
      const result = service.resume();

      expect(result.success).toBe(true);

      const state = service.getSimulationState();
      expect(state.isRunning).toBe(true);
      expect(state.isPaused).toBe(false);
    });

    it('should fail to pause when not running', () => {
      const result = service.pause();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result.error as AppError).code).toBe('NOT_RUNNING');
      }
    });

    it('should fail to resume when not paused', () => {
      service.start();
      const result = service.resume();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result.error as AppError).code).toBe('NOT_PAUSED');
      }
    });

    it('should handle pause when already paused', () => {
      service.start();
      service.pause();
      const result = service.pause();

      expect(result.success).toBe(true);

      const state = service.getSimulationState();
      expect(state.isPaused).toBe(true);
    });

    it('should reset simulation successfully', () => {
      // Create some objects
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'wood' as MaterialType,
        properties: {},
      };

      service.createObject(config);
      service.createObject(config);
      service.start();

      const resetResult = service.reset();

      expect(resetResult.success).toBe(true);

      const objects = service.getObjects();
      expect(objects).toHaveLength(0);

      const state = service.getSimulationState();
      expect(state.isRunning).toBe(false);
    });
  });

  describe('Gravity Control', () => {
    beforeEach(() => {
      service.initialize();
    });

    it('should update gravity successfully', () => {
      const newGravity = { x: 0.5, y: 0.8 };
      const result = service.setGravity(newGravity);

      expect(result.success).toBe(true);

      const engine = service.getEngine();
      expect(engine?.gravity.x).toBe(0.5);
      expect(engine?.gravity.y).toBe(0.8);
    });

    it('should fail to set gravity without initialized engine', () => {
      const uninitializedService = new PhysicsEngineService();
      const result = uninitializedService.setGravity({ x: 0, y: 1 });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect((result.error as AppError).code).toBe('ENGINE_NOT_INITIALIZED');
      }
    });
  });

  describe('Resource Management', () => {
    it('should dispose resources properly', () => {
      service.initialize();

      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'wood' as MaterialType,
        properties: {},
      };

      service.createObject(config);
      service.start();

      // Should not throw
      expect(() => service.dispose()).not.toThrow();

      // Should clear state
      expect(service.getEngine()).toBeNull();
      expect(service.getObjects()).toHaveLength(0);

      const state = service.getSimulationState();
      expect(state.isRunning).toBe(false);
    });

    it('should handle disposal gracefully even with errors', () => {
      service.initialize();

      // Mock an error during disposal
      const engine = service.getEngine();
      if (engine) {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        // Force an error by setting engine to invalid state
        (engine as unknown as { world: null }).world = null;
      }

      expect(() => service.dispose()).not.toThrow();
    });
  });

  describe('Validation', () => {
    beforeEach(() => {
      service.initialize();
    });

    it('should validate object types', () => {
      const validTypes = [
        'rectangle',
        'circle',
        'polygon',
        'triangle',
        'pentagon',
        'star',
        'rope',
      ];

      validTypes.forEach((type) => {
        const config: ObjectConfig = {
          type: type as ObjectConfig['type'],
          material: 'wood' as MaterialType,
          properties: {},
        };

        const result = service.createObject(config);
        expect(result.success).toBe(true);
      });
    });

    it('should validate material types', () => {
      const validMaterials = ['wood', 'metal', 'rubber', 'plastic', 'stone'];

      validMaterials.forEach((material) => {
        const config: ObjectConfig = {
          type: 'rectangle',
          material: material as MaterialType,
          properties: {},
        };

        const result = service.createObject(config);
        expect(result.success).toBe(true);
      });
    });

    it('should validate property ranges', () => {
      const invalidConfigs = [
        {
          type: 'rectangle' as const,
          material: 'wood' as MaterialType,
          properties: { size: { width: -10, height: 20 } },
        },
        {
          type: 'rectangle' as const,
          material: 'wood' as MaterialType,
          properties: { density: -1 },
        },
        {
          type: 'rectangle' as const,
          material: 'wood' as MaterialType,
          properties: { friction: 2 },
        },
        {
          type: 'rectangle' as const,
          material: 'wood' as MaterialType,
          properties: { restitution: -0.5 },
        },
      ];

      invalidConfigs.forEach((config) => {
        const result = service.createObject(config);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect((result.error as AppError).code).toBe('VALIDATION_FAILED');
        }
      });
    });
  });
});
