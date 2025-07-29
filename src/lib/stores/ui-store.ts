/**
 * UI Store - Manages UI state, tool selection, sidebar, theme, and notifications
 */

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type {
  ToolType,
  SidebarTab,
  ThemeType,
  Breakpoint,
  Notification,
  ViewportState,
  LoadingState,
} from '@/lib/types';

interface UIStoreState {
  // Tool state
  activeTool: ToolType;
  previousTool: ToolType | null;

  // Sidebar state
  sidebarTab: SidebarTab;
  isSidebarOpen: boolean;
  sidebarWidth: number;

  // Toolbar state
  isToolbarVisible: boolean;
  toolbarPosition: 'top' | 'bottom' | 'floating';

  // Theme state
  theme: ThemeType;
  systemTheme: 'light' | 'dark';

  // Responsive state
  currentBreakpoint: Breakpoint;
  isMobile: boolean;
  reducedAnimations: boolean;
  safeAreaEnabled: boolean;

  // Modal state
  isModalOpen: boolean;
  modalType: string | null;
  modalData: unknown;

  // Viewport state
  viewport: ViewportState;

  // Notifications
  notifications: Notification[];

  // Loading states
  loadingStates: Record<string, LoadingState>;

  // Error state
  error: string | null;

  // Actions - Tool management
  setActiveTool: (tool: ToolType) => void;
  toggleTool: (tool: ToolType) => void;
  resetToSelectTool: () => void;

  // Actions - Sidebar management
  setSidebarTab: (tab: SidebarTab) => void;
  toggleSidebar: () => void;
  openSidebar: () => void;
  closeSidebar: () => void;
  setSidebarWidth: (width: number) => void;

  // Actions - Toolbar management
  toggleToolbar: () => void;
  setToolbarPosition: (position: 'top' | 'bottom' | 'floating') => void;

  // Actions - Theme management
  setTheme: (theme: ThemeType) => void;
  setSystemTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;

  // Actions - Responsive management
  setBreakpoint: (breakpoint: Breakpoint) => void;
  setIsMobile: (isMobile: boolean) => void;
  setReducedAnimations: (reduced: boolean) => void;
  setSafeAreaEnabled: (enabled: boolean) => void;

  // Actions - Modal management
  openModal: (type: string, data?: unknown) => void;
  closeModal: () => void;

  // Actions - Viewport management
  setViewport: (viewport: Partial<ViewportState>) => void;
  resetViewport: () => void;

  // Actions - Notification management
  addNotification: (
    notification: Omit<Notification, 'id' | 'timestamp'>
  ) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;

  // Actions - Loading state management
  setLoadingState: (key: string, state: LoadingState) => void;
  clearLoadingState: (key: string) => void;

  // Actions - Error management
  setError: (error: string | null) => void;

  // Utility methods
  getEffectiveTheme: () => 'light' | 'dark';
  isLoading: (key?: string) => boolean;
  hasNotifications: () => boolean;
}

const defaultViewport: ViewportState = {
  zoom: 1,
  pan: { x: 0, y: 0 },
  bounds: {
    left: 0,
    top: 0,
    right: 800,
    bottom: 600,
  },
};

