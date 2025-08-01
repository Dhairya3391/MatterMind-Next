'use client';

import React, { useRef, useEffect, useState } from 'react';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { useUIStore } from '@/lib/stores/ui-store';
import { canvasRenderingService } from '@/lib/services/canvas-rendering-service';
import { physicsEngineService } from '@/lib/physics/physics-engine-service';
import { useTouchGestures } from '@/hooks/useTouchGestures';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { useCanvasInteractions } from '@/hooks/useCanvasInteractions';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useObjectCreation } from '@/hooks/useObjectCreation';
import { useMobileOptimization } from '@/lib/utils/mobile-optimization';
import { cn } from '@/lib/utils';

interface PhysicsCanvasProps {
  className?: string;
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
  const initializationStarted = useRef(false);

  // Mobile optimization hooks
  const { isMobile } = useBreakpoint();
  const { performanceSettings } = useMobileOptimization();

  // Store hooks
  const { engine, objects, selectedObjects } = usePhysicsStore();
  const { setLoadingState, isLoading } = useUIStore();

  // Custom hooks for interactions
  const {
    mouseState,
    creationPreview,
    hoveredObjectId,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleContextMenu,
    handleWheel,
    handleTap,
    handleLongPress,
    handlePinch,
    handlePan,
    handleSwipe,
  } = useCanvasInteractions(canvasRef);

  const { showKeyboardHelp, handleKeyDown, handleKeyUp } =
    useKeyboardShortcuts();

  const { createObjectAtPosition } = useObjectCreation();

  // Initialize touch gesture handlers
  const {
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleTouchCancel,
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

  // Initialize physics engine (only once)
  useEffect(() => {
    // Don't initialize if already initialized or if initialization already started
    if (initializationStarted.current) return;

    initializationStarted.current = true;

    const initializeEngine = async () => {
      try {
        setLoadingState('physics-engine', 'loading');
        console.log('Initializing physics engine...');

        const result = await physicsEngineService.initialize();

        if (result.success) {
          console.log('Physics engine initialized successfully');
          setLoadingState('physics-engine', 'success');
          setIsInitialized(true);
        } else {
          console.error('Failed to initialize physics engine:', result.error);
          setError(
            result.error?.message || 'Failed to initialize physics engine'
          );
          setLoadingState('physics-engine', 'error');
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        console.error('Physics engine initialization error:', errorMessage);
        setError(errorMessage);
        setLoadingState('physics-engine', 'error');
      }
    };

    initializeEngine();
  }, [setLoadingState]);

  // Initialize canvas and rendering service (only after engine is ready)
  useEffect(() => {
    if (isInitialized) {
      console.log('Canvas already initialized, skipping');
      return;
    }

    if (!engine) {
      console.log('Engine not ready, waiting...');
      return;
    }

    const canvas = canvasRef.current;
    const container = containerRef.current;

    if (!canvas || !container) {
      console.log('Canvas or container not ready');
      return;
    }

    const initializeCanvas = async () => {
      try {
        setLoadingState('canvas-rendering', 'loading');
        console.log('Initializing canvas rendering...');

        // Set canvas size based on container with mobile optimizations
        const containerRect = container.getBoundingClientRect();
        const pixelRatio = isMobile
          ? Math.min(window.devicePixelRatio, 2)
          : window.devicePixelRatio;

        canvas.width = containerRect.width * pixelRatio;
        canvas.height = containerRect.height * pixelRatio;
        canvas.style.width = `${containerRect.width}px`;
        canvas.style.height = `${containerRect.height}px`;

        // Initialize rendering service
        const result = canvasRenderingService.initialize(canvas);

        if (result.success) {
          console.log('Canvas rendering initialized successfully');
          setLoadingState('canvas-rendering', 'success');
          setIsInitialized(true);
        } else {
          console.error('Failed to initialize canvas rendering:', result.error);
          setError(
            result.error?.message || 'Failed to initialize canvas rendering'
          );
          setLoadingState('canvas-rendering', 'error');
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        console.error('Canvas rendering initialization error:', errorMessage);
        setError(errorMessage);
        setLoadingState('canvas-rendering', 'error');
      }
    };

    initializeCanvas();
  }, [
    engine,
    setLoadingState,
    isMobile,
    performanceSettings.renderQuality,
    isInitialized,
  ]);

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      console.log('Component unmounting, cleaning up...');
      canvasRenderingService.dispose();
    };
  }, []);

