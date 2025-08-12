'use client';

import { useCallback } from 'react';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { useUIStore } from '@/lib/stores/ui-store';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { useMobileOptimization } from '@/lib/utils/mobile-optimization';
import { useViewportManager } from '@/hooks/useViewportManager';
import type { Position, ObjectType, ObjectConfig } from '@/lib/types/physics';
import { ToolType, NotificationType } from '@/lib/types/ui';

/**
 * Custom hook for handling object creation logic
 */
export function useObjectCreation() {
  const { createObject } = usePhysicsStore();
  const { setLoadingState, addNotification } = useUIStore();
  const { isMobile, hasTouch } = useBreakpoint();
  const { performanceSettings, shouldReduceAnimations } =
    useMobileOptimization();
  const { constrainPositionToViewport, ensurePositionVisible } =
    useViewportManager();

  // Check if active tool is an object creation tool
  const isCreationTool = useCallback((tool: ToolType): boolean => {
    return [
      ToolType.RECTANGLE,
      ToolType.CIRCLE,
      ToolType.POLYGON,
      ToolType.TRIANGLE,
      ToolType.PENTAGON,
      ToolType.STAR,
      ToolType.ROPE,
    ].includes(tool);
  }, []);

  // Convert ToolType to ObjectType
  const toolToObjectType = useCallback((tool: ToolType): ObjectType | null => {
    switch (tool) {
      case ToolType.RECTANGLE:
        return 'rectangle';
      case ToolType.CIRCLE:
        return 'circle';
      case ToolType.POLYGON:
        return 'polygon';
      case ToolType.TRIANGLE:
        return 'triangle';
      case ToolType.PENTAGON:
        return 'pentagon';
      case ToolType.STAR:
        return 'star';
      case ToolType.ROPE:
        return 'rope';
      default:
        return null;
    }
  }, []);

  // Haptic feedback helper
  const triggerHapticFeedback = useCallback(
    (type: 'light' | 'medium' | 'heavy' = 'light') => {
      if ('vibrate' in navigator) {
        const patterns = {
          light: [10],
          medium: [20],
          heavy: [30],
        };
        navigator.vibrate(patterns[type]);
      }
    },
    []
  );

  // Create object at position
  const createObjectAtPosition = useCallback(
    async (worldPos: Position, objectType: ObjectType) => {
      try {
        setLoadingState('object-creation', 'loading');

        // Adjust object size based on device type
        const baseSize = isMobile ? 40 : 50; // Smaller objects on mobile for better performance
        const sizeMultiplier =
          performanceSettings.renderQuality === 'low' ? 0.8 : 1;
        const finalSize = baseSize * sizeMultiplier;

        // Ensure position is within viewport bounds
        const constrainedPosition = constrainPositionToViewport(worldPos, {
          width: finalSize,
          height: finalSize,
        });

        const config: ObjectConfig = {
          type: objectType,
          material: 'wood', // Default material - can be made configurable later
          properties: {
            position: constrainedPosition,
            size: { width: finalSize, height: finalSize },
          },
        };

        const result = await createObject(config);

        if (result.success) {
          // Ensure the created object is visible
          ensurePositionVisible(constrainedPosition, true);

          // Provide haptic feedback for successful creation
          if (hasTouch) {
            triggerHapticFeedback('medium');
          }

          addNotification({
            type: NotificationType.SUCCESS,
            title: 'Object Created',
            message: `${objectType} created successfully`,
            duration: shouldReduceAnimations ? 1000 : 2000,
          });
          setLoadingState('object-creation', 'success');
        } else {
          addNotification({
            type: NotificationType.ERROR,
            title: 'Creation Failed',
            message: result.error?.message || 'Failed to create object',
            duration: 4000,
          });
          setLoadingState('object-creation', 'error');
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        addNotification({
          type: NotificationType.ERROR,
          title: 'Creation Error',
          message: errorMessage,
          duration: 4000,
        });
        setLoadingState('object-creation', 'error');
      }
    },
    [
      createObject,
      setLoadingState,
      addNotification,
      isMobile,
      performanceSettings.renderQuality,
      hasTouch,
      triggerHapticFeedback,
      shouldReduceAnimations,
      constrainPositionToViewport,
      ensurePositionVisible,
    ]
  );

  return {
    // Utility functions
    isCreationTool,
    toolToObjectType,
    triggerHapticFeedback,

    // Main creation function
    createObjectAtPosition,
  };
}
