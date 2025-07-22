'use client';

import React from 'react';
import {
  MousePointer2,
  Square,
  Circle,
  Triangle,
  Hexagon,
  Star,
  Minus,
  Hand,
  ZoomIn,
  Play,
  Pause,
  SquareIcon,
  RotateCcw,
} from 'lucide-react';
import { useUIStore } from '@/lib/stores/ui-store';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { physicsEngineService } from '@/lib/physics/physics-engine-service';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { ToolType } from '@/lib/types/ui';

/**
 * ToolBar - Floating tool selection (desktop) / bottom sheet (mobile)
 * Provides quick access to physics tools and simulation controls
 */
export function ToolBar() {
  const { activeTool, setActiveTool, isMobile, toolbarPosition } = useUIStore();

  const {
    simulation,
    startSimulation,
    pauseSimulation,
    stopSimulation,
    resetSimulation,
    getObjectsCount,
  } = usePhysicsStore();

  const objectCount = getObjectsCount();
  const isRunning = simulation.isRunning;
  const isPaused = simulation.isPaused;

  const tools = [
    {
      id: 'select' as ToolType,
      label: 'Select',
      icon: MousePointer2,
      shortcut: 'V',
    },
    {
      id: 'rectangle' as ToolType,
      label: 'Rectangle',
      icon: Square,
      shortcut: 'R',
    },
    {
      id: 'circle' as ToolType,
      label: 'Circle',
      icon: Circle,
      shortcut: 'C',
    },
    {
      id: 'triangle' as ToolType,
      label: 'Triangle',
      icon: Triangle,
      shortcut: 'T',
    },
    {
      id: 'pentagon' as ToolType,
      label: 'Pentagon',
      icon: Hexagon,
      shortcut: 'P',
    },
    {
      id: 'star' as ToolType,
      label: 'Star',
      icon: Star,
      shortcut: 'S',
    },
    {
      id: 'rope' as ToolType,
      label: 'Rope',
      icon: Minus,
      shortcut: 'L',
    },
    {
      id: 'pan' as ToolType,
      label: 'Pan',
      icon: Hand,
      shortcut: 'H',
    },
    {
      id: 'zoom' as ToolType,
      label: 'Zoom',
      icon: ZoomIn,
      shortcut: 'Z',
    },
  ];

  const handlePlayPause = () => {
    if (isRunning && !isPaused) {
      pauseSimulation();
    } else {
      startSimulation();
    }
  };

  // Initialize physics engine if not already initialized
  const ensureEngineInitialized = () => {
    const { engine } = usePhysicsStore.getState();
    if (!engine) {
      const result = physicsEngineService.initialize();
      if (result.success) {
        usePhysicsStore.getState().setEngine(physicsEngineService.getEngine());
      }
    }
  };

  const ToolButton = ({ tool }: { tool: (typeof tools)[0] }) => {
    const Icon = tool.icon;
    const isActive = activeTool === tool.id;

    const handleToolClick = () => {
      // Ensure physics engine is initialized when selecting a creation tool
      if (
        [
          'rectangle',
          'circle',
          'triangle',
          'pentagon',
          'star',
          'rope',
        ].includes(tool.id)
      ) {
        ensureEngineInitialized();
      }
      setActiveTool(tool.id);
    };

    return (
      <Button
        variant={isActive ? 'default' : 'ghost'}
        size={isMobile ? 'default' : 'icon'}
        onClick={handleToolClick}
        className={cn(
          'relative',
          isMobile ? 'flex-1 flex-col h-12 gap-1' : 'h-10 w-10',
          isActive && 'bg-primary text-primary-foreground'
        )}
        aria-label={`${tool.label} tool (${tool.shortcut})`}
        title={!isMobile ? `${tool.label} (${tool.shortcut})` : undefined}
      >
        <Icon className={cn('h-4 w-4', isMobile && 'h-5 w-5')} />
        {isMobile && <span className="text-xs font-medium">{tool.label}</span>}
        {!isMobile && isActive && (
          <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-primary rounded-full" />
        )}
      </Button>
    );
  };

  if (isMobile || toolbarPosition === 'bottom') {
    // Mobile bottom sheet layout
    return (
      <Card className="mx-4 mb-4 p-2">
        <div className="flex flex-col gap-2">
          {/* Simulation controls for mobile */}
          {isMobile && (
            <div className="flex gap-2 pb-2 border-b border-border">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePlayPause}
                disabled={objectCount === 0}
                className="flex-1"
              >
                {isRunning && !isPaused ? (
                  <Pause className="h-4 w-4 mr-1" />
                ) : (
                  <Play className="h-4 w-4 mr-1" />
                )}
                {isRunning && !isPaused ? 'Pause' : 'Play'}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={stopSimulation}
                disabled={!isRunning}
                className="flex-1"
              >
                <SquareIcon className="h-4 w-4 mr-1" />
                Stop
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={resetSimulation}
                className="flex-1"
              >
                <RotateCcw className="h-4 w-4 mr-1" />
                Reset
              </Button>
            </div>
          )}

          {/* Tools grid */}
          <div className="grid grid-cols-5 gap-1">
            {tools.map((tool) => (
              <ToolButton key={tool.id} tool={tool} />
            ))}
          </div>
        </div>
      </Card>
    );
  }

  // Desktop floating toolbar
  return (
    <Card className="p-2 shadow-lg border bg-card/95 backdrop-blur-sm">
      <div className="flex items-center gap-1">
        {tools.map((tool) => (
          <ToolButton key={tool.id} tool={tool} />
        ))}
      </div>
    </Card>
  );
}
