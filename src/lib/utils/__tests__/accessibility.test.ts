import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import {
  useListNavigation,
  createKeyboardAccessibleProps,
  createToggleButtonProps,
  createMenuItemProps,
  createSliderProps,
} from '../accessibility';

// Helper function for future tests that need matchMedia mocking
// This function is intentionally not used in current tests but kept for future use
/* eslint-disable-next-line @typescript-eslint/no-unused-vars */
function setupMatchMediaMock(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('Accessibility Utilities', () => {
  describe('useListNavigation', () => {
    const testItems = ['item1', 'item2', 'item3'];

    it('should initialize with the provided index', () => {
      const { result } = renderHook(() => useListNavigation(testItems, 1));
      expect(result.current.focusedIndex).toBe(1);
      expect(result.current.focusedItem).toBe('item2');
    });

    it('should navigate to the next item', () => {
      const { result } = renderHook(() => useListNavigation(testItems, 0));

      act(() => {
        result.current.navigateNext();
      });

      expect(result.current.focusedIndex).toBe(1);
      expect(result.current.focusedItem).toBe('item2');
    });

    it('should navigate to the previous item', () => {
      const { result } = renderHook(() => useListNavigation(testItems, 1));

      act(() => {
        result.current.navigatePrevious();
      });

      expect(result.current.focusedIndex).toBe(0);
      expect(result.current.focusedItem).toBe('item1');
    });

    it('should wrap around when navigating past the end', () => {
      const { result } = renderHook(() => useListNavigation(testItems, 2));

      act(() => {
        result.current.navigateNext();
      });

      expect(result.current.focusedIndex).toBe(0);
      expect(result.current.focusedItem).toBe('item1');
    });

    it('should wrap around when navigating before the start', () => {
      const { result } = renderHook(() => useListNavigation(testItems, 0));

      act(() => {
        result.current.navigatePrevious();
      });

      expect(result.current.focusedIndex).toBe(2);
      expect(result.current.focusedItem).toBe('item3');
    });

    it('should navigate to a specific index', () => {
      const { result } = renderHook(() => useListNavigation(testItems, 0));

      act(() => {
        result.current.navigateTo(2);
      });

      expect(result.current.focusedIndex).toBe(2);
      expect(result.current.focusedItem).toBe('item3');
    });

    it('should reset navigation', () => {
      const { result } = renderHook(() => useListNavigation(testItems, 1));

      act(() => {
        result.current.resetNavigation();
      });

      expect(result.current.focusedIndex).toBe(-1);
      expect(result.current.focusedItem).toBe(null);
    });
  });

  describe('createKeyboardAccessibleProps', () => {
    it('should create props with correct ARIA attributes', () => {
      const onClick = vi.fn();
      const props = createKeyboardAccessibleProps(
        onClick,
        'Test Button',
        'button'
      );

      expect(props.role).toBe('button');
      expect(props.tabIndex).toBe(0);
      expect(props['aria-label']).toBe('Test Button');
      expect(props.onClick).toBe(onClick);
      expect(typeof props.onKeyDown).toBe('function');
    });

    it('should call onClick when Enter key is pressed', () => {
      const onClick = vi.fn();
      const props = createKeyboardAccessibleProps(onClick, 'Test Button');

      props.onKeyDown({
        key: 'Enter',
        preventDefault: vi.fn(),
      } as unknown as React.KeyboardEvent);

      expect(onClick).toHaveBeenCalled();
    });

    it('should call onClick when Space key is pressed', () => {
      const onClick = vi.fn();
      const props = createKeyboardAccessibleProps(onClick, 'Test Button');

      props.onKeyDown({
        key: ' ',
        preventDefault: vi.fn(),
      } as unknown as React.KeyboardEvent);

      expect(onClick).toHaveBeenCalled();
    });
  });

  describe('createToggleButtonProps', () => {
    it('should create props for a toggle button', () => {
      const props = createToggleButtonProps(
        true,
        'Toggle Feature',
        'Feature is On'
      );

      expect(props.role).toBe('button');
      expect(props.tabIndex).toBe(0);
      expect(props['aria-pressed']).toBe(true);
      expect(props['aria-label']).toBe('Feature is On');
    });

    it('should use default label when pressed label is not provided', () => {
      const props = createToggleButtonProps(true, 'Toggle Feature');

      expect(props['aria-label']).toBe('Toggle Feature');
    });
  });

  describe('createMenuItemProps', () => {
    it('should create props for a menu item', () => {
      const onClick = vi.fn();
      const props = createMenuItemProps(onClick, 'Menu Item', false, true);

      expect(props.role).toBe('menuitem');
      expect(props.tabIndex).toBe(0);
      expect(props['aria-disabled']).toBe(false);
      expect(props['aria-selected']).toBe(true);
      expect(props['aria-label']).toBe('Menu Item');
      expect(props.onClick).toBe(onClick);
      expect(typeof props.onKeyDown).toBe('function');
    });

    it('should create props for a disabled menu item', () => {
      const onClick = vi.fn();
      const props = createMenuItemProps(onClick, 'Disabled Item', true);

      expect(props['aria-disabled']).toBe(true);
      expect(props.tabIndex).toBe(-1);
      expect(props.onClick).toBeUndefined();
      expect(props.onKeyDown).toBeUndefined();
    });
  });

  describe('createSliderProps', () => {
    it('should create props for a slider', () => {
      const onChange = vi.fn();
      const props = createSliderProps(50, 0, 100, 1, 'Volume', onChange);

      expect(props.role).toBe('slider');
      expect(props.tabIndex).toBe(0);
      expect(props['aria-valuemin']).toBe(0);
      expect(props['aria-valuemax']).toBe(100);
      expect(props['aria-valuenow']).toBe(50);
      expect(props['aria-valuetext']).toBe('50');
      expect(props['aria-label']).toBe('Volume');
      expect(typeof props.onKeyDown).toBe('function');
    });

    it('should increase value when ArrowRight is pressed', () => {
      const onChange = vi.fn();
      const props = createSliderProps(50, 0, 100, 1, 'Volume', onChange);

      props.onKeyDown({
        key: 'ArrowRight',
        preventDefault: vi.fn(),
      } as unknown as React.KeyboardEvent);

      expect(onChange).toHaveBeenCalledWith(51);
    });

    it('should decrease value when ArrowLeft is pressed', () => {
      const onChange = vi.fn();
      const props = createSliderProps(50, 0, 100, 1, 'Volume', onChange);

      props.onKeyDown({
        key: 'ArrowLeft',
        preventDefault: vi.fn(),
      } as unknown as React.KeyboardEvent);

      expect(onChange).toHaveBeenCalledWith(49);
    });

    it('should set value to min when Home is pressed', () => {
      const onChange = vi.fn();
      const props = createSliderProps(50, 0, 100, 1, 'Volume', onChange);

      props.onKeyDown({
        key: 'Home',
        preventDefault: vi.fn(),
      } as unknown as React.KeyboardEvent);

      expect(onChange).toHaveBeenCalledWith(0);
    });

    it('should set value to max when End is pressed', () => {
      const onChange = vi.fn();
      const props = createSliderProps(50, 0, 100, 1, 'Volume', onChange);

      props.onKeyDown({
        key: 'End',
        preventDefault: vi.fn(),
      } as unknown as React.KeyboardEvent);

      expect(onChange).toHaveBeenCalledWith(100);
    });
  });
});