export const useUIStore = create<UIStoreState>()(
  devtools(
    (set, get) => ({
      // Initial state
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
      reducedAnimations: false,
      safeAreaEnabled: true,
      isModalOpen: false,
      modalType: null,
      modalData: null,
      viewport: defaultViewport,
      notifications: [],
      loadingStates: {},
      error: null,

      // Tool management
      setActiveTool: (tool) => {
        set(
          (state) => ({
            previousTool: state.activeTool,
            activeTool: tool,
          }),
          false,
          'setActiveTool'
        );
      },

      toggleTool: (tool) => {
        set(
          (state) => ({
            previousTool: state.activeTool,
            activeTool:
              state.activeTool === tool ? ('select' as ToolType) : tool,
          }),
          false,
          'toggleTool'
        );
      },

      resetToSelectTool: () => {
        set(
          (state) => ({
            previousTool: state.activeTool,
            activeTool: 'select' as ToolType,
          }),
          false,
          'resetToSelectTool'
        );
      },

      // Sidebar management
      setSidebarTab: (tab) => {
        set({ sidebarTab: tab }, false, 'setSidebarTab');
      },

      toggleSidebar: () => {
        set(
          (state) => ({ isSidebarOpen: !state.isSidebarOpen }),
          false,
          'toggleSidebar'
        );
      },

      openSidebar: () => {
        set({ isSidebarOpen: true }, false, 'openSidebar');
      },

      closeSidebar: () => {
        set({ isSidebarOpen: false }, false, 'closeSidebar');
      },

      setSidebarWidth: (width) => {
        const clampedWidth = Math.max(200, Math.min(600, width));
        set({ sidebarWidth: clampedWidth }, false, 'setSidebarWidth');
      },

      // Toolbar management
      toggleToolbar: () => {
        set(
          (state) => ({ isToolbarVisible: !state.isToolbarVisible }),
          false,
          'toggleToolbar'
        );
      },

      setToolbarPosition: (position) => {
        set({ toolbarPosition: position }, false, 'setToolbarPosition');
      },

      // Theme management
      setTheme: (theme) => {
        set({ theme }, false, 'setTheme');
      },

      setSystemTheme: (systemTheme) => {
        set({ systemTheme }, false, 'setSystemTheme');
      },

      toggleTheme: () => {
        set(
          () => {
            const currentTheme = get().getEffectiveTheme();
            return {
              theme:
                currentTheme === 'light'
                  ? ('dark' as ThemeType)
                  : ('light' as ThemeType),
            };
          },
          false,
          'toggleTheme'
        );
      },

      // Responsive management
      setBreakpoint: (breakpoint) => {
        set({ currentBreakpoint: breakpoint }, false, 'setBreakpoint');
      },

      setIsMobile: (isMobile) => {
        set({ isMobile }, false, 'setIsMobile');
      },

      setReducedAnimations: (reduced) => {
        set({ reducedAnimations: reduced }, false, 'setReducedAnimations');
      },

      setSafeAreaEnabled: (enabled) => {
        set({ safeAreaEnabled: enabled }, false, 'setSafeAreaEnabled');
      },

      // Modal management
      openModal: (type, data = null) => {
        set(
          {
            isModalOpen: true,
            modalType: type,
            modalData: data,
          },
          false,
          'openModal'
        );
      },

      closeModal: () => {
        set(
          {
            isModalOpen: false,
            modalType: null,
            modalData: null,
          },
          false,
          'closeModal'
        );
      },

      // Viewport management
      setViewport: (viewport) => {
        set(
          (state) => ({
            viewport: { ...state.viewport, ...viewport },
          }),
          false,
          'setViewport'
        );
      },

      resetViewport: () => {
        set({ viewport: defaultViewport }, false, 'resetViewport');
      },

      // Notification management
      addNotification: (notification) => {
        const id = `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const newNotification: Notification = {
          ...notification,
          id,
          timestamp: Date.now(),
        };

        set(
          (state) => ({
            notifications: [...state.notifications, newNotification],
          }),
          false,
          'addNotification'
        );

        // Auto-remove notification after duration
        if (notification.duration !== 0) {
          const duration = notification.duration || 5000;
          setTimeout(() => {
            get().removeNotification(id);
          }, duration);
        }
      },

      removeNotification: (id) => {
        set(
          (state) => ({
            notifications: state.notifications.filter((n) => n.id !== id),
          }),
          false,
          'removeNotification'
        );
      },

      clearNotifications: () => {
        set({ notifications: [] }, false, 'clearNotifications');
      },

      // Loading state management
      setLoadingState: (key, state) => {
        set(
          (currentState) => ({
            loadingStates: {
              ...currentState.loadingStates,
              [key]: state,
            },
          }),
          false,
          'setLoadingState'
        );
      },

      clearLoadingState: (key) => {
        set(
          (state) => {
            const newLoadingStates = { ...state.loadingStates };
            delete newLoadingStates[key];
            return { loadingStates: newLoadingStates };
          },
          false,
          'clearLoadingState'
        );
      },

      // Error management
      setError: (error) => {
        set({ error }, false, 'setError');
      },

      // Utility methods
      getEffectiveTheme: () => {
        const { theme, systemTheme } = get();
        return theme === 'system'
          ? systemTheme
          : theme === 'dark'
            ? 'dark'
            : 'light';
      },

      isLoading: (key) => {
        const { loadingStates } = get();
        if (key) {
          return loadingStates[key] === 'loading';
        }
        return Object.values(loadingStates).some(
          (state) => state === 'loading'
        );
      },

      hasNotifications: () => {
        return get().notifications.length > 0;
      },
    }),
    {
      name: 'ui-store',
    }
  )
);
