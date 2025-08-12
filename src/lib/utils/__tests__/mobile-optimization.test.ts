import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  haptic,
  isHapticFeedbackSupported,
  isIOSHapticSupported,
  initializeHapticFeedback,
} from '../haptic';
import { getDeviceOrientation, hasNotch } from '../safe-area';

// Mock navigator
const mockNavigator = {
  vibrate: vi.fn(),
  userAgent: '',
  maxTouchPoints: 0,
};

// Mock window
const mockWindow = {
  matchMedia: vi.fn(),
  CSS: {
    supports: vi.fn(),
  },
  innerWidth: 1024,
  innerHeight: 768,
  getComputedStyle: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
};

describe('Mobile Optimization Utilities', () => {
  beforeEach(() => {
    // Setup mocks
    vi.stubGlobal('navigator', mockNavigator);
    vi.stubGlobal('window', mockWindow);

    // Reset mocks
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('Haptic Feedback', () => {
    it('should detect haptic feedback support', () => {
      // Test when vibrate is supported
      mockNavigator.vibrate = vi.fn();
      expect(isHapticFeedbackSupported()).toBe(true);

      // Test when vibrate is not supported
      delete (mockNavigator as unknown as { vibrate?: unknown }).vibrate;
      expect(isHapticFeedbackSupported()).toBe(false);
    });

    it('should detect iOS haptic support', () => {
      // Test iOS device
      mockNavigator.userAgent = 'iPhone; CPU iPhone OS 14_0 like Mac OS X';
      expect(isIOSHapticSupported()).toBe(true);

      // Test non-iOS device
      mockNavigator.userAgent = 'Android 10';
      expect(isIOSHapticSupported()).toBe(false);
    });

    it('should trigger haptic feedback', () => {
      mockNavigator.vibrate = vi.fn();

      // Mock the addEventListener to immediately call the handler
      let touchHandler: (() => void) | null = null;
      mockWindow.addEventListener = vi.fn(
        (event: string, handler: EventListenerOrEventListenerObject) => {
          if (event === 'touchstart') {
            if (typeof handler === 'function') {
              touchHandler = () => handler(new Event('touchstart'));
            } else if (handler && 'handleEvent' in handler) {
              touchHandler = () =>
                (handler as EventListenerObject).handleEvent(
                  new Event('touchstart')
                );
            }
          }
        }
      );

      // Initialize haptic feedback system
      initializeHapticFeedback();

      // Simulate user interaction by calling the touch handler
      const maybeRun = touchHandler as unknown as (() => void) | null;
      if (maybeRun) maybeRun();

      // Test light haptic
      haptic.light();
      expect(mockNavigator.vibrate).toHaveBeenCalledWith([10]);

      // Test medium haptic
      haptic.medium();
      expect(mockNavigator.vibrate).toHaveBeenCalledWith([20]);

      // Test heavy haptic
      haptic.heavy();
      expect(mockNavigator.vibrate).toHaveBeenCalledWith([30]);
    });
  });

  describe('Safe Area and Device Detection', () => {
    it('should detect device orientation', () => {
      // Test portrait orientation
      mockWindow.innerWidth = 375;
      mockWindow.innerHeight = 812;
      mockWindow.matchMedia = vi.fn().mockReturnValue({ matches: true });
      expect(getDeviceOrientation()).toBe('portrait');

      // Test landscape orientation
      mockWindow.matchMedia = vi.fn().mockReturnValue({ matches: false });
      expect(getDeviceOrientation()).toBe('landscape');
    });

    it('should detect notch presence', () => {
      // Mock iOS device with notch
      mockNavigator.userAgent = 'iPhone; CPU iPhone OS 14_0 like Mac OS X';
      mockWindow.CSS.supports = vi.fn().mockReturnValue(true);

      // Mock document methods for testing
      const mockElement = {
        style: {
          paddingTop: '20px',
        },
      };
      const mockDocument = {
        createElement: vi.fn().mockReturnValue(mockElement),
        body: {
          appendChild: vi.fn(),
          removeChild: vi.fn(),
        },
      };
      vi.stubGlobal('document', mockDocument);

      // Mock getComputedStyle
      mockWindow.getComputedStyle = vi.fn().mockReturnValue({
        paddingTop: '20px',
      });

      expect(hasNotch()).toBe(true);

      // Test device without notch
      mockWindow.getComputedStyle = vi.fn().mockReturnValue({
        paddingTop: '0px',
      });

      expect(hasNotch()).toBe(false);
    });
  });
});
