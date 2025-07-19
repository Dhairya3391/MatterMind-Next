/**
 * MaterialService - Manages material properties for physics objects
 */

import type { MaterialType, MaterialProperties } from '@/lib/types/physics';

export class MaterialService {
  private static readonly MATERIAL_PROPERTIES: Record<
    MaterialType,
    MaterialProperties
  > = {
    wood: {
      density: 0.6,
      friction: 0.4,
      restitution: 0.3,
      color: '#8B4513',
      name: 'Wood',
    },
    metal: {
      density: 7.8,
      friction: 0.1,
      restitution: 0.2,
      color: '#C0C0C0',
      name: 'Metal',
    },
    rubber: {
      density: 0.9,
      friction: 0.8,
      restitution: 0.9,
      color: '#2F4F4F',
      name: 'Rubber',
    },
    plastic: {
      density: 1.2,
      friction: 0.3,
      restitution: 0.5,
      color: '#FF6347',
      name: 'Plastic',
    },
    stone: {
      density: 2.7,
      friction: 0.6,
      restitution: 0.1,
      color: '#696969',
      name: 'Stone',
    },
  };

  /**
   * Get material properties for a given material type
   */
  static getMaterialProperties(material: MaterialType): MaterialProperties {
    return { ...this.MATERIAL_PROPERTIES[material] };
  }

  /**
   * Get all available materials
   */
  static getAllMaterials(): Array<{
    type: MaterialType;
    properties: MaterialProperties;
  }> {
    return Object.entries(this.MATERIAL_PROPERTIES).map(
      ([type, properties]) => ({
        type: type as MaterialType,
        properties: { ...properties },
      })
    );
  }

  /**
   * Check if a material type is valid
   */
  static isValidMaterial(material: string): material is MaterialType {
    return material in this.MATERIAL_PROPERTIES;
  }

  /**
   * Get material names for UI display
   */
  static getMaterialNames(): Array<{ type: MaterialType; name: string }> {
    return Object.entries(this.MATERIAL_PROPERTIES).map(
      ([type, properties]) => ({
        type: type as MaterialType,
        name: properties.name,
      })
    );
  }
}
