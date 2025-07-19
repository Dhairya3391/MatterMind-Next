/**
 * Unit tests for MaterialService
 */

import { describe, it, expect } from 'vitest';
import { MaterialService } from '../material-service';
import type { MaterialType } from '@/lib/types/physics';

describe('MaterialService', () => {
  describe('getMaterialProperties', () => {
    it('should return wood properties correctly', () => {
      const properties = MaterialService.getMaterialProperties('wood');

      expect(properties).toEqual({
        density: 0.6,
        friction: 0.4,
        restitution: 0.3,
        color: '#8B4513',
        name: 'Wood',
      });
    });

    it('should return metal properties correctly', () => {
      const properties = MaterialService.getMaterialProperties('metal');

      expect(properties).toEqual({
        density: 7.8,
        friction: 0.1,
        restitution: 0.2,
        color: '#C0C0C0',
        name: 'Metal',
      });
    });

    it('should return rubber properties correctly', () => {
      const properties = MaterialService.getMaterialProperties('rubber');

      expect(properties).toEqual({
        density: 0.9,
        friction: 0.8,
        restitution: 0.9,
        color: '#2F4F4F',
        name: 'Rubber',
      });
    });

    it('should return plastic properties correctly', () => {
      const properties = MaterialService.getMaterialProperties('plastic');

      expect(properties).toEqual({
        density: 1.2,
        friction: 0.3,
        restitution: 0.5,
        color: '#FF6347',
        name: 'Plastic',
      });
    });

    it('should return stone properties correctly', () => {
      const properties = MaterialService.getMaterialProperties('stone');

      expect(properties).toEqual({
        density: 2.7,
        friction: 0.6,
        restitution: 0.1,
        color: '#696969',
        name: 'Stone',
      });
    });

    it('should return a copy of properties (not reference)', () => {
      const properties1 = MaterialService.getMaterialProperties('wood');
      const properties2 = MaterialService.getMaterialProperties('wood');

      expect(properties1).toEqual(properties2);
      expect(properties1).not.toBe(properties2);

      // Modifying one should not affect the other
      properties1.density = 999;
      expect(properties2.density).toBe(0.6);
    });
  });

  describe('getAllMaterials', () => {
    it('should return all materials with their properties', () => {
      const materials = MaterialService.getAllMaterials();

      expect(materials).toHaveLength(5);
      expect(materials.map((m) => m.type)).toEqual([
        'wood',
        'metal',
        'rubber',
        'plastic',
        'stone',
      ]);

      // Check that each material has the correct structure
      materials.forEach((material) => {
        expect(material).toHaveProperty('type');
        expect(material).toHaveProperty('properties');
        expect(material.properties).toHaveProperty('density');
        expect(material.properties).toHaveProperty('friction');
        expect(material.properties).toHaveProperty('restitution');
        expect(material.properties).toHaveProperty('color');
        expect(material.properties).toHaveProperty('name');
      });
    });

    it('should return copies of properties (not references)', () => {
      const materials = MaterialService.getAllMaterials();
      const woodMaterial = materials.find((m) => m.type === 'wood');

      if (woodMaterial) {
        woodMaterial.properties.density = 999;

        // Original should not be affected
        const freshWoodProperties =
          MaterialService.getMaterialProperties('wood');
        expect(freshWoodProperties.density).toBe(0.6);
      }
    });
  });

  describe('isValidMaterial', () => {
    it('should return true for valid materials', () => {
      const validMaterials: MaterialType[] = [
        'wood',
        'metal',
        'rubber',
        'plastic',
        'stone',
      ];

      validMaterials.forEach((material) => {
        expect(MaterialService.isValidMaterial(material)).toBe(true);
      });
    });

    it('should return false for invalid materials', () => {
      const invalidMaterials = ['glass', 'water', 'air', '', 'invalid'];

      invalidMaterials.forEach((material) => {
        expect(MaterialService.isValidMaterial(material)).toBe(false);
      });
    });

    it('should handle edge cases', () => {
      expect(MaterialService.isValidMaterial('WOOD')).toBe(false); // Case sensitive
      expect(MaterialService.isValidMaterial(' wood ')).toBe(false); // Whitespace
      expect(MaterialService.isValidMaterial('wood ')).toBe(false); // Trailing space
    });
  });

  describe('getMaterialNames', () => {
    it('should return material names for UI display', () => {
      const materialNames = MaterialService.getMaterialNames();

      expect(materialNames).toHaveLength(5);
      expect(materialNames).toEqual([
        { type: 'wood', name: 'Wood' },
        { type: 'metal', name: 'Metal' },
        { type: 'rubber', name: 'Rubber' },
        { type: 'plastic', name: 'Plastic' },
        { type: 'stone', name: 'Stone' },
      ]);
    });

    it('should maintain consistency with material properties', () => {
      const materialNames = MaterialService.getMaterialNames();
      const allMaterials = MaterialService.getAllMaterials();

      expect(materialNames.length).toBe(allMaterials.length);

      materialNames.forEach(({ type, name }) => {
        const material = allMaterials.find((m) => m.type === type);
        expect(material).toBeDefined();
        expect(material?.properties.name).toBe(name);
      });
    });
  });

  describe('Material Properties Validation', () => {
    it('should have valid density values', () => {
      const materials = MaterialService.getAllMaterials();

      materials.forEach((material) => {
        expect(material.properties.density).toBeGreaterThan(0);
        expect(material.properties.density).toBeLessThan(100);
      });
    });

    it('should have valid friction values', () => {
      const materials = MaterialService.getAllMaterials();

      materials.forEach((material) => {
        expect(material.properties.friction).toBeGreaterThanOrEqual(0);
        expect(material.properties.friction).toBeLessThanOrEqual(1);
      });
    });

    it('should have valid restitution values', () => {
      const materials = MaterialService.getAllMaterials();

      materials.forEach((material) => {
        expect(material.properties.restitution).toBeGreaterThanOrEqual(0);
        expect(material.properties.restitution).toBeLessThanOrEqual(1);
      });
    });

    it('should have valid color values', () => {
      const materials = MaterialService.getAllMaterials();

      materials.forEach((material) => {
        expect(material.properties.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      });
    });

    it('should have non-empty names', () => {
      const materials = MaterialService.getAllMaterials();

      materials.forEach((material) => {
        expect(material.properties.name).toBeTruthy();
        expect(typeof material.properties.name).toBe('string');
        expect(material.properties.name.length).toBeGreaterThan(0);
      });
    });
  });
});
