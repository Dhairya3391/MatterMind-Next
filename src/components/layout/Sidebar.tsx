'use client';

import React from 'react';
import { Box, Layers, Settings, Palette, X, ChevronLeft } from 'lucide-react';
import { useUIStore } from '@/lib/stores/ui-store';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { SidebarTab } from '@/lib/types/ui';

/**
 * Sidebar - Collapsible panel with tab navigation
 * Provides access to objects, properties, materials, and settings
 */
export function Sidebar() {
  const {
    sidebarTab,
    setSidebarTab,
    isSidebarOpen,
    closeSidebar,
    sidebarWidth,
    setSidebarWidth,
    isMobile,
  } = useUIStore();

  const tabs = [
    {
      id: 'objects' as SidebarTab,
      label: 'Objects',
      icon: Box,
      description: 'Manage physics objects',
    },
    {
      id: 'properties' as SidebarTab,
      label: 'Properties',
      icon: Layers,
      description: 'Edit object properties',
    },
    {
      id: 'materials' as SidebarTab,
      label: 'Materials',
      icon: Palette,
      description: 'Material presets',
    },
    {
      id: 'settings' as SidebarTab,
      label: 'Settings',
      icon: Settings,
      description: 'App preferences',
    },
  ];

  const handleResize = (e: React.MouseEvent) => {
    if (isMobile) return;

    const startX = e.clientX;
    const startWidth = sidebarWidth;

    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = startWidth + (e.clientX - startX);
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  if (!isSidebarOpen) return null;

  return (
    <div className="flex flex-col h-full bg-card">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h2 className="text-sm font-semibold text-foreground">
          {tabs.find((tab) => tab.id === sidebarTab)?.label || 'Sidebar'}
        </h2>

        <Button
          variant="ghost"
          size="icon"
          onClick={closeSidebar}
          className="h-6 w-6"
          aria-label="Close sidebar"
        >
          {isMobile ? (
            <X className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Tab navigation */}
      <div className="flex border-b border-border">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = sidebarTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setSidebarTab(tab.id)}
              className={cn(
                'flex-1 flex flex-col items-center gap-1 py-3 px-2 text-xs transition-colors',
                'hover:bg-accent hover:text-accent-foreground',
                isActive
                  ? 'bg-accent text-accent-foreground border-b-2 border-primary'
                  : 'text-muted-foreground'
              )}
              aria-label={tab.description}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content area */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4">
          {sidebarTab === 'objects' && (
            <div className="space-y-4">
              <Card className="p-4">
                <h3 className="text-sm font-medium mb-2">Objects List</h3>
                <p className="text-xs text-muted-foreground">
                  Physics objects will appear here when created.
                </p>
              </Card>
            </div>
          )}

          {sidebarTab === 'properties' && (
            <div className="space-y-4">
              <Card className="p-4">
                <h3 className="text-sm font-medium mb-2">Object Properties</h3>
                <p className="text-xs text-muted-foreground">
                  Select an object to edit its properties.
                </p>
              </Card>
            </div>
          )}

          {sidebarTab === 'materials' && (
            <div className="space-y-4">
              <Card className="p-4">
                <h3 className="text-sm font-medium mb-2">Material Presets</h3>
                <p className="text-xs text-muted-foreground">
                  Choose from wood, metal, rubber, plastic, and stone materials.
                </p>
              </Card>
            </div>
          )}

          {sidebarTab === 'settings' && (
            <div className="space-y-4">
              <Card className="p-4">
                <h3 className="text-sm font-medium mb-2">
                  Application Settings
                </h3>
                <p className="text-xs text-muted-foreground">
                  Configure theme, physics, and other preferences.
                </p>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Resize handle for desktop */}
      {!isMobile && (
        <div
          className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-border transition-colors"
          onMouseDown={handleResize}
          aria-label="Resize sidebar"
        />
      )}
    </div>
  );
}
