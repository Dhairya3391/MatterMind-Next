'use client';

import { useEffect, useState, useCallback } from 'react';
import { useUIStore } from '@/lib/stores/ui-store';

/**
 * Device performance tier
 */
export type PerformanceTier = 'low' | 'medium' | 'high';

/**
 * Device capabilities interface
 */
export interface DeviceCapabilities {
  performanceTier: PerformanceTier;
  hardwareConcurrency: number;
  deviceMemory: number | null;
  isLowPowerMode: boolean;
  supportsWebGL: boolean;
  supportsWebGL2: boolean;
  maxTextureSize: number;
  isHighDPI: boolean;
  connectionType: string | null;
}

/**
 * Custom hook for device performance detection and optimization
 * Automatically adjusts application settings based on device capabilities
 *
 * Requirements: 9.3
 */
export function useDevicePerformance() {
  const [capabilities, setCapabilities] = useState<DeviceCapabilities>({
    performanceTier: 'medium',
    hardwareConcurrency: 4,
    deviceMemory: null,
    isLowPowerMode: false,
    supportsWebGL: false,
    supportsWebGL2: false,
    maxTextureSize: 0,
    isHighDPI: false,
    connectionType: null,
  });

  const setReducedAnimations = useUIStore(
    (state) => state.setReducedAnimations
  );

  // Detect WebGL support and capabilities
  const detectWebGLCapabilities = useCallback(() => {
    if (typeof window === 'undefined')
      return { supportsWebGL: false, supportsWebGL2: false, maxTextureSize: 0 };

    const canvas = document.createElement('canvas');

    // Test WebGL 1.0
    const gl =
      canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    const supportsWebGL = !!gl;

    // Test WebGL 2.0
    const gl2 = canvas.getContext('webgl2');
    const supportsWebGL2 = !!gl2;

    // Get max texture size
    let maxTextureSize = 0;
    if (gl && 'getParameter' in gl) {
      const webglContext = gl as WebGLRenderingContext;
      maxTextureSize = webglContext.getParameter(webglContext.MAX_TEXTURE_SIZE);
    }

    return { supportsWebGL, supportsWebGL2, maxTextureSize };
  }, []);

  // Detect device memory
  const detectDeviceMemory = useCallback((): number | null => {
    if (typeof navigator !== 'undefined' && 'deviceMemory' in navigator) {
      return (
        (navigator as unknown as { deviceMemory?: number }).deviceMemory || null
      );
    }
    return null;
  }, []);

  // Detect connection type
  const detectConnectionType = useCallback((): string | null => {
    if (typeof navigator !== 'undefined' && 'connection' in navigator) {
      const connection = (
        navigator as unknown as {
          connection?: { effectiveType?: string; type?: string };
        }
      ).connection;
      return connection?.effectiveType || connection?.type || null;
    }
    return null;
  }, []);

  // Detect if device is in low power mode
  const detectLowPowerMode = useCallback(async (): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
      try {
        const battery = await (
          navigator as unknown as {
            getBattery(): Promise<{ level: number; charging: boolean }>;
          }
        ).getBattery();
        // Consider low power mode if battery is low and not charging
        return battery.level < 0.2 && !battery.charging;
      } catch {
        // Battery API not supported or failed
        return false;
      }
    }
    return false;
  }, []);

  // Determine performance tier based on various factors
  const determinePerformanceTier = useCallback(
    (caps: Partial<DeviceCapabilities>): PerformanceTier => {
      let score = 0;

      // Hardware concurrency score
      if (caps.hardwareConcurrency) {
        if (caps.hardwareConcurrency >= 8) score += 3;
        else if (caps.hardwareConcurrency >= 4) score += 2;
        else if (caps.hardwareConcurrency >= 2) score += 1;
      }

      // Device memory score
      if (caps.deviceMemory) {
        if (caps.deviceMemory >= 8) score += 3;
        else if (caps.deviceMemory >= 4) score += 2;
        else if (caps.deviceMemory >= 2) score += 1;
      }

      // WebGL support score
      if (caps.supportsWebGL2) score += 2;
      else if (caps.supportsWebGL) score += 1;

      // Max texture size score
      if (caps.maxTextureSize) {
        if (caps.maxTextureSize >= 8192) score += 2;
        else if (caps.maxTextureSize >= 4096) score += 1;
      }

      // Connection type penalty
      if (caps.connectionType === 'slow-2g' || caps.connectionType === '2g') {
        score -= 2;
      } else if (caps.connectionType === '3g') {
        score -= 1;
      }

      // Low power mode penalty
      if (caps.isLowPowerMode) {
        score -= 2;
      }

      // Determine tier based on score
      if (score >= 8) return 'high';
      if (score >= 4) return 'medium';
      return 'low';
    },
    []
  );

  // Initialize device capabilities
  useEffect(() => {
    const initializeCapabilities = async () => {
      const webglCaps = detectWebGLCapabilities();
      const deviceMemory = detectDeviceMemory();
      const connectionType = detectConnectionType();
      const isLowPowerMode = await detectLowPowerMode();

      const hardwareConcurrency = navigator.hardwareConcurrency || 4;
      const isHighDPI = window.devicePixelRatio > 1;

      const newCapabilities: DeviceCapabilities = {
        hardwareConcurrency,
        deviceMemory,
        isLowPowerMode,
        isHighDPI,
        connectionType,
        ...webglCaps,
        performanceTier: 'medium', // Will be set below
      };

      // Determine performance tier
      newCapabilities.performanceTier =
        determinePerformanceTier(newCapabilities);

      setCapabilities(newCapabilities);

      // Apply performance-based optimizations
      if (newCapabilities.performanceTier === 'low') {
        setReducedAnimations(true);
      }
    };

    initializeCapabilities();
  }, [
    detectWebGLCapabilities,
    detectDeviceMemory,
    detectConnectionType,
    detectLowPowerMode,
    determinePerformanceTier,
    setReducedAnimations,
  ]);

  // Monitor battery changes
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
      const monitorBattery = async () => {
        try {
          const battery = await (
            navigator as unknown as {
              getBattery(): Promise<{
                level: number;
                charging: boolean;
                addEventListener: (event: string, handler: () => void) => void;
                removeEventListener: (
                  event: string,
                  handler: () => void
                ) => void;
              }>;
            }
          ).getBattery();

          const updateBatteryStatus = () => {
            const isLowPowerMode = battery.level < 0.2 && !battery.charging;

            setCapabilities((prev) => {
              const updated = { ...prev, isLowPowerMode };
              updated.performanceTier = determinePerformanceTier(updated);
              return updated;
            });

            // Apply low power optimizations
            if (isLowPowerMode) {
              setReducedAnimations(true);
            }
          };

          // Listen for battery events
          battery.addEventListener('chargingchange', updateBatteryStatus);
          battery.addEventListener('levelchange', updateBatteryStatus);

          return () => {
            battery.removeEventListener('chargingchange', updateBatteryStatus);
            battery.removeEventListener('levelchange', updateBatteryStatus);
          };
        } catch {
          // Battery API not supported
        }
      };

      monitorBattery();
    }
  }, [determinePerformanceTier, setReducedAnimations]);

  // Monitor connection changes
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'connection' in navigator) {
      const connection = (
        navigator as unknown as {
          connection?: {
            effectiveType?: string;
            type?: string;
            addEventListener: (event: string, handler: () => void) => void;
            removeEventListener: (event: string, handler: () => void) => void;
          };
        }
      ).connection;

      const updateConnection = () => {
        const connectionType =
          connection?.effectiveType || connection?.type || null;

        setCapabilities((prev) => {
          const updated = { ...prev, connectionType };
          updated.performanceTier = determinePerformanceTier(updated);
          return updated;
        });
      };

      connection?.addEventListener('change', updateConnection);

      return () => {
        connection?.removeEventListener('change', updateConnection);
      };
    }
  }, [determinePerformanceTier]);

  // Get performance recommendations
  const getPerformanceRecommendations = useCallback(() => {
    const recommendations = {
      reduceAnimations: capabilities.performanceTier === 'low',
      reduceParticles: capabilities.performanceTier !== 'high',
      useWebGL: capabilities.supportsWebGL,
      useWebGL2:
        capabilities.supportsWebGL2 && capabilities.performanceTier === 'high',
      maxObjects:
        capabilities.performanceTier === 'high'
          ? 1000
          : capabilities.performanceTier === 'medium'
            ? 500
            : 100,
      renderQuality:
        capabilities.performanceTier === 'high'
          ? 'high'
          : capabilities.performanceTier === 'medium'
            ? 'medium'
            : 'low',
      enableShadows: capabilities.performanceTier === 'high',
      enableAntialiasing: capabilities.performanceTier !== 'low',
    };

    return recommendations;
  }, [capabilities]);

  return {
    capabilities,
    isLowPerformance: capabilities.performanceTier === 'low',
    isMediumPerformance: capabilities.performanceTier === 'medium',
    isHighPerformance: capabilities.performanceTier === 'high',
    getPerformanceRecommendations,
  };
}
