/**
 * Physics Engine Service - Core service for managing Matter.js physics simulation
 * Handles engine lifecycle, object creation/removal, and simulation controls
 */

import {
  Engine,
  World,
  Bodies,
  Body,
  Runner,
  type IEngineDefinition,
} from 'matter-js';

import type {
  PhysicsObject,
  ObjectConfig,
  ObjectProperties,
  ObjectType,
  PhysicsEngineConfig,
  SimulationState,
  Position,
} from '@/lib/types/physics';

import type { Result, AppError, ErrorType } from '@/lib/types/common';
import { MaterialService } from '@/lib/services/material-service';
import { ValidationService } from '@/lib/services/validation-service';
import { getDefaultObjectPosition } from '@/lib/utils/viewport-utils';

/**
 * Default physics engine configuration
 */
const DEFAULT_ENGINE_CONFIG: PhysicsEngineConfig = {
  gravity: { x: 0, y: 1 },
  enableSleeping: true,
  constraintIterations: 2,
  positionIterations: 6,
  velocityIterations: 4,
};

/**
 * Get default object properties with viewport-centered position
 */
const getDefaultObjectProperties = (
  size: { width: number; height: number } = { width: 50, height: 50 }
): ObjectProperties => {
  const defaultPosition = getDefaultObjectPosition(size);

  return {
    position: defaultPosition,
    size,
    rotation: 0,
    density: 1,
    friction: 0.3,
    restitution: 0.3,
    isStatic: false,
  };
};

/**
 * Physics Engine Service Class
 * Manages Matter.js engine lifecycle and physics simulation
 */
// Global flag to prevent multiple initializations across component remounts
let globalInitializationFlag = false;

export class PhysicsEngineService {
  private engine: Engine | null = null;
  private runner: Runner | null = null;
  private objects: Map<string, PhysicsObject> = new Map();
  private eventListeners: Array<() => void> = [];
  private isInitialized = false;
  private simulationState: SimulationState = {
    isRunning: false,
    isPaused: false,
    timeScale: 1,
    frameRate: 60,
  };

