'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui';
import { usePhysicsStore } from '@/lib/stores/physics-store';
import { MaterialService } from '@/lib/services/material-service';
import type {
  PhysicsObject,
  ObjectType,
  MaterialType,
} from '@/lib/types/physics';
import {
  Search,
  Filter,
  Trash2,
  Eye,
  EyeOff,
  Square,
  Circle,
  Triangle,
  Hexagon,
  Star,
  Minus,
  CheckSquare,
  X,
  type LucideIcon,
} from 'lucide-react';

interface ObjectsListProps {
  onObjectSelect?: (object: PhysicsObject) => void;
  onObjectsSelect?: (objects: PhysicsObject[]) => void;
  className?: string;
}

interface FilterState {
  search: string;
  type: ObjectType | 'all';
  material: MaterialType | 'all';
  showStatic: boolean;
  showDynamic: boolean;
}

const defaultFilters: FilterState = {
  search: '',
  type: 'all',
  material: 'all',
  showStatic: true,
  showDynamic: true,
};

const objectTypeIcons: Record<ObjectType, LucideIcon> = {
  rectangle: Square,
  circle: Circle,
  polygon: Hexagon,
  triangle: Triangle,
  pentagon: Hexagon,
  star: Star,
  rope: Minus,
};

const objectTypeLabels: Record<ObjectType, string> = {
  rectangle: 'Rectangle',
  circle: 'Circle',
  polygon: 'Polygon',
  triangle: 'Triangle',
  pentagon: 'Pentagon',
  star: 'Star',
  rope: 'Rope',
};

