/**
 * Settings Store - Manages user preferences with localStorage persistence
 */

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type { ThemeType, ToolType } from '@/lib/types';

interface KeyboardShortcuts {
  selectTool: string;
  rectangleTool: string;
  circleTool: string;
  toggleSidebar: string;
  toggleTheme: string;
  deleteSelected: string;
  selectAll: string;
  copy: string;
  paste: string;
  undo: string;
  redo: string;
  zoomIn: string;
  zoomOut: string;
  resetZoom: string;
  playPause: string;
  reset: string;
}

interface PerformanceSettings {
  maxObjects: number;
  targetFrameRate: number;
  enableVSync: boolean;
  enableAntiAliasing: boolean;
  enableShadows: boolean;
  enableParticles: boolean;
  renderQuality: 'low' | 'medium' | 'high';
  enableDebugMode: boolean;
}

interface AccessibilitySettings {
  enableKeyboardNavigation: boolean;
  enableScreenReader: boolean;
  enableHighContrast: boolean;
  enableReducedMotion: boolean;
  fontSize: 'small' | 'medium' | 'large';
  enableSoundEffects: boolean;
  enableHapticFeedback: boolean;
}

interface PhysicsSettings {
  defaultGravity: { x: number; y: number };
  defaultTimeScale: number;
  enableSleeping: boolean;
  showVelocityVectors: boolean;
  showForceVectors: boolean;
  showBounds: boolean;
  showConstraints: boolean;
  showDebugInfo: boolean;
}

interface UISettings {
  defaultTheme: ThemeType;
  defaultTool: ToolType;
  sidebarDefaultOpen: boolean;
  sidebarDefaultWidth: number;
  toolbarPosition: 'top' | 'bottom' | 'floating';
  showWelcomeDialog: boolean;
  showTooltips: boolean;
  enableAnimations: boolean;
  compactMode: boolean;
}

interface SettingsStoreState {
  // Settings categories
  keyboard: KeyboardShortcuts;
  performance: PerformanceSettings;
  accessibility: AccessibilitySettings;
  physics: PhysicsSettings;
  ui: UISettings;

  // Metadata
  version: string;
  lastUpdated: number;

  // Actions
  updateKeyboardShortcuts: (shortcuts: Partial<KeyboardShortcuts>) => void;
  updatePerformanceSettings: (settings: Partial<PerformanceSettings>) => void;
  updateAccessibilitySettings: (
    settings: Partial<AccessibilitySettings>
  ) => void;
  updatePhysicsSettings: (settings: Partial<PhysicsSettings>) => void;
  updateUISettings: (settings: Partial<UISettings>) => void;

  // Utility actions
  resetToDefaults: () => void;
  resetCategory: (
    category: keyof Omit<SettingsStoreState, 'version' | 'lastUpdated'>
  ) => void;
  exportSettings: () => string;
  importSettings: (settingsJson: string) => boolean;

  // Validation
  validateSettings: () => boolean;

  // Getters
  getShortcut: (action: keyof KeyboardShortcuts) => string;
  isFeatureEnabled: (feature: string) => boolean;
}

const defaultKeyboardShortcuts: KeyboardShortcuts = {
  selectTool: 'v',
  rectangleTool: 'r',
  circleTool: 'c',
  toggleSidebar: 'cmd+b',
  toggleTheme: 'cmd+shift+t',
  deleteSelected: 'delete',
  selectAll: 'cmd+a',
  copy: 'cmd+c',
  paste: 'cmd+v',
  undo: 'cmd+z',
  redo: 'cmd+shift+z',
  zoomIn: 'cmd+=',
  zoomOut: 'cmd+-',
  resetZoom: 'cmd+0',
  playPause: 'space',
  reset: 'cmd+r',
};

