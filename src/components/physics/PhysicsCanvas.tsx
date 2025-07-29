'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { useUIStore } from '@/lib/stores/ui-store';
import { canvasRenderingService } from '@/lib/services/canvas-rendering-service';
import { useTouchGestures } from '@/hooks/useTouchGestures';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { useMobileOptimization } from '@/lib/utils/mobile-optimization';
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

  // Mobile optimization hooks
  const { isMobile, isTablet, hasTouch } = useBreakpoint();
  const { performanceSettings, shouldReduceAnimations } =
    useMobileOptimization();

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

        const config: ObjectConfig = {
          type: objectType,
          material: 'wood', // Default material - can be made configurable later
          properties: {
            position: worldPos,
            size: { width: finalSize, height: finalSize },
          },
        };

        const result = await createObject(config);

        if (result.success) {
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
    ]
  );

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

          const doubleTapThreshold = isMobile ? 400 : 300; // Longer threshold on mobile
          const distanceThreshold = isMobile ? 40 : 30; // Larger distance threshold on mobile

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
      isMobile,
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

      // Calculate zoom with mobile-optimized sensitivity
      const scaleChange = data.scale / touchState.lastPinchScale;
      const viewport = canvasRenderingService.getViewport();

      // Mobile-optimized zoom limits and sensitivity
      const minScale = isMobile ? 0.1 : 0.2;
      const maxScale = isMobile ? 5 : 10;
      const sensitivity = isMobile ? 0.8 : 1; // Reduced sensitivity on mobile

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
        if (Math.abs(adjustedScaleChange - 1) > 0.2 && hasTouch) {
          triggerHapticFeedback('light');
        }
      }

      setTouchState((prev) => ({
        ...prev,
        isPinching: true,
        lastPinchScale: data.scale || 1,
      }));
    },
    [touchState.lastPinchScale, triggerHapticFeedback, isMobile, hasTouch]
  );

  const handlePan = useCallback(
    (data: GestureData) => {
      if (!data.velocity || touchState.isPinching) return;

      // Mobile-optimized pan sensitivity
      const panSensitivity = isMobile ? 1.2 : 1;
      const velocityMultiplier = shouldReduceAnimations ? 5 : 10;

      // Use velocity for smooth panning with mobile optimizations
      const panResult = canvasRenderingService.panViewport(
        -data.velocity.x * velocityMultiplier * panSensitivity,
        -data.velocity.y * velocityMultiplier * panSensitivity
      );

      if (!panResult.success) {
        console.warn('Failed to pan viewport:', panResult.error);
      }
    },
    [touchState.isPinching, isMobile, shouldReduceAnimations]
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
          if (hasTouch) {
            triggerHapticFeedback('light');
          }
        }
      }
    },
    [triggerHapticFeedback, isMobile, hasTouch]
  );

  // Initialize touch gesture handlers
  const {
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleTouchCancel,
    isGestureActive,
  } = useTouchGestures(
    {
      onTap: handleTap,
      onLongPress: handleLongPress,
      onPinch: handlePinch,
      onPan: handlePan,
      onSwipe: handleSwipe,
    },
    {
      tapThreshold: isMobile ? 15 : 10,
      longPressDelay: isMobile ? 600 : 500,
      doubleTapDelay: isMobile ? 400 : 300,
      swipeThreshold: isMobile ? 40 : 50,
      pinchThreshold: isMobile ? 15 : 10,
    }
  );

  // Handle mouse down events
  const handleMouseDown = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      event.preventDefault();
      canvas.focus();

      // Disable keyboard navigation when mouse is used
      setIsKeyboardNavigating(false);
      setKeyboardFocusedObjectIndex(-1);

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

  // Keyboard navigation state
  const [keyboardFocusedObjectIndex, setKeyboardFocusedObjectIndex] =
    useState<number>(-1);
  const [isKeyboardNavigating, setIsKeyboardNavigating] = useState(false);
  const [showKeyboardHelp, setShowKeyboardHelp] = useState(false);

  // Handle viewport keyboard navigation
  const handleViewportKeyNavigation = useCallback(
    (key: string, shiftKey: boolean, ctrlKey: boolean) => {
      const panAmount = shiftKey ? 50 : 20; // Larger movement with Shift
      const zoomFactor = ctrlKey ? 1.2 : 1.1; // Larger zoom with Ctrl

      switch (key) {
        case 'ArrowUp':
          if (ctrlKey) {
            // Zoom in
            const viewport = canvasRenderingService.getViewport();
            const centerX = viewport.width / 2;
            const centerY = viewport.height / 2;
            canvasRenderingService.zoomViewport(
              viewport.scale * zoomFactor,
              centerX,
              centerY
            );
          } else {
            // Pan up
            canvasRenderingService.panViewport(0, -panAmount);
          }
          break;
        case 'ArrowDown':
          if (ctrlKey) {
            // Zoom out
            const viewport = canvasRenderingService.getViewport();
            const centerX = viewport.width / 2;
            const centerY = viewport.height / 2;
            canvasRenderingService.zoomViewport(
              viewport.scale / zoomFactor,
              centerX,
              centerY
            );
          } else {
            // Pan down
            canvasRenderingService.panViewport(0, panAmount);
          }
          break;
        case 'ArrowLeft':
          if (!ctrlKey) {
            // Pan left
            canvasRenderingService.panViewport(-panAmount, 0);
          }
          break;
        case 'ArrowRight':
          if (!ctrlKey) {
            // Pan right
            canvasRenderingService.panViewport(panAmount, 0);
          }
          break;
      }
    },
    []
  );

  // Handle keyboard events for accessibility and shortcuts
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLCanvasElement>) => {
      // Prevent default behavior for handled keys
      const handledKeys = [
        'Escape',
        'Delete',
        'Backspace',
        'a',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Enter',
        ' ',
        'Tab',
        '1',
        '2',
        '3',
        '4',
        '5',
        '6',
        '7',
        'r',
        'c',
        'p',
        't',
        'h',
        's',
        'o',
        'z',
        'y',
      ];

      if (
        handledKeys.includes(event.key) ||
        (event.ctrlKey && ['a', 'z', 'y'].includes(event.key.toLowerCase()))
      ) {
        event.preventDefault();
      }

      // Enable keyboard navigation mode
      setIsKeyboardNavigating(true);

      switch (event.key) {
        case 'Escape':
          // Close help overlay first, then clear selection
          if (showKeyboardHelp) {
            setShowKeyboardHelp(false);
          } else {
            // Clear selection and exit keyboard navigation
            clearSelection();
            setKeyboardFocusedObjectIndex(-1);
            setIsKeyboardNavigating(false);
          }
          break;

        case 'Delete':
        case 'Backspace':
          // TODO: Delete selected objects - will be implemented in future tasks
          if (selectedObjects.length > 0) {
            console.log('Delete key pressed for objects:', selectedObjects);
            addNotification({
              type: NotificationType.INFO,
              title: 'Delete Action',
              message: `Delete functionality will be available in future updates`,
              duration: 2000,
            });
          }
          break;

        case 'a':
          if (event.ctrlKey || event.metaKey) {
            // Select all objects with Ctrl+A
            const allObjectIds = objects.map((obj) => obj.id);
            if (allObjectIds.length > 0) {
              const { selectMultipleObjects } = usePhysicsStore.getState();
              selectMultipleObjects(allObjectIds);
              addNotification({
                type: NotificationType.SUCCESS,
                title: 'Selection',
                message: `Selected all ${allObjectIds.length} objects`,
                duration: 2000,
              });
            }
          }
          break;

        case 'ArrowUp':
        case 'ArrowDown':
        case 'ArrowLeft':
        case 'ArrowRight':
          if (event.altKey || objects.length === 0 || !isKeyboardNavigating) {
            // Viewport navigation with Alt key or when no objects exist
            handleViewportKeyNavigation(
              event.key,
              event.shiftKey,
              event.ctrlKey
            );

            const action = event.ctrlKey
              ? event.key === 'ArrowUp'
                ? 'Zoomed in'
                : event.key === 'ArrowDown'
                  ? 'Zoomed out'
                  : ''
              : `Panned ${event.key.replace('Arrow', '').toLowerCase()}`;

            if (action) {
              addNotification({
                type: NotificationType.INFO,
                title: 'Viewport',
                message: action,
                duration: 800,
              });
            }
          } else {
            // Navigate through objects with arrow keys
            let newIndex = keyboardFocusedObjectIndex;

            if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
              newIndex = (keyboardFocusedObjectIndex + 1) % objects.length;
            } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
              newIndex =
                keyboardFocusedObjectIndex <= 0
                  ? objects.length - 1
                  : keyboardFocusedObjectIndex - 1;
            }

            setKeyboardFocusedObjectIndex(newIndex);

            // Announce the focused object to screen readers
            const focusedObject = objects[newIndex];
            if (focusedObject) {
              addNotification({
                type: NotificationType.INFO,
                title: 'Navigation',
                message: `Focused on ${focusedObject.type} object`,
                duration: 1000,
              });
            }
          }
          break;

        case 'Enter':
        case ' ':
          // Select/toggle selection of focused object
          if (
            keyboardFocusedObjectIndex >= 0 &&
            keyboardFocusedObjectIndex < objects.length
          ) {
            const objectId = objects[keyboardFocusedObjectIndex].id;
            if (event.shiftKey) {
              toggleObjectSelection(objectId);
            } else {
              selectObject(objectId);
            }

            addNotification({
              type: NotificationType.SUCCESS,
              title: 'Selection',
              message: `${event.shiftKey ? 'Toggled' : 'Selected'} ${objects[keyboardFocusedObjectIndex].type} object`,
              duration: 1500,
            });
          }
          break;

        // Tool selection shortcuts
        case '1':
          useUIStore.getState().setActiveTool(ToolType.SELECT);
          addNotification({
            type: NotificationType.INFO,
            title: 'Tool Changed',
            message: 'Select tool activated',
            duration: 1000,
          });
          break;
        case '2':
          useUIStore.getState().setActiveTool(ToolType.RECTANGLE);
          addNotification({
            type: NotificationType.INFO,
            title: 'Tool Changed',
            message: 'Rectangle tool activated',
            duration: 1000,
          });
          break;
        case '3':
          useUIStore.getState().setActiveTool(ToolType.CIRCLE);
          addNotification({
            type: NotificationType.INFO,
            title: 'Tool Changed',
            message: 'Circle tool activated',
            duration: 1000,
          });
          break;
        case '4':
          useUIStore.getState().setActiveTool(ToolType.POLYGON);
          addNotification({
            type: NotificationType.INFO,
            title: 'Tool Changed',
            message: 'Polygon tool activated',
            duration: 1000,
          });
          break;
        case '5':
          useUIStore.getState().setActiveTool(ToolType.TRIANGLE);
          addNotification({
            type: NotificationType.INFO,
            title: 'Tool Changed',
            message: 'Triangle tool activated',
            duration: 1000,
          });
          break;
        case '6':
          useUIStore.getState().setActiveTool(ToolType.PENTAGON);
          addNotification({
            type: NotificationType.INFO,
            title: 'Tool Changed',
            message: 'Pentagon tool activated',
            duration: 1000,
          });
          break;
        case '7':
          useUIStore.getState().setActiveTool(ToolType.STAR);
          addNotification({
            type: NotificationType.INFO,
            title: 'Tool Changed',
            message: 'Star tool activated',
            duration: 1000,
          });
          break;

        // Quick actions
        case 'r':
          if (!event.ctrlKey && !event.metaKey) {
            useUIStore.getState().setActiveTool(ToolType.RECTANGLE);
            addNotification({
              type: NotificationType.INFO,
              title: 'Tool Changed',
              message: 'Rectangle tool activated',
              duration: 1000,
            });
          }
          break;
        case 'c':
          if (!event.ctrlKey && !event.metaKey) {
            useUIStore.getState().setActiveTool(ToolType.CIRCLE);
            addNotification({
              type: NotificationType.INFO,
              title: 'Tool Changed',
              message: 'Circle tool activated',
              duration: 1000,
            });
          }
          break;
        case 'p':
          if (!event.ctrlKey && !event.metaKey) {
            useUIStore.getState().setActiveTool(ToolType.POLYGON);
            addNotification({
              type: NotificationType.INFO,
              title: 'Tool Changed',
              message: 'Polygon tool activated',
              duration: 1000,
            });
          }
          break;
        case 't':
          if (!event.ctrlKey && !event.metaKey) {
            useUIStore.getState().setActiveTool(ToolType.TRIANGLE);
            addNotification({
              type: NotificationType.INFO,
              title: 'Tool Changed',
              message: 'Triangle tool activated',
              duration: 1000,
            });
          }
          break;
        case 's':
          if (!event.ctrlKey && !event.metaKey) {
            useUIStore.getState().setActiveTool(ToolType.SELECT);
            addNotification({
              type: NotificationType.INFO,
              title: 'Tool Changed',
              message: 'Select tool activated',
              duration: 1000,
            });
          }
          break;

        // Viewport controls
        case 'o':
          // Reset viewport to origin
          const resetResult = canvasRenderingService.setViewport({
            x: 0,
            y: 0,
            scale: 1,
          });
          if (resetResult.success) {
            addNotification({
              type: NotificationType.SUCCESS,
              title: 'Viewport',
              message: 'Viewport reset to origin',
              duration: 1500,
            });
          }
          break;

        case 'h':
          // Toggle help/shortcuts overlay
          setShowKeyboardHelp(!showKeyboardHelp);
          addNotification({
            type: NotificationType.INFO,
            title: 'Keyboard Help',
            message: showKeyboardHelp
              ? 'Keyboard help hidden'
              : 'Keyboard help shown',
            duration: 1500,
          });
          break;

        // Undo/Redo (placeholder for future implementation)
        case 'z':
          if (event.ctrlKey || event.metaKey) {
            if (event.shiftKey) {
              // Redo
              addNotification({
                type: NotificationType.INFO,
                title: 'Redo',
                message:
                  'Redo functionality will be available in future updates',
                duration: 2000,
              });
            } else {
              // Undo
              addNotification({
                type: NotificationType.INFO,
                title: 'Undo',
                message:
                  'Undo functionality will be available in future updates',
                duration: 2000,
              });
            }
          }
          break;
        case 'y':
          if (event.ctrlKey || event.metaKey) {
            // Redo (alternative shortcut)
            addNotification({
              type: NotificationType.INFO,
              title: 'Redo',
              message: 'Redo functionality will be available in future updates',
              duration: 2000,
            });
          }
          break;
      }
    },
    [
      clearSelection,
      selectedObjects,
      objects,
      keyboardFocusedObjectIndex,
      selectObject,
      toggleObjectSelection,
      addNotification,
      showKeyboardHelp,
      handleViewportKeyNavigation,
      isKeyboardNavigating,
    ]
  );

  // Handle key up events
  const handleKeyUp = useCallback(
    (event: React.KeyboardEvent<HTMLCanvasElement>) => {
      // Reset keyboard navigation mode on Tab key release
      if (event.key === 'Tab') {
        setIsKeyboardNavigating(true);
      }
    },
    []
  );

  // Handle canvas resize
  const handleResize = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    // Mobile-optimized canvas sizing
    const pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 2 : 3); // Limit pixel ratio on mobile

    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    // Update canvas context scaling
    const context = canvas.getContext('2d');
    if (context) {
      context.scale(pixelRatio, pixelRatio);
    }

    // Update rendering service viewport
    const result = canvasRenderingService.resize(width, height);
    if (!result.success) {
      console.error('Failed to resize canvas:', result.error);
      setError(result.error.message);
    }
  }, [isMobile]);

  // Initialize canvas and rendering service
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;

    if (!canvas || !container) return;

    const initializeCanvas = async () => {
      try {
        setLoadingState('canvas-init', 'loading');
        setError(null);

        // Mobile-specific canvas setup
        const context = canvas.getContext('2d');
        if (!context) {
          throw new Error('Failed to get 2D context');
        }

        // Apply mobile-specific optimizations
        if (isMobile || isTablet) {
          // Optimize for mobile performance
          context.imageSmoothingEnabled = !shouldReduceAnimations;
          context.imageSmoothingQuality =
            performanceSettings.renderQuality === 'high' ? 'high' : 'low';
        }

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
  }, [
    objects,
    setLoadingState,
    handleResize,
    isMobile,
    isTablet,
    performanceSettings.renderQuality,
    shouldReduceAnimations,
  ]);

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
        className={cn(
          'block w-full h-full focus:outline-none focus:ring-2 focus:ring-primary/50',
          'touch-none select-none', // Prevent default touch behaviors
          isMobile && 'cursor-none', // Hide cursor on mobile
          isGestureActive && 'cursor-grabbing'
        )}
        style={{
          touchAction: 'none', // Prevent default touch behaviors
          userSelect: 'none', // Prevent text selection
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
        tabIndex={0} // Make canvas focusable for keyboard events
        // Mouse events
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onContextMenu={handleContextMenu}
        onWheel={handleWheel}
        onMouseLeave={handleMouseUp} // Treat mouse leave as mouse up to prevent stuck states
        // Keyboard events
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        // Touch events
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        // Accessibility attributes
        aria-label={`Physics simulation canvas with ${objects.length} objects. Use arrow keys to navigate objects, Enter or Space to select, number keys 1-7 to switch tools. Press H for help.`}
        aria-describedby="canvas-instructions"
        aria-live="polite"
        aria-atomic="false"
        role="application"
        data-keyboard-navigating={isKeyboardNavigating}
        data-focused-object-index={keyboardFocusedObjectIndex}
      />

      {/* Hidden instructions for screen readers */}
      <div id="canvas-instructions" className="sr-only">
        <p>
          Interactive physics simulation canvas. Use the following keyboard
          shortcuts:
        </p>
        <ul>
          <li>
            Arrow keys: Navigate between objects or pan viewport (with Alt key)
          </li>
          <li>Enter or Space: Select focused object</li>
          <li>Shift + Enter/Space: Toggle selection of focused object</li>
          <li>Escape: Clear selection and exit keyboard navigation</li>
          <li>Ctrl/Cmd + A: Select all objects</li>
          <li>
            Number keys 1-7: Switch between tools (1=Select, 2=Rectangle,
            3=Circle, etc.)
          </li>
          <li>
            Letter keys: Quick tool access (S=Select, R=Rectangle, C=Circle,
            P=Polygon, T=Triangle)
          </li>
          <li>Ctrl + Arrow Up/Down: Zoom in/out</li>
          <li>Shift + Arrow keys: Pan viewport faster</li>
          <li>O: Reset viewport to origin</li>
          <li>H: Show keyboard shortcuts help</li>
          <li>Delete/Backspace: Delete selected objects</li>
        </ul>
      </div>

      {/* Canvas overlay for visual feedback and UI elements */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Keyboard navigation indicator */}
        {isKeyboardNavigating &&
          keyboardFocusedObjectIndex >= 0 &&
          keyboardFocusedObjectIndex < objects.length && (
            <div className="absolute top-2 right-2 bg-accent/10 backdrop-blur-sm rounded-md px-3 py-2 text-xs text-accent-foreground border border-accent/20 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-accent rounded-full animate-pulse" />
                <span>
                  Keyboard focus: {objects[keyboardFocusedObjectIndex]?.type} (
                  {keyboardFocusedObjectIndex + 1}/{objects.length})
                </span>
              </div>
            </div>
          )}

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

        {/* Keyboard shortcuts help overlay */}
        {showKeyboardHelp && (
          <div className="absolute inset-4 bg-background/95 backdrop-blur-sm rounded-lg border border-border shadow-lg pointer-events-auto z-50">
            <div className="p-6 h-full overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">
                  Keyboard Shortcuts
                </h3>
                <button
                  onClick={() => setShowKeyboardHelp(false)}
                  className="p-2 hover:bg-accent rounded-md transition-colors"
                  aria-label="Close keyboard shortcuts help"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="w-5 h-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div>
                  <h4 className="font-medium text-foreground mb-3">
                    Navigation
                  </h4>
                  <div className="space-y-2 text-muted-foreground">
                    <div className="flex justify-between">
                      <span>Arrow Keys</span>
                      <span>Navigate objects</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Alt + Arrow Keys</span>
                      <span>Pan viewport</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Ctrl + ↑/↓</span>
                      <span>Zoom in/out</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shift + Arrow Keys</span>
                      <span>Fast pan</span>
                    </div>
                    <div className="flex justify-between">
                      <span>O</span>
                      <span>Reset viewport</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-foreground mb-3">
                    Selection
                  </h4>
                  <div className="space-y-2 text-muted-foreground">
                    <div className="flex justify-between">
                      <span>Enter / Space</span>
                      <span>Select object</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shift + Enter/Space</span>
                      <span>Toggle selection</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Ctrl + A</span>
                      <span>Select all</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Escape</span>
                      <span>Clear selection</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Delete</span>
                      <span>Delete selected</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-foreground mb-3">
                    Tools (Numbers)
                  </h4>
                  <div className="space-y-2 text-muted-foreground">
                    <div className="flex justify-between">
                      <span>1</span>
                      <span>Select tool</span>
                    </div>
                    <div className="flex justify-between">
                      <span>2</span>
                      <span>Rectangle</span>
                    </div>
                    <div className="flex justify-between">
                      <span>3</span>
                      <span>Circle</span>
                    </div>
                    <div className="flex justify-between">
                      <span>4</span>
                      <span>Polygon</span>
                    </div>
                    <div className="flex justify-between">
                      <span>5</span>
                      <span>Triangle</span>
                    </div>
                    <div className="flex justify-between">
                      <span>6</span>
                      <span>Pentagon</span>
                    </div>
                    <div className="flex justify-between">
                      <span>7</span>
                      <span>Star</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-foreground mb-3">
                    Tools (Letters)
                  </h4>
                  <div className="space-y-2 text-muted-foreground">
                    <div className="flex justify-between">
                      <span>S</span>
                      <span>Select tool</span>
                    </div>
                    <div className="flex justify-between">
                      <span>R</span>
                      <span>Rectangle</span>
                    </div>
                    <div className="flex justify-between">
                      <span>C</span>
                      <span>Circle</span>
                    </div>
                    <div className="flex justify-between">
                      <span>P</span>
                      <span>Polygon</span>
                    </div>
                    <div className="flex justify-between">
                      <span>T</span>
                      <span>Triangle</span>
                    </div>
                    <div className="flex justify-between">
                      <span>H</span>
                      <span>Toggle this help</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-border">
                <p className="text-xs text-muted-foreground">
                  Press{' '}
                  <kbd className="px-1 py-0.5 bg-muted rounded text-xs">H</kbd>{' '}
                  to toggle this help overlay, or{' '}
                  <kbd className="px-1 py-0.5 bg-muted rounded text-xs">
                    Escape
                  </kbd>{' '}
                  to close.
                </p>
              </div>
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
            {isKeyboardNavigating && <div>Keyboard: Active</div>}
            {keyboardFocusedObjectIndex >= 0 && (
              <div>Focus: {keyboardFocusedObjectIndex}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
