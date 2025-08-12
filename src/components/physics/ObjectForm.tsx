'use client';

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Checkbox,
} from '@/components/ui';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { ValidationService } from '@/lib/services/validation-service';
import { MaterialService } from '@/lib/services/material-service';
import { useViewportManager } from '@/hooks/useViewportManager';
import type {
  ObjectConfig,
  ObjectType,
  MaterialType,
} from '@/lib/types/physics';
import { AlertCircle, Plus, Eye } from 'lucide-react';

interface ObjectFormProps {
  onSubmit?: (config: ObjectConfig) => void;
  onPreview?: (config: ObjectConfig) => void;
  className?: string;
}

interface FormData {
  type: ObjectType;
  material: MaterialType;
  label: string;
  width: number;
  height: number;
  x: number;
  y: number;
  rotation: number;
  density: number;
  friction: number;
  restitution: number;
  isStatic: boolean;
}

// Get initial default position from viewport center
const getInitialFormData = (
  getDefaultPosition: () => { x: number; y: number }
): FormData => {
  const defaultPosition = getDefaultPosition();

  return {
    type: 'rectangle',
    material: 'wood',
    label: '',
    width: 50,
    height: 50,
    x: Math.round(defaultPosition.x),
    y: Math.round(defaultPosition.y),
    rotation: 0,
    density: 0.6,
    friction: 0.4,
    restitution: 0.3,
    isStatic: false,
  };
};

const objectTypes: Array<{ value: ObjectType; label: string }> = [
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'circle', label: 'Circle' },
  { value: 'polygon', label: 'Polygon' },
  { value: 'triangle', label: 'Triangle' },
  { value: 'pentagon', label: 'Pentagon' },
  { value: 'star', label: 'Star' },
  { value: 'rope', label: 'Rope' },
];

