/**
 * Tests for SettingsStore
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useSettingsStore } from '../settings-store';
import type { ThemeType, ToolType } from '@/lib/types';

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('SettingsStore', () => {
  beforeEach(() => {
    // Clear localStorage mock
    localStorageMock.getItem.mockClear();
    localStorageMock.setItem.mockClear();
    localStorageMock.removeItem.mockClear();
    localStorageMock.clear.mockClear();

    // Reset store to defaults
    useSettingsStore.getState().resetToDefaults();
  });

  describe('Keyboard Shortcuts', () => {
    it('should update keyboard shortcuts', () => {
      const { updateKeyboardShortcuts } = useSettingsStore.getState();

      updateKeyboardShortcuts({
        selectTool: 's',
        rectangleTool: 'shift+r',
      });

      const state = useSettingsStore.getState();
      expect(state.keyboard.selectTool).toBe('s');
      expect(state.keyboard.rectangleTool).toBe('shift+r');
      expect(state.keyboard.circleTool).toBe('c'); // Should preserve existing
    });

    it('should get shortcut', () => {
      const { getShortcut } = useSettingsStore.getState();

      expect(getShortcut('selectTool')).toBe('v');
      expect(getShortcut('rectangleTool')).toBe('r');
    });

    it('should return empty string for non-existent shortcut', () => {
      const { getShortcut } = useSettingsStore.getState();

      expect(getShortcut('nonExistent' as never)).toBe('');
    });
  });

  describe('Performance Settings', () => {
    it('should update performance settings', () => {
      const { updatePerformanceSettings } = useSettingsStore.getState();

      updatePerformanceSettings({
        maxObjects: 500,
        targetFrameRate: 30,
        enableVSync: false,
      });

      const state = useSettingsStore.getState();
      expect(state.performance.maxObjects).toBe(500);
      expect(state.performance.targetFrameRate).toBe(30);
      expect(state.performance.enableVSync).toBe(false);
      expect(state.performance.enableAntiAliasing).toBe(true); // Should preserve existing
    });

    it('should check if feature is enabled', () => {
      const { isFeatureEnabled, updatePerformanceSettings } =
        useSettingsStore.getState();

      expect(isFeatureEnabled('shadows')).toBe(true);

      updatePerformanceSettings({ enableShadows: false });
      expect(isFeatureEnabled('shadows')).toBe(false);
    });
  });

  describe('Accessibility Settings', () => {
    it('should update accessibility settings', () => {
      const { updateAccessibilitySettings } = useSettingsStore.getState();

      updateAccessibilitySettings({
        enableHighContrast: true,
        enableReducedMotion: true,
        fontSize: 'large',
      });

      const state = useSettingsStore.getState();
      expect(state.accessibility.enableHighContrast).toBe(true);
      expect(state.accessibility.enableReducedMotion).toBe(true);
      expect(state.accessibility.fontSize).toBe('large');
    });

    it('should handle animations with reduced motion', () => {
      const {
        isFeatureEnabled,
        updateAccessibilitySettings,
        updateUISettings,
      } = useSettingsStore.getState();

      // Animations enabled by default
      expect(isFeatureEnabled('animations')).toBe(true);

      // Disable animations when reduced motion is enabled
      updateAccessibilitySettings({ enableReducedMotion: true });
      expect(isFeatureEnabled('animations')).toBe(false);

      // Re-enable when reduced motion is disabled
      updateAccessibilitySettings({ enableReducedMotion: false });
      expect(isFeatureEnabled('animations')).toBe(true);

      // Disable animations directly
      updateUISettings({ enableAnimations: false });
      expect(isFeatureEnabled('animations')).toBe(false);
    });
  });

  describe('Physics Settings', () => {
    it('should update physics settings', () => {
      const { updatePhysicsSettings } = useSettingsStore.getState();

      updatePhysicsSettings({
        defaultGravity: { x: 0.5, y: 0.8 },
        defaultTimeScale: 2,
        showVelocityVectors: true,
      });

      const state = useSettingsStore.getState();
      expect(state.physics.defaultGravity).toEqual({ x: 0.5, y: 0.8 });
      expect(state.physics.defaultTimeScale).toBe(2);
      expect(state.physics.showVelocityVectors).toBe(true);
    });
  });

  describe('UI Settings', () => {
    it('should update UI settings', () => {
      const { updateUISettings } = useSettingsStore.getState();

      updateUISettings({
        defaultTheme: 'dark' as ThemeType,
        defaultTool: 'rectangle' as ToolType,
        sidebarDefaultOpen: false,
      });

      const state = useSettingsStore.getState();
      expect(state.ui.defaultTheme).toBe('dark');
      expect(state.ui.defaultTool).toBe('rectangle');
      expect(state.ui.sidebarDefaultOpen).toBe(false);
    });
  });

  describe('Reset Functions', () => {
    it('should reset to defaults', () => {
      const {
        updateKeyboardShortcuts,
        updatePerformanceSettings,
        resetToDefaults,
      } = useSettingsStore.getState();

      // Make some changes
      updateKeyboardShortcuts({ selectTool: 'x' });
      updatePerformanceSettings({ maxObjects: 100 });

      // Reset
      resetToDefaults();

      const state = useSettingsStore.getState();
      expect(state.keyboard.selectTool).toBe('v');
      expect(state.performance.maxObjects).toBe(1000);
    });

    it('should reset specific category', () => {
      const {
        updateKeyboardShortcuts,
        updatePerformanceSettings,
        resetCategory,
      } = useSettingsStore.getState();

      // Make changes to multiple categories
      updateKeyboardShortcuts({ selectTool: 'x' });
      updatePerformanceSettings({ maxObjects: 100 });

      // Reset only keyboard category
      resetCategory('keyboard');

      const state = useSettingsStore.getState();
      expect(state.keyboard.selectTool).toBe('v'); // Reset
      expect(state.performance.maxObjects).toBe(100); // Not reset
    });
  });

  describe('Import/Export', () => {
    it('should export settings', () => {
      const { updateKeyboardShortcuts, exportSettings } =
        useSettingsStore.getState();

      updateKeyboardShortcuts({ selectTool: 'x' });

      const exported = exportSettings();
      const parsed = JSON.parse(exported);

      expect(parsed.keyboard.selectTool).toBe('x');
      expect(parsed.version).toBeDefined();
      expect(parsed.exportedAt).toBeDefined();
    });

    it('should import settings', () => {
      const { importSettings } = useSettingsStore.getState();

      const settingsToImport = {
        keyboard: { selectTool: 'y' },
        performance: { maxObjects: 200 },
        version: '1.0.0',
      };

      const result = importSettings(JSON.stringify(settingsToImport));

      expect(result).toBe(true);

      const state = useSettingsStore.getState();
      expect(state.keyboard.selectTool).toBe('y');
      expect(state.performance.maxObjects).toBe(200);
    });

    it('should handle invalid import data', () => {
      const { importSettings } = useSettingsStore.getState();

      const result1 = importSettings('invalid json');
      expect(result1).toBe(false);

      const result2 = importSettings('null');
      expect(result2).toBe(false);

      const result3 = importSettings('"string"');
      expect(result3).toBe(false);
    });
  });

  describe('Validation', () => {
    it('should validate settings', () => {
      const { validateSettings } = useSettingsStore.getState();

      expect(validateSettings()).toBe(true);
    });

    it('should fail validation for invalid performance settings', () => {
      const { updatePerformanceSettings, validateSettings } =
        useSettingsStore.getState();

      updatePerformanceSettings({ maxObjects: -1 });
      expect(validateSettings()).toBe(false);

      updatePerformanceSettings({ maxObjects: 20000 });
      expect(validateSettings()).toBe(false);

      updatePerformanceSettings({ maxObjects: 500, targetFrameRate: 5 });
      expect(validateSettings()).toBe(false);

      updatePerformanceSettings({ targetFrameRate: 200 });
      expect(validateSettings()).toBe(false);
    });

    it('should fail validation for invalid physics settings', () => {
      const { updatePhysicsSettings, validateSettings } =
        useSettingsStore.getState();

      updatePhysicsSettings({ defaultTimeScale: 0.05 });
      expect(validateSettings()).toBe(false);

      updatePhysicsSettings({ defaultTimeScale: 10 });
      expect(validateSettings()).toBe(false);
    });

    it('should fail validation for invalid UI settings', () => {
      const { updateUISettings, validateSettings } =
        useSettingsStore.getState();

      updateUISettings({ sidebarDefaultWidth: 100 });
      expect(validateSettings()).toBe(false);

      updateUISettings({ sidebarDefaultWidth: 800 });
      expect(validateSettings()).toBe(false);
    });
  });

  describe('Feature Flags', () => {
    it('should check various feature flags', () => {
      const { isFeatureEnabled } = useSettingsStore.getState();

      expect(isFeatureEnabled('animations')).toBe(true);
      expect(isFeatureEnabled('shadows')).toBe(true);
      expect(isFeatureEnabled('particles')).toBe(true);
      expect(isFeatureEnabled('debug')).toBe(false);
      expect(isFeatureEnabled('keyboard-navigation')).toBe(true);
      expect(isFeatureEnabled('screen-reader')).toBe(false);
      expect(isFeatureEnabled('high-contrast')).toBe(false);
      expect(isFeatureEnabled('sound-effects')).toBe(true);
      expect(isFeatureEnabled('haptic-feedback')).toBe(true);
      expect(isFeatureEnabled('non-existent')).toBe(false);
    });

    it('should update feature flags through settings', () => {
      const {
        updatePerformanceSettings,
        updateAccessibilitySettings,
        isFeatureEnabled,
      } = useSettingsStore.getState();

      updatePerformanceSettings({ enableDebugMode: true });
      expect(isFeatureEnabled('debug')).toBe(true);

      updateAccessibilitySettings({ enableScreenReader: true });
      expect(isFeatureEnabled('screen-reader')).toBe(true);
    });
  });

  describe('Persistence', () => {
    it('should update lastUpdated timestamp on changes', () => {
      const { updateKeyboardShortcuts } = useSettingsStore.getState();
      const initialTimestamp = useSettingsStore.getState().lastUpdated;

      // Wait a bit to ensure timestamp difference
      setTimeout(() => {
        updateKeyboardShortcuts({ selectTool: 'z' });

        const newTimestamp = useSettingsStore.getState().lastUpdated;
        expect(newTimestamp).toBeGreaterThan(initialTimestamp);
      }, 10);
    });
  });
});