  // Update visual feedback state when selection or hover changes
  useEffect(() => {
    const feedbackState: Parameters<
      typeof canvasRenderingService.setVisualFeedbackState
    >[0] = {
      selectedObjectIds: selectedObjects,
      hoveredObjectId,
      ...(creationPreview.isActive && {
        creationPreview: {
          isActive: true,
          type: creationPreview.type! as string,
          startPosition: creationPreview.startPosition,
          currentPosition: creationPreview.currentPosition,
        },
      }),
    };

    canvasRenderingService.setVisualFeedbackState(feedbackState);
  }, [selectedObjects, hoveredObjectId, creationPreview]);

  // Handle mouse up for object creation completion
  useEffect(() => {
    const handleGlobalMouseUp = async () => {
      if (creationPreview.isActive && creationPreview.type) {
        const { startPosition, currentPosition } = creationPreview;

        // Calculate final position (center between start and current)
        const finalPosition = {
          x: (startPosition.x + currentPosition.x) / 2,
          y: (startPosition.y + currentPosition.y) / 2,
        };

        // Create the object
        await createObjectAtPosition(finalPosition, creationPreview.type);
      }
    };

    if (mouseState.isDown) {
      document.addEventListener('mouseup', handleGlobalMouseUp);
      return () => document.removeEventListener('mouseup', handleGlobalMouseUp);
    }
  }, [mouseState.isDown, creationPreview, createObjectAtPosition]);

  // Error state
  if (error) {
    return (
      <div
        className={cn(
          'flex items-center justify-center h-full bg-red-50 dark:bg-red-950',
          className
        )}
      >
        <div className="text-center p-6">
          <h3 className="text-lg font-semibold text-red-800 dark:text-red-200 mb-2">
            Initialization Error
          </h3>
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button
            onClick={() => {
              setError(null);
              initializationStarted.current = false;
              setIsInitialized(false);
            }}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Loading state
  if (!isInitialized || isLoading()) {
    return (
      <div
        className={cn(
          'flex items-center justify-center h-full bg-gray-50 dark:bg-gray-950',
          className
        )}
      >
        <div className="text-center p-6">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">
            {isLoading()
              ? 'Loading physics simulation...'
              : 'Initializing canvas...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn('relative w-full h-full overflow-hidden', className)}
      role="application"
      aria-label="Physics simulation canvas"
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full cursor-default focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        tabIndex={0}
        role="img"
        aria-label={`Physics canvas with ${objects.length} objects. ${selectedObjects.length} selected.`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onContextMenu={handleContextMenu}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
      />

      {/* Keyboard help overlay */}
      {showKeyboardHelp && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md mx-4 max-h-96 overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">Keyboard Shortcuts</h3>
            <div className="space-y-2 text-sm">
              <div>
                <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                  1-7
                </kbd>{' '}
                Select tools
              </div>
              <div>
                <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                  S
                </kbd>{' '}
                Select tool
              </div>
              <div>
                <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                  R
                </kbd>{' '}
                Rectangle tool
              </div>
              <div>
                <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                  C
                </kbd>{' '}
                Circle tool
              </div>
              <div>
                <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                  Arrows
                </kbd>{' '}
                Navigate objects/viewport
              </div>
              <div>
                <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                  Enter/Space
                </kbd>{' '}
                Select object
              </div>
              <div>
                <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                  Ctrl+A
                </kbd>{' '}
                Select all
              </div>
              <div>
                <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                  O
                </kbd>{' '}
                Reset viewport
              </div>
              <div>
                <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                  H
                </kbd>{' '}
                Toggle help
              </div>
              <div>
                <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                  Esc
                </kbd>{' '}
                Clear selection
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