export function ObjectForm({
  onSubmit,
  onPreview,
  className,
}: ObjectFormProps) {
  const { createObject, loadingState } = usePhysicsStore();
  const { getDefaultObjectPosition, constrainPositionToViewport } =
    useViewportManager();
  const [formData, setFormData] = useState<FormData>(() =>
    getInitialFormData(getDefaultObjectPosition)
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  // Get material options
  const materialOptions = useMemo(() => {
    return MaterialService.getMaterialNames();
  }, []);

  // Get validation constraints
  const constraints = useMemo(() => {
    return ValidationService.getConstraints();
  }, []);

  // Update default position when viewport changes (e.g., after canvas resize)
  useEffect(() => {
    const updateDefaultPosition = () => {
      // Only update if the current position is outside viewport
      const currentPosition = { x: formData.x, y: formData.y };
      const objectSize = { width: formData.width, height: formData.height };
      const clampedPosition = constrainPositionToViewport(
        currentPosition,
        objectSize
      );

      // If position needs clamping, update it
      if (
        clampedPosition.x !== currentPosition.x ||
        clampedPosition.y !== currentPosition.y
      ) {
        setFormData((prev) => ({
          ...prev,
          x: Math.round(clampedPosition.x),
          y: Math.round(clampedPosition.y),
        }));
      }
    };

    // Update position when form data changes (size changes affect positioning)
    updateDefaultPosition();
  }, [
    formData.width,
    formData.height,
    formData.x,
    formData.y,
    constrainPositionToViewport,
  ]);

  // Real-time validation
  const validateField = useCallback((field: string, value: unknown) => {
    const result = ValidationService.validateFormInput(field, value);

    setErrors((prev) => {
      const newErrors = { ...prev };
      if (result.success) {
        delete newErrors[field];
      } else {
        newErrors[field] = result.error.message;
      }
      return newErrors;
    });

    return result.success;
  }, []);

  // Handle input changes with validation
  const handleInputChange = useCallback(
    (field: keyof FormData, value: unknown) => {
      setFormData((prev) => {
        const newData = { ...prev, [field]: value };

        // If position changed, validate it's within viewport bounds
        if (field === 'x' || field === 'y') {
          const position = { x: newData.x, y: newData.y };
          const objectSize = { width: newData.width, height: newData.height };
          const clampedPosition = constrainPositionToViewport(
            position,
            objectSize
          );

          // Update both x and y if clamping occurred
          if (
            clampedPosition.x !== position.x ||
            clampedPosition.y !== position.y
          ) {
            newData.x = Math.round(clampedPosition.x);
            newData.y = Math.round(clampedPosition.y);
          }
        }

        return newData;
      });

      // Validate numeric fields
      if (
        ['width', 'height', 'density', 'friction', 'restitution'].includes(
          field
        )
      ) {
        validateField(field, value);
      }
    },
    [validateField, constrainPositionToViewport]
  );

  // Auto-update material properties when material changes
  const handleMaterialChange = useCallback((material: MaterialType) => {
    const materialProps = MaterialService.getMaterialProperties(material);
    setFormData((prev) => ({
      ...prev,
      material,
      density: materialProps.density,
      friction: materialProps.friction,
      restitution: materialProps.restitution,
    }));

    // Clear related errors
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors.density;
      delete newErrors.friction;
      delete newErrors.restitution;
      return newErrors;
    });
  }, []);

  // Create object configuration from form data
  const createObjectConfig = useCallback((): ObjectConfig => {
    const config: ObjectConfig = {
      type: formData.type,
      material: formData.material,
      properties: {
        position: { x: formData.x, y: formData.y },
        size: { width: formData.width, height: formData.height },
        rotation: formData.rotation,
        density: formData.density,
        friction: formData.friction,
        restitution: formData.restitution,
        isStatic: formData.isStatic,
      },
    };

    if (formData.label.trim()) {
      config.label = formData.label;
    }

    return config;
  }, [formData]);

  // Handle form submission
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      const config = createObjectConfig();
      const validation = ValidationService.validateObjectConfig(config);

      if (!validation.isValid) {
        const fieldErrors: Record<string, string> = {};
        validation.errors.forEach((error) => {
          fieldErrors[error.field] = error.message;
        });
        setErrors(fieldErrors);
        return;
      }

      try {
        // Check if physics engine is initialized
        const { engine } = usePhysicsStore.getState();
        if (!engine) {
          throw new Error(
            'Physics engine not initialized. Please wait for initialization to complete.'
          );
        }

        const result = await createObject(config);
        if (result.success) {
          onSubmit?.(config);
          // Reset form on successful creation with new viewport-centered position
          setFormData(getInitialFormData(getDefaultObjectPosition));
          setErrors({});
        }
      } catch (error) {
        console.error('Failed to create object:', error);
      }
    },
    [createObjectConfig, createObject, onSubmit, getDefaultObjectPosition]
  );

  // Handle preview
  const handlePreview = useCallback(() => {
    const config = createObjectConfig();
    const validation = ValidationService.validateObjectConfig(config);

    if (validation.isValid) {
      onPreview?.(config);
      setIsPreviewMode(true);
      setTimeout(() => setIsPreviewMode(false), 2000);
    }
  }, [createObjectConfig, onPreview]);

  const hasErrors = Object.keys(errors).length > 0;
  const isLoading = loadingState === 'loading';

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Create Object
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Object Type */}
          <div className="space-y-2">
            <Label htmlFor="type">Object Type</Label>
            <Select
              value={formData.type}
              onValueChange={(value: ObjectType) =>
                handleInputChange('type', value)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select object type" />
              </SelectTrigger>
              <SelectContent>
                {objectTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Material */}
          <div className="space-y-2">
            <Label htmlFor="material">Material</Label>
            <Select
              value={formData.material}
              onValueChange={handleMaterialChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select material" />
              </SelectTrigger>
              <SelectContent>
                {materialOptions.map((material) => (
                  <SelectItem key={material.type} value={material.type}>
                    {material.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Label */}
          <div className="space-y-2">
            <Label htmlFor="label">Label (Optional)</Label>
            <Input
              id="label"
              value={formData.label}
              onChange={(e) => handleInputChange('label', e.target.value)}
              placeholder="Enter object label"
            />
          </div>

          {/* Size */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="width">Width</Label>
              <Input
                id="width"
                type="number"
                value={formData.width}
                onChange={(e) =>
                  handleInputChange('width', parseFloat(e.target.value))
                }
                min={constraints.size.min}
                max={constraints.size.max}
                className={errors.width ? 'border-destructive' : ''}
              />
              {errors.width && (
                <motion.p
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-sm text-destructive flex items-center gap-1"
                >
                  <AlertCircle className="h-3 w-3" />
                  {errors.width}
                </motion.p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="height">Height</Label>
              <Input
                id="height"
                type="number"
                value={formData.height}
                onChange={(e) =>
                  handleInputChange('height', parseFloat(e.target.value))
                }
                min={constraints.size.min}
                max={constraints.size.max}
                className={errors.height ? 'border-destructive' : ''}
              />
              {errors.height && (
                <motion.p
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-sm text-destructive flex items-center gap-1"
                >
                  <AlertCircle className="h-3 w-3" />
                  {errors.height}
                </motion.p>
              )}
            </div>
          </div>

          {/* Position */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="x">X Position</Label>
              <Input
                id="x"
                type="number"
                value={formData.x}
                onChange={(e) =>
                  handleInputChange('x', parseFloat(e.target.value))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="y">Y Position</Label>
              <Input
                id="y"
                type="number"
                value={formData.y}
                onChange={(e) =>
                  handleInputChange('y', parseFloat(e.target.value))
                }
              />
            </div>
          </div>

          {/* Physics Properties */}
          <div className="space-y-4">
            <h4 className="font-medium">Physics Properties</h4>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="density">Density</Label>
                <Input
                  id="density"
                  type="number"
                  step="0.1"
                  value={formData.density}
                  onChange={(e) =>
                    handleInputChange('density', parseFloat(e.target.value))
                  }
                  min={constraints.density.min}
                  max={constraints.density.max}
                  className={errors.density ? 'border-destructive' : ''}
                />
                {errors.density && (
                  <motion.p
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm text-destructive flex items-center gap-1"
                  >
                    <AlertCircle className="h-3 w-3" />
                    {errors.density}
                  </motion.p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="friction">Friction</Label>
                <Input
                  id="friction"
                  type="number"
                  step="0.1"
                  value={formData.friction}
                  onChange={(e) =>
                    handleInputChange('friction', parseFloat(e.target.value))
                  }
                  min={constraints.friction.min}
                  max={constraints.friction.max}
                  className={errors.friction ? 'border-destructive' : ''}
                />
                {errors.friction && (
                  <motion.p
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm text-destructive flex items-center gap-1"
                  >
                    <AlertCircle className="h-3 w-3" />
                    {errors.friction}
                  </motion.p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="restitution">Restitution</Label>
                <Input
                  id="restitution"
                  type="number"
                  step="0.1"
                  value={formData.restitution}
                  onChange={(e) =>
                    handleInputChange('restitution', parseFloat(e.target.value))
                  }
                  min={constraints.restitution.min}
                  max={constraints.restitution.max}
                  className={errors.restitution ? 'border-destructive' : ''}
                />
                {errors.restitution && (
                  <motion.p
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm text-destructive flex items-center gap-1"
                  >
                    <AlertCircle className="h-3 w-3" />
                    {errors.restitution}
                  </motion.p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="rotation">Rotation (radians)</Label>
                <Input
                  id="rotation"
                  type="number"
                  step="0.1"
                  value={formData.rotation}
                  onChange={(e) =>
                    handleInputChange('rotation', parseFloat(e.target.value))
                  }
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="isStatic"
                checked={formData.isStatic}
                onCheckedChange={(checked: boolean) =>
                  handleInputChange('isStatic', checked)
                }
              />
              <Label htmlFor="isStatic">Static Object</Label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handlePreview}
              disabled={hasErrors || isLoading}
              className={isPreviewMode ? 'bg-accent' : ''}
            >
              <Eye className="h-4 w-4 mr-2" />
              {isPreviewMode ? 'Previewing...' : 'Preview'}
            </Button>

            <Button
              type="submit"
              disabled={hasErrors || isLoading}
              className="flex-1"
            >
              {isLoading ? 'Creating...' : 'Create Object'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
