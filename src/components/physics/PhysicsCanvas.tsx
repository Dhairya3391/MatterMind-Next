'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { useUIStore } from '@/lib/stores/ui-store';
import { canvasRenderingService } from '@/lib/services/canvas-rendering-service';
import { useTouchGestures } from '@/hooks/useTouchGestures';
import type { Position, ObjectType, ObjectConfig } from '@/lib/types/physics';
import { ToolType, NotificationType, type GestureData } from '@/lib/types/ui';
import { cn } from '@/lib/utils';

interface PhysicsCanvasProps {
  className?: string;
}

/**
 * Mouse interaction state
 */
interface MouseState {
  isDown: boolean;
  isPanning: boolean;
  startPosition: Position;
  lastPosition: Position;
  button: number;
}

/**
 * Object creation preview state
 */
interface CreationPreview {
  isActive: boolean;
  type: ObjectType | null;
  startPosition: Position;
  currentPosition: Position;
}

/**
 * PhysicsCanvas - Canvas component with mouse interactions and object selection
 * Handles canvas initialization, rendering loop, viewport management, and user interactions
 *
 * Requirements: 3.1, 3.2, 3.3
 */
export function PhysicsCanvas({ className }: PhysicsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Mouse interaction state
  const [mouseState, setMouseState] = useState<MouseState>({
    isDown: false,
    isPanning: false,
    startPosition: { x: 0, y: 0 },
    lastPosition: { x: 0, y: 0 },
    button: 0,
  });

  // Object creation preview state
  const [creationPreview, setCreationPreview] = useState<CreationPreview>({
    isActive: false,
    type: null,
    startPosition: { x: 0, y: 0 },
    currentPosition: { x: 0, y: 0 },
  });

  // Hover state tracking
  const [hoveredObjectId, setHoveredObjectId] = useState<string | null>(null);

  // Touch interaction state
  const [touchState, setTouchState] = useState({
    isActive: false,
    lastTapTime: 0,
    lastTapPosition: { x: 0, y: 0 },
    isPinching: false,
    lastPinchScale: 1,
  });

  // Store hooks
  const {
    objects,
    selectedObjects,
    selectObject,
    clearSelection,
    toggleObjectSelection,
    createObject,
  } = usePhysicsStore();
  const { activeTool, setLoadingState, addNotification, isLoading } =
    useUIStore();

  // Get mouse position relative to canvas
  const getMousePosition = useCallback(
    (event: MouseEvent | React.MouseEvent): Position => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };

      const rect = canvas.getBoundingClientRect();
      return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
    },
    []
  );

  // Convert screen coordinates to world coordinates
  const screenToWorld = useCallback((screenPos: Position): Position => {
    return canvasRenderingService.screenToWorld(screenPos.x, screenPos.y);
  }, []);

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

  // Create object at position
  const createObjectAtPosition = useCallback(
    async (worldPos: Position, objectType: ObjectType) => {
      try {
        setLoadingState('object-creation', 'loading');

        const config: ObjectConfig = {
          type: objectType,
          material: 'wood', // Default material - can be made configurable later
          properties: {
            position: worldPos,
            size: { width: 50, height: 50 }, // Default size - can be made configurable later
          },
        };

        const result = await createObject(config);

        if (result.success) {
          addNotification({
            type: NotificationType.SUCCESS,
            title: 'Object Created',
            message: `${objectType} created successfully`,
            duration: 2000,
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
    [createObject, setLoadingState, addNotification]
  );

  // Find object at world position
  const findObjectAtPosition = useCallback(
    (worldPos: Position): string | null => {
      // Check objects in reverse order (top to bottom rendering)
      for (let i = objects.length - 1; i >= 0; i--) {
        const obj = objects[i];
        const { body } = obj;

        // Simple bounds check - can be enhanced with more precise collision detection
        const bounds = body.bounds;
        if (
          worldPos.x >= bounds.min.x &&
          worldPos.x <= bounds.max.x &&
          worldPos.y >= bounds.min.y &&
          worldPos.y <= bounds.max.y
        ) {
          return obj.id;
        }
      }
      return null;
    },
    [objects]
  );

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

  // Touch gesture handlers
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
        const objectId = findObjectAtPosition(worldPos);

        if (objectId) {
          // Check for double tap (within 300ms)
          const now = Date.now();
          const timeSinceLastTap = now - touchState.lastTapTime;
          const distanceFromLastTap = Math.sqrt(
            Math.pow(data.position.x - touchState.lastTapPosition.x, 2) +
              Math.pow(data.position.y - touchState.lastTapPosition.y, 2)
          );

          if (timeSinceLastTap < 300 && distanceFromLastTap < 30) {
            // Double tap - toggle selection
            toggleObjectSelection(objectId);
            triggerHapticFeedback('medium');
          } else {
            // Single tap - select object
            selectObject(objectId);
            triggerHapticFeedback('light');
          }

          setTouchState((prev) => ({
            ...prev,
            lastTapTime: now,
            lastTapPosition: data.position,
          }));
        } else {
          // Tap on empty space - clear selection
          clearSelection();
          triggerHapticFeedback('light');
        }
      } else if (isCreationTool(activeTool)) {
        // Create object at tap position
        const objectType = toolToObjectType(activeTool);
        if (objectType) {
          createObjectAtPosition(worldPos, objectType);
          triggerHapticFeedback('medium');
        }
      }
    },
    [
      activeTool,
      screenToWorld,
      findObjectAtPosition,
      selectObject,
      clearSelection,
      toggleObjectSelection,
      isCreationTool,
      toolToObjectType,
      createObjectAtPosition,
      touchState.lastTapTime,
      touchState.lastTapPosition,
      triggerHapticFeedback,
    ]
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
      const objectId = findObjectAtPosition(worldPos);

      // Show context menu or additional options on long press
      if (objectId) {
        // Select object if not already selected
        if (!selectedObjects.includes(objectId)) {
          selectObject(objectId);
        }

        triggerHapticFeedback('heavy');

        // TODO: Show context menu - will be implemented in future tasks
        addNotification({
          type: NotificationType.INFO,
          title: 'Long Press',
          message: 'Context menu will be available in future updates',
          duration: 2000,
        });
      }
    },
    [
      screenToWorld,
      findObjectAtPosition,
      selectedObjects,
      selectObject,
      addNotification,
      triggerHapticFeedback,
    ]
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
          triggerHapticFeedback('light');
        }
      }

      setTouchState((prev) => ({
        ...prev,
        isPinching: true,
        lastPinchScale: data.scale || 1,
      }));
    },
    [touchState.lastPinchScale, triggerHapticFeedback]
  );

  const handlePan = useCallback(
    (data: GestureData) => {
      if (!data.velocity || touchState.isPinching) return;

      // Use velocity for smooth panning
      const panResult = canvasRenderingService.panViewport(
        -data.velocity.x * 10, // Scale velocity for better feel
        -data.velocity.y * 10
      );

      if (!panResult.success) {
        console.warn('Failed to pan viewport:', panResult.error);
      }
    },
    [touchState.isPinching]
  );

  const handleSwipe = useCallback(
    (data: GestureData) => {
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
          triggerHapticFeedback('light');
        }
      }
    },
    [triggerHapticFeedback]
  );

  // Initialize touch gesture handlers
  const {
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleTouchCancel,
    isGestureActive,
  } = useTouchGestures({
    onTap: handleTap,
    onLongPress: handleLongPress,
    onPinch: handlePinch,
    onPan: handlePan,
    onSwipe: handleSwipe,
  });

  // Handle mouse down events
  const handleMouseDown = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      event.preventDefault();
      canvas.focus();

      const mousePos = getMousePosition(event);
      const worldPos = screenToWorld(mousePos);

      setMouseState({
        isDown: true,
        isPanning: false,
        startPosition: mousePos,
        lastPosition: mousePos,
        button: event.button,
      });

      // Handle different tools and interactions
      if (event.button === 1) {
        // Middle mouse button - start panning
        setMouseState((prev) => ({ ...prev, isPanning: true }));
        canvas.style.cursor = 'grabbing';
      } else if (activeTool === ToolType.SELECT) {
        // Left click with select tool - handle object selection
        const objectId = findObjectAtPosition(worldPos);

        if (objectId) {
          if (event.ctrlKey || event.metaKey) {
            // Multi-select with Ctrl/Cmd
            toggleObjectSelection(objectId);
          } else {
            // Single select
            selectObject(objectId);
          }
        } else {
          // Click on empty space - clear selection unless multi-selecting
          if (!event.ctrlKey && !event.metaKey) {
            clearSelection();
          }
        }
      } else if (isCreationTool(activeTool)) {
        // Object creation tool - start creation preview
        const objectType = toolToObjectType(activeTool);
        if (objectType) {
          setCreationPreview({
            isActive: true,
            type: objectType,
            startPosition: worldPos,
            currentPosition: worldPos,
          });
        }
      }
    },
    [
      activeTool,
      getMousePosition,
      screenToWorld,
      findObjectAtPosition,
      selectObject,
      clearSelection,
      toggleObjectSelection,
      isCreationTool,
      toolToObjectType,
    ]
  );

  // Handle mouse move events
  const handleMouseMove = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const mousePos = getMousePosition(event);
      const worldPos = screenToWorld(mousePos);

      // Update hover state and cursor based on active tool
      if (!mouseState.isDown) {
        const objectId = findObjectAtPosition(worldPos);

        // Update hover state
        if (objectId !== hoveredObjectId) {
          setHoveredObjectId(objectId);
        }

        // Update cursor
        if (isCreationTool(activeTool)) {
          canvas.style.cursor = 'crosshair';
        } else {
          canvas.style.cursor = objectId ? 'pointer' : 'default';
        }
      }

      // Handle dragging interactions
      if (mouseState.isDown) {
        const deltaX = mousePos.x - mouseState.lastPosition.x;
        const deltaY = mousePos.y - mouseState.lastPosition.y;

        if (mouseState.isPanning || mouseState.button === 1) {
          // Pan viewport
          const panResult = canvasRenderingService.panViewport(
            -deltaX,
            -deltaY
          );
          if (!panResult.success) {
            console.warn('Failed to pan viewport:', panResult.error);
          }
        } else if (creationPreview.isActive) {
          // Update creation preview
          setCreationPreview((prev) => ({
            ...prev,
            currentPosition: worldPos,
          }));
        } else if (
          activeTool === ToolType.SELECT &&
          selectedObjects.length > 0
        ) {
          // TODO: Object dragging will be implemented in a future task
          // For now, we just track the movement
        }

        setMouseState((prev) => ({
          ...prev,
          lastPosition: mousePos,
        }));
      }
    },
    [
      mouseState,
      activeTool,
      selectedObjects,
      getMousePosition,
      screenToWorld,
      findObjectAtPosition,
      creationPreview.isActive,
      isCreationTool,
      hoveredObjectId,
    ]
  );

  // Handle mouse up events
  const handleMouseUp = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Handle object creation completion
    if (creationPreview.isActive && creationPreview.type) {
      const { startPosition, currentPosition } = creationPreview;

      // Calculate final position (center between start and current)
      const finalPosition: Position = {
        x: (startPosition.x + currentPosition.x) / 2,
        y: (startPosition.y + currentPosition.y) / 2,
      };

      // Create the object
      await createObjectAtPosition(finalPosition, creationPreview.type);

      // Reset creation preview
      setCreationPreview({
        isActive: false,
        type: null,
        startPosition: { x: 0, y: 0 },
        currentPosition: { x: 0, y: 0 },
      });
    }

    // Reset mouse state
    setMouseState({
      isDown: false,
      isPanning: false,
      startPosition: { x: 0, y: 0 },
      lastPosition: { x: 0, y: 0 },
      button: 0,
    });

    // Reset cursor based on active tool
    if (isCreationTool(activeTool)) {
      canvas.style.cursor = 'crosshair';
    } else {
      canvas.style.cursor = 'default';
    }
  }, [creationPreview, createObjectAtPosition, activeTool, isCreationTool]);

  // Handle context menu (right click)
  const handleContextMenu = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      event.preventDefault();

      const mousePos = getMousePosition(event);
      const worldPos = screenToWorld(mousePos);
      const objectId = findObjectAtPosition(worldPos);

      // TODO: Show context menu - will be implemented in future tasks
      if (objectId) {
        console.log('Right-clicked on object:', objectId);
      } else {
        console.log('Right-clicked on empty space');
      }
    },
    [getMousePosition, screenToWorld, findObjectAtPosition]
  );

  // Handle mouse wheel for zooming
  const handleWheel = useCallback(
    (event: React.WheelEvent<HTMLCanvasElement>) => {
      event.preventDefault();

      const mousePos = getMousePosition(event);
      const viewport = canvasRenderingService.getViewport();

      // Calculate zoom factor
      const zoomFactor = event.deltaY > 0 ? 0.9 : 1.1;
      const newScale = viewport.scale * zoomFactor;

      // Apply zoom at mouse position
      const zoomResult = canvasRenderingService.zoomViewport(
        newScale,
        mousePos.x,
        mousePos.y
      );
      if (!zoomResult.success) {
        console.warn('Failed to zoom viewport:', zoomResult.error);
      }
    },
    [getMousePosition]
  );

  // Handle keyboard events for accessibility and shortcuts
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLCanvasElement>) => {
      switch (event.key) {
        case 'Escape':
          // Clear selection on Escape
          clearSelection();
          break;
        case 'Delete':
        case 'Backspace':
          // TODO: Delete selected objects - will be implemented in future tasks
          if (selectedObjects.length > 0) {
            console.log('Delete key pressed for objects:', selectedObjects);
          }
          break;
        case 'a':
          if (event.ctrlKey || event.metaKey) {
            // Select all objects with Ctrl+A
            event.preventDefault();
            const allObjectIds = objects.map((obj) => obj.id);
            if (allObjectIds.length > 0) {
              // Use the selectMultipleObjects method from the store
              const { selectMultipleObjects } = usePhysicsStore.getState();
              selectMultipleObjects(allObjectIds);
            }
          }
          break;
      }
    },
    [clearSelection, selectedObjects, objects]
  );

  // Handle canvas resize
  const handleResize = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    // Update canvas dimensions
    canvas.width = width;
    canvas.height = height;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    // Update rendering service viewport
    const result = canvasRenderingService.resize(width, height);
    if (!result.success) {
      console.error('Failed to resize canvas:', result.error);
      setError(result.error.message);
    }
  }, []);

  // Initialize canvas and rendering service
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;

    if (!canvas || !container) return;

    const initializeCanvas = async () => {
      try {
        setLoadingState('canvas-init', 'loading');
        setError(null);

        // Initialize canvas rendering service
        const result = canvasRenderingService.initialize(canvas);
        if (!result.success) {
          throw new Error(result.error.message);
        }

        // Set up resize observer for responsive behavior
        const resizeObserver = new ResizeObserver(() => {
          handleResize();
        });
        resizeObserver.observe(container);

        // Initial resize to set correct dimensions
        handleResize();

        // Start rendering loop
        const renderResult = canvasRenderingService.startRendering(
          () => objects,
          (metrics) => {
            // Optional: Handle performance metrics
            if (metrics.fps < 30) {
              console.warn('Low FPS detected:', metrics.fps);
            }
          }
        );

        if (!renderResult.success) {
          throw new Error(renderResult.error.message);
        }

        setIsInitialized(true);
        setLoadingState('canvas-init', 'success');
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        console.error('Canvas initialization error:', error);
        setError(errorMessage);
        setLoadingState('canvas-init', 'error');
      }
    };

    initializeCanvas();

    return () => {
      canvasRenderingService.dispose();
    };
  }, [objects, setLoadingState, handleResize]);

  // Update visual feedback state when selection or hover changes
  useEffect(() => {
    const feedbackState: Parameters<
      typeof canvasRenderingService.setVisualFeedbackState
    >[0] = {
      selectedObjectIds: selectedObjects,
      hoveredObjectId,
    };

    if (creationPreview.isActive && creationPreview.type) {
      feedbackState.creationPreview = {
        isActive: true,
        type: creationPreview.type,
        startPosition: creationPreview.startPosition,
        currentPosition: creationPreview.currentPosition,
      };
    }

    canvasRenderingService.setVisualFeedbackState(feedbackState);
  }, [selectedObjects, hoveredObjectId, creationPreview]);

  // Reset touch state when gesture ends
  useEffect(() => {
    if (!isGestureActive) {
      setTouchState((prev) => ({
        ...prev,
        isActive: false,
        isPinching: false,
        lastPinchScale: 1,
      }));
    }
  }, [isGestureActive]);

  // Loading state
  if (!isInitialized && !error) {
    return (
      <div
        ref={containerRef}
        className={cn(
          'flex items-center justify-center bg-background border border-border rounded-lg min-h-[400px]',
          className
        )}
      >
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">
            Initializing physics canvas...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div
        ref={containerRef}
        className={cn(
          'flex items-center justify-center bg-background border border-destructive rounded-lg min-h-[400px]',
          className
        )}
      >
        <div className="text-center space-y-2">
          <div className="w-8 h-8 text-destructive">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-full h-full"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
              />
            </svg>
          </div>
          <p className="text-sm text-destructive">
            Failed to initialize canvas
          </p>
          <p className="text-xs text-muted-foreground">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-xs text-primary hover:underline"
          >
            Reload page
          </button>
        </div>
      </div>
    );
  }

  // Main canvas render
  return (
    <div
      ref={containerRef}
      className={cn(
        'relative bg-background border border-border rounded-lg overflow-hidden min-h-[400px]',
        className
      )}
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full focus:outline-none focus:ring-2 focus:ring-primary/50"
        style={{
          touchAction: 'none', // Prevent default touch behaviors
          userSelect: 'none', // Prevent text selection
        }}
        tabIndex={0} // Make canvas focusable for keyboard events
        // Mouse events
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onContextMenu={handleContextMenu}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        onMouseLeave={handleMouseUp} // Treat mouse leave as mouse up to prevent stuck states
        // Touch events
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        aria-label="Physics simulation canvas - supports touch gestures including tap, long press, pinch-to-zoom, and pan"
        role="application"
      />

      {/* Canvas overlay for visual feedback and UI elements */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Selection indicators */}
        {selectedObjects.length > 0 && (
          <div className="absolute top-2 left-2 bg-primary/10 backdrop-blur-sm rounded-md px-3 py-2 text-xs text-primary border border-primary/20 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
              <span>
                {selectedObjects.length} object
                {selectedObjects.length !== 1 ? 's' : ''} selected
              </span>
            </div>
          </div>
        )}

        {/* Hover state indicator */}
        {hoveredObjectId && !mouseState.isDown && (
          <div className="absolute top-2 left-2 mt-12 bg-accent/10 backdrop-blur-sm rounded-md px-3 py-2 text-xs text-accent-foreground border border-accent/20 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-accent rounded-full" />
              <span>Hovering object</span>
            </div>
          </div>
        )}

        {/* Creation preview indicator */}
        {creationPreview.isActive && creationPreview.type && (
          <div className="absolute top-2 left-1/2 transform -translate-x-1/2 bg-accent/10 backdrop-blur-sm rounded-md px-4 py-2 text-sm text-accent-foreground border border-accent/20 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 border-2 border-accent border-t-transparent rounded-full animate-spin" />
              <span>Creating {creationPreview.type}...</span>
            </div>
          </div>
        )}

        {/* Active tool indicator */}
        {isCreationTool(activeTool) && !creationPreview.isActive && (
          <div className="absolute top-2 left-1/2 transform -translate-x-1/2 bg-muted/90 backdrop-blur-sm rounded-md px-4 py-2 text-sm text-muted-foreground border border-border shadow-sm">
            <div className="flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-4 h-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4.5v15m7.5-7.5h-15"
                />
              </svg>
              <span className="hidden sm:inline">
                Click to create {toolToObjectType(activeTool)}
              </span>
              <span className="sm:hidden">
                Tap to create {toolToObjectType(activeTool)}
              </span>
            </div>
          </div>
        )}

        {/* Touch gesture indicator */}
        {isGestureActive && (
          <div className="absolute top-2 right-2 bg-blue-500/10 backdrop-blur-sm rounded-md px-3 py-2 text-xs text-blue-600 border border-blue-500/20 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
              <span>Touch active</span>
            </div>
          </div>
        )}

        {/* Pinch zoom indicator */}
        {touchState.isPinching && (
          <div className="absolute top-2 left-1/2 transform -translate-x-1/2 bg-green-500/10 backdrop-blur-sm rounded-md px-4 py-2 text-sm text-green-600 border border-green-500/20 shadow-sm">
            <div className="flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-4 h-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                />
              </svg>
              <span>Pinch to zoom</span>
            </div>
          </div>
        )}

        {/* Loading state indicator */}
        {(isLoading('object-creation') || isLoading('canvas-init')) && (
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-background/90 backdrop-blur-sm rounded-lg px-6 py-4 border border-border shadow-lg">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-foreground">
                {isLoading('object-creation')
                  ? 'Creating object...'
                  : 'Initializing canvas...'}
              </span>
            </div>
          </div>
        )}

        {/* Error state indicator */}
        {error && (
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-destructive/10 backdrop-blur-sm rounded-lg px-6 py-4 border border-destructive/20 shadow-lg max-w-md">
            <div className="flex items-start gap-3">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                />
              </svg>
              <div>
                <p className="text-sm font-medium text-destructive">
                  Canvas Error
                </p>
                <p className="text-xs text-destructive/80 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Performance warning */}
        {objects.length > 50 && (
          <div className="absolute bottom-2 right-2 bg-yellow-500/10 backdrop-blur-sm rounded-md px-3 py-2 text-xs text-yellow-600 border border-yellow-500/20 shadow-sm">
            <div className="flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-3 h-3"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                />
              </svg>
              <span>High object count ({objects.length})</span>
            </div>
          </div>
        )}

        {/* Viewport info (for debugging - can be removed in production) */}
        {process.env.NODE_ENV === 'development' && (
          <div className="absolute bottom-2 right-2 bg-muted/80 backdrop-blur-sm rounded-md px-3 py-2 text-xs text-muted-foreground border border-border">
            <div>Objects: {objects.length}</div>
            <div>Tool: {activeTool}</div>
            <div>Selected: {selectedObjects.length}</div>
            {hoveredObjectId && (
              <div>Hovered: {hoveredObjectId.slice(0, 8)}...</div>
            )}
            {creationPreview.isActive && (
              <div>Preview: {creationPreview.type}</div>
            )}
            {isGestureActive && <div>Touch: Active</div>}
            {touchState.isPinching && (
              <div>Pinch: {touchState.lastPinchScale.toFixed(2)}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
