'use client';

import React from 'react';
import { Menu, Play, Pause, Square, RotateCcw, Settings } from 'lucide-react';
import { useUIStore } from '@/lib/stores/ui-store';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SidebarTab } from '@/lib/types/ui';

/**
 * Header - Top navigation with branding and simulation stats
 * Displays app branding, simulation controls, and key statistics
 */
export function Header() {
  const { isSidebarOpen, toggleSidebar, isMobile } = useUIStore();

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

  const handlePlayPause = () => {
    if (isRunning && !isPaused) {
      pauseSimulation();
    } else {
      startSimulation();
    }
  };

  return (
    <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-card/50 backdrop-blur-sm">
      {/* Left section - Menu and branding */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="h-8 w-8"
          aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
        >
          <Menu className="h-4 w-4" />
        </Button>

        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-md flex items-center justify-center">
            <div className="w-3 h-3 bg-white rounded-sm" />
          </div>
          <h1 className="text-lg font-semibold text-foreground">MatterMind</h1>
        </div>
      </div>

      {/* Center section - Simulation controls (hidden on mobile) */}
      {!isMobile && (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePlayPause}
            disabled={objectCount === 0}
            className="h-8"
          >
            {isRunning && !isPaused ? (
              <Pause className="h-3 w-3 mr-1" />
            ) : (
              <Play className="h-3 w-3 mr-1" />
            )}
            {isRunning && !isPaused ? 'Pause' : 'Play'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={stopSimulation}
            disabled={!isRunning}
            className="h-8"
          >
            <Square className="h-3 w-3 mr-1" />
            Stop
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={resetSimulation}
            className="h-8"
          >
            <RotateCcw className="h-3 w-3 mr-1" />
            Reset
          </Button>
        </div>
      )}

      {/* Right section - Stats and settings */}
      <div className="flex items-center gap-3">
        {/* Simulation stats */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <span className="font-medium">{objectCount}</span>
            <span>objects</span>
          </div>

          <div className="flex items-center gap-1">
            <div
              className={cn(
                'w-2 h-2 rounded-full',
                isRunning && !isPaused ? 'bg-green-500' : 'bg-gray-400'
              )}
            />
            <span>
              {isRunning && !isPaused
                ? 'Running'
                : isPaused
                  ? 'Paused'
                  : 'Stopped'}
            </span>
          </div>

          {simulation.timeScale !== 1 && (
            <div className="flex items-center gap-1">
              <span>{simulation.timeScale}x</span>
            </div>
          )}
        </div>

        {/* Settings button */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => {
            useUIStore.getState().setSidebarTab(SidebarTab.SETTINGS);
            if (!isSidebarOpen) {
              useUIStore.getState().openSidebar();
            }
          }}
          aria-label="Open settings"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
