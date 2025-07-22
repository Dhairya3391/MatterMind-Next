'use client';

import React from 'react';
import { Box, Layers, Settings, Palette, X, ChevronLeft } from 'lucide-react';
import { useUIStore } from '@/lib/stores/ui-store';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { SidebarTab } from '@/lib/types/ui';
import { ObjectForm } from '@/components/physics/ObjectForm';
import { ObjectsList } from '@/components/physics/ObjectsList';
import { SimulationControls } from '@/components/physics/SimulationControls';
import { MaterialService } from '@/lib/services/material-service';
import { ThemeToggle } from '@/components/common/ThemeToggle';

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
          {sidebarTab === 'objects' && <SidebarObjectsTab />}
          {sidebarTab === 'properties' && <SidebarPropertiesTab />}
          {sidebarTab === 'materials' && <SidebarMaterialsTab />}
          {sidebarTab === 'settings' && <SidebarSettingsTab />}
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

/**
 * Objects Tab - Shows object creation form and objects list
 */
function SidebarObjectsTab() {
  return (
    <div className="space-y-4">
      <ObjectForm />
      <ObjectsList />
    </div>
  );
}

/**
 * Properties Tab - Shows selected object properties
 */
function SidebarPropertiesTab() {
  const { selectedObjects, getSelectedObjects } = usePhysicsStore();
  const selectedObjectsList = getSelectedObjects();

  if (selectedObjects.length === 0) {
    return (
      <Card className="p-4">
        <h3 className="text-sm font-medium mb-2">Object Properties</h3>
        <p className="text-xs text-muted-foreground">
          Select an object from the canvas or objects list to edit its
          properties.
        </p>
      </Card>
    );
  }

  if (selectedObjects.length === 1) {
    const object = selectedObjectsList[0];
    return (
      <div className="space-y-4">
        <Card className="p-4">
          <h3 className="text-sm font-medium mb-2">
            {object.label || `${object.type} ${object.id.slice(-4)}`}
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Type:</span>
              <span>{object.type}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Material:</span>
              <span>{object.material}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Size:</span>
              <span>
                {Math.round(object.properties.size.width)}×
                {Math.round(object.properties.size.height)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Position:</span>
              <span>
                ({Math.round(object.properties.position.x)},
                {Math.round(object.properties.position.y)})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Static:</span>
              <span>{object.properties.isStatic ? 'Yes' : 'No'}</span>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <Card className="p-4">
      <h3 className="text-sm font-medium mb-2">Multiple Objects Selected</h3>
      <p className="text-xs text-muted-foreground">
        {selectedObjects.length} objects selected. Bulk editing coming soon.
      </p>
    </Card>
  );
}

/**
 * Materials Tab - Shows material presets and properties
 */
function SidebarMaterialsTab() {
  const materials = MaterialService.getMaterialNames();

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <h3 className="text-sm font-medium mb-3">Material Presets</h3>
        <div className="space-y-3">
          {materials.map((material) => {
            const props = MaterialService.getMaterialProperties(material.type);
            return (
              <div
                key={material.type}
                className="p-3 border rounded-lg hover:bg-accent transition-colors"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div
                    className="w-4 h-4 rounded-sm"
                    style={{ backgroundColor: props.color }}
                  />
                  <span className="font-medium text-sm">{material.name}</span>
                </div>
                <div className="text-xs text-muted-foreground space-y-1">
                  <div className="flex justify-between">
                    <span>Density:</span>
                    <span>{props.density}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Friction:</span>
                    <span>{props.friction}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Restitution:</span>
                    <span>{props.restitution}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

/**
 * Settings Tab - Shows application settings and controls
 */
function SidebarSettingsTab() {
  return (
    <div className="space-y-4">
      <Card className="p-4">
        <h3 className="text-sm font-medium mb-3">Theme</h3>
        <ThemeToggle />
      </Card>

      <Card className="p-4">
        <h3 className="text-sm font-medium mb-3">Physics Controls</h3>
        <SimulationControls />
      </Card>
    </div>
  );
}
