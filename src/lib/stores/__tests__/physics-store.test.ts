/**
 * Tests for PhysicsStore
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { usePhysicsStore } from '../physics-store';
import { physicsEngineService } from '@/lib/physics/physics-engine-service';
import type { PhysicsObject, PhysicsEngineConfig } from '@/lib/types';

// Mock Matter.js
vi.mock('matter-js', () => ({
  Engine: {
    create: vi.fn(() => ({ world: { bodies: [] } })),
  },
  Body: {
    create: vi.fn(),
  },
  World: {
    add: vi.fn(),
    remove: vi.fn(),
    clear: vi.fn(),
  },
  Runner: {
    create: vi.fn(() => ({})),
    run: vi.fn(),
    stop: vi.fn(),
  },
}));

describe('PhysicsStore', () => {
  beforeEach(() => {
    // Reset physics engine service state
    try {
      physicsEngineService.stop();
    } catch {
      // Ignore errors if not running
    }

    // Reset store state before each test
    usePhysicsStore.setState({
      engine: null,
      engineConfig: {
        gravity: { x: 0, y: 1 },
        enableSleeping: true,
        constraintIterations: 2,
        positionIterations: 6,
        velocityIterations: 4,
      },
      objects: [],
      selectedObjects: [],
      simulation: {
        isRunning: false,
        isPaused: false,
        timeScale: 1,
        frameRate: 60,
      },
      loadingState: 'idle',
      error: null,
    });
  });

  describe('Engine Management', () => {
    it('should set engine', () => {
      const mockEngine = { world: { bodies: [] } } as unknown as Matter.Engine;
      const { setEngine } = usePhysicsStore.getState();

      setEngine(mockEngine);

      expect(usePhysicsStore.getState().engine).toBe(mockEngine);
    });

    it('should update engine config', () => {
      const { updateEngineConfig } = usePhysicsStore.getState();
      const newConfig: Partial<PhysicsEngineConfig> = {
        gravity: { x: 0.5, y: 0.8 },
        enableSleeping: false,
      };

      updateEngineConfig(newConfig);

      const state = usePhysicsStore.getState();
      expect(state.engineConfig.gravity).toEqual({ x: 0.5, y: 0.8 });
      expect(state.engineConfig.enableSleeping).toBe(false);
      expect(state.engineConfig.constraintIterations).toBe(2); // Should preserve existing values
    });
  });

  describe('Object Management', () => {
    const mockObject: PhysicsObject = {
      id: 'test-object-1',
      type: 'rectangle',
      body: {} as unknown as Matter.Body,
      properties: {
        position: { x: 100, y: 100 },
        size: { width: 50, height: 50 },
        rotation: 0,
        density: 1,
        friction: 0.3,
        restitution: 0.6,
        isStatic: false,
      },
      material: 'wood',
      createdAt: Date.now(),
    };

    it('should add object', () => {
      const { addObject } = usePhysicsStore.getState();

      addObject(mockObject);

      const state = usePhysicsStore.getState();
      expect(state.objects).toHaveLength(1);
      expect(state.objects[0]).toBe(mockObject);
      expect(state.error).toBeNull();
    });

    it('should remove object', () => {
      const { addObject, removeObject } = usePhysicsStore.getState();

      addObject(mockObject);
      removeObject(mockObject.id);

      const state = usePhysicsStore.getState();
      expect(state.objects).toHaveLength(0);
    });

    it('should remove object from selection when removing object', () => {
      const { addObject, selectObject, removeObject } =
        usePhysicsStore.getState();

      addObject(mockObject);
      selectObject(mockObject.id);
      removeObject(mockObject.id);

      const state = usePhysicsStore.getState();
      expect(state.selectedObjects).toHaveLength(0);
    });

    it('should update object', () => {
      const { addObject, updateObject } = usePhysicsStore.getState();

      addObject(mockObject);
      updateObject(mockObject.id, { material: 'metal' });

      const state = usePhysicsStore.getState();
      expect(state.objects[0].material).toBe('metal');
    });

    it('should clear all objects', () => {
      const { addObject, selectObject, clearObjects } =
        usePhysicsStore.getState();

      addObject(mockObject);
      selectObject(mockObject.id);
      clearObjects();

      const state = usePhysicsStore.getState();
      expect(state.objects).toHaveLength(0);
      expect(state.selectedObjects).toHaveLength(0);
    });

    it('should get object by id', () => {
      const { addObject, getObjectById } = usePhysicsStore.getState();

      addObject(mockObject);
      const foundObject = getObjectById(mockObject.id);

      expect(foundObject).toBe(mockObject);
    });

    it('should return undefined for non-existent object', () => {
      const { getObjectById } = usePhysicsStore.getState();

      const foundObject = getObjectById('non-existent');

      expect(foundObject).toBeUndefined();
    });

    it('should get objects count', () => {
      const { addObject, getObjectsCount } = usePhysicsStore.getState();

      expect(getObjectsCount()).toBe(0);

      addObject(mockObject);
      expect(getObjectsCount()).toBe(1);
    });
  });

  describe('Selection Management', () => {
    const mockObject1: PhysicsObject = {
      id: 'object-1',
      type: 'rectangle',
      body: {} as unknown as Matter.Body,
      properties: {} as unknown as PhysicsObject['properties'],
      material: 'wood',
      createdAt: Date.now(),
    };

    const mockObject2: PhysicsObject = {
      id: 'object-2',
      type: 'circle',
      body: {} as unknown as Matter.Body,
      properties: {} as unknown as PhysicsObject['properties'],
      material: 'metal',
      createdAt: Date.now(),
    };

    beforeEach(() => {
      const { addObject } = usePhysicsStore.getState();
      addObject(mockObject1);
      addObject(mockObject2);
    });

    it('should select object', () => {
      const { selectObject } = usePhysicsStore.getState();

      selectObject(mockObject1.id);

      const state = usePhysicsStore.getState();
      expect(state.selectedObjects).toEqual([mockObject1.id]);
    });

    it('should not select non-existent object', () => {
      const { selectObject } = usePhysicsStore.getState();

      selectObject('non-existent');

      const state = usePhysicsStore.getState();
      expect(state.selectedObjects).toHaveLength(0);
    });

    it('should select multiple objects', () => {
      const { selectMultipleObjects } = usePhysicsStore.getState();

      selectMultipleObjects([mockObject1.id, mockObject2.id]);

      const state = usePhysicsStore.getState();
      expect(state.selectedObjects).toEqual([mockObject1.id, mockObject2.id]);
    });

    it('should filter out non-existent objects when selecting multiple', () => {
      const { selectMultipleObjects } = usePhysicsStore.getState();

      selectMultipleObjects([mockObject1.id, 'non-existent', mockObject2.id]);

      const state = usePhysicsStore.getState();
      expect(state.selectedObjects).toEqual([mockObject1.id, mockObject2.id]);
    });

    it('should deselect object', () => {
      const { selectMultipleObjects, deselectObject } =
        usePhysicsStore.getState();

      selectMultipleObjects([mockObject1.id, mockObject2.id]);
      deselectObject(mockObject1.id);

      const state = usePhysicsStore.getState();
      expect(state.selectedObjects).toEqual([mockObject2.id]);
    });

    it('should clear selection', () => {
      const { selectMultipleObjects, clearSelection } =
        usePhysicsStore.getState();

      selectMultipleObjects([mockObject1.id, mockObject2.id]);
      clearSelection();

      const state = usePhysicsStore.getState();
      expect(state.selectedObjects).toHaveLength(0);
    });

    it('should toggle object selection', () => {
      const { toggleObjectSelection } = usePhysicsStore.getState();

      // Select object
      toggleObjectSelection(mockObject1.id);
      expect(usePhysicsStore.getState().selectedObjects).toEqual([
        mockObject1.id,
      ]);

      // Deselect object
      toggleObjectSelection(mockObject1.id);
      expect(usePhysicsStore.getState().selectedObjects).toHaveLength(0);
    });

    it('should not toggle selection for non-existent object', () => {
      const { toggleObjectSelection } = usePhysicsStore.getState();

      toggleObjectSelection('non-existent');

      const state = usePhysicsStore.getState();
      expect(state.selectedObjects).toHaveLength(0);
    });

    it('should get selected objects', () => {
      const { selectMultipleObjects, getSelectedObjects } =
        usePhysicsStore.getState();

      selectMultipleObjects([mockObject1.id, mockObject2.id]);
      const selectedObjects = getSelectedObjects();

      expect(selectedObjects).toHaveLength(2);
      expect(selectedObjects).toContain(mockObject1);
      expect(selectedObjects).toContain(mockObject2);
    });
  });

  describe('Simulation Controls', () => {
    it('should start simulation', () => {
      // Initialize physics engine first
      physicsEngineService.initialize();
      const { startSimulation } = usePhysicsStore.getState();

      startSimulation();

      const state = usePhysicsStore.getState();
      expect(state.simulation.isRunning).toBe(true);
      expect(state.simulation.isPaused).toBe(false);
    });

    it('should pause simulation', () => {
      // Initialize physics engine first
      physicsEngineService.initialize();
      const { startSimulation, pauseSimulation } = usePhysicsStore.getState();

      startSimulation();
      pauseSimulation();

      const state = usePhysicsStore.getState();
      expect(state.simulation.isRunning).toBe(true);
      expect(state.simulation.isPaused).toBe(true);
    });

    it('should resume simulation', () => {
      // Initialize physics engine first
      physicsEngineService.initialize();
      const { startSimulation, pauseSimulation, resumeSimulation } =
        usePhysicsStore.getState();

      startSimulation();
      pauseSimulation();
      resumeSimulation();

      const state = usePhysicsStore.getState();
      expect(state.simulation.isRunning).toBe(true);
      expect(state.simulation.isPaused).toBe(false);
    });

    it('should not pause when simulation is not running', () => {
      const { pauseSimulation } = usePhysicsStore.getState();
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      pauseSimulation();

      expect(consoleSpy).toHaveBeenCalledWith(
        'Cannot pause simulation that is not running'
      );

      const state = usePhysicsStore.getState();
      expect(state.simulation.isRunning).toBe(false);
      expect(state.simulation.isPaused).toBe(false);

      consoleSpy.mockRestore();
    });

    it('should not resume when simulation is not running', () => {
      const { resumeSimulation } = usePhysicsStore.getState();
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      resumeSimulation();

      expect(consoleSpy).toHaveBeenCalledWith(
        'Cannot resume simulation that is not running'
      );

      const state = usePhysicsStore.getState();
      expect(state.simulation.isRunning).toBe(false);
      expect(state.simulation.isPaused).toBe(false);

      consoleSpy.mockRestore();
    });

    it('should not pause when already paused', () => {
      physicsEngineService.initialize();
      const { startSimulation, pauseSimulation } = usePhysicsStore.getState();
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      startSimulation();
      pauseSimulation();
      pauseSimulation(); // Try to pause again

      expect(consoleSpy).toHaveBeenCalledWith('Simulation is already paused');

      const state = usePhysicsStore.getState();
      expect(state.simulation.isRunning).toBe(true);
      expect(state.simulation.isPaused).toBe(true);

      consoleSpy.mockRestore();
    });

    it('should not resume when not paused', () => {
      physicsEngineService.initialize();
      const { startSimulation, resumeSimulation } = usePhysicsStore.getState();
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      startSimulation();
      resumeSimulation(); // Try to resume when not paused

      expect(consoleSpy).toHaveBeenCalledWith('Simulation is not paused');

      const state = usePhysicsStore.getState();
      expect(state.simulation.isRunning).toBe(true);
      expect(state.simulation.isPaused).toBe(false);

      consoleSpy.mockRestore();
    });

    it('should stop simulation', () => {
      // Initialize physics engine first
      physicsEngineService.initialize();
      const { startSimulation, stopSimulation } = usePhysicsStore.getState();

      startSimulation();
      stopSimulation();

      const state = usePhysicsStore.getState();
      expect(state.simulation.isRunning).toBe(false);
      expect(state.simulation.isPaused).toBe(false);
    });

    it('should reset simulation', () => {
      const { startSimulation, selectObject, resetSimulation } =
        usePhysicsStore.getState();
      const mockObject: PhysicsObject = {
        id: 'test-object',
        type: 'rectangle',
        body: {} as unknown as Matter.Body,
        properties: {} as unknown as PhysicsObject['properties'],
        material: 'wood',
        createdAt: Date.now(),
      };

      usePhysicsStore.getState().addObject(mockObject);
      physicsEngineService.initialize();
      startSimulation();
      selectObject(mockObject.id);

      resetSimulation();

      const state = usePhysicsStore.getState();
      expect(state.simulation.isRunning).toBe(false);
      expect(state.simulation.isPaused).toBe(false);
      expect(state.selectedObjects).toHaveLength(0);
    });

    it('should set time scale with clamping', () => {
      const { setTimeScale } = usePhysicsStore.getState();

      // Test normal value
      setTimeScale(2);
      expect(usePhysicsStore.getState().simulation.timeScale).toBe(2);

      // Test clamping minimum
      setTimeScale(0.05);
      expect(usePhysicsStore.getState().simulation.timeScale).toBe(0.1);

      // Test clamping maximum
      setTimeScale(10);
      expect(usePhysicsStore.getState().simulation.timeScale).toBe(5);
    });
  });

  describe('Error Handling', () => {
    it('should set error', () => {
      const { setError } = usePhysicsStore.getState();

      setError('Test error');

      expect(usePhysicsStore.getState().error).toBe('Test error');
    });

    it('should clear error', () => {
      const { setError } = usePhysicsStore.getState();

      setError('Test error');
      setError(null);

      expect(usePhysicsStore.getState().error).toBeNull();
    });

    it('should set loading state', () => {
      const { setLoadingState } = usePhysicsStore.getState();

      setLoadingState('loading');

      expect(usePhysicsStore.getState().loadingState).toBe('loading');
    });
  });
});