const defaultPerformanceSettings: PerformanceSettings = {
  maxObjects: 1000,
  targetFrameRate: 60,
  enableVSync: true,
  enableAntiAliasing: true,
  enableShadows: true,
  enableParticles: true,
  renderQuality: 'high',
  enableDebugMode: false,
};

const defaultAccessibilitySettings: AccessibilitySettings = {
  enableKeyboardNavigation: true,
  enableScreenReader: false,
  enableHighContrast: false,
  enableReducedMotion: false,
  fontSize: 'medium',
  enableSoundEffects: true,
  enableHapticFeedback: true,
};

const defaultPhysicsSettings: PhysicsSettings = {
  defaultGravity: { x: 0, y: 1 },
  defaultTimeScale: 1,
  enableSleeping: true,
  showVelocityVectors: false,
  showForceVectors: false,
  showBounds: false,
  showConstraints: false,
  showDebugInfo: false,
};

const defaultUISettings: UISettings = {
  defaultTheme: 'system' as ThemeType,
  defaultTool: 'select' as ToolType,
  sidebarDefaultOpen: true,
  sidebarDefaultWidth: 320,
  toolbarPosition: 'floating',
  showWelcomeDialog: true,
  showTooltips: true,
  enableAnimations: true,
  compactMode: false,
};

const defaultSettings = {
  keyboard: defaultKeyboardShortcuts,
  performance: defaultPerformanceSettings,
  accessibility: defaultAccessibilitySettings,
  physics: defaultPhysicsSettings,
  ui: defaultUISettings,
  version: '1.0.0',
  lastUpdated: Date.now(),
};

