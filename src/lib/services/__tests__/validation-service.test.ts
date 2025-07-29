/**
 * Unit tests for ValidationService
 */

import { describe, it, expect } from 'vitest';
import { ValidationService } from '../validation-service';
import type { ObjectConfig, MaterialType } from '@/lib/types/physics';

describe('ValidationService', () => {
  describe('validateObjectConfig', () => {
    it('should validate a correct object configuration', () => {
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'wood' as MaterialType,
        properties: {
          position: { x: 100, y: 100 },
          size: { width: 50, height: 30 },
          density: 0.8,
          friction: 0.5,
          restitution: 0.3,
          rotation: 0,
          isStatic: false,
        },
      };

      const result = ValidationService.validateObjectConfig(config);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject invalid object type', () => {
      const config: ObjectConfig = {
        type: 'invalid' as never,
        material: 'wood' as MaterialType,
        properties: {},
      };

      const result = ValidationService.validateObjectConfig(config);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].field).toBe('type');
      expect(result.errors[0].code).toBe('INVALID_OBJECT_TYPE');
    });

    it('should reject invalid material', () => {
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'invalid' as never,
        properties: {},
      };

      const result = ValidationService.validateObjectConfig(config);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].field).toBe('material');
      expect(result.errors[0].code).toBe('INVALID_MATERIAL');
    });

    it('should validate all valid object types', () => {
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

        const result = ValidationService.validateObjectConfig(config);
        expect(result.isValid).toBe(true);
      });
    });

    it('should validate all valid materials', () => {
      const validMaterials = ['wood', 'metal', 'rubber', 'plastic', 'stone'];

      validMaterials.forEach((material) => {
        const config: ObjectConfig = {
          type: 'rectangle',
          material: material as MaterialType,
          properties: {},
        };

        const result = ValidationService.validateObjectConfig(config);
        expect(result.isValid).toBe(true);
      });
    });
  });

  describe('Size Validation', () => {
    it('should accept valid size values', () => {
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'wood' as MaterialType,
        properties: {
          size: { width: 50, height: 30 },
        },
      };

      const result = ValidationService.validateObjectConfig(config);
      expect(result.isValid).toBe(true);
    });

    it('should reject size values that are too small', () => {
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'wood' as MaterialType,
        properties: {
          size: { width: 0.5, height: 30 },
        },
      };

      const result = ValidationService.validateObjectConfig(config);
      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.field === 'size.width')).toBe(true);
    });

    it('should reject size values that are too large', () => {
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'wood' as MaterialType,
        properties: {
          size: { width: 1500, height: 30 },
        },
      };

      const result = ValidationService.validateObjectConfig(config);
      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.field === 'size.width')).toBe(true);
    });

    it('should validate both width and height', () => {
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'wood' as MaterialType,
        properties: {
          size: { width: 0.5, height: 1500 },
        },
      };

      const result = ValidationService.validateObjectConfig(config);
      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(2);
      expect(result.errors.some((e) => e.field === 'size.width')).toBe(true);
      expect(result.errors.some((e) => e.field === 'size.height')).toBe(true);
    });
  });

  describe('Position Validation', () => {
    it('should accept valid position values', () => {
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'wood' as MaterialType,
        properties: {
          position: { x: 100, y: -200 },
        },
      };

      const result = ValidationService.validateObjectConfig(config);
      expect(result.isValid).toBe(true);
    });

    it('should reject position values that are out of bounds', () => {
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'wood' as MaterialType,
        properties: {
          position: { x: 15000, y: -15000 },
        },
      };

      const result = ValidationService.validateObjectConfig(config);
      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(2);
      expect(result.errors.some((e) => e.field === 'position.x')).toBe(true);
      expect(result.errors.some((e) => e.field === 'position.y')).toBe(true);
    });
  });

  describe('Physics Properties Validation', () => {
    it('should accept valid density values', () => {
      const config: ObjectConfig = {
        type: 'rectangle',
        material: 'wood' as MaterialType,
        properties: { density: 1.5 },
      };

      const result = ValidationService.validateObjectConfig(config);
      expect(result.isValid).toBe(true);
    });

    it('should reject invalid density values', () => {
      const invalidDensities = [-1, 0, 150];

      invalidDensities.forEach((density) => {
        const config: ObjectConfig = {
          type: 'rectangle',
          material: 'wood' as MaterialType,
          properties: { density },
        };

        const result = ValidationService.validateObjectConfig(config);
        expect(result.isValid).toBe(false);
        expect(result.errors.some((e) => e.field === 'density')).toBe(true);
      });
    });

    it('should accept valid friction values', () => {
      const validFrictions = [0, 0.5, 1];

      validFrictions.forEach((friction) => {
        const config: ObjectConfig = {
          type: 'rectangle',
          material: 'wood' as MaterialType,
          properties: { friction },
        };

        const result = ValidationService.validateObjectConfig(config);
        expect(result.isValid).toBe(true);
      });
    });

    it('should reject invalid friction values', () => {
      const invalidFrictions = [-0.1, 1.5, 2];

      invalidFrictions.forEach((friction) => {
        const config: ObjectConfig = {
          type: 'rectangle',
          material: 'wood' as MaterialType,
          properties: { friction },
        };

        const result = ValidationService.validateObjectConfig(config);
        expect(result.isValid).toBe(false);
        expect(result.errors.some((e) => e.field === 'friction')).toBe(true);
      });
    });

    it('should accept valid restitution values', () => {
      const validRestitutions = [0, 0.5, 1];

      validRestitutions.forEach((restitution) => {
        const config: ObjectConfig = {
          type: 'rectangle',
          material: 'wood' as MaterialType,
          properties: { restitution },
        };

        const result = ValidationService.validateObjectConfig(config);
        expect(result.isValid).toBe(true);
      });
    });

    it('should reject invalid restitution values', () => {
      const invalidRestitutions = [-0.1, 1.5, 2];

      invalidRestitutions.forEach((restitution) => {
        const config: ObjectConfig = {
          type: 'rectangle',
          material: 'wood' as MaterialType,
          properties: { restitution },
        };

        const result = ValidationService.validateObjectConfig(config);
        expect(result.isValid).toBe(false);
        expect(result.errors.some((e) => e.field === 'restitution')).toBe(true);
      });
    });
  });

  describe('isValidObjectType', () => {
    it('should return true for valid object types', () => {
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
        expect(ValidationService.isValidObjectType(type)).toBe(true);
      });
    });

    it('should return false for invalid object types', () => {
      const invalidTypes = ['square', 'oval', 'line', '', 'invalid'];

      invalidTypes.forEach((type) => {
        expect(ValidationService.isValidObjectType(type)).toBe(false);
      });
    });
  });

  describe('getConstraints', () => {
    it('should return validation constraints', () => {
      const constraints = ValidationService.getConstraints();

      expect(constraints).toHaveProperty('size');
      expect(constraints).toHaveProperty('density');
      expect(constraints).toHaveProperty('friction');
      expect(constraints).toHaveProperty('restitution');
      expect(constraints).toHaveProperty('position');
      expect(constraints).toHaveProperty('rotation');

      // Check that constraints have min/max values
      Object.values(constraints).forEach((constraint) => {
        expect(constraint).toHaveProperty('min');
        expect(constraint).toHaveProperty('max');
        const typedConstraint = constraint as { min: number; max: number };
        expect(typeof typedConstraint.min).toBe('number');
        expect(typeof typedConstraint.max).toBe('number');
        expect(typedConstraint.min).toBeLessThan(typedConstraint.max);
      });
    });

    it('should return a copy of constraints (not reference)', () => {
      const constraints1 = ValidationService.getConstraints();
      const constraints2 = ValidationService.getConstraints();

      expect(constraints1).toEqual(constraints2);
      expect(constraints1).not.toBe(constraints2);

      // Modifying one should not affect the other
      constraints1.size.min = 999;
      expect(constraints2.size.min).not.toBe(999);
    });
  });

  describe('validateFormInput', () => {
    it('should validate width input', () => {
      const validResult = ValidationService.validateFormInput('width', 50);
      expect(validResult.success).toBe(true);

      const invalidResult = ValidationService.validateFormInput('width', -10);
      expect(invalidResult.success).toBe(false);
      if (!invalidResult.success) {
        expect(invalidResult.error.field).toBe('width');
      }
    });

    it('should validate height input', () => {
      const validResult = ValidationService.validateFormInput('height', 30);
      expect(validResult.success).toBe(true);

      const invalidResult = ValidationService.validateFormInput('height', 2000);
      expect(invalidResult.success).toBe(false);
      if (!invalidResult.success) {
        expect(invalidResult.error.field).toBe('height');
      }
    });

    it('should validate density input', () => {
      const validResult = ValidationService.validateFormInput('density', 1.5);
      expect(validResult.success).toBe(true);

      const invalidResult = ValidationService.validateFormInput('density', 150);
      expect(invalidResult.success).toBe(false);
      if (!invalidResult.success) {
        expect(invalidResult.error.field).toBe('density');
      }
    });

    it('should validate friction input', () => {
      const validResult = ValidationService.validateFormInput('friction', 0.5);
      expect(validResult.success).toBe(true);

      const invalidResult = ValidationService.validateFormInput('friction', 2);
      expect(invalidResult.success).toBe(false);
      if (!invalidResult.success) {
        expect(invalidResult.error.field).toBe('friction');
      }
    });

    it('should validate restitution input', () => {
      const validResult = ValidationService.validateFormInput(
        'restitution',
        0.8
      );
      expect(validResult.success).toBe(true);

      const invalidResult = ValidationService.validateFormInput(
        'restitution',
        -0.5
      );
      expect(invalidResult.success).toBe(false);
      if (!invalidResult.success) {
        expect(invalidResult.error.field).toBe('restitution');
      }
    });

    it('should handle unknown fields gracefully', () => {
      const result = ValidationService.validateFormInput('unknown', 'value');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('value');
      }
    });

    it('should handle non-number values for numeric fields', () => {
      const result = ValidationService.validateFormInput(
        'width',
        'not-a-number'
      );
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.field).toBe('width');
      }
    });
  });

  describe('Multiple Validation Errors', () => {
    it('should collect multiple validation errors', () => {
      const config: ObjectConfig = {
        type: 'invalid' as never,
        material: 'invalid' as never,
        properties: {
          size: { width: -10, height: 2000 },
          density: 150,
          friction: 2,
          restitution: -0.5,
        },
      };

      const result = ValidationService.validateObjectConfig(config);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(5);

      // Check that all expected error types are present
      const errorFields = result.errors.map((e) => e.field);
      expect(errorFields).toContain('type');
      expect(errorFields).toContain('material');
      expect(errorFields).toContain('size.width');
      expect(errorFields).toContain('size.height');
      expect(errorFields).toContain('density');
      expect(errorFields).toContain('friction');
      expect(errorFields).toContain('restitution');
    });
  });
});
