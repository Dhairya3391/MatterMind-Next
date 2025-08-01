'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Checkbox,
} from '@/components/ui';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import type { PhysicsEngineConfig } from '@/lib/types/physics';
import {
  Play,
  Pause,
  Square,
  RotateCcw,
  Settings,
  Zap,
  Timer,
  AlertCircle,
} from 'lucide-react';

interface SimulationControlsProps {
  onConfigChange?: (config: PhysicsEngineConfig) => void;
  className?: string;
}

interface ConfigFormData {
  gravityX: number;
  gravityY: number;
  enableSleeping: boolean;
  constraintIterations: number;
  positionIterations: number;
  velocityIterations: number;
  timeScale: number;
}

export function SimulationControls({
  onConfigChange,
  className,
}: SimulationControlsProps) {
  const {
    simulation,
    engineConfig,
    startSimulation,
    pauseSimulation,
    resumeSimulation,
    stopSimulation,
    resetSimulation,
    setTimeScale,
    updateEngineConfig,
    clearObjects,
    getObjectsCount,
  } = usePhysicsStore();

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [configData, setConfigData] = useState<ConfigFormData>({
    gravityX: engineConfig.gravity.x,
    gravityY: engineConfig.gravity.y,
    enableSleeping: engineConfig.enableSleeping,
    constraintIterations: engineConfig.constraintIterations,
    positionIterations: engineConfig.positionIterations,
    velocityIterations: engineConfig.velocityIterations,
    timeScale: simulation.timeScale,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Validation constraints for physics settings
  const constraints = useMemo(
    () => ({
      gravity: { min: -50, max: 50 },
      iterations: { min: 1, max: 20 },
      timeScale: { min: 0.1, max: 5 },
    }),
    []
  );

  // Validate numeric input
  const validateNumericField = useCallback(
    (field: string, value: number, range: { min: number; max: number }) => {
      if (isNaN(value) || value < range.min || value > range.max) {
        setErrors((prev) => ({
          ...prev,
          [field]: `Must be between ${range.min} and ${range.max}`,
        }));
        return false;
      } else {
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors[field];
          return newErrors;
        });
        return true;
      }
    },
    []
  );

  // Handle configuration changes
  const handleConfigChange = useCallback(
    (field: keyof ConfigFormData, value: unknown) => {
      setConfigData((prev) => ({ ...prev, [field]: value }));

      // Validate numeric fields
      if (typeof value === 'number') {
        let range;
        if (field === 'gravityX' || field === 'gravityY') {
          range = constraints.gravity;
        } else if (field.includes('Iterations')) {
          range = constraints.iterations;
        } else if (field === 'timeScale') {
          range = constraints.timeScale;
        }

        if (range) {
          validateNumericField(field, value, range);
        }
      }
    },
    [constraints, validateNumericField]
  );

  // Apply configuration changes
  const applyConfig = useCallback(() => {
    const newConfig: PhysicsEngineConfig = {
      gravity: { x: configData.gravityX, y: configData.gravityY },
      enableSleeping: configData.enableSleeping,
      constraintIterations: configData.constraintIterations,
      positionIterations: configData.positionIterations,
      velocityIterations: configData.velocityIterations,
    };

    updateEngineConfig(newConfig);
    setTimeScale(configData.timeScale);
    onConfigChange?.(newConfig);
  }, [configData, updateEngineConfig, setTimeScale, onConfigChange]);

  // Reset to default configuration
  const resetConfig = useCallback(() => {
    const defaultConfig = {
      gravityX: 0,
      gravityY: 1,
      enableSleeping: true,
      constraintIterations: 2,
      positionIterations: 6,
      velocityIterations: 4,
      timeScale: 1,
    };
    setConfigData(defaultConfig);
    setErrors({});
  }, []);

  // Handle simulation controls
  const handleStart = useCallback(() => {
    applyConfig();
    startSimulation();
  }, [applyConfig, startSimulation]);

  const handlePause = useCallback(() => {
    pauseSimulation();
  }, [pauseSimulation]);

  const handleResume = useCallback(() => {
    resumeSimulation();
  }, [resumeSimulation]);

  const handleStop = useCallback(() => {
    stopSimulation();
  }, [stopSimulation]);

  const handleReset = useCallback(() => {
    resetSimulation();
    resetConfig();
  }, [resetSimulation, resetConfig]);

  const handleClearAll = useCallback(() => {
    clearObjects();
    stopSimulation();
  }, [clearObjects, stopSimulation]);

  const objectsCount = getObjectsCount();
  const hasErrors = Object.keys(errors).length > 0;
  const canStart = objectsCount > 0 && !hasErrors;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5" />
          Simulation Controls
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Main Controls */}
        <div className="flex flex-wrap gap-2">
          {!simulation.isRunning ? (
            <Button
              onClick={handleStart}
              disabled={!canStart}
              className="flex-1 min-w-0"
            >
              <Play className="h-4 w-4 mr-2" />
              Start
            </Button>
          ) : (
            <Button
              onClick={simulation.isPaused ? handleResume : handlePause}
              variant={simulation.isPaused ? 'default' : 'secondary'}
              className="flex-1 min-w-0"
            >
              {simulation.isPaused ? (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Resume
                </>
              ) : (
                <>
                  <Pause className="h-4 w-4 mr-2" />
                  Pause
                </>
              )}
            </Button>
          )}

          <Button
            onClick={handleStop}
            variant="outline"
            disabled={!simulation.isRunning}
          >
            <Square className="h-4 w-4 mr-2" />
            Stop
          </Button>

          <Button onClick={handleReset} variant="outline">
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
          </Button>
        </div>

        {/* Status */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Objects: {objectsCount}</span>
          <span>
            Status:{' '}
            {simulation.isRunning
              ? simulation.isPaused
                ? 'Paused'
                : 'Running'
              : 'Stopped'}
          </span>
        </div>

        {!canStart && objectsCount === 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 p-3 bg-muted rounded-md text-sm"
          >
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
            Create objects to start the simulation
          </motion.div>
        )}

        {/* Time Scale */}
        <div className="space-y-2">
          <Label htmlFor="timeScale">
            Time Scale: {configData.timeScale.toFixed(1)}x
          </Label>
          <Input
            id="timeScale"
            type="range"
            min={constraints.timeScale.min}
            max={constraints.timeScale.max}
            step="0.1"
            value={configData.timeScale}
            onChange={(e) =>
              handleConfigChange('timeScale', parseFloat(e.target.value))
            }
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Slow</span>
            <span>Normal</span>
            <span>Fast</span>
          </div>
        </div>

        {/* Gravity Controls */}
        <div className="space-y-3">
          <Label>Gravity</Label>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="gravityX" className="text-xs">
                X-Axis
              </Label>
              <Input
                id="gravityX"
                type="number"
                step="0.1"
                value={configData.gravityX}
                onChange={(e) =>
                  handleConfigChange('gravityX', parseFloat(e.target.value))
                }
                className={errors.gravityX ? 'border-destructive' : ''}
              />
              {errors.gravityX && (
                <p className="text-xs text-destructive">{errors.gravityX}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label htmlFor="gravityY" className="text-xs">
                Y-Axis
              </Label>
              <Input
                id="gravityY"
                type="number"
                step="0.1"
                value={configData.gravityY}
                onChange={(e) =>
                  handleConfigChange('gravityY', parseFloat(e.target.value))
                }
                className={errors.gravityY ? 'border-destructive' : ''}
              />
              {errors.gravityY && (
                <p className="text-xs text-destructive">{errors.gravityY}</p>
              )}
            </div>
          </div>
        </div>

        {/* Advanced Settings Toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="w-full"
        >
          <Settings className="h-4 w-4 mr-2" />
          {showAdvanced ? 'Hide' : 'Show'} Advanced Settings
        </Button>

        {/* Advanced Settings */}
        {showAdvanced && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4 border-t pt-4"
          >
            {/* Engine Settings */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="enableSleeping"
                  checked={configData.enableSleeping}
                  onCheckedChange={(checked: boolean) =>
                    handleConfigChange('enableSleeping', checked)
                  }
                />
                <Label htmlFor="enableSleeping" className="text-sm">
                  Enable Sleeping
                </Label>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="constraintIterations" className="text-xs">
                    Constraint Iterations
                  </Label>
                  <Input
                    id="constraintIterations"
                    type="number"
                    min={constraints.iterations.min}
                    max={constraints.iterations.max}
                    value={configData.constraintIterations}
                    onChange={(e) =>
                      handleConfigChange(
                        'constraintIterations',
                        parseInt(e.target.value)
                      )
                    }
                    className={
                      errors.constraintIterations ? 'border-destructive' : ''
                    }
                  />
                  {errors.constraintIterations && (
                    <p className="text-xs text-destructive">
                      {errors.constraintIterations}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="positionIterations" className="text-xs">
                    Position Iterations
                  </Label>
                  <Input
                    id="positionIterations"
                    type="number"
                    min={constraints.iterations.min}
                    max={constraints.iterations.max}
                    value={configData.positionIterations}
                    onChange={(e) =>
                      handleConfigChange(
                        'positionIterations',
                        parseInt(e.target.value)
                      )
                    }
                    className={
                      errors.positionIterations ? 'border-destructive' : ''
                    }
                  />
                  {errors.positionIterations && (
                    <p className="text-xs text-destructive">
                      {errors.positionIterations}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="velocityIterations" className="text-xs">
                    Velocity Iterations
                  </Label>
                  <Input
                    id="velocityIterations"
                    type="number"
                    min={constraints.iterations.min}
                    max={constraints.iterations.max}
                    value={configData.velocityIterations}
                    onChange={(e) =>
                      handleConfigChange(
                        'velocityIterations',
                        parseInt(e.target.value)
                      )
                    }
                    className={
                      errors.velocityIterations ? 'border-destructive' : ''
                    }
                  />
                  {errors.velocityIterations && (
                    <p className="text-xs text-destructive">
                      {errors.velocityIterations}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Reset and Clear Actions */}
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={resetConfig}
                className="flex-1"
              >
                Reset Settings
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleClearAll}
                disabled={objectsCount === 0}
                className="flex-1"
              >
                Clear All Objects
              </Button>
            </div>
          </motion.div>
        )}

        {/* Apply Configuration */}
        {!simulation.isRunning && (
          <Button
            onClick={applyConfig}
            variant="outline"
            size="sm"
            disabled={hasErrors}
            className="w-full"
          >
            <Timer className="h-4 w-4 mr-2" />
            Apply Settings
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
