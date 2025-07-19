/**
 * ValidationService - Handles validation for physics objects and forms
 */

import type {
  ObjectConfig,
  ObjectType,
  Position,
  Size,
} from '@/lib/types/physics';
import type { Result } from '@/lib/types/common';
import { MaterialService } from './material-service';

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

export class ValidationService {
  private static readonly OBJECT_TYPES: ObjectType[] = [
    'rectangle',
    'circle',
    'polygon',
    'triangle',
    'pentagon',
    'star',
    'rope',
  ];

  private static readonly CONSTRAINTS = {
    size: {
      min: 1,
      max: 1000,
    },
    density: {
      min: 0.1,
      max: 100,
    },
    friction: {
      min: 0,
      max: 1,
    },
    restitution: {
      min: 0,
      max: 1,
    },
    position: {
      min: -10000,
      max: 10000,
    },
    rotation: {
      min: -Math.PI * 2,
      max: Math.PI * 2,
    },
  };

  /**
   * Validate object configuration
   */
  static validateObjectConfig(config: ObjectConfig): ValidationResult {
    const errors: ValidationError[] = [];

    // Validate object type
    if (!this.isValidObjectType(config.type)) {
      errors.push({
        field: 'type',
        message: `Invalid object type: ${config.type}. Must be one of: ${this.OBJECT_TYPES.join(', ')}`,
        code: 'INVALID_OBJECT_TYPE',
      });
    }

    // Validate material
    if (!MaterialService.isValidMaterial(config.material)) {
      errors.push({
        field: 'material',
        message: `Invalid material: ${config.material}`,
        code: 'INVALID_MATERIAL',
      });
    }

    // Validate properties
    if (config.properties) {
      this.validateObjectProperties(config.properties, errors);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate object properties
   */
  private static validateObjectProperties(
    properties: Partial<ObjectConfig['properties']>,
    errors: ValidationError[]
  ): void {
    // Validate size
    if (properties.size) {
      this.validateSize(properties.size, errors);
    }

    // Validate position
    if (properties.position) {
      this.validatePosition(properties.position, errors);
    }

    // Validate density
    if (properties.density !== undefined) {
      this.validateNumberRange(
        properties.density,
        'density',
        this.CONSTRAINTS.density,
        errors
      );
    }

    // Validate friction
    if (properties.friction !== undefined) {
      this.validateNumberRange(
        properties.friction,
        'friction',
        this.CONSTRAINTS.friction,
        errors
      );
    }

    // Validate restitution
    if (properties.restitution !== undefined) {
      this.validateNumberRange(
        properties.restitution,
        'restitution',
        this.CONSTRAINTS.restitution,
        errors
      );
    }

    // Validate rotation
    if (properties.rotation !== undefined) {
      this.validateNumberRange(
        properties.rotation,
        'rotation',
        this.CONSTRAINTS.rotation,
        errors
      );
    }
  }

  /**
   * Validate size dimensions
   */
  private static validateSize(size: Size, errors: ValidationError[]): void {
    if (
      size.width < this.CONSTRAINTS.size.min ||
      size.width > this.CONSTRAINTS.size.max
    ) {
      errors.push({
        field: 'size.width',
        message: `Width must be between ${this.CONSTRAINTS.size.min} and ${this.CONSTRAINTS.size.max}`,
        code: 'INVALID_SIZE_WIDTH',
      });
    }

    if (
      size.height < this.CONSTRAINTS.size.min ||
      size.height > this.CONSTRAINTS.size.max
    ) {
      errors.push({
        field: 'size.height',
        message: `Height must be between ${this.CONSTRAINTS.size.min} and ${this.CONSTRAINTS.size.max}`,
        code: 'INVALID_SIZE_HEIGHT',
      });
    }
  }

  /**
   * Validate position coordinates
   */
  private static validatePosition(
    position: Position,
    errors: ValidationError[]
  ): void {
    if (
      position.x < this.CONSTRAINTS.position.min ||
      position.x > this.CONSTRAINTS.position.max
    ) {
      errors.push({
        field: 'position.x',
        message: `X position must be between ${this.CONSTRAINTS.position.min} and ${this.CONSTRAINTS.position.max}`,
        code: 'INVALID_POSITION_X',
      });
    }

    if (
      position.y < this.CONSTRAINTS.position.min ||
      position.y > this.CONSTRAINTS.position.max
    ) {
      errors.push({
        field: 'position.y',
        message: `Y position must be between ${this.CONSTRAINTS.position.min} and ${this.CONSTRAINTS.position.max}`,
        code: 'INVALID_POSITION_Y',
      });
    }
  }

  /**
   * Validate number within range
   */
  private static validateNumberRange(
    value: number,
    field: string,
    range: { min: number; max: number },
    errors: ValidationError[]
  ): void {
    if (typeof value !== 'number' || isNaN(value)) {
      errors.push({
        field,
        message: `${field} must be a valid number`,
        code: `INVALID_${field.toUpperCase()}`,
      });
      return;
    }

    if (value < range.min || value > range.max) {
      errors.push({
        field,
        message: `${field} must be between ${range.min} and ${range.max}`,
        code: `INVALID_${field.toUpperCase()}_RANGE`,
      });
    }
  }

  /**
   * Check if object type is valid
   */
  static isValidObjectType(type: string): type is ObjectType {
    return this.OBJECT_TYPES.includes(type as ObjectType);
  }

  /**
   * Get validation constraints for UI
   */
  static getConstraints() {
    return JSON.parse(JSON.stringify(this.CONSTRAINTS));
  }

  /**
   * Validate form input with user-friendly messages
   */
  static validateFormInput(
    field: string,
    value: unknown
  ): Result<unknown, ValidationError> {
    switch (field) {
      case 'width':
      case 'height':
        if (
          typeof value !== 'number' ||
          value < this.CONSTRAINTS.size.min ||
          value > this.CONSTRAINTS.size.max
        ) {
          return {
            success: false,
            error: {
              field,
              message: `${field} must be between ${this.CONSTRAINTS.size.min} and ${this.CONSTRAINTS.size.max}`,
              code: `INVALID_${field.toUpperCase()}`,
            },
          };
        }
        return { success: true, data: value };

      case 'density':
        if (
          typeof value !== 'number' ||
          value < this.CONSTRAINTS.density.min ||
          value > this.CONSTRAINTS.density.max
        ) {
          return {
            success: false,
            error: {
              field,
              message: `Density must be between ${this.CONSTRAINTS.density.min} and ${this.CONSTRAINTS.density.max}`,
              code: 'INVALID_DENSITY',
            },
          };
        }
        return { success: true, data: value };

      case 'friction':
        if (
          typeof value !== 'number' ||
          value < this.CONSTRAINTS.friction.min ||
          value > this.CONSTRAINTS.friction.max
        ) {
          return {
            success: false,
            error: {
              field,
              message: `Friction must be between ${this.CONSTRAINTS.friction.min} and ${this.CONSTRAINTS.friction.max}`,
              code: 'INVALID_FRICTION',
            },
          };
        }
        return { success: true, data: value };

      case 'restitution':
        if (
          typeof value !== 'number' ||
          value < this.CONSTRAINTS.restitution.min ||
          value > this.CONSTRAINTS.restitution.max
        ) {
          return {
            success: false,
            error: {
              field,
              message: `Restitution must be between ${this.CONSTRAINTS.restitution.min} and ${this.CONSTRAINTS.restitution.max}`,
              code: 'INVALID_RESTITUTION',
            },
          };
        }
        return { success: true, data: value };

      default:
        return { success: true, data: value };
    }
  }
}