  /**
   * Initialize the physics engine with configuration
   */
  public initialize(config: Partial<PhysicsEngineConfig> = {}): Result<void> {
    try {
      if (this.isInitialized || globalInitializationFlag) {
        // Return success if already initialized instead of error
        return { success: true, data: undefined };
      }

      globalInitializationFlag = true;

      const engineConfig = { ...DEFAULT_ENGINE_CONFIG, ...config };

      // Create Matter.js engine
      this.engine = Engine.create({
        gravity: engineConfig.gravity,
        enableSleeping: engineConfig.enableSleeping,
        constraintIterations: engineConfig.constraintIterations,
        positionIterations: engineConfig.positionIterations,
        velocityIterations: engineConfig.velocityIterations,
      } as IEngineDefinition);

      // Create runner for animation loop
      this.runner = Runner.create();

      this.isInitialized = true;

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to initialize engine: ${error}`,
          'INITIALIZATION_FAILED'
        ),
      };
    }
  }

  /**
   * Create a physics object with validation
   */
  public createObject(config: ObjectConfig): Result<PhysicsObject> {
    try {
      if (!this.engine) {
        return {
          success: false,
          error: this.createError(
            'Engine not initialized',
            'ENGINE_NOT_INITIALIZED'
          ),
        };
      }

      // Validate configuration
      const validationResult = this.validateObjectConfig(config);
      if (!validationResult.success) {
        return validationResult;
      }

      // Merge with defaults and material properties
      const materialProps = MaterialService.getMaterialProperties(
        config.material
      );

      // Get size from config or use defaults
      const objectSize = {
        width: config.properties.size?.width || 50,
        height: config.properties.size?.height || 50,
      };

      const defaultProperties = getDefaultObjectProperties(objectSize);
      const properties: ObjectProperties = {
        ...defaultProperties,
        ...materialProps,
        ...config.properties,
      };

      // Create Matter.js body based on type
      const body = this.createBody(config.type, properties);
      if (!body) {
        return {
          success: false,
          error: this.createError(
            `Failed to create body for type: ${config.type}`,
            'BODY_CREATION_FAILED'
          ),
        };
      }

      // Create physics object
      const physicsObject: PhysicsObject = {
        id: this.generateId(),
        type: config.type,
        body,
        properties,
        material: config.material,
        ...(config.label && { label: config.label }),
        createdAt: Date.now(),
      };

      // Add to world and track
      World.add(this.engine.world, body);
      this.objects.set(physicsObject.id, physicsObject);

      return { success: true, data: physicsObject };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to create object: ${error}`,
          'OBJECT_CREATION_FAILED'
        ),
      };
    }
  }

  /**
   * Remove a physics object by ID
   */
  public removeObject(id: string): Result<void> {
    try {
      if (!this.engine) {
        return {
          success: false,
          error: this.createError(
            'Engine not initialized',
            'ENGINE_NOT_INITIALIZED'
          ),
        };
      }

      const physicsObject = this.objects.get(id);
      if (!physicsObject) {
        return {
          success: false,
          error: this.createError(
            `Object not found: ${id}`,
            'OBJECT_NOT_FOUND'
          ),
        };
      }

      // Remove from world and tracking
      World.remove(this.engine.world, physicsObject.body);
      this.objects.delete(id);

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to remove object: ${error}`,
          'OBJECT_REMOVAL_FAILED'
        ),
      };
    }
  }

  /**
   * Start the physics simulation
   */
  public start(): Result<void> {
    try {
      if (!this.engine || !this.runner) {
        return {
          success: false,
          error: this.createError(
            'Engine not initialized',
            'ENGINE_NOT_INITIALIZED'
          ),
        };
      }

      if (this.simulationState.isRunning) {
        return {
          success: false,
          error: this.createError(
            'Simulation already running',
            'ALREADY_RUNNING'
          ),
        };
      }

      Runner.run(this.runner, this.engine);
      this.simulationState.isRunning = true;
      this.simulationState.isPaused = false;

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to start simulation: ${error}`,
          'START_FAILED'
        ),
      };
    }
  }

  /**
   * Stop the physics simulation
   */
  public stop(): Result<void> {
    try {
      if (!this.runner) {
        return {
          success: false,
          error: this.createError(
            'Runner not initialized',
            'RUNNER_NOT_INITIALIZED'
          ),
        };
      }

      Runner.stop(this.runner);
      this.simulationState.isRunning = false;
      this.simulationState.isPaused = false;

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to stop simulation: ${error}`,
          'STOP_FAILED'
        ),
      };
    }
  }

  /**
   * Pause the physics simulation
   */
  public pause(): Result<void> {
    try {
      if (!this.runner) {
        return {
          success: false,
          error: this.createError(
            'Runner not initialized',
            'RUNNER_NOT_INITIALIZED'
          ),
        };
      }

      if (!this.simulationState.isRunning) {
        return {
          success: false,
          error: this.createError('Simulation not running', 'NOT_RUNNING'),
        };
      }

      if (this.simulationState.isPaused) {
        return { success: true, data: undefined };
      }

      Runner.stop(this.runner);
      this.simulationState.isPaused = true;

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to pause simulation: ${error}`,
          'PAUSE_FAILED'
        ),
      };
    }
  }

  /**
   * Resume the physics simulation from pause
   */
  public resume(): Result<void> {
    try {
      if (!this.runner || !this.engine) {
        return {
          success: false,
          error: this.createError(
            'Runner or engine not initialized',
            'NOT_INITIALIZED'
          ),
        };
      }

      if (!this.simulationState.isRunning || !this.simulationState.isPaused) {
        return {
          success: false,
          error: this.createError('Simulation not paused', 'NOT_PAUSED'),
        };
      }

      Runner.run(this.runner, this.engine);
      this.simulationState.isPaused = false;

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to resume simulation: ${error}`,
          'RESUME_FAILED'
        ),
      };
    }
  }

  /**
   * Reset the physics simulation (remove all objects and reset state)
   */
  public reset(): Result<void> {
    try {
      if (!this.engine) {
        return {
          success: false,
          error: this.createError(
            'Engine not initialized',
            'ENGINE_NOT_INITIALIZED'
          ),
        };
      }

      // Stop simulation if running
      if (this.simulationState.isRunning) {
        const stopResult = this.stop();
        if (!stopResult.success) {
          return stopResult;
        }
      }

      // Remove all objects
      const objectIds = Array.from(this.objects.keys());
      for (const id of objectIds) {
        const removeResult = this.removeObject(id);
        if (!removeResult.success) {
          console.warn(
            `Failed to remove object ${id} during reset:`,
            removeResult.error
          );
        }
      }

      // Reset engine timing if available
      if (this.engine.timing) {
        this.engine.timing.timeScale = 1;
      }

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to reset simulation: ${error}`,
          'RESET_FAILED'
        ),
      };
    }
  }

  /**
   * Update gravity settings
   */
  public setGravity(gravity: Position): Result<void> {
    try {
      if (!this.engine) {
        return {
          success: false,
          error: this.createError(
            'Engine not initialized',
            'ENGINE_NOT_INITIALIZED'
          ),
        };
      }

      this.engine.gravity.x = gravity.x;
      this.engine.gravity.y = gravity.y;

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: this.createError(
          `Failed to set gravity: ${error}`,
          'GRAVITY_UPDATE_FAILED'
        ),
      };
    }
  }

  /**
   * Get all physics objects
   */
  public getObjects(): PhysicsObject[] {
    return Array.from(this.objects.values());
  }

  /**
   * Get physics object by ID
   */
  public getObject(id: string): PhysicsObject | undefined {
    return this.objects.get(id);
  }

  /**
   * Get current simulation state
   */
  public getSimulationState(): SimulationState {
    return { ...this.simulationState };
  }

  /**
   * Check if simulation is currently running
   */
  public isRunning(): boolean {
    return this.simulationState.isRunning;
  }

  /**
   * Check if simulation is currently paused
   */
  public isPaused(): boolean {
    return this.simulationState.isPaused;
  }

  /**
   * Get engine instance (for advanced usage)
   */
  public getEngine(): Engine | null {
    return this.engine;
  }

  /**
   * Cleanup resources and dispose of the engine
   */
  public dispose(): void {
    try {
      // Stop simulation
      if (this.simulationState.isRunning) {
        this.stop();
      }

      // Remove all event listeners
      this.eventListeners.forEach((removeListener) => removeListener());
      this.eventListeners = [];

      // Clear objects
      this.objects.clear();

      // Clear engine and runner
      if (this.engine) {
        World.clear(this.engine.world, false);
        Engine.clear(this.engine);
        this.engine = null;
      }

      if (this.runner) {
        Runner.stop(this.runner);
        this.runner = null;
      }

      this.isInitialized = false;
      globalInitializationFlag = false; // Reset global flag
      this.simulationState = {
        isRunning: false,
        isPaused: false,
        timeScale: 1,
        frameRate: 60,
      };
    } catch (error) {
      console.error('Error during physics engine disposal:', error);
    }
  }

  /**
   * Validate object configuration using ValidationService
   */
  private validateObjectConfig(config: ObjectConfig): Result<void> {
    const validationResult = ValidationService.validateObjectConfig(config);

    if (!validationResult.isValid) {
      const errorMessages = validationResult.errors.map(
        (error) => error.message
      );
      return {
        success: false,
        error: this.createError(
          `Validation failed: ${errorMessages.join(', ')}`,
          'VALIDATION_FAILED'
        ),
      };
    }

    return { success: true, data: undefined };
  }

  /**
   * Create Matter.js body based on object type and properties
   */
  private createBody(
    type: ObjectType,
    properties: ObjectProperties
  ): Body | null {
    const {
      position,
      size,
      rotation,
      density,
      friction,
      restitution,
      isStatic,
    } = properties;

    const options = {
      density,
      friction,
      restitution,
      isStatic,
      angle: rotation,
    };

    switch (type) {
      case 'rectangle':
        return Bodies.rectangle(
          position.x,
          position.y,
          size.width,
          size.height,
          options
        );

      case 'circle':
        return Bodies.circle(
          position.x,
          position.y,
          Math.min(size.width, size.height) / 2,
          options
        );

      case 'triangle':
        return Bodies.polygon(
          position.x,
          position.y,
          3,
          Math.min(size.width, size.height) / 2,
          options
        );

      case 'pentagon':
        return Bodies.polygon(
          position.x,
          position.y,
          5,
          Math.min(size.width, size.height) / 2,
          options
        );

      case 'polygon':
        return Bodies.polygon(
          position.x,
          position.y,
          6,
          Math.min(size.width, size.height) / 2,
          options
        );

      case 'star':
        // Create a star shape using vertices (simplified implementation)
        return Bodies.polygon(
          position.x,
          position.y,
          5,
          Math.min(size.width, size.height) / 2,
          options
        );

      case 'rope':
        // Create a simple rope as a thin rectangle
        return Bodies.rectangle(position.x, position.y, size.width, 10, {
          ...options,
          density: 0.1,
        });

      default:
        return null;
    }
  }

  /**
   * Generate unique ID for physics objects
   */
  private generateId(): string {
    return `physics_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
  }

  /**
   * Create standardized error object
   */
  private createError(message: string, code: string): AppError {
    return {
      name: 'PhysicsEngineError',
      message,
      type: 'physics_engine' as ErrorType,
      code,
      timestamp: Date.now(),
    };
  }
}

/**
 * Singleton instance for global access
 */
export const physicsEngineService = new PhysicsEngineService();
