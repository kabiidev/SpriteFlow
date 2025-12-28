"use client";

import React, { useState, useRef, useCallback, useMemo } from 'react';
import { SpriteWeaverHeader } from './header';
import { ControlsPanel } from './controls';
import { PropertiesPanel } from './properties';
import { Workspace } from './workspace';
import type { Sprite, Rect, PivotPreset, EditorSettings, Tool, Channel, SliceConfig } from './types';
import { useToast } from '@/hooks/use-toast';
import { exportSprites } from '@/lib/sprite-utils';
import { getPivotCoords } from '@/lib/sprite-utils';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

/**
 * The main component for the Sprite Weaver application.
 * Manages the overall state and logic, connecting all the panels and the workspace.
 */
export default function SpriteWeaverMain() {
  const { toast } = useToast();

  // State for the main spritesheet image
  const [image, setImage] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [imageInfo, setImageInfo] = useState<{ name: string; size: number; width: number; height: number; } | null>(null);

  // Refs for DOM elements
  const imageRef = useRef<HTMLImageElement | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  
  // State for sprite data and selection
  const [sprites, setSprites] = useState<Sprite[]>([]);
  const [selectedSpriteId, setSelectedSpriteId] = useState<string | null>(null);
  const [selectedForExport, setSelectedForExport] = useState<Set<string>>(new Set());
  
  // State for the workspace view (zoom, pan)
  const [viewState, setViewState] = useState({ zoom: 1, pan: { x: 0, y: 0 } });

  // State for UI elements like accordions
  const [accordionValue, setAccordionValue] = useState(['slicing', 'sprites']);
  
  // State for editor-wide settings
  const [editorSettings, setEditorSettings] = useState<EditorSettings>({
    textureFilter: 'point',
    showGrid: false,
  });

  // State for the currently active tool in the workspace
  const [activeTool, setActiveTool] = useState<Tool>('select');
  const [activeChannel, setActiveChannel] = useState<Channel>('rgba');

  // State for the slicing configuration
  const [sliceConfig, setSliceConfig] = useState<SliceConfig>({
    type: 'normal',
    rows: 1,
    cols: 1,
    cellWidth: 64,
    cellHeight: 64,
    offsetX: 0,
    offsetY: 0,
    paddingX: 0,
    paddingY: 0,
  });

  /**
   * Calculates the grid preview rectangles based on the current sliceConfig.
   * This is memoized to avoid recalculation on every render.
   */
  const gridPreview = useMemo((): Rect[] => {
    if (!imageSize.width || !imageSize.height || sliceConfig.type === 'normal') return [];

    const { type, rows, cols, cellWidth, cellHeight, offsetX, offsetY, paddingX, paddingY } = sliceConfig;
    const previewRects: Rect[] = [];

    const availableWidth = imageSize.width - offsetX;
    const availableHeight = imageSize.height - offsetY;
    if (availableWidth <= 0 || availableHeight <= 0) return [];
    
    let effectiveCellWidth = 0;
    let effectiveCellHeight = 0;
    let numCols = 0;
    let numRows = 0;

    if (type === 'count') {
      if (cols <= 0 || rows <= 0) return [];
      effectiveCellWidth = (availableWidth - (cols - 1) * paddingX) / cols;
      effectiveCellHeight = (availableHeight - (rows - 1) * paddingY) / rows;
      numCols = cols;
      numRows = rows;
    } else { // type === 'size'
      effectiveCellWidth = cellWidth;
      effectiveCellHeight = cellHeight;
      if (effectiveCellWidth <= 0 || effectiveCellHeight <= 0) return [];
      numCols = Math.floor((availableWidth + paddingX) / (effectiveCellWidth + paddingX));
      numRows = Math.floor((availableHeight + paddingY) / (effectiveCellHeight + paddingY));
    }
    
    if (effectiveCellWidth <= 0 || effectiveCellHeight <= 0) return [];

    for (let row = 0; row < numRows; row++) {
      for (let col = 0; col < numCols; col++) {
        const rect = {
          x: offsetX + col * (effectiveCellWidth + paddingX),
          y: offsetY + row * (effectiveCellHeight + paddingY),
          width: effectiveCellWidth,
          height: effectiveCellHeight,
        };
        if (rect.width > 0 && rect.height > 0) {
            previewRects.push(rect);
        }
      }
    }

    return previewRects;
  }, [sliceConfig, imageSize]);

  /**
   * Updates editor settings.
   */
  const handleSettingsChange = useCallback((settings: Partial<EditorSettings>) => {
    setEditorSettings(s => ({ ...s, ...settings }));
  }, []);

  /**
   * Updates a specific field of a sprite.
   */
  const updateSprite = useCallback((id: string, updates: Partial<Sprite>) => {
    setSprites(s => s.map(sprite => sprite.id === id ? { ...sprite, ...updates } : sprite));
  }, []);

  /**
   * Updates the rectangle (position/size) of a sprite with clamping logic.
   */
  const updateSpriteRect = useCallback((id: string, rectUpdates: Partial<Rect>) => {
    setSprites(s => s.map(sprite => {
      if (sprite.id !== id) return sprite;
      
      const newRect = { ...sprite.rect, ...rectUpdates };

      // Ensure minimum dimensions
      if (newRect.width < 1) newRect.width = 1;
      if (newRect.height < 1) newRect.height = 1;

      // Clamp position within image boundaries
      if (imageSize.width > 0) {
        if (newRect.x < 0) newRect.x = 0;
        if (newRect.y < 0) newRect.y = 0;
        if (newRect.x + newRect.width > imageSize.width) {
            newRect.x = imageSize.width - newRect.width;
        }
        if (newRect.y + newRect.height > imageSize.height) {
            newRect.y = imageSize.height - newRect.height;
        }
      }

      return { ...sprite, rect: newRect };
    }));
  }, [imageSize]);

  /**
   * Handles the import of a new spritesheet image.
   */
  const handleImageImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageInfo({ name: file.name, size: file.size, width: 0, height: 0 });
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          // Set image state
          setImageSize({ width: img.width, height: img.height });
          setImageInfo(info => info ? {...info, width: img.width, height: img.height} : null);
          setImage(e.target?.result as string);
          imageRef.current = img;

          // Reset sprite state
          setSprites([]);
          setSelectedSpriteId(null);
          setSelectedForExport(new Set());

          // Reset UI state
          if (!accordionValue.includes('slicing')) {
            setAccordionValue(v => [...v, 'slicing']);
          }
          toast({
            title: "Sprite sheet loaded",
            description: `${file.name} (${img.width}x${img.height}px)`,
          });
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };
  
  /**
   * Adds a new sprite definition. Can be called with a predefined rect.
   * If no rect is provided, it creates a default one in the center of the current view.
   */
  const handleAddSprite = (rect?: Rect) => {
    const newId = `sprite_${Date.now()}`;
    
    let newSpriteRect: Rect;

    if (rect) {
      newSpriteRect = rect;
    } else {
      // Create a new sprite in the center of the visible workspace area
      const newSpriteWidth = 64;
      const newSpriteHeight = 64;
      
      const viewportCenterX = viewState.pan.x ? (-viewState.pan.x + (document.body.clientWidth * 0.6) / 2) / viewState.zoom : imageSize.width / 2;
      const viewportCenterY = viewState.pan.y ? (-viewState.pan.y + (document.body.clientHeight * 0.6) / 2) / viewState.zoom : imageSize.height / 2;
      
      newSpriteRect = { 
        x: Math.round(Math.max(0, Math.min(viewportCenterX - newSpriteWidth / 2, imageSize.width - newSpriteWidth))), 
        y: Math.round(Math.max(0, Math.min(viewportCenterY - newSpriteHeight / 2, imageSize.height - newSpriteHeight))), 
        width: newSpriteWidth, 
        height: newSpriteHeight 
      };
    }

    const newSprite: Sprite = {
      id: newId,
      name: `New Sprite ${sprites.length + 1}`,
      rect: {
        x: Math.round(newSpriteRect.x),
        y: Math.round(newSpriteRect.y),
        width: Math.round(newSpriteRect.width),
        height: Math.round(newSpriteRect.height),
      },
      pivot: { x: newSpriteRect.width/2, y: newSpriteRect.height/2 },
    };
    setSprites(s => [...s, newSprite]);
    setSelectedSpriteId(newId);
    if (!accordionValue.includes('sprites')) {
      setAccordionValue(v => ['sprites', ...v]);
    }
    return newId;
  };
  
  /**
   * Deletes a sprite by its ID.
   */
  const handleDeleteSprite = (id: string) => {
    setSprites(s => s.filter(sprite => sprite.id !== id));
    setSelectedForExport(prev => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (selectedSpriteId === id) {
      setSelectedSpriteId(null);
    }
  };

  /**
   * Duplicates an existing sprite.
   */
  const handleDuplicateSprite = (id: string) => {
    const original = sprites.find(s => s.id === id);
    if (!original) return;
    const newId = `sprite_${Date.now()}`;
    const newSprite: Sprite = {
      ...original,
      id: newId,
      name: `${original.name} Copy`,
      rect: { ...original.rect, x: original.rect.x + 10, y: original.rect.y + 10 },
    };
    setSprites(s => [...s, newSprite]);
    setSelectedSpriteId(newId);
    if (!accordionValue.includes('sprites')) {
      setAccordionValue(v => ['sprites', ...v]);
    }
  };

  /**
   * Automatically slices the spritesheet into a grid of sprites based on the gridPreview.
   */
  const handleGridSlice = () => {
    if (!imageSize.width || gridPreview.length === 0) return;
    
    // Create new sprites from the preview rectangles
    const newSprites: Sprite[] = gridPreview.map((rect, index) => {
        const id = `sprite_grid_${index}_${Date.now()}`;
        return {
          id,
          name: `Sprite ${index + 1}`,
          rect,
          pivot: { x: Math.round(rect.width / 2), y: Math.round(rect.height / 2) },
        };
    });

    // Replace existing sprites with the new ones (destructive action)
    setSprites(newSprites);
    // Select all new sprites for export by default
    setSelectedForExport(new Set(newSprites.map(s => s.id)));
    // Select the first new sprite
    setSelectedSpriteId(newSprites.length > 0 ? newSprites[0].id : null);
    // Ensure the sprite list accordion is open
    if (!accordionValue.includes('sprites')) {
      setAccordionValue(v => ['sprites', ...v]);
    }
    toast({ title: "Grid Slice Complete", description: `${newSprites.length} sprites created.` });
  };
  
  /**
   * Sets the pivot point of a sprite based on a preset.
   */
  const handleSetPivot = (id: string, preset: PivotPreset) => {
    const sprite = sprites.find(s => s.id === id);
    if (!sprite) return;
    const newPivot = getPivotCoords(preset, sprite.rect);
    updateSprite(id, { pivot: newPivot });
  };
  
  /**
   * Exports the selected sprites as individual PNGs or a ZIP file.
   */
  const handleExport = () => {
    if (!imageRef.current) {
      toast({
        variant: 'destructive',
        title: 'Export Failed',
        description: 'Please import an image first.',
      });
      return;
    }
    
    const spritesToExport = sprites.filter(s => selectedForExport.has(s.id));

    if (spritesToExport.length === 0) {
       toast({
        variant: 'destructive',
        title: 'Export Failed',
        description: 'Please select at least one sprite to export.',
      });
      return;
    }

    exportSprites(imageRef.current, spritesToExport);
    toast({ title: 'Exporting Sprites', description: 'Your sprites are being downloaded.' });
  };

  // Find the currently selected sprite object from the array
  const selectedSprite = sprites.find(s => s.id === selectedSpriteId);

  return (
    <div className="flex h-screen w-full flex-col bg-background text-foreground">
      <SpriteWeaverHeader
        onImport={handleImageImport}
        onExport={handleExport}
        importInputRef={importInputRef}
        editorSettings={editorSettings}
        onSettingsChange={handleSettingsChange}
        imageInfo={imageInfo}
      />
      <ResizablePanelGroup direction="horizontal" className="flex flex-1 overflow-hidden">
        <ResizablePanel defaultSize={25} minSize={18} maxSize={40} collapsible={true} collapsedSize={0}>
          <ControlsPanel
            sprites={sprites}
            onGridSlice={handleGridSlice}
            onAddSprite={() => handleAddSprite()}
            onDeleteSprite={handleDeleteSprite}
            onDuplicateSprite={handleDuplicateSprite}
            imageLoaded={!!image}
            selectedSpriteId={selectedSpriteId}
            onSelectSprite={setSelectedSpriteId}
            selectedForExport={selectedForExport}
            onSetSelectedForExport={setSelectedForExport}
            accordionValue={accordionValue}
            onAccordionValueChange={setAccordionValue}
            sliceConfig={sliceConfig}
            onSliceConfigChange={setSliceConfig}
          />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel>
            <Workspace
            image={image}
            imageSize={imageSize}
            sprites={sprites}
            selectedSpriteId={selectedSpriteId}
            onSelectSprite={setSelectedSpriteId}
            onUpdateSpriteRect={updateSpriteRect}
            onAddSprite={handleAddSprite}
            editorSettings={editorSettings}
            onViewStateChange={setViewState}
            activeTool={activeTool}
            onSetTool={setActiveTool}
            activeChannel={activeChannel}
            onSetChannel={setActiveChannel}
            gridPreview={gridPreview}
            accordionValue={accordionValue}
            sliceConfig={sliceConfig}
            />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={20} minSize={15} collapsible={true} collapsedSize={0}>
            <PropertiesPanel
            selectedSprite={selectedSprite}
            onUpdateSprite={updateSprite}
            onUpdateSpriteRect={updateSpriteRect}
            onSetPivot={handleSetPivot}
            imageSize={imageSize}
            imageLoaded={!!image}
            />
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

    