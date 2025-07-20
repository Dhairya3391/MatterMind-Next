'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { useUIStore } from '@/lib/stores/ui-store';
import { canvasRenderingService } from '@/lib/services/canvas-rendering-service';
import { cn } from '@/lib/utils';

interface PhysicsCanvasProps {
  className?: string;
}

/**
 * PhysicsCanvas - Basic canvas component structure with Matter.js integration
 * Handles canvas initialization, rendering loop, and viewport management
 *
 * Requirements: 3.1
 */
export function PhysicsCanvas({ className }: PhysicsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Store hooks
  const { objects } = usePhysicsStore();
  const { setLoadingState } = useUIStore();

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
        className="block w-full h-full"
        style={{
          touchAction: 'none', // Prevent default touch behaviors
          userSelect: 'none', // Prevent text selection
        }}
      />

      {/* Canvas overlay for additional UI elements (future tasks) */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Placeholder for future overlay elements like selection indicators */}
      </div>
    </div>
  );
}
