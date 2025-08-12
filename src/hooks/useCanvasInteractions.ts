'use client';

import { useCallback, useState } from 'react';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { useUIStore } from '@/lib/stores/ui-store';
import { canvasRenderingService } from '@/lib/services/canvas-rendering-service';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { useObjectCreation } from '@/hooks/useObjectCreation';
import { useViewportManager } from '@/hooks/useViewportManager';
import type { Position, ObjectType } from '@/lib/types/physics';
import { ToolType, NotificationType, type GestureData } from '@/lib/types/ui';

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
 * Custom hook for handling canvas mouse/touch interactions
 */
export function useCanvasInteractions(
  canvasRef: React.RefObject<HTMLCanvasElement>
) {
  const { isMobile } = useBreakpoint();
  const { objects, selectObject, clearSelection, toggleObjectSelection } =
    usePhysicsStore();
  const { activeTool, addNotification } = useUIStore();
  const {
    isCreationTool,
    toolToObjectType,
    triggerHapticFeedback,
    createObjectAtPosition,
  } = useObjectCreation();
  const { screenToWorld, ensurePositionVisible } = useViewportManager();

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
    [canvasRef]
  );

  // Use viewport manager for coordinate conversion

  // Find object at world position
  const findObjectAtPosition = useCallback(
    (worldPos: Position): string | null => {
      // Check objects in reverse order (top to bottom rendering)
      for (let i = objects.length - 1; i >= 0; i--) {
        const obj = objects[i];
        const { body } = obj;

        // Enhanced bounds check with larger touch targets on mobile
        const bounds = body.bounds;
        const touchPadding = isMobile ? 10 : 5; // Larger touch targets on mobile

        if (
          worldPos.x >= bounds.min.x - touchPadding &&
          worldPos.x <= bounds.max.x + touchPadding &&
          worldPos.y >= bounds.min.y - touchPadding &&
          worldPos.y <= bounds.max.y + touchPadding
        ) {
          return obj.id;
        }
      }
      return null;
    },
    [objects, isMobile]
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
      canvasRef,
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
        }

        setMouseState((prev) => ({
          ...prev,
          lastPosition: mousePos,
        }));
      }
    },
    [
      canvasRef,
      mouseState,
      activeTool,
      getMousePosition,
      screenToWorld,
      findObjectAtPosition,
      creationPreview.isActive,
      isCreationTool,
      hoveredObjectId,
    ]
  );

  // Handle mouse up events
  const handleMouseUp = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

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
  }, [canvasRef, activeTool, isCreationTool]);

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

          const doubleTapThreshold = isMobile ? 400 : 300;
          const distanceThreshold = isMobile ? 40 : 30;

          if (
            timeSinceLastTap < doubleTapThreshold &&
            distanceFromLastTap < distanceThreshold
          ) {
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
          // Ensure the created object is visible
          ensurePositionVisible(worldPos, true);
        }
      }
    },
    [
      canvasRef,
      activeTool,
      screenToWorld,
      findObjectAtPosition,
      selectObject,
      clearSelection,
      toggleObjectSelection,
      touchState.lastTapTime,
      touchState.lastTapPosition,
      triggerHapticFeedback,
      isMobile,
      isCreationTool,
      toolToObjectType,
      createObjectAtPosition,
      ensurePositionVisible,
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
        const { selectedObjects } = usePhysicsStore.getState();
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
      canvasRef,
      screenToWorld,
      findObjectAtPosition,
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

      // Calculate zoom with mobile-optimized sensitivity
      const scaleChange = data.scale / touchState.lastPinchScale;
      const viewport = canvasRenderingService.getViewport();

      // Mobile-optimized zoom limits and sensitivity
      const minScale = isMobile ? 0.1 : 0.2;
      const maxScale = isMobile ? 5 : 10;
      const sensitivity = isMobile ? 0.8 : 1;

      const adjustedScaleChange = 1 + (scaleChange - 1) * sensitivity;
      const newScale = Math.max(
        minScale,
        Math.min(maxScale, viewport.scale * adjustedScaleChange)
      );

      // Apply zoom at pinch center
      const zoomResult = canvasRenderingService.zoomViewport(
        newScale,
        screenPos.x,
        screenPos.y
      );

      if (!zoomResult.success) {
        console.warn('Failed to zoom viewport:', zoomResult.error);
      } else {
        // Provide haptic feedback for significant zoom changes
        if (Math.abs(adjustedScaleChange - 1) > 0.2) {
          triggerHapticFeedback('light');
        }
      }

      setTouchState((prev) => ({
        ...prev,
        isPinching: true,
        lastPinchScale: data.scale || 1,
      }));
    },
    [canvasRef, touchState.lastPinchScale, triggerHapticFeedback, isMobile]
  );

  const handlePan = useCallback(
    (data: GestureData) => {
      if (!data.velocity || touchState.isPinching) return;

      // Mobile-optimized pan sensitivity
      const panSensitivity = isMobile ? 1.2 : 1;
      const velocityMultiplier = 10;

      // Use velocity for smooth panning with mobile optimizations
      const panResult = canvasRenderingService.panViewport(
        -data.velocity.x * velocityMultiplier * panSensitivity,
        -data.velocity.y * velocityMultiplier * panSensitivity
      );

      if (!panResult.success) {
        console.warn('Failed to pan viewport:', panResult.error);
      }
    },
    [touchState.isPinching, isMobile]
  );

  const handleSwipe = useCallback(
    (data: GestureData) => {
      if (!data.velocity || !data.direction) return;

      // Mobile-optimized swipe thresholds
      const swipeThreshold = isMobile ? 0.3 : 0.5;
      const velocityMultiplier = isMobile ? 40 : 50;

      if (
        Math.abs(data.velocity.x) > swipeThreshold ||
        Math.abs(data.velocity.y) > swipeThreshold
      ) {
        // Fast pan based on swipe direction and velocity
        const panX = data.velocity.x * velocityMultiplier;
        const panY = data.velocity.y * velocityMultiplier;

        const panResult = canvasRenderingService.panViewport(-panX, -panY);
        if (!panResult.success) {
          console.warn('Failed to pan viewport:', panResult.error);
        } else {
          // Provide haptic feedback for successful swipe
          triggerHapticFeedback('light');
        }
      }
    },
    [triggerHapticFeedback, isMobile]
  );

  return {
    // State
    mouseState,
    creationPreview,
    hoveredObjectId,
    touchState,

    // Utility functions
    getMousePosition,
    screenToWorld,
    findObjectAtPosition,

    // Mouse handlers
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleContextMenu,
    handleWheel,

    // Touch handlers
    handleTap,
    handleLongPress,
    handlePinch,
    handlePan,
    handleSwipe,

    // State setters
    setCreationPreview,
    setTouchState,
  };
}
