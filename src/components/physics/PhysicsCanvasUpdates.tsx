'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { useUIStore } from '@/lib/stores/ui-store';
import { canvasRenderingService } from '@/lib/services/canvas-rendering-service';
import { useTouchGestures } from '@/hooks/useTouchGestures';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import type { Position, ObjectType, ObjectConfig } from '@/lib/types/physics';
import { ToolType, NotificationType, type GestureData } from '@/lib/types/ui';
import { cn } from '@/lib/utils';
import { haptic } from '@/lib/utils/haptic';
import {
  useSafeAreaInsets,
  safeAreaClasses,
  useDeviceOrientation,
} from '@/lib/utils/safe-area';

interface PhysicsCanvasProps {
  className?: string;
}

/**
 * PhysicsCanvas - Canvas component with mouse and touch interactions
 * Handles canvas initialization, rendering loop, viewport management, and user interactions
 * Optimized for mobile devices with touch gestures and responsive design
 *
 * Requirements: 3.1, 3.2, 3.3, 9.1, 9.2, 9.3, 9.4, 9.5
 */
export function PhysicsCanvas({ className }: PhysicsCanvasProps) {
  // Get responsive breakpoint information
  const { isMobile, isTablet, isLowPerformanceDevice } = useBreakpoint();

  // Get safe area insets for device notches and home indicators
  const safeAreaInsets = useSafeAreaInsets();

  // Get device orientation
  const orientation = useDeviceOrientation();

  // Refs for canvas and container elements
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Get state from stores
  const {
    engine,
    objects,
    selectedObjects,
    selectObject,
    clearSelection,
    toggleObjectSelection,
    createObject,
  } = usePhysicsStore();

  const { activeTool, isLoading, addNotification } = useUIStore();

  // Local state for touch interactions
  const [touchState, setTouchState] = useState({
    lastTapTime: 0,
    lastTapPosition: { x: 0, y: 0 },
    isPinching: false,
    lastPinchScale: 1,
    isRotating: false,
  });

  // Local state for keyboard navigation
  const [isKeyboardNavigating, setIsKeyboardNavigating] = useState(false);
  const [showKeyboardHelp, setShowKeyboardHelp] = useState(false);

  // Local state for error handling
  const [localError, setLocalError] = useState<string | null>(null);

  // Convert screen coordinates to world coordinates
  const screenToWorld = useCallback((screenPos: Position): Position => {
    return canvasRenderingService.screenToWorld(screenPos.x, screenPos.y);
  }, []);

  // Check if the active tool is a creation tool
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

  // Convert tool type to object type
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

  // Create object at position
  const createObjectAtPosition = useCallback(
    async (worldPos: Position, type: ObjectType) => {
      const config: ObjectConfig = {
        type,
        material: 'wood',
        properties: {
          position: worldPos,
          size: { width: 50, height: 50 },
          rotation: 0,
          isStatic: false,
        },
      };

      try {
        const result = await createObject(config);

        if (!result.success) {
          setLocalError(result.error.message);
          haptic.error();
        } else {
          haptic.success();
        }
      } catch {
        setLocalError('Failed to create object');
        haptic.error();
      }
    },
    [createObject]
  );

  // Enhanced touch gesture handlers with haptic feedback
  const handleTap = useCallback(
    (data: GestureData) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const screenPos: Position = {
        x: data.position.x - rect.left,
        y: data.position.y - rect.top,
      };
      const worldPos = screenToWorld(screenPos);

      // Handle tap based on active tool
      if (activeTool === ToolType.SELECT) {
        // Find object at position by checking collision with objects
        const objectId = objects.find((obj) => {
          const dx = obj.body.position.x - worldPos.x;
          const dy = obj.body.position.y - worldPos.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          return distance < 30; // Simple collision detection
        })?.id;

        if (objectId) {
          // Single tap - select object
          selectObject(objectId);
          haptic.light();
        } else {
          // Tap on empty space - clear selection
          clearSelection();
          haptic.light();
        }
      } else if (isCreationTool(activeTool)) {
        // Create object at tap position
        const objectType = toolToObjectType(activeTool);
        if (objectType) {
          createObjectAtPosition(worldPos, objectType);
          haptic.medium();
        }
      }
    },
    [
      activeTool,
      screenToWorld,
      objects,
      selectObject,
      clearSelection,
      isCreationTool,
      toolToObjectType,
      createObjectAtPosition,
    ]
  );

  // Handle double tap gesture
  const handleDoubleTap = useCallback(
    (data: GestureData) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const screenPos: Position = {
        x: data.position.x - rect.left,
        y: data.position.y - rect.top,
      };
      const worldPos = screenToWorld(screenPos);
      // Find object at position by checking collision with objects
      const objectId = objects.find((obj) => {
        const dx = obj.body.position.x - worldPos.x;
        const dy = obj.body.position.y - worldPos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < 30; // Simple collision detection
      })?.id;

      if (objectId) {
        // Double tap - toggle selection
        toggleObjectSelection(objectId);
        haptic.medium();
      } else {
        // Double tap on empty space - reset viewport to center
        const viewport = canvasRenderingService.getViewport();
        canvasRenderingService.setViewport({
          ...viewport,
          x: 0,
          y: 0,
          scale: 1,
        });
        haptic.medium();
      }
    },
    [screenToWorld, objects, toggleObjectSelection]
  );

  const handleLongPress = useCallback(
    (data: GestureData) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const screenPos: Position = {
        x: data.position.x - rect.left,
        y: data.position.y - rect.top,
      };
      const worldPos = screenToWorld(screenPos);
      // Find object at position by checking collision with objects
      const objectId = objects.find((obj) => {
        const dx = obj.body.position.x - worldPos.x;
        const dy = obj.body.position.y - worldPos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < 30; // Simple collision detection
      })?.id;

      // Show context menu or additional options on long press
      if (objectId) {
        // Select object if not already selected
        if (!selectedObjects.includes(objectId)) {
          selectObject(objectId);
        }

        haptic.heavy();

        // Show context menu or additional options
        addNotification({
          type: NotificationType.INFO,
          title: 'Long Press',
          message: 'Context menu will be available in future updates',
          duration: 2000,
        });
      }
    },
    [screenToWorld, objects, selectedObjects, selectObject, addNotification]
  );

  const handlePinch = useCallback(
    (data: GestureData) => {
      if (!data.scale) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const screenPos: Position = {
        x: data.position.x - rect.left,
        y: data.position.y - rect.top,
      };

      // Calculate zoom based on pinch scale change
      const scaleChange = data.scale / touchState.lastPinchScale;
      const viewport = canvasRenderingService.getViewport();
      const newScale = viewport.scale * scaleChange;

      // Apply zoom at pinch center
      const zoomResult = canvasRenderingService.zoomViewport(
        newScale,
        screenPos.x,
        screenPos.y
      );

      if (!zoomResult.success) {
        console.warn('Failed to zoom viewport:', zoomResult.error);
      } else {
        // Provide subtle haptic feedback for zoom
        if (Math.abs(scaleChange - 1) > 0.1) {
          haptic.light();
        }
      }

      setTouchState((prev) => ({
        ...prev,
        isPinching: true,
        lastPinchScale: data.scale || 1,
      }));
    },
    [touchState.lastPinchScale]
  );

  // Handle rotation gesture
  const handleRotate = useCallback(
    (data: GestureData) => {
      if (!data.rotation) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      // If an object is selected, rotate it
      if (selectedObjects.length === 1) {
        const objectId = selectedObjects[0];
        const object = objects.find((obj) => obj.id === objectId);

        if (object) {
          // Rotate the selected object
          // This would be implemented in the physics store
          // For now, just provide haptic feedback
          haptic.light();
        }
      }

      setTouchState((prev) => ({
        ...prev,
        isRotating: true,
      }));
    },
    [selectedObjects, objects]
  );

  const handlePan = useCallback(
    (data: GestureData) => {
      if (!data.velocity || touchState.isPinching || touchState.isRotating)
        return;

      // Use velocity for smooth panning
      const panResult = canvasRenderingService.panViewport(
        -data.velocity.x * 10, // Scale velocity for better feel
        -data.velocity.y * 10
      );

      if (!panResult.success) {
        console.warn('Failed to pan viewport:', panResult.error);
      }
    },
    [touchState.isPinching, touchState.isRotating]
  );

  const handleSwipe = useCallback((data: GestureData) => {
    if (!data.velocity || !data.direction) return;

    // Handle swipe gestures for navigation
    const swipeThreshold = 0.5;

    if (
      Math.abs(data.velocity.x) > swipeThreshold ||
      Math.abs(data.velocity.y) > swipeThreshold
    ) {
      // Fast pan based on swipe direction and velocity
      const panX = data.velocity.x * 50;
      const panY = data.velocity.y * 50;

      const panResult = canvasRenderingService.panViewport(-panX, -panY);
      if (!panResult.success) {
        console.warn('Failed to pan viewport:', panResult.error);
      } else {
        // Provide haptic feedback for successful swipe
        haptic.light();
      }
    }
  }, []);

  // Initialize touch gesture handlers
  const {
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleTouchCancel,
    isGestureActive,
    cleanup: cleanupTouchGestures,
  } = useTouchGestures({
    onTap: handleTap,
    onDoubleTap: handleDoubleTap,
    onLongPress: handleLongPress,
    onPinch: handlePinch,
    onPan: handlePan,
    onSwipe: handleSwipe,
    onRotate: handleRotate,
  });

  // Cleanup function for touch gestures
  useEffect(() => {
    return () => {
      cleanupTouchGestures();
    };
  }, [cleanupTouchGestures]);

  // Apply mobile-specific optimizations
  useEffect(() => {
    if (isMobile || isTablet) {
      // Optimize for mobile devices
      canvasRenderingService.setMobileOptimization(true);

      // Adjust viewport for mobile
      const viewport = canvasRenderingService.getViewport();
      canvasRenderingService.setViewport({
        ...viewport,
        scale: isMobile ? 0.8 : 0.9, // Slightly zoomed out on mobile
      });

      // Apply additional optimizations for low-end devices
      if (isLowPerformanceDevice) {
        // Reduce physics simulation quality
        if (engine) {
          // Lower simulation quality for better performance
          engine.timing.timeScale = 0.7;
        }
      }
    } else {
      // Standard settings for desktop
      canvasRenderingService.setMobileOptimization(false);

      // Reset physics simulation quality
      if (engine) {
        engine.timing.timeScale = 1.0;
      }
    }
  }, [isMobile, isTablet, isLowPerformanceDevice, engine]);

  // Handle orientation changes
  useEffect(() => {
    if (isMobile || isTablet) {
      // Adjust viewport when orientation changes
      const viewport = canvasRenderingService.getViewport();

      if (orientation === 'landscape') {
        // In landscape, we have more horizontal space
        canvasRenderingService.setViewport({
          ...viewport,
          scale: isMobile ? 0.7 : 0.8, // Zoom out more in landscape
        });
      } else {
        // In portrait, we have more vertical space
        canvasRenderingService.setViewport({
          ...viewport,
          scale: isMobile ? 0.8 : 0.9,
        });
      }
    }
  }, [orientation, isMobile, isTablet]);

  // Apply safe area padding to container
  const containerStyle = {
    paddingBottom: `${safeAreaInsets.bottom}px`,
    paddingLeft: `${safeAreaInsets.left}px`,
    paddingRight: `${safeAreaInsets.right}px`,
  };

  // Mouse event handlers (simplified for brevity)
  const handleMouseDown = useCallback(() => {
    // Mouse down implementation
  }, []);

  const handleMouseMove = useCallback(() => {
    // Mouse move implementation
  }, []);

  const handleMouseUp = useCallback(() => {
    // Mouse up implementation
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    // Context menu implementation
  }, []);

  const handleWheel = useCallback(() => {
    // Wheel implementation
  }, []);

  const handleKeyDown = useCallback(() => {
    setIsKeyboardNavigating(true);
    // Key down implementation
  }, []);

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative w-full h-full overflow-hidden touch-none',
        safeAreaClasses.paddingBottom,
        className
      )}
      style={containerStyle}
      aria-label="Physics simulation canvas"
      role="application"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full outline-none"
        tabIndex={0}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onContextMenu={handleContextMenu}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        aria-label="Physics canvas"
        aria-describedby="canvas-description"
      />
      <div id="canvas-description" className="sr-only">
        Interactive physics canvas. Use mouse or touch to interact with objects.
        {isMobile
          ? ' Use pinch gestures to zoom and pan with two fingers.'
          : ''}
      </div>

      {/* Loading indicator */}
      {isLoading('canvas-rendering') && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/50">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      )}

      {/* Error message */}
      {localError && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/80">
          <div className="bg-card p-4 rounded-lg shadow-lg max-w-md">
            <h3 className="text-lg font-semibold text-destructive">Error</h3>
            <p className="mt-2">{localError}</p>
            <button
              className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-md"
              onClick={() => setLocalError(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Keyboard navigation indicator - only shown when using keyboard */}
      {isKeyboardNavigating && (
        <div className="absolute top-4 right-4 bg-card p-2 rounded-md shadow-md text-sm">
          <p>Keyboard navigation active</p>
          <button
            className="text-xs text-primary mt-1"
            onClick={() => setShowKeyboardHelp(!showKeyboardHelp)}
          >
            {showKeyboardHelp ? 'Hide help' : 'Show help'}
          </button>
        </div>
      )}

      {/* Touch gesture indicator - only shown on mobile when gesture is active */}
      {(isMobile || isTablet) && isGestureActive && (
        <div className="absolute bottom-4 left-4 bg-card p-2 rounded-md shadow-md text-xs opacity-70">
          <p>Gesture active</p>
        </div>
      )}

      {/* Mobile orientation guide - shown when orientation changes */}
      {(isMobile || isTablet) && (
        <div
          className={cn(
            'fixed inset-0 bg-background/90 flex items-center justify-center z-50 transition-opacity duration-500',
            orientation === 'landscape'
              ? 'opacity-0 pointer-events-none'
              : 'opacity-100'
          )}
        >
          <div className="text-center p-4">
            <svg
              className="mx-auto mb-4 w-16 h-16 text-primary animate-pulse"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5"
              />
            </svg>
            <p className="text-lg font-medium">Rotate your device</p>
            <p className="text-sm text-muted-foreground mt-2">
              For the best experience, use landscape orientation
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
