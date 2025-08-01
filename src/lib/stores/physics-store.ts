/**
 * Physics Store - Manages physics engine state, objects, and simulation controls
 */

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { Engine } from 'matter-js';
import type {
  PhysicsObject,
  PhysicsEngineConfig,
  SimulationState,
  LoadingState,
  ObjectConfig,
  Result,
} from '@/lib/types';
import { physicsEngineService } from '@/lib/physics/physics-engine-service';

interface PhysicsStoreState {
  // Engine state
  engine: Engine | null;
  engineConfig: PhysicsEngineConfig;

  // Objects management
  objects: PhysicsObject[];
  selectedObjects: string[];

  // Simulation state
  simulation: SimulationState;

  // Loading and error states
  loadingState: LoadingState;
  error: string | null;

  // Actions
  setEngine: (engine: Engine | null) => void;
  updateEngineConfig: (config: Partial<PhysicsEngineConfig>) => void;

  // Object management
  createObject: (config: ObjectConfig) => Promise<Result<PhysicsObject>>;
  addObject: (object: PhysicsObject) => void;
  removeObject: (id: string) => void;
  updateObject: (id: string, updates: Partial<PhysicsObject>) => void;
  clearObjects: () => void;

  // Selection management
  selectObject: (id: string) => void;
  selectMultipleObjects: (ids: string[]) => void;
  deselectObject: (id: string) => void;
  clearSelection: () => void;
  toggleObjectSelection: (id: string) => void;

  // Simulation controls
  startSimulation: () => void;
  pauseSimulation: () => void;
  resumeSimulation: () => void;
  stopSimulation: () => void;
  resetSimulation: () => void;
  setTimeScale: (scale: number) => void;

  // Error handling
  setError: (error: string | null) => void;
  setLoadingState: (state: LoadingState) => void;

  // Utility methods
  getObjectById: (id: string) => PhysicsObject | undefined;
  getSelectedObjects: () => PhysicsObject[];
  getObjectsCount: () => number;
  isSimulationRunning: () => boolean;
  isSimulationPaused: () => boolean;
}

const defaultEngineConfig: PhysicsEngineConfig = {
  gravity: { x: 0, y: 1 },
  enableSleeping: true,
  constraintIterations: 2,
  positionIterations: 6,
  velocityIterations: 4,
};

const defaultSimulationState: SimulationState = {
  isRunning: false,
  isPaused: false,
  timeScale: 1,
  frameRate: 60,
};

