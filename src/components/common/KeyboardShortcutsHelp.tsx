'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Keyboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFocusTrap } from '@/lib/utils/accessibility';
import { useReducedMotion } from '@/hooks/useAnimations';

interface ShortcutCategory {
  name: string;
  shortcuts: Array<{
    keys: string[];
    description: string;
  }>;
}

const shortcutCategories: ShortcutCategory[] = [
  {
    name: 'General',
    shortcuts: [
      { keys: ['?'], description: 'Show keyboard shortcuts' },
      { keys: ['Esc'], description: 'Close dialogs, cancel operations' },
      { keys: ['Ctrl', 'Z'], description: 'Undo' },
      { keys: ['Ctrl', 'Y'], description: 'Redo' },
      { keys: ['Ctrl', 'A'], description: 'Select all objects' },
      { keys: ['Delete'], description: 'Delete selected objects' },
    ],
  },
  {
    name: 'Tools',
    shortcuts: [
      { keys: ['1'], description: 'Select tool' },
      { keys: ['2', 'R'], description: 'Rectangle tool' },
      { keys: ['3', 'C'], description: 'Circle tool' },
      { keys: ['4', 'P'], description: 'Polygon tool' },
      { keys: ['5', 'T'], description: 'Triangle tool' },
      { keys: ['6'], description: 'Pentagon tool' },
      { keys: ['7', 'S'], description: 'Star tool' },
    ],
  },
  {
    name: 'Navigation',
    shortcuts: [
      { keys: ['Space'], description: 'Toggle simulation play/pause' },
      { keys: ['Tab'], description: 'Navigate through interactive elements' },
      { keys: ['Shift', 'Tab'], description: 'Navigate backwards' },
      { keys: ['Arrow Keys'], description: 'Navigate between objects' },
      { keys: ['Alt', 'Arrow Keys'], description: 'Pan viewport' },
      { keys: ['Ctrl', '↑'], description: 'Zoom in' },
      { keys: ['Ctrl', '↓'], description: 'Zoom out' },
      { keys: ['Home'], description: 'Reset viewport' },
    ],
  },
  {
    name: 'Object Manipulation',
    shortcuts: [
      { keys: ['Enter'], description: 'Select focused object' },
      {
        keys: ['Shift', 'Enter'],
        description: 'Toggle selection of focused object',
      },
      { keys: ['Shift', 'Arrow Keys'], description: 'Move selected objects' },
      { keys: ['Ctrl', '['], description: 'Rotate counterclockwise' },
      { keys: ['Ctrl', ']'], description: 'Rotate clockwise' },
      { keys: ['Ctrl', '+'], description: 'Scale up' },
      { keys: ['Ctrl', '-'], description: 'Scale down' },
    ],
  },
];

interface KeyboardShortcutsHelpProps {
  isOpen: boolean;
  onClose: () => void;
}

export function KeyboardShortcutsHelp({
  isOpen,
  onClose,
}: KeyboardShortcutsHelpProps) {
  const focusTrapRef = useFocusTrap(isOpen);
  const prefersReducedMotion = useReducedMotion();
  const [activeCategory, setActiveCategory] = useState(0);

  // Handle keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setActiveCategory((prev) => (prev + 1) % shortcutCategories.length);
      } else if (e.key === 'ArrowLeft') {
        setActiveCategory((prev) =>
          prev === 0 ? shortcutCategories.length - 1 : prev - 1
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="keyboard-shortcuts-title"
      >
        <motion.div
          ref={focusTrapRef}
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.9, y: 20 }}
          transition={{
            type: prefersReducedMotion ? 'tween' : 'spring',
            duration: prefersReducedMotion ? 0.2 : undefined,
            bounce: 0.2,
          }}
          className="bg-background rounded-lg shadow-xl max-w-3xl w-full max-h-[80vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <Keyboard className="h-5 w-5 text-primary" />
              <h2
                id="keyboard-shortcuts-title"
                className="text-xl font-semibold"
              >
                Keyboard Shortcuts
              </h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close keyboard shortcuts dialog"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Category Tabs */}
          <div className="flex border-b border-border overflow-x-auto">
            {shortcutCategories.map((category, index) => (
              <button
                key={category.name}
                className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors relative ${
                  activeCategory === index
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                onClick={() => setActiveCategory(index)}
                aria-selected={activeCategory === index}
                role="tab"
              >
                {category.name}
                {activeCategory === index && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                    transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                  />
                )}
              </button>
            ))}
          </div>

          {/* Shortcuts Content */}
          <div className="p-4 overflow-y-auto max-h-[60vh]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeCategory}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                className="space-y-4"
                role="tabpanel"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {shortcutCategories[activeCategory].shortcuts.map(
                    (shortcut, index) => (
                      <div
                        key={index}
                        className="flex justify-between items-center p-2 rounded hover:bg-muted"
                      >
                        <span className="text-sm">{shortcut.description}</span>
                        <div className="flex gap-1">
                          {shortcut.keys.map((key, keyIndex) => (
                            <kbd
                              key={keyIndex}
                              className="px-2 py-1 bg-muted border border-border rounded text-xs font-mono min-w-[24px] text-center"
                            >
                              {key}
                            </kbd>
                          ))}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-border flex justify-between items-center">
            <p className="text-xs text-muted-foreground">
              Press{' '}
              <kbd className="px-1 py-0.5 bg-muted border border-border rounded text-xs font-mono">
                ?
              </kbd>{' '}
              anytime to show this dialog
            </p>
            <Button onClick={onClose}>Close</Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
