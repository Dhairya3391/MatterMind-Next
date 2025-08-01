# Design Document

## Overview

This design fixes the infinite initialization loop and reduces code redundancy in the physics canvas implementation. The solution focuses on consolidating initialization logic and simplifying the component structure.

## Architecture

### Root Cause Analysis

**Infinite Initialization Issue:**

- PhysicsInitializer and PhysicsCanvas both try to initialize the engine
- Multiple useEffect hooks triggering re-initialization
- Missing proper initialization guards

**Code Redundancy Issues:**

- PhysicsCanvas component is 1850+ lines with mixed concerns
- Duplicate initialization logic across components
- Complex state management spread across multiple places

### Solution Approach

1. **Single Initialization Point**: Consolidate all physics initialization into one place
2. **Simplified Component**: Reduce PhysicsCanvas complexity by extracting utilities
3. **Clear Lifecycle**: Proper initialization guards and cleanup

## Components and Interfaces

### Simplified PhysicsCanvas

**Changes:**

- Remove duplicate initialization logic
- Extract complex interaction handlers to utilities
- Consolidate state management
- Add proper initialization guards

```typescript
interface PhysicsCanvasProps {
  className?: string;
}

// Simplified state - only what's needed
interface CanvasState {
  isInitialized: boolean;
  error: string | null;
}
```

### Physics Initialization Fix

**Current Problem:**

```typescript
// PhysicsInitializer.tsx - initializes engine
// PhysicsCanvas.tsx - also tries to initialize engine
// Multiple useEffect hooks causing loops
```

**Solution:**

```typescript
// Single initialization in PhysicsCanvas
// Remove PhysicsInitializer component
// Use proper initialization guards
```

### Code Organization

**Extract utilities from PhysicsCanvas:**

- Mouse/touch event handlers → `useCanvasInteractions` hook
- Coordinate conversion → `canvasUtils.ts`
- Keyboard handling → `useKeyboardShortcuts` hook
- Object creation logic → `useObjectCreation` hook

## Data Models

### Simplified State Structure

```typescript
// Keep existing store structure but fix initialization
interface PhysicsStore {
  engine: Engine | null;
  objects: PhysicsObject[];
  selectedObjects: string[];
  // Remove duplicate initialization state
}
```

## Error Handling

### Basic Error Handling

- Add try-catch around initialization
- Show simple error message if initialization fails
- Provide retry mechanism

## Testing Strategy

### Focus Areas

1. **Initialization**: Verify single initialization without loops
2. **Component Lifecycle**: Proper cleanup on unmount
3. **Existing Functionality**: Ensure all features still work