export const useSettingsStore = create<SettingsStoreState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        ...defaultSettings,

        // Keyboard shortcuts
        updateKeyboardShortcuts: (shortcuts: Partial<KeyboardShortcuts>) => {
          set(
            (state: SettingsStoreState) => ({
              keyboard: { ...state.keyboard, ...shortcuts },
              lastUpdated: Date.now(),
            }),
            false,
            'updateKeyboardShortcuts'
          );
        },

        // Performance settings
        updatePerformanceSettings: (settings: Partial<PerformanceSettings>) => {
          set(
            (state: SettingsStoreState) => ({
              performance: { ...state.performance, ...settings },
              lastUpdated: Date.now(),
            }),
            false,
            'updatePerformanceSettings'
          );
        },

        // Accessibility settings
        updateAccessibilitySettings: (
          settings: Partial<AccessibilitySettings>
        ) => {
          set(
            (state: SettingsStoreState) => ({
              accessibility: { ...state.accessibility, ...settings },
              lastUpdated: Date.now(),
            }),
            false,
            'updateAccessibilitySettings'
          );
        },

        // Physics settings
        updatePhysicsSettings: (settings: Partial<PhysicsSettings>) => {
          set(
            (state: SettingsStoreState) => ({
              physics: { ...state.physics, ...settings },
              lastUpdated: Date.now(),
            }),
            false,
            'updatePhysicsSettings'
          );
        },

        // UI settings
        updateUISettings: (settings: Partial<UISettings>) => {
          set(
            (state: SettingsStoreState) => ({
              ui: { ...state.ui, ...settings },
              lastUpdated: Date.now(),
            }),
            false,
            'updateUISettings'
          );
        },

        // Reset functions
        resetToDefaults: () => {
          set(
            {
              ...defaultSettings,
              lastUpdated: Date.now(),
            },
            false,
            'resetToDefaults'
          );
        },

        resetCategory: (
          category: keyof Omit<SettingsStoreState, 'version' | 'lastUpdated'>
        ) => {
          const categoryDefaults = {
            keyboard: defaultKeyboardShortcuts,
            performance: defaultPerformanceSettings,
            accessibility: defaultAccessibilitySettings,
            physics: defaultPhysicsSettings,
            ui: defaultUISettings,
          };

          if (category in categoryDefaults) {
            set(
              () => ({
                [category]:
                  categoryDefaults[category as keyof typeof categoryDefaults],
                lastUpdated: Date.now(),
              }),
              false,
              'resetCategory'
            );
          }
        },

        // Import/Export
        exportSettings: () => {
          const state = get();
          const exportData = {
            keyboard: state.keyboard,
            performance: state.performance,
            accessibility: state.accessibility,
            physics: state.physics,
            ui: state.ui,
            version: state.version,
            exportedAt: Date.now(),
          };
          return JSON.stringify(exportData, null, 2);
        },

        importSettings: (settingsJson: string) => {
          try {
            const importedSettings = JSON.parse(settingsJson);

            // Validate the imported settings structure
            if (!importedSettings || typeof importedSettings !== 'object') {
              return false;
            }

            // Merge with current settings, keeping defaults for missing values
            const state = get();
            set(
              {
                keyboard: { ...state.keyboard, ...importedSettings.keyboard },
                performance: {
                  ...state.performance,
                  ...importedSettings.performance,
                },
                accessibility: {
                  ...state.accessibility,
                  ...importedSettings.accessibility,
                },
                physics: { ...state.physics, ...importedSettings.physics },
                ui: { ...state.ui, ...importedSettings.ui },
                lastUpdated: Date.now(),
              },
              false,
              'importSettings'
            );

            return true;
          } catch (error) {
            console.error('Failed to import settings:', error);
            return false;
          }
        },

        // Validation
        validateSettings: () => {
          const state = get();

          try {
            // Validate performance settings
            if (
              state.performance.maxObjects < 1 ||
              state.performance.maxObjects > 10000
            ) {
              return false;
            }

            if (
              state.performance.targetFrameRate < 15 ||
              state.performance.targetFrameRate > 120
            ) {
              return false;
            }

            // Validate physics settings
            if (
              state.physics.defaultTimeScale < 0.1 ||
              state.physics.defaultTimeScale > 5
            ) {
              return false;
            }

            // Validate UI settings
            if (
              state.ui.sidebarDefaultWidth < 200 ||
              state.ui.sidebarDefaultWidth > 600
            ) {
              return false;
            }

            return true;
          } catch (error) {
            console.error('Settings validation failed:', error);
            return false;
          }
        },

        // Utility getters
        getShortcut: (action: keyof KeyboardShortcuts) => {
          return get().keyboard[action] || '';
        },

        isFeatureEnabled: (feature: string) => {
          const state = get();

          switch (feature) {
            case 'animations':
              return (
                state.ui.enableAnimations &&
                !state.accessibility.enableReducedMotion
              );
            case 'shadows':
              return state.performance.enableShadows;
            case 'particles':
              return state.performance.enableParticles;
            case 'debug':
              return state.performance.enableDebugMode;
            case 'keyboard-navigation':
              return state.accessibility.enableKeyboardNavigation;
            case 'screen-reader':
              return state.accessibility.enableScreenReader;
            case 'high-contrast':
              return state.accessibility.enableHighContrast;
            case 'sound-effects':
              return state.accessibility.enableSoundEffects;
            case 'haptic-feedback':
              return state.accessibility.enableHapticFeedback;
            default:
              return false;
          }
        },
      }),
      {
        name: 'mattermind-settings',
        version: 1,
        // Only persist the settings, not the actions
        partialize: (state) => ({
          keyboard: state.keyboard,
          performance: state.performance,
          accessibility: state.accessibility,
          physics: state.physics,
          ui: state.ui,
          version: state.version,
          lastUpdated: state.lastUpdated,
        }),
        // Handle migration if needed
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        migrate: (persistedState: any, version: number) => {
          if (version === 0) {
            // Migration from version 0 to 1
            return {
              ...defaultSettings,
              ...persistedState,
              version: '1.0.0',
              lastUpdated: Date.now(),
            };
          }
          return persistedState;
        },
      }
    ),
    {
      name: 'settings-store',
    }
  )
);
