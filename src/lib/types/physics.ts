/**
 * Physics-related type definitions for MatterMind
 */

import type { Body } from 'matter-js';

/**
 * Supported object types for physics simulation
 */
export type ObjectType =
  | 'rectangle'
  | 'circle'
  | 'polygon'
  | 'triangle'
  | 'pentagon'
  | 'star'
  | 'rope';

/**
 * Material types with predefined physics properties
 */
export type MaterialType = 'wood' | 'metal' | 'rubber' | 'plastic' | 'stone';

/**
 * Material properties for physics objects
 */
export interface MaterialProperties {
  density: number;
  friction: number;
  restitution: number;
  color: string;
  name: string;
}

/**
 * Position coordinates
 */
export interface Position {
  x: number;
  y: number;
}

/**
 * Size dimensions
 */
export interface Size {
  width: number;
  height: number;
}

/**
 * Bounds rectangle
 */
export interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Physics properties for objects
 */
export interface ObjectProperties {
  position: Position;
  size: Size;
  rotation: number;
  density: number;
  friction: number;
  restitution: number;
  isStatic: boolean;
}

/**
 * Configuration for creating physics objects
 */
export interface ObjectConfig {
  type: ObjectType;
  material: MaterialType;
  properties: Partial<ObjectProperties>;
  label?: string;
}

/**
 * Complete physics object with Matter.js body
 */
export interface PhysicsObject {
  id: string;
  type: ObjectType;
  body: Body;
  properties: ObjectProperties;
  material: MaterialType;
  label?: string;
  createdAt: number;
}

/**
 * Physics engine configuration
 */
export interface PhysicsEngineConfig {
  gravity: Position;
  enableSleeping: boolean;
  constraintIterations: number;
  positionIterations: number;
  velocityIterations: number;
}

/**
 * Simulation state
 */
export interface SimulationState {
  isRunning: boolean;
  isPaused: boolean;
  timeScale: number;
  frameRate: number;
}