export const usePhysicsStore = create<PhysicsStoreState>()(
  devtools(
    (set, get) => ({
      // Initial state
      engine: null,
      engineConfig: defaultEngineConfig,
      objects: [],
      selectedObjects: [],
      simulation: defaultSimulationState,
      loadingState: 'idle',
      error: null,

      // Engine management
      setEngine: (engine) => {
        set({ engine }, false, 'setEngine');
      },

      updateEngineConfig: (config) => {
        set(
          (state) => ({
            engineConfig: { ...state.engineConfig, ...config },
          }),
          false,
          'updateEngineConfig'
        );
      },

      // Object management
      createObject: async (config) => {
        try {
          const result = physicsEngineService.createObject(config);

          if (result.success) {
            get().addObject(result.data);
            return result;
          } else {
            get().setError(result.error?.message || 'Failed to create object');
            return result;
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : 'Unknown error';
          get().setError(errorMessage);
          return {
            success: false,
            error: {
              name: 'ObjectCreationError',
              message: errorMessage,
              type: 'physics_engine' as const,
              code: 'CREATION_FAILED',
              timestamp: Date.now(),
            },
          };
        }
      },

      addObject: (object) => {
        set(
          (state) => ({
            objects: [...state.objects, object],
            error: null,
          }),
          false,
          'addObject'
        );
      },

      removeObject: (id) => {
        set(
          (state) => ({
            objects: state.objects.filter((obj) => obj.id !== id),
            selectedObjects: state.selectedObjects.filter(
              (objId) => objId !== id
            ),
          }),
          false,
          'removeObject'
        );
      },

      updateObject: (id, updates) => {
        set(
          (state) => ({
            objects: state.objects.map((obj) =>
              obj.id === id ? { ...obj, ...updates } : obj
            ),
          }),
          false,
          'updateObject'
        );
      },

      clearObjects: () => {
        set(
          {
            objects: [],
            selectedObjects: [],
          },
          false,
          'clearObjects'
        );
      },

      // Selection management
      selectObject: (id) => {
        set(
          (state) => ({
            selectedObjects: state.objects.find((obj) => obj.id === id)
              ? [id]
              : state.selectedObjects,
          }),
          false,
          'selectObject'
        );
      },

      selectMultipleObjects: (ids) => {
        const { objects } = get();
        const validIds = ids.filter((id) =>
          objects.some((obj) => obj.id === id)
        );
        set({ selectedObjects: validIds }, false, 'selectMultipleObjects');
      },

      deselectObject: (id) => {
        set(
          (state) => ({
            selectedObjects: state.selectedObjects.filter(
              (objId) => objId !== id
            ),
          }),
          false,
          'deselectObject'
        );
      },

      clearSelection: () => {
        set({ selectedObjects: [] }, false, 'clearSelection');
      },

      toggleObjectSelection: (id) => {
        set(
          (state) => {
            const isSelected = state.selectedObjects.includes(id);
            const objectExists = state.objects.some((obj) => obj.id === id);

            if (!objectExists) return state;

            return {
              selectedObjects: isSelected
                ? state.selectedObjects.filter((objId) => objId !== id)
                : [...state.selectedObjects, id],
            };
          },
          false,
          'toggleObjectSelection'
        );
      },

      // Simulation controls
      startSimulation: () => {
        const result = physicsEngineService.start();
        if (result.success) {
          set(
            (state) => ({
              simulation: {
                ...state.simulation,
                isRunning: true,
                isPaused: false,
              },
              error: null,
            }),
            false,
            'startSimulation'
          );
        } else {
          console.error('Failed to start physics simulation:', result.error);
          set(
            {
              error: result.error?.message || 'Failed to start simulation',
            },
            false,
            'startSimulation-error'
          );
        }
      },

      pauseSimulation: () => {
        const currentState = get();
        if (!currentState.simulation.isRunning) {
          console.warn('Cannot pause simulation that is not running');
          return;
        }

        if (currentState.simulation.isPaused) {
          console.warn('Simulation is already paused');
          return;
        }

        const result = physicsEngineService.pause();
        if (result.success) {
          set(
            (state) => ({
              simulation: {
                ...state.simulation,
                isPaused: true,
              },
              error: null,
            }),
            false,
            'pauseSimulation'
          );
        } else {
          console.error('Failed to pause physics simulation:', result.error);
          set(
            {
              error: result.error?.message || 'Failed to pause simulation',
            },
            false,
            'pauseSimulation-error'
          );
        }
      },

      resumeSimulation: () => {
        const currentState = get();
        if (!currentState.simulation.isRunning) {
          console.warn('Cannot resume simulation that is not running');
          return;
        }

        if (!currentState.simulation.isPaused) {
          console.warn('Simulation is not paused');
          return;
        }

        const result = physicsEngineService.resume();
        if (result.success) {
          set(
            (state) => ({
              simulation: {
                ...state.simulation,
                isPaused: false,
              },
              error: null,
            }),
            false,
            'resumeSimulation'
          );
        } else {
          console.error('Failed to resume physics simulation:', result.error);
          set(
            {
              error: result.error?.message || 'Failed to resume simulation',
            },
            false,
            'resumeSimulation-error'
          );
        }
      },

      stopSimulation: () => {
        const result = physicsEngineService.stop();
        if (result.success) {
          set(
            (state) => ({
              simulation: {
                ...state.simulation,
                isRunning: false,
                isPaused: false,
              },
              error: null,
            }),
            false,
            'stopSimulation'
          );
        } else {
          console.error('Failed to stop physics simulation:', result.error);
          set(
            {
              error: result.error?.message || 'Failed to stop simulation',
            },
            false,
            'stopSimulation-error'
          );
        }
      },

      resetSimulation: () => {
        const result = physicsEngineService.reset();
        if (result.success) {
          set(
            {
              simulation: defaultSimulationState,
              selectedObjects: [],
              objects: [],
              error: null,
            },
            false,
            'resetSimulation'
          );
        } else {
          console.error('Failed to reset physics simulation:', result.error);
          set(
            {
              error: result.error?.message || 'Failed to reset simulation',
            },
            false,
            'resetSimulation-error'
          );
        }
      },

      setTimeScale: (scale) => {
        const clampedScale = Math.max(0.1, Math.min(5, scale));
        set(
          (state) => ({
            simulation: {
              ...state.simulation,
              timeScale: clampedScale,
            },
          }),
          false,
          'setTimeScale'
        );
      },

      // Error handling
      setError: (error) => {
        set({ error }, false, 'setError');
      },

      setLoadingState: (loadingState) => {
        set({ loadingState }, false, 'setLoadingState');
      },

      // Utility methods
      getObjectById: (id) => {
        return get().objects.find((obj) => obj.id === id);
      },

      getSelectedObjects: () => {
        const { objects, selectedObjects } = get();
        return objects.filter((obj) => selectedObjects.includes(obj.id));
      },

      getObjectsCount: () => {
        return get().objects.length;
      },

      isSimulationRunning: () => {
        return get().simulation.isRunning;
      },

      isSimulationPaused: () => {
        return get().simulation.isPaused;
      },
    }),
    {
      name: 'physics-store',
    }
  )
);
