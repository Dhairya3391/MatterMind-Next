/**
 * Tests for UIStore
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useUIStore } from '../ui-store';
import type {
  ToolType,
  SidebarTab,
  ThemeType,
  Breakpoint,
  NotificationType,
} from '@/lib/types';

describe('UIStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    useUIStore.setState({
      activeTool: 'select' as ToolType,
      previousTool: null,
      sidebarTab: 'objects' as SidebarTab,
      isSidebarOpen: true,
      sidebarWidth: 320,
      isToolbarVisible: true,
      toolbarPosition: 'floating',
      theme: 'system' as ThemeType,
      systemTheme: 'light',
      currentBreakpoint: 'lg' as Breakpoint,
      isMobile: false,
      isModalOpen: false,
      modalType: null,
      modalData: null,
      viewport: {
        zoom: 1,
        pan: { x: 0, y: 0 },
        bounds: { left: 0, top: 0, right: 800, bottom: 600 },
      },
      notifications: [],
      loadingStates: {},
      error: null,
    });
  });

  describe('Tool Management', () => {
    it('should set active tool', () => {
      const { setActiveTool } = useUIStore.getState();

      setActiveTool('rectangle' as ToolType);

      const state = useUIStore.getState();
      expect(state.activeTool).toBe('rectangle');
      expect(state.previousTool).toBe('select');
    });

    it('should toggle tool', () => {
      const { toggleTool } = useUIStore.getState();

      // Toggle to rectangle
      toggleTool('rectangle' as ToolType);
      expect(useUIStore.getState().activeTool).toBe('rectangle');

      // Toggle back to select
      toggleTool('rectangle' as ToolType);
      expect(useUIStore.getState().activeTool).toBe('select');
    });

    it('should reset to select tool', () => {
      const { setActiveTool, resetToSelectTool } = useUIStore.getState();

      setActiveTool('circle' as ToolType);
      resetToSelectTool();

      const state = useUIStore.getState();
      expect(state.activeTool).toBe('select');
      expect(state.previousTool).toBe('circle');
    });
  });

  describe('Sidebar Management', () => {
    it('should set sidebar tab', () => {
      const { setSidebarTab } = useUIStore.getState();

      setSidebarTab('properties' as SidebarTab);

      expect(useUIStore.getState().sidebarTab).toBe('properties');
    });

    it('should toggle sidebar', () => {
      const { toggleSidebar } = useUIStore.getState();

      expect(useUIStore.getState().isSidebarOpen).toBe(true);

      toggleSidebar();
      expect(useUIStore.getState().isSidebarOpen).toBe(false);

      toggleSidebar();
      expect(useUIStore.getState().isSidebarOpen).toBe(true);
    });

    it('should open sidebar', () => {
      const { closeSidebar, openSidebar } = useUIStore.getState();

      closeSidebar();
      expect(useUIStore.getState().isSidebarOpen).toBe(false);

      openSidebar();
      expect(useUIStore.getState().isSidebarOpen).toBe(true);
    });

    it('should close sidebar', () => {
      const { closeSidebar } = useUIStore.getState();

      closeSidebar();
      expect(useUIStore.getState().isSidebarOpen).toBe(false);
    });

    it('should set sidebar width with clamping', () => {
      const { setSidebarWidth } = useUIStore.getState();

      // Normal value
      setSidebarWidth(400);
      expect(useUIStore.getState().sidebarWidth).toBe(400);

      // Clamp minimum
      setSidebarWidth(100);
      expect(useUIStore.getState().sidebarWidth).toBe(200);

      // Clamp maximum
      setSidebarWidth(800);
      expect(useUIStore.getState().sidebarWidth).toBe(600);
    });
  });

  describe('Toolbar Management', () => {
    it('should toggle toolbar', () => {
      const { toggleToolbar } = useUIStore.getState();

      expect(useUIStore.getState().isToolbarVisible).toBe(true);

      toggleToolbar();
      expect(useUIStore.getState().isToolbarVisible).toBe(false);

      toggleToolbar();
      expect(useUIStore.getState().isToolbarVisible).toBe(true);
    });

    it('should set toolbar position', () => {
      const { setToolbarPosition } = useUIStore.getState();

      setToolbarPosition('bottom');
      expect(useUIStore.getState().toolbarPosition).toBe('bottom');
    });
  });

  describe('Theme Management', () => {
    it('should set theme', () => {
      const { setTheme } = useUIStore.getState();

      setTheme('dark' as ThemeType);
      expect(useUIStore.getState().theme).toBe('dark');
    });

    it('should set system theme', () => {
      const { setSystemTheme } = useUIStore.getState();

      setSystemTheme('dark');
      expect(useUIStore.getState().systemTheme).toBe('dark');
    });

    it('should toggle theme', () => {
      const { setTheme, toggleTheme } = useUIStore.getState();

      setTheme('light' as ThemeType);
      toggleTheme();
      expect(useUIStore.getState().theme).toBe('dark');

      toggleTheme();
      expect(useUIStore.getState().theme).toBe('light');
    });

    it('should get effective theme', () => {
      const { setTheme, setSystemTheme, getEffectiveTheme } =
        useUIStore.getState();

      // Direct theme
      setTheme('dark' as ThemeType);
      expect(getEffectiveTheme()).toBe('dark');

      // System theme
      setTheme('system' as ThemeType);
      setSystemTheme('light');
      expect(getEffectiveTheme()).toBe('light');

      setSystemTheme('dark');
      expect(getEffectiveTheme()).toBe('dark');
    });
  });

  describe('Responsive Management', () => {
    it('should set breakpoint', () => {
      const { setBreakpoint } = useUIStore.getState();

      setBreakpoint('sm' as Breakpoint);
      expect(useUIStore.getState().currentBreakpoint).toBe('sm');
    });

    it('should set mobile state', () => {
      const { setIsMobile } = useUIStore.getState();

      setIsMobile(true);
      expect(useUIStore.getState().isMobile).toBe(true);
    });
  });

  describe('Modal Management', () => {
    it('should open modal', () => {
      const { openModal } = useUIStore.getState();
      const testData = { test: 'data' };

      openModal('settings', testData);

      const state = useUIStore.getState();
      expect(state.isModalOpen).toBe(true);
      expect(state.modalType).toBe('settings');
      expect(state.modalData).toBe(testData);
    });

    it('should close modal', () => {
      const { openModal, closeModal } = useUIStore.getState();

      openModal('settings');
      closeModal();

      const state = useUIStore.getState();
      expect(state.isModalOpen).toBe(false);
      expect(state.modalType).toBeNull();
      expect(state.modalData).toBeNull();
    });
  });

  describe('Viewport Management', () => {
    it('should set viewport', () => {
      const { setViewport } = useUIStore.getState();

      setViewport({ zoom: 2, pan: { x: 100, y: 50 } });

      const state = useUIStore.getState();
      expect(state.viewport.zoom).toBe(2);
      expect(state.viewport.pan).toEqual({ x: 100, y: 50 });
      expect(state.viewport.bounds).toEqual({
        left: 0,
        top: 0,
        right: 800,
        bottom: 600,
      }); // Should preserve existing
    });

    it('should reset viewport', () => {
      const { setViewport, resetViewport } = useUIStore.getState();

      setViewport({ zoom: 3, pan: { x: 200, y: 100 } });
      resetViewport();

      const state = useUIStore.getState();
      expect(state.viewport.zoom).toBe(1);
      expect(state.viewport.pan).toEqual({ x: 0, y: 0 });
    });
  });

  describe('Notification Management', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    it('should add notification', () => {
      const { addNotification } = useUIStore.getState();

      addNotification({
        type: 'success' as NotificationType,
        title: 'Test',
        message: 'Test message',
      });

      const state = useUIStore.getState();
      expect(state.notifications).toHaveLength(1);
      expect(state.notifications[0].title).toBe('Test');
      expect(state.notifications[0].message).toBe('Test message');
      expect(state.notifications[0].type).toBe('success');
      expect(state.notifications[0].id).toBeDefined();
      expect(state.notifications[0].timestamp).toBeDefined();
    });

    it('should remove notification', () => {
      const { addNotification, removeNotification } = useUIStore.getState();

      addNotification({
        type: 'info' as NotificationType,
        title: 'Test',
        message: 'Test message',
      });

      const notificationId = useUIStore.getState().notifications[0].id;
      removeNotification(notificationId);

      expect(useUIStore.getState().notifications).toHaveLength(0);
    });

    it('should clear all notifications', () => {
      const { addNotification, clearNotifications } = useUIStore.getState();

      addNotification({
        type: 'info' as NotificationType,
        title: 'Test 1',
        message: 'Message 1',
      });
      addNotification({
        type: 'warning' as NotificationType,
        title: 'Test 2',
        message: 'Message 2',
      });

      expect(useUIStore.getState().notifications).toHaveLength(2);

      clearNotifications();
      expect(useUIStore.getState().notifications).toHaveLength(0);
    });

    it('should auto-remove notification after duration', () => {
      const { addNotification } = useUIStore.getState();

      addNotification({
        type: 'info' as NotificationType,
        title: 'Test',
        message: 'Test message',
        duration: 1000,
      });

      expect(useUIStore.getState().notifications).toHaveLength(1);

      vi.advanceTimersByTime(1000);

      expect(useUIStore.getState().notifications).toHaveLength(0);
    });

    it('should not auto-remove notification with duration 0', () => {
      const { addNotification } = useUIStore.getState();

      addNotification({
        type: 'error' as NotificationType,
        title: 'Test',
        message: 'Test message',
        duration: 0,
      });

      expect(useUIStore.getState().notifications).toHaveLength(1);

      vi.advanceTimersByTime(10000);

      expect(useUIStore.getState().notifications).toHaveLength(1);
    });

    it('should check if has notifications', () => {
      const { addNotification, hasNotifications } = useUIStore.getState();

      expect(hasNotifications()).toBe(false);

      addNotification({
        type: 'info' as NotificationType,
        title: 'Test',
        message: 'Test message',
      });
      expect(hasNotifications()).toBe(true);
    });
  });

  describe('Loading State Management', () => {
    it('should set loading state', () => {
      const { setLoadingState } = useUIStore.getState();

      setLoadingState('physics', 'loading');

      const state = useUIStore.getState();
      expect(state.loadingStates.physics).toBe('loading');
    });

    it('should clear loading state', () => {
      const { setLoadingState, clearLoadingState } = useUIStore.getState();

      setLoadingState('physics', 'loading');
      clearLoadingState('physics');

      const state = useUIStore.getState();
      expect(state.loadingStates.physics).toBeUndefined();
    });

    it('should check if loading', () => {
      const { setLoadingState, isLoading } = useUIStore.getState();

      expect(isLoading()).toBe(false);
      expect(isLoading('physics')).toBe(false);

      setLoadingState('physics', 'loading');
      expect(isLoading()).toBe(true);
      expect(isLoading('physics')).toBe(true);
      expect(isLoading('ui')).toBe(false);
    });
  });

  describe('Error Management', () => {
    it('should set error', () => {
      const { setError } = useUIStore.getState();

      setError('Test error');
      expect(useUIStore.getState().error).toBe('Test error');
    });

    it('should clear error', () => {
      const { setError } = useUIStore.getState();

      setError('Test error');
      setError(null);
      expect(useUIStore.getState().error).toBeNull();
    });
  });
});
