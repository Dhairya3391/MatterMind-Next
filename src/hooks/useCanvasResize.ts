'use client';

import { useEffect, useRef, useCallback, useMemo, useState } from 'react';
import {
  CanvasResizeHandler,
  createCanvasResizeHandler,
  type CanvasResizeConfig,
  type ResizeEventData,
  type ResizeCallback,
} from '@/lib/utils/canvas-resize-handler';
import { canvasRenderingService } from '@/lib/services/canvas-rendering-service';
import { useBreakpoint } from '@/hooks/useBreakpoint';

/**
 * Hook options for canvas resize handling
 */
interface UseCanvasResizeOptions extends CanvasResizeConfig {
  // Callback for resize events
  onResize?: ResizeCallback;

  // Whether to automatically update the rendering service
  updateRenderingService?: boolean;

  // Whether to preserve viewport state during resize
  preserveViewportState?: boolean;
}

/**
 * Custom hook for handling canvas resize with ResizeObserver
 * Provides automatic canvas size management and viewport preservation
 *
 * Requirements: 2.1, 2.2, 2.4
 */
export function useCanvasResize(
  canvasRef: React.RefObject<HTMLCanvasElement>,
  containerRef: React.RefObject<HTMLElement>,
  options: UseCanvasResizeOptions = {}
) {
  const { isMobile } = useBreakpoint();
  const resizeHandlerRef = useRef<CanvasResizeHandler | null>(null);
  const isInitializedRef = useRef(false);
  const [isInitializedState, setIsInitializedState] = useState(false);

  // Default options with mobile optimizations
  const defaultOptions: UseCanvasResizeOptions = useMemo(
    () => ({
      pixelRatio: isMobile
        ? Math.min(window.devicePixelRatio, 2)
        : window.devicePixelRatio,
      maxPixelRatio: isMobile ? 2 : 3,
      debounceMs: isMobile ? 32 : 16, // Lower frequency on mobile for better performance
      preserveViewport: true,
      preserveObjectPositions: true,
      enableAdaptiveQuality: true,
      qualityThreshold: isMobile ? 1 : 2, // Lower threshold on mobile
      updateRenderingService: true,
      preserveViewportState: true,
      ...options,
    }),
    [isMobile, options]
  );

  // Handle resize events
  const handleResize = useCallback(
    (data: ResizeEventData) => {
      if (process.env.NODE_ENV !== 'production') {
        console.log('Canvas resize detected:', data);
      }

      // Update rendering service if enabled
      if (defaultOptions.updateRenderingService) {
        const resizeResult = canvasRenderingService.handleResize(
          data.newSize.width * data.pixelRatio,
          data.newSize.height * data.pixelRatio,
          defaultOptions.preserveViewportState
        );

        if (!resizeResult.success) {
          console.error(
            'Failed to update rendering service size:',
            resizeResult.error
          );
        }
      }

      // Call custom resize callback
      if (defaultOptions.onResize) {
        defaultOptions.onResize(data);
      }
    },
    [defaultOptions]
  );

  // Initialize resize handler
  const initializeResizeHandler = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;

    if (!canvas || !container || isInitializedRef.current) {
      return;
    }

    if (process.env.NODE_ENV !== 'production') {
      console.log('Initializing canvas resize handler...');
    }

    // Create resize handler
    resizeHandlerRef.current = createCanvasResizeHandler(defaultOptions);

    // Initialize with canvas and container
    const initResult = resizeHandlerRef.current.initialize(canvas, container);

    if (initResult.success) {
      // Add resize callback
      resizeHandlerRef.current.addCallback(handleResize);
      isInitializedRef.current = true;
      setIsInitializedState(true);
      if (process.env.NODE_ENV !== 'production') {
        console.log('Canvas resize handler initialized successfully');
      }
    } else {
      console.error('Failed to initialize resize handler:', initResult.error);

      // Fallback to window resize listener if ResizeObserver is not supported
      const fallbackResize = () => {
        if (!canvas || !container) return;

        const rect = container.getBoundingClientRect();
        const pixelRatio = defaultOptions.pixelRatio || 1;

        // Update canvas size
        canvas.width = rect.width * pixelRatio;
        canvas.height = rect.height * pixelRatio;
        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;

        // Scale context for high DPI
        const context = canvas.getContext('2d');
        if (context && pixelRatio !== 1) {
          context.scale(pixelRatio, pixelRatio);
        }

        // Update rendering service
        if (defaultOptions.updateRenderingService) {
          canvasRenderingService.handleResize(
            canvas.width,
            canvas.height,
            defaultOptions.preserveViewportState
          );
        }

        if (process.env.NODE_ENV !== 'production') {
          console.log('Canvas resized (fallback):', {
            width: rect.width,
            height: rect.height,
          });
        }
      };

      // Add fallback resize listener
      window.addEventListener('resize', fallbackResize);

      // Initial size update
      fallbackResize();

      // Store cleanup function
      resizeHandlerRef.current = {
        dispose: () => {
          window.removeEventListener('resize', fallbackResize);
        },
      } as CanvasResizeHandler;

      isInitializedRef.current = true;
      setIsInitializedState(true);
    }
  }, [canvasRef, containerRef, defaultOptions, handleResize]);

  // Initialize when refs are available
  useEffect(() => {
    if (
      canvasRef.current &&
      containerRef.current &&
      !isInitializedRef.current
    ) {
      initializeResizeHandler();
    }
  }, [initializeResizeHandler, canvasRef, containerRef]);

  // Update configuration when mobile state changes
  useEffect(() => {
    if (
      resizeHandlerRef.current &&
      'updateConfig' in resizeHandlerRef.current
    ) {
      resizeHandlerRef.current.updateConfig({
        pixelRatio: isMobile
          ? Math.min(window.devicePixelRatio, 2)
          : window.devicePixelRatio,
        maxPixelRatio: isMobile ? 2 : 3,
        debounceMs: isMobile ? 32 : 16,
        qualityThreshold: isMobile ? 1 : 2,
      });
    }
  }, [isMobile]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (resizeHandlerRef.current) {
        resizeHandlerRef.current.dispose();
        resizeHandlerRef.current = null;
        isInitializedRef.current = false;
        setIsInitializedState(false);
      }
    };
  }, []);

  // Force resize update
  const forceResize = useCallback(() => {
    if (resizeHandlerRef.current && 'forceUpdate' in resizeHandlerRef.current) {
      return resizeHandlerRef.current.forceUpdate();
    }

    // Fallback: trigger resize manually
    if (canvasRef.current && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const pixelRatio = defaultOptions.pixelRatio || 1;

      canvasRef.current.width = rect.width * pixelRatio;
      canvasRef.current.height = rect.height * pixelRatio;
      canvasRef.current.style.width = `${rect.width}px`;
      canvasRef.current.style.height = `${rect.height}px`;

      if (defaultOptions.updateRenderingService) {
        return canvasRenderingService.handleResize(
          canvasRef.current.width,
          canvasRef.current.height,
          defaultOptions.preserveViewportState
        );
      }
    }

    return { success: true, data: undefined };
  }, [canvasRef, containerRef, defaultOptions]);

  // Get current sizes
  const getCurrentSize = useCallback(() => {
    if (
      resizeHandlerRef.current &&
      'getCurrentSize' in resizeHandlerRef.current
    ) {
      return resizeHandlerRef.current.getCurrentSize();
    }

    if (canvasRef.current) {
      return {
        width: canvasRef.current.width,
        height: canvasRef.current.height,
      };
    }

    return { width: 0, height: 0 };
  }, [canvasRef]);

  const getContainerSize = useCallback(() => {
    if (
      resizeHandlerRef.current &&
      'getContainerSize' in resizeHandlerRef.current
    ) {
      return resizeHandlerRef.current.getContainerSize();
    }

    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
      };
    }

    return { width: 0, height: 0 };
  }, [containerRef]);

  return {
    // State
    isInitialized: isInitializedState,

    // Methods
    forceResize,
    getCurrentSize,
    getContainerSize,

    // Handler reference (for advanced usage)
    resizeHandler: resizeHandlerRef.current,
  };
}
