/**
 * useViewportManager - Hook for viewport management functionality
 * Provides access to viewport state and coordinate transformations
 */

import { useCallback, useEffect, useState } from 'react';
import { viewportManager } from '@/lib/services/viewport-manager';
import type { Position, Size } from '@/lib/types';

export interface UseViewportManagerReturn {
  // State
  viewportCenter: Position;
  viewportZoom: number;
  canvasSize: Size;

  // Actions
  setViewportCenter: (position: Position) => void;
  setViewportZoom: (zoom: number) => void;
  panToPosition: (position: Position, animated?: boolean) => void;
  ensurePositionVisible: (position: Position, animated?: boolean) => void;
  resetViewport: () => void;

  // Coordinate transformations
  screenToWorld: (screenPos: Position) => Position;
  worldToScreen: (worldPos: Position) => Position;

  // Utilities
  isPositionVisible: (position: Position, margin?: number) => boolean;
  constrainPositionToViewport: (
    position: Position,
    objectSize?: Size
  ) => Position;
  getDefaultObjectPosition: () => Position;
}

/**
 * Hook for viewport management
 */
export function useViewportManager(): UseViewportManagerReturn {
  const [viewportState, setViewportState] = useState(() =>
    viewportManager.getViewportState()
  );

  // Update state when viewport changes
  useEffect(() => {
    const updateState = () => {
      setViewportState(viewportManager.getViewportState());
    };

    // Update state periodically (could be optimized with events)
    const interval = setInterval(updateState, 100);

    return () => clearInterval(interval);
  }, []);

  const setViewportCenter = useCallback((position: Position) => {
    viewportManager.setViewportCenter(position);
    setViewportState(viewportManager.getViewportState());
  }, []);

  const setViewportZoom = useCallback((zoom: number) => {
    viewportManager.setViewportZoom(zoom);
    setViewportState(viewportManager.getViewportState());
  }, []);

  const panToPosition = useCallback(
    (position: Position, animated: boolean = false) => {
      viewportManager.panToPosition(position, animated);
    },
    []
  );

  const ensurePositionVisible = useCallback(
    (position: Position, animated: boolean = true) => {
      viewportManager.ensurePositionVisible(position, animated);
    },
    []
  );

  const resetViewport = useCallback(() => {
    viewportManager.resetViewport();
    setViewportState(viewportManager.getViewportState());
  }, []);

  const screenToWorld = useCallback((screenPos: Position) => {
    return viewportManager.screenToWorld(screenPos);
  }, []);

  const worldToScreen = useCallback((worldPos: Position) => {
    return viewportManager.worldToScreen(worldPos);
  }, []);

  const isPositionVisible = useCallback(
    (position: Position, margin: number = 0) => {
      return viewportManager.isPositionVisible(position, margin);
    },
    []
  );

  const constrainPositionToViewport = useCallback(
    (position: Position, objectSize?: Size) => {
      return viewportManager.constrainPositionToViewport(position, objectSize);
    },
    []
  );

  const getDefaultObjectPosition = useCallback(() => {
    return viewportManager.getDefaultObjectPosition();
  }, []);

  return {
    // State
    viewportCenter: viewportState.center,
    viewportZoom: viewportState.zoom,
    canvasSize: viewportState.canvasSize,

    // Actions
    setViewportCenter,
    setViewportZoom,
    panToPosition,
    ensurePositionVisible,
    resetViewport,

    // Coordinate transformations
    screenToWorld,
    worldToScreen,

    // Utilities
    isPositionVisible,
    constrainPositionToViewport,
    getDefaultObjectPosition,
  };
}