export function ObjectsList({
  onObjectSelect,
  onObjectsSelect,
  className,
}: ObjectsListProps) {
  const {
    objects,
    selectedObjects,
    selectObject,
    selectMultipleObjects,
    clearSelection,
    toggleObjectSelection,
    removeObject,
    updateObject,
  } = usePhysicsStore();

  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [bulkMode, setBulkMode] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [objectToDelete, setObjectToDelete] = useState<string | null>(null);

  // Get material options for filter
  const materialOptions = useMemo(() => {
    return MaterialService.getMaterialNames();
  }, []);

  // Filter objects based on current filters
  const filteredObjects = useMemo(() => {
    return objects.filter((obj) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesLabel = obj.label?.toLowerCase().includes(searchLower);
        const matchesType = obj.type.toLowerCase().includes(searchLower);
        const matchesMaterial = obj.material
          .toLowerCase()
          .includes(searchLower);

        if (!matchesLabel && !matchesType && !matchesMaterial) {
          return false;
        }
      }

      // Type filter
      if (filters.type !== 'all' && obj.type !== filters.type) {
        return false;
      }

      // Material filter
      if (filters.material !== 'all' && obj.material !== filters.material) {
        return false;
      }

      // Static/Dynamic filter
      const isStatic = obj.properties.isStatic;
      if (!filters.showStatic && isStatic) return false;
      if (!filters.showDynamic && !isStatic) return false;

      return true;
    });
  }, [objects, filters]);

  // Handle filter changes
  const handleFilterChange = useCallback(
    (key: keyof FilterState, value: unknown) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // Clear all filters
  const clearFilters = useCallback(() => {
    setFilters(defaultFilters);
  }, []);

  // Handle object selection
  const handleObjectClick = useCallback(
    (object: PhysicsObject) => {
      if (bulkMode) {
        toggleObjectSelection(object.id);
      } else {
        selectObject(object.id);
        onObjectSelect?.(object);
      }
    },
    [bulkMode, toggleObjectSelection, selectObject, onObjectSelect]
  );

  // Handle bulk selection
  const handleBulkSelect = useCallback(
    (checked: boolean) => {
      if (checked) {
        const ids = filteredObjects.map((obj) => obj.id);
        selectMultipleObjects(ids);
        onObjectsSelect?.(filteredObjects);
      } else {
        clearSelection();
        onObjectsSelect?.([]);
      }
    },
    [filteredObjects, selectMultipleObjects, clearSelection, onObjectsSelect]
  );

  // Handle delete confirmation
  const handleDeleteClick = useCallback(
    (objectId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setObjectToDelete(objectId);
      setDeleteDialogOpen(true);
    },
    []
  );

  const handleDeleteConfirm = useCallback(() => {
    if (objectToDelete) {
      removeObject(objectToDelete);
      setObjectToDelete(null);
      setDeleteDialogOpen(false);
    }
  }, [objectToDelete, removeObject]);

  // Handle bulk delete
  const handleBulkDelete = useCallback(() => {
    selectedObjects.forEach((id) => removeObject(id));
    clearSelection();
    setBulkMode(false);
  }, [selectedObjects, removeObject, clearSelection]);

  // Toggle object visibility (static property as proxy)
  const handleToggleVisibility = useCallback(
    (objectId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      const object = objects.find((obj) => obj.id === objectId);
      if (object) {
        updateObject(objectId, {
          properties: {
            ...object.properties,
            isStatic: !object.properties.isStatic,
          },
        });
      }
    },
    [objects, updateObject]
  );

  const selectedCount = selectedObjects.length;
  const allSelected =
    filteredObjects.length > 0 && selectedCount === filteredObjects.length;
  const someSelected =
    selectedCount > 0 && selectedCount < filteredObjects.length;

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            Objects ({filteredObjects.length})
          </CardTitle>
          <div className="flex items-center gap-2">
            {bulkMode && (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleBulkDelete}
                disabled={selectedCount === 0}
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Delete ({selectedCount})
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBulkMode(!bulkMode)}
            >
              {bulkMode ? (
                <>
                  <X className="h-4 w-4 mr-1" />
                  Cancel
                </>
              ) : (
                <>
                  <CheckSquare className="h-4 w-4 mr-1" />
                  Select
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Search and Filters */}
        <div className="space-y-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search objects..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Filter Controls */}
          <div className="flex flex-wrap gap-2">
            <Select
              value={filters.type}
              onValueChange={(value: string) =>
                handleFilterChange('type', value)
              }
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {Object.entries(objectTypeLabels).map(([type, label]) => (
                  <SelectItem key={type} value={type}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.material}
              onValueChange={(value: string) =>
                handleFilterChange('material', value)
              }
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Materials</SelectItem>
                {materialOptions.map((material) => (
                  <SelectItem key={material.type} value={material.type}>
                    {material.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="sm"
              onClick={clearFilters}
              disabled={
                JSON.stringify(filters) === JSON.stringify(defaultFilters)
              }
            >
              <Filter className="h-4 w-4 mr-1" />
              Clear
            </Button>
          </div>

          {/* Static/Dynamic toggles */}
          <div className="flex items-center gap-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="showStatic"
                checked={filters.showStatic}
                onCheckedChange={(checked: boolean) =>
                  handleFilterChange('showStatic', checked)
                }
              />
              <Label htmlFor="showStatic" className="text-sm">
                Static
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="showDynamic"
                checked={filters.showDynamic}
                onCheckedChange={(checked: boolean) =>
                  handleFilterChange('showDynamic', checked)
                }
              />
              <Label htmlFor="showDynamic" className="text-sm">
                Dynamic
              </Label>
            </div>
          </div>
        </div>

        {/* Bulk Selection Header */}
        {bulkMode && (
          <div className="flex items-center gap-2 p-2 bg-accent rounded-md">
            <Checkbox
              checked={allSelected}
              ref={(el: HTMLButtonElement | null) => {
                if (el) (el as HTMLInputElement).indeterminate = someSelected;
              }}
              onCheckedChange={handleBulkSelect}
            />
            <Label className="text-sm">
              {allSelected
                ? 'Deselect All'
                : someSelected
                  ? 'Select All'
                  : 'Select All'}
            </Label>
          </div>
        )}

        {/* Objects List */}
        <div className="space-y-2 max-h-96 overflow-y-auto">
          <AnimatePresence>
            {filteredObjects.map((object) => {
              const IconComponent = objectTypeIcons[object.type];
              const materialProps = MaterialService.getMaterialProperties(
                object.material
              );
              const isSelected = selectedObjects.includes(object.id);

              return (
                <motion.div
                  key={object.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className={`
                    p-3 border rounded-lg cursor-pointer transition-colors
                    ${isSelected ? 'border-primary bg-primary/5' : 'border-border hover:bg-accent'}
                  `}
                  onClick={() => handleObjectClick(object)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {bulkMode && (
                        <Checkbox
                          checked={isSelected}
                          onChange={() => {}} // Handled by parent click
                        />
                      )}

                      <div
                        className="w-4 h-4 rounded-sm flex items-center justify-center"
                        style={{ backgroundColor: materialProps.color }}
                      >
                        <IconComponent className="h-3 w-3 text-white" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">
                            {object.label ||
                              `${objectTypeLabels[object.type]} ${object.id.slice(-4)}`}
                          </span>
                          {object.properties.isStatic && (
                            <span className="text-xs bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded">
                              Static
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {materialProps.name} •{' '}
                          {Math.round(object.properties.size.width)}×
                          {Math.round(object.properties.size.height)}
                        </div>
                      </div>
                    </div>

                    {!bulkMode && (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => handleToggleVisibility(object.id, e)}
                          className="h-8 w-8 p-0"
                        >
                          {object.properties.isStatic ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => handleDeleteClick(object.id, e)}
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {filteredObjects.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              {objects.length === 0 ? (
                <div>
                  <div className="text-lg mb-2">No objects created yet</div>
                  <div className="text-sm">
                    Create your first physics object to get started
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-lg mb-2">
                    No objects match your filters
                  </div>
                  <div className="text-sm">
                    Try adjusting your search or filter criteria
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Object</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this object? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
