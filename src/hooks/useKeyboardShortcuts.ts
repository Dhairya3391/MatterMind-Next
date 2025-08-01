'use client';

import { useCallback, useState } from 'react';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { useUIStore } from '@/lib/stores/ui-store';
import { canvasRenderingService } from '@/lib/services/canvas-rendering-service';
import { ToolType, NotificationType } from '@/lib/types/ui';

/**
 * Custom hook for handling keyboard shortcuts and navigation
 */
export function useKeyboardShortcuts() {
  const {
    objects,
    selectedObjects,
    selectObject,
    clearSelection,
    toggleObjectSelection,
  } = usePhysicsStore();
  const { addNotification } = useUIStore();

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

  return {
    // State
    keyboardFocusedObjectIndex,
    isKeyboardNavigating,
    showKeyboardHelp,

    // Handlers
    handleKeyDown,
    handleKeyUp,
    handleViewportKeyNavigation,

    // State setters
    setKeyboardFocusedObjectIndex,
    setIsKeyboardNavigating,
    setShowKeyboardHelp,
  };
}
