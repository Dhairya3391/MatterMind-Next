# Accessibility Implementation Guide

This document outlines the accessibility features implemented in the MatterMind Next.js application to ensure compliance with WCAG 2.1 AA standards and provide an inclusive experience for all users.

## Core Accessibility Features

### Keyboard Navigation

- **Tab Order**: All interactive elements follow a logical tab order
- **Focus Management**: Visible focus indicators for keyboard navigation
- **Keyboard Shortcuts**: Common actions accessible via keyboard shortcuts
- **Skip to Content**: Skip link for bypassing navigation elements
- **Arrow Key Navigation**: For object selection and canvas navigation

### Screen Reader Support

- **ARIA Labels**: Descriptive labels for all interactive elements
- **Live Regions**: Dynamic content changes announced to screen readers
- **Semantic HTML**: Proper HTML structure for better screen reader navigation
- **Status Announcements**: Physics simulation changes announced to screen readers

### Visual Accessibility

- **High Contrast Mode**: Support for high contrast preferences
- **Reduced Motion**: Respects user's reduced motion preferences
- **Touch Targets**: Minimum 44px size for all interactive elements
- **Color Blind Friendly**: Color palette tested for color blindness compatibility
- **Focus Indicators**: Clear visual indicators for keyboard focus

## Implementation Components

### AccessibilityProvider

The `AccessibilityProvider` component manages global accessibility features:

- Detects and responds to user preferences (reduced motion, high contrast)
- Manages keyboard navigation state
- Provides screen reader announcements
- Handles focus management

### Keyboard Shortcuts Help

The `KeyboardShortcutsHelp` component displays available keyboard shortcuts:

- Categorized by function (navigation, tools, etc.)
- Accessible modal dialog
- Keyboard navigable
- Focus trap for modal interaction

### Skip to Content

The `SkipToContent` component allows keyboard users to bypass navigation:

- Visible on focus
- Jumps to main content area
- Properly manages focus

### Accessibility Utilities

The `accessibility.ts` utility file provides:

- Focus trap hooks for modals and dialogs
- Screen reader announcement utilities
- Keyboard shortcut management
- List navigation helpers
- ARIA attribute generators

## Usage Guidelines

### Adding Keyboard Shortcuts

```typescript
const shortcuts = [
  {
    key: 'r',
    description: 'Rectangle tool',
    action: () => setTool('rectangle'),
  },
  { key: 'c', description: 'Circle tool', action: () => setTool('circle') },
];

const { getShortcutDescriptions } = useKeyboardShortcuts(shortcuts);
```

### Screen Reader Announcements

```typescript
const { announce } = useScreenReaderAnnouncement();

// Announce changes
announce('Object created', false); // polite announcement
announce('Error occurred', true); // assertive announcement
```

### Focus Management

```typescript
// For modals and dialogs
const focusTrapRef = useFocusTrap(isModalOpen);

// For list navigation
const { focusedIndex, navigateNext, navigatePrevious } =
  useListNavigation(items);
```

### ARIA Attributes

```typescript
// For interactive elements
const buttonProps = createKeyboardAccessibleProps(
  handleClick,
  'Create rectangle'
);

// For toggle buttons
const toggleProps = createToggleButtonProps(
  isPlaying,
  'Play simulation',
  'Pause simulation'
);
```

## Testing Accessibility

### Automated Testing

- Unit tests for accessibility utilities
- Component tests for keyboard interaction
- Integration tests for screen reader compatibility

### Manual Testing

- Keyboard navigation testing
- Screen reader testing with NVDA, JAWS, and VoiceOver
- High contrast mode testing
- Reduced motion testing

## Resources

- [WCAG 2.1 Guidelines](https://www.w3.org/TR/WCAG21/)
- [WAI-ARIA Practices](https://www.w3.org/TR/wai-aria-practices-1.1/)
- [Inclusive Components](https://inclusive-components.design/)
- [A11y Project Checklist](https://www.a11yproject.com/checklist/)
