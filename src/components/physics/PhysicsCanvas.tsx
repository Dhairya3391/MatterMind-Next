'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { useUIStore } from '@/lib/stores/ui-store';
import { canvasRenderingService } from '@/lib/services/canvas-rendering-service';
import type { Position, ObjectType, ObjectConfig } from '@/lib/types/physics';
import { ToolType, NotificationType } from '@/lib/types/ui';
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

  // Store hooks
  const {
    objects,
    selectedObjects,
    selectObject,
    clearSelection,
    toggleObjectSelection,
    createObject,
  } = usePhysicsStore();
  const { activeTool, setLoadingState, addNotification } = useUIStore();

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

      // Update cursor based on hover state and active tool
      if (!mouseState.isDown) {
        if (isCreationTool(activeTool)) {
          canvas.style.cursor = 'crosshair';
        } else {
          const objectId = findObjectAtPosition(worldPos);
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
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onContextMenu={handleContextMenu}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        onMouseLeave={handleMouseUp} // Treat mouse leave as mouse up to prevent stuck states
        aria-label="Physics simulation canvas"
        role="application"
      />

      {/* Canvas overlay for selection indicators and UI elements */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Selection indicators */}
        {selectedObjects.length > 0 && (
          <div className="absolute top-2 left-2 bg-primary/10 backdrop-blur-sm rounded-md px-2 py-1 text-xs text-primary border border-primary/20">
            {selectedObjects.length} object
            {selectedObjects.length !== 1 ? 's' : ''} selected
          </div>
        )}

        {/* Viewport info (for debugging - can be removed in production) */}
        {process.env.NODE_ENV === 'development' && (
          <div className="absolute top-2 right-2 bg-muted/80 backdrop-blur-sm rounded-md px-2 py-1 text-xs text-muted-foreground">
            <div>Objects: {objects.length}</div>
            <div>Tool: {activeTool}</div>
          </div>
        )}
      </div>
    </div>
  );
}
