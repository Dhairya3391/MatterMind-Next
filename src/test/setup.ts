import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock Matter.js for testing
vi.mock('matter-js', () => ({
  Engine: {
    create: vi.fn(() => ({
      world: { bodies: [] },
      gravity: { x: 0, y: 1 },
      timing: { timeScale: 1 },
    })),
    clear: vi.fn(),
  },
  World: {
    add: vi.fn(),
    remove: vi.fn(),
    clear: vi.fn(),
  },
  Bodies: {
    rectangle: vi.fn(() => ({ id: 'mock-body-rect' })),
    circle: vi.fn(() => ({ id: 'mock-body-circle' })),
    polygon: vi.fn(() => ({ id: 'mock-body-polygon' })),
  },
  Runner: {
    create: vi.fn(() => ({ id: 'mock-runner' })),
    run: vi.fn(),
    stop: vi.fn(),
  },
  Events: {
    on: vi.fn(),
    off: vi.fn(),
  },
}));
