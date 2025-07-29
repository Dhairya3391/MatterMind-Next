'use client';

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MousePointer2,
  Square,
  Circle,
  Triangle,
  Hexagon,
  Star,
  Minus,
  Play,
  Pause,
  SquareIcon,
  RotateCcw,
  ChevronUp,
  ChevronDown,
  Settings,
  Palette,
} from 'lucide-react';
import { useUIStore } from '@/lib/stores/ui-store';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ToolType } from '@/lib/types/ui';
import { GestureRecognizer, SwipeableContainer } from '@/components/common';
import { haptic } from '@/lib/utils/haptic';

/**
 * MobileToolbar - Enhanced mobile toolbar with gesture support and collapsible sections
 * Optimized for touch interactions with haptic feedback
 *
 * Requirements: 9.1, 9.2, 9.4
 */
export function MobileToolbar() {
  const { activeTool, setActiveTool, isMobile } = useUIStore();
  const {
    simulation,
    startSimulation,
    pauseSimulation,
    stopSimulation,
    resetSimulation,
    getObjectsCount,
  } = usePhysicsStore();

  const [isExpanded, setIsExpanded] = useState(false);
  const [activeSection, setActiveSection] = useState<
    'tools' | 'simulation' | 'settings'
  >('tools');

  const objectCount = getObjectsCount();
  const isRunning = simulation.isRunning;
  const isPaused = simulation.isPaused;

  const tools = [
    {
      id: 'select' as ToolType,
      label: 'Select',
      icon: MousePointer2,
      shortcut: '1',
      category: 'basic',
    },
    {
      id: 'rectangle' as ToolType,
      label: 'Rectangle',
      icon: Square,
      shortcut: '2',
      category: 'shapes',
    },
    {
      id: 'circle' as ToolType,
      label: 'Circle',
      icon: Circle,
      shortcut: '3',
      category: 'shapes',
    },
    {
      id: 'triangle' as ToolType,
      label: 'Triangle',
      icon: Triangle,
      shortcut: '4',
      category: 'shapes',
    },
    {
      id: 'pentagon' as ToolType,
      label: 'Pentagon',
      icon: Hexagon,
      shortcut: '5',
      category: 'shapes',
    },
    {
      id: 'star' as ToolType,
      label: 'Star',
      icon: Star,
      shortcut: '6',
      category: 'shapes',
    },
    {
      id: 'rope' as ToolType,
      label: 'Rope',
      icon: Minus,
      shortcut: '7',
      category: 'advanced',
    },
  ];

  const basicTools = tools.filter((tool) => tool.category === 'basic');
  const shapeTools = tools.filter((tool) => tool.category === 'shapes');
  const advancedTools = tools.filter((tool) => tool.category === 'advanced');

  const handleToolSelect = useCallback(
    (toolId: ToolType) => {
      setActiveTool(toolId);
      haptic.light();

      // Auto-collapse after selection on small screens
      if (window.innerWidth < 480) {
        setIsExpanded(false);
      }
    },
    [setActiveTool]
  );

  const handlePlayPause = useCallback(() => {
    if (isRunning && !isPaused) {
      pauseSimulation();
      haptic.medium();
    } else {
      startSimulation();
      haptic.success();
    }
  }, [isRunning, isPaused, pauseSimulation, startSimulation]);

  const handleStop = useCallback(() => {
    stopSimulation();
    haptic.medium();
  }, [stopSimulation]);

  const handleReset = useCallback(() => {
    resetSimulation();
    haptic.heavy();
  }, [resetSimulation]);

  const handleSectionSwipe = useCallback(
    (direction: string) => {
      const sections = ['tools', 'simulation', 'settings'] as const;
      const currentIndex = sections.indexOf(activeSection);

      if (direction === 'left' && currentIndex < sections.length - 1) {
        setActiveSection(sections[currentIndex + 1]);
        haptic.light();
      } else if (direction === 'right' && currentIndex > 0) {
        setActiveSection(sections[currentIndex - 1]);
        haptic.light();
      }
    },
    [activeSection]
  );

  const ToolButton = ({ tool }: { tool: (typeof tools)[0] }) => {
    const Icon = tool.icon;
    const isActive = activeTool === tool.id;

    return (
      <GestureRecognizer
        onTap={() => handleToolSelect(tool.id)}
        enableHapticFeedback
        className="flex-1"
      >
        <Button
          variant={isActive ? 'default' : 'ghost'}
          size="lg"
          className={cn(
            'flex-col h-16 gap-1 touch-target relative',
            isActive && 'bg-primary text-primary-foreground shadow-lg'
          )}
          aria-label={`${tool.label} tool (${tool.shortcut})`}
        >
          <Icon className="h-6 w-6" />
          <span className="text-xs font-medium">{tool.label}</span>

          {/* Active indicator */}
          {isActive && (
            <motion.div
              className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-primary-foreground rounded-full"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            />
          )}

          {/* Shortcut badge */}
          <Badge
            variant="secondary"
            className="absolute -top-1 -right-1 w-5 h-5 text-xs p-0 flex items-center justify-center"
          >
            {tool.shortcut}
          </Badge>
        </Button>
      </GestureRecognizer>
    );
  };

  if (!isMobile) {
    return null; // Use regular toolbar for desktop
  }

  return (
    <motion.div
      className="fixed bottom-0 left-0 right-0 z-50 pb-safe-bottom"
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      {/* Expanded toolbar */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="bg-card/95 backdrop-blur-sm border-t border-border"
          >
            <SwipeableContainer
              onSwipeLeft={() => handleSectionSwipe('left')}
              onSwipeRight={() => handleSectionSwipe('right')}
              showIndicators={false}
              className="p-4"
            >
              {/* Section tabs */}
              <div className="flex mb-4 bg-muted rounded-lg p-1">
                {[
                  { id: 'tools', label: 'Tools', icon: MousePointer2 },
                  { id: 'simulation', label: 'Simulation', icon: Play },
                  { id: 'settings', label: 'Settings', icon: Settings },
                ].map((section) => {
                  const Icon = section.icon;
                  return (
                    <GestureRecognizer
                      key={section.id}
                      onTap={() => {
                        setActiveSection(section.id as typeof activeSection);
                        haptic.light();
                      }}
                      className="flex-1"
                    >
                      <Button
                        variant={
                          activeSection === section.id ? 'default' : 'ghost'
                        }
                        size="sm"
                        className="flex-1 h-10"
                      >
                        <Icon className="h-4 w-4 mr-2" />
                        {section.label}
                      </Button>
                    </GestureRecognizer>
                  );
                })}
              </div>

              {/* Section content */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSection}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  {activeSection === 'tools' && (
                    <div className="space-y-4">
                      {/* Basic tools */}
                      <div>
                        <h3 className="text-sm font-medium text-muted-foreground mb-2">
                          Basic
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                          {basicTools.map((tool) => (
                            <ToolButton key={tool.id} tool={tool} />
                          ))}
                        </div>
                      </div>

                      {/* Shape tools */}
                      <div>
                        <h3 className="text-sm font-medium text-muted-foreground mb-2">
                          Shapes
                        </h3>
                        <div className="grid grid-cols-3 gap-2">
                          {shapeTools.map((tool) => (
                            <ToolButton key={tool.id} tool={tool} />
                          ))}
                        </div>
                      </div>

                      {/* Advanced tools */}
                      <div>
                        <h3 className="text-sm font-medium text-muted-foreground mb-2">
                          Advanced
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                          {advancedTools.map((tool) => (
                            <ToolButton key={tool.id} tool={tool} />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeSection === 'simulation' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">
                          Objects: {objectCount}
                        </span>
                        <Badge variant={isRunning ? 'default' : 'secondary'}>
                          {isRunning
                            ? isPaused
                              ? 'Paused'
                              : 'Running'
                            : 'Stopped'}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <GestureRecognizer
                          onTap={handlePlayPause}
                          className="flex-1"
                        >
                          <Button
                            variant="default"
                            size="lg"
                            disabled={objectCount === 0}
                            className="flex-col h-16 gap-1 touch-target"
                          >
                            {isRunning && !isPaused ? (
                              <Pause className="h-6 w-6" />
                            ) : (
                              <Play className="h-6 w-6" />
                            )}
                            <span className="text-xs">
                              {isRunning && !isPaused ? 'Pause' : 'Play'}
                            </span>
                          </Button>
                        </GestureRecognizer>

                        <GestureRecognizer
                          onTap={handleStop}
                          className="flex-1"
                        >
                          <Button
                            variant="outline"
                            size="lg"
                            disabled={!isRunning}
                            className="flex-col h-16 gap-1 touch-target"
                          >
                            <SquareIcon className="h-6 w-6" />
                            <span className="text-xs">Stop</span>
                          </Button>
                        </GestureRecognizer>

                        <GestureRecognizer
                          onTap={handleReset}
                          className="flex-1"
                        >
                          <Button
                            variant="outline"
                            size="lg"
                            className="flex-col h-16 gap-1 touch-target"
                          >
                            <RotateCcw className="h-6 w-6" />
                            <span className="text-xs">Reset</span>
                          </Button>
                        </GestureRecognizer>
                      </div>
                    </div>
                  )}

                  {activeSection === 'settings' && (
                    <div className="space-y-4">
                      <div className="text-center text-muted-foreground">
                        <Palette className="h-8 w-8 mx-auto mb-2" />
                        <p className="text-sm">Settings panel coming soon</p>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </SwipeableContainer>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsed toolbar */}
      <Card className="mx-4 mb-4 p-2">
        <div className="flex items-center gap-2">
          {/* Quick access tools */}
          <div className="flex gap-1 flex-1">
            {basicTools.concat(shapeTools.slice(0, 2)).map((tool) => {
              const Icon = tool.icon;
              const isActive = activeTool === tool.id;

              return (
                <GestureRecognizer
                  key={tool.id}
                  onTap={() => handleToolSelect(tool.id)}
                  enableHapticFeedback
                  className="flex-1"
                >
                  <Button
                    variant={isActive ? 'default' : 'ghost'}
                    size="sm"
                    className={cn(
                      'h-12 flex-col gap-1 touch-target',
                      isActive && 'bg-primary text-primary-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-xs">{tool.label}</span>
                  </Button>
                </GestureRecognizer>
              );
            })}
          </div>

          {/* Simulation controls */}
          <div className="flex gap-1">
            <GestureRecognizer onTap={handlePlayPause}>
              <Button
                variant="outline"
                size="sm"
                disabled={objectCount === 0}
                className="h-12 w-12 touch-target"
              >
                {isRunning && !isPaused ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </Button>
            </GestureRecognizer>
          </div>

          {/* Expand/collapse button */}
          <GestureRecognizer
            onTap={() => {
              setIsExpanded(!isExpanded);
              haptic.medium();
            }}
          >
            <Button
              variant="outline"
              size="sm"
              className="h-12 w-12 touch-target"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </Button>
          </GestureRecognizer>
        </div>
      </Card>
    </motion.div>
  );
}
