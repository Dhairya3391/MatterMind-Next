'use client';

import { useEffect } from 'react';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { physicsEngineService } from '@/lib/physics/physics-engine-service';
import { useUIStore } from '@/lib/stores/ui-store';
import { NotificationType } from '@/lib/types/ui';

/**
 * PhysicsInitializer - Initializes the physics engine on component mount
 * This component should be included once at the app level
 */
export function PhysicsInitializer() {
  const { setEngine, setLoadingState: setPhysicsLoadingState } =
    usePhysicsStore();
  const { addNotification, setLoadingState: setUILoadingState } = useUIStore();

  useEffect(() => {
    // Initialize physics engine
    const initializeEngine = async () => {
      try {
        setUILoadingState('engine-init', 'loading');
        setPhysicsLoadingState('loading');

        // Initialize the physics engine service
        const result = physicsEngineService.initialize();

        if (result.success) {
          // Get the engine instance and set it in the store
          const engine = physicsEngineService.getEngine();
          setEngine(engine);

          setUILoadingState('engine-init', 'success');
          setPhysicsLoadingState('success');

          addNotification({
            type: NotificationType.SUCCESS,
            title: 'Physics Engine Initialized',
            message: 'Ready to create objects',
            duration: 3000,
          });
        } else {
          console.error('Failed to initialize physics engine:', result.error);
          setUILoadingState('engine-init', 'error');
          setPhysicsLoadingState('error');

          addNotification({
            type: NotificationType.ERROR,
            title: 'Initialization Failed',
            message:
              result.error?.message || 'Failed to initialize physics engine',
            duration: 5000,
          });
        }
      } catch (error) {
        console.error('Error initializing physics engine:', error);
        setUILoadingState('engine-init', 'error');
        setPhysicsLoadingState('error');

        addNotification({
          type: NotificationType.ERROR,
          title: 'Initialization Error',
          message: error instanceof Error ? error.message : 'Unknown error',
          duration: 5000,
        });
      }
    };

    initializeEngine();

    // Cleanup on unmount
    return () => {
      physicsEngineService.dispose();
    };
  }, [setEngine, addNotification, setUILoadingState, setPhysicsLoadingState]);

  return null; // This component doesn't render anything
}
