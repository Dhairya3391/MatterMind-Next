'use client';

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { useUIStore } from '@/lib/stores/ui-store';
import { useSafeAreaInsets } from '@/lib/utils/safe-area';
import { haptic } from '@/lib/utils/haptic';
import { MobileOptimizedMotion } from '@/components/common/MobileOptimizedMotion';
import { ToolType } from '@/lib/types/ui';
import { cn } from '@/lib/utils';

// Animation variants
const buttonVariants = {
  hover: { scale: 1.05 },
  tap: { scale: 0.95 },
};

const slideVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 20 },
};

interface MobileToolbarProps {
  className?: string;
}

/**
 * Mobile-optimized toolbar component
 * Features larger touch targets and collapsible secondary tools
 *
 * Requirements: 9.1, 9.4
 */
export function MobileToolbar({ className }: MobileToolbarProps) {
  const { isMobile, isTablet } = useBreakpoint();
  const safeAreaInsets = useSafeAreaInsets();
  const [isExpanded, setIsExpanded] = useState(false);

  const { activeTool, setActiveTool, toolbarPosition } = useUIStore();

  // Tool definitions with icons and labels
  const tools = [
    { type: ToolType.SELECT, icon: '👆', label: 'Select', primary: true },
    { type: ToolType.RECTANGLE, icon: '⬜', label: 'Rectangle', primary: true },
    { type: ToolType.CIRCLE, icon: '⭕', label: 'Circle', primary: true },
    { type: ToolType.TRIANGLE, icon: '🔺', label: 'Triangle', primary: false },
    { type: ToolType.PENTAGON, icon: '⬟', label: 'Pentagon', primary: false },
    { type: ToolType.STAR, icon: '⭐', label: 'Star', primary: false },
    { type: ToolType.POLYGON, icon: '🔷', label: 'Polygon', primary: false },
    { type: ToolType.ROPE, icon: '🪢', label: 'Rope', primary: false },
  ];

  // Get primary tools (always visible)
  const primaryTools = tools.filter((tool) => tool.primary);

  // Get secondary tools (shown when expanded)
  const secondaryTools = tools.filter((tool) => !tool.primary);

  // Handle tool selection with haptic feedback
  const handleToolSelect = useCallback(
    (tool: ToolType) => {
      setActiveTool(tool);
      haptic.light();

      // Auto-collapse on mobile after selection
      if (isMobile && isExpanded) {
        setIsExpanded(false);
      }
    },
    [setActiveTool, isMobile, isExpanded]
  );

  // Handle expand/collapse
  const handleToggle = useCallback(() => {
    setIsExpanded(!isExpanded);
    haptic.medium();
  }, [isExpanded]);

  // Tool button component
  const ToolButton = ({
    tool,
    isActive,
  }: {
    tool: (typeof tools)[0];
    isActive: boolean;
  }) => (
    <MobileOptimizedMotion
      variants={buttonVariants}
      whileHover="hover"
      whileTap="tap"
      aria-label={tool.label}
      role="button"
      tabIndex={0}
      as="button"
      onClick={() => handleToolSelect(tool.type)}
      className={cn(
        'flex flex-col items-center justify-center',
        'touch-manipulation select-none',
        'transition-colors rounded-lg border',
        // Mobile-optimized sizing
        isMobile ? 'w-12 h-12' : 'w-10 h-10',
        isTablet ? 'w-11 h-11' : '',
        // Active state styling
        isActive
          ? 'bg-primary text-primary-foreground shadow-md'
          : 'bg-card hover:bg-accent text-foreground',
        // Touch feedback
        'active:scale-95 active:bg-accent'
      )}
    >
      <span className="pointer-events-none text-lg">{tool.icon}</span>
      {!isMobile && <span className="mt-1 text-xs">{tool.label}</span>}
    </MobileOptimizedMotion>
  );

  // Don't render on desktop if not mobile/tablet
  if (!isMobile && !isTablet) {
    return null;
  }

  return (
    <div
      className={cn(
        'flex items-center justify-center',
        'bg-card/95 backdrop-blur-sm rounded-xl shadow-lg border',
        'p-3 gap-2 max-w-full',
        toolbarPosition === 'floating' && 'mx-4',
        toolbarPosition === 'bottom' && 'w-full',
        className
      )}
      style={{
        paddingBottom:
          toolbarPosition === 'bottom'
            ? `${safeAreaInsets.bottom}px`
            : undefined,
      }}
    >
      {/* Primary tools - always visible */}
      <div className="flex items-center gap-2">
        {primaryTools.map((tool) => (
          <ToolButton
            key={tool.type}
            tool={tool}
            isActive={activeTool === tool.type}
          />
        ))}
      </div>

      {/* Secondary tools - shown when expanded */}
      {secondaryTools.length > 0 && (
        <MobileOptimizedMotion
          variants={slideVariants}
          initial="hidden"
          animate={isExpanded ? 'visible' : 'hidden'}
          exit="hidden"
        >
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2"
              >
                <div className="bg-card/95 backdrop-blur-sm rounded-lg p-2 shadow-lg border text-xs">
                  <div className="grid grid-cols-4 gap-2 items-center">
                    {secondaryTools.map((tool) => (
                      <ToolButton
                        key={tool.type}
                        tool={tool}
                        isActive={activeTool === tool.type}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </MobileOptimizedMotion>
      )}

      {/* Expand/collapse button */}
      {secondaryTools.length > 0 && (
        <MobileOptimizedMotion
          variants={buttonVariants}
          whileHover="hover"
          whileTap="tap"
          aria-label={isExpanded ? 'Collapse tools' : 'Expand tools'}
          role="button"
          tabIndex={0}
          as="button"
          onClick={handleToggle}
          className={cn(
            'flex items-center justify-center rounded-lg',
            'touch-manipulation transition-colors',
            'border-l pl-2 ml-2',
            isMobile ? 'w-12 h-12' : 'w-10 h-10',
            isTablet ? 'w-11 h-11' : '',
            'bg-card hover:bg-accent text-foreground'
          )}
        >
          <motion.span
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            className="text-lg pointer-events-none"
          >
            ⋯
          </motion.span>
        </MobileOptimizedMotion>
      )}
    </div>
  );
}
