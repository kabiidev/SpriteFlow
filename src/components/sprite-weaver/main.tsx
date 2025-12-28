"use client";

import React, { useState, useRef, useCallback } from 'react';
import { SpriteWeaverHeader } from './header';
import { ControlsPanel } from './controls';
import { PropertiesPanel } from './properties';
import { Workspace } from './workspace';
import type { Sprite, Rect, PivotPreset, EditorSettings, Tool, Channel } from './types';
import { useToast } from '@/hooks/use-toast';
import { exportSprites } from '@/lib/sprite-utils';
import { getPivotCoords } from '@/lib/sprite-utils';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

export default function SpriteWeaverMain() {
  const { toast } = useToast();
  const [image, setImage] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [imageInfo, setImageInfo] = useState<{ name: string; size: number; width: number; height: number; } | null>(null);

  const imageRef = useRef<HTMLImageElement | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  
  const [sprites, setSprites] = useState<Sprite[]>([]);
  const [selectedSpriteId, setSelectedSpriteId] = useState<string | null>(null);
  const [selectedForExport, setSelectedForExport] = useState<Set<string>>(new Set());
  const [viewState, setViewState] = useState({ zoom: 1, pan: { x: 0, y: 0 } });

  const [accordionValue, setAccordionValue] = useState(['slicing', 'sprites']);
  
  const [editorSettings, setEditorSettings] = useState<EditorSettings>({
    textureFilter: 'bilinear',
    showGrid: false,
  });

  const [activeTool, setActiveTool] = useState<Tool>('select');
  const [activeChannel, setActiveChannel] = useState<Channel>('rgba');

  const handleSettingsChange = useCallback((settings: Partial<EditorSettings>) => {
    setEditorSettings(s => ({ ...s, ...settings }));
  }, []);

  const updateSprite = useCallback((id: string, updates: Partial<Sprite>) => {
    setSprites(s => s.map(sprite => sprite.id === id ? { ...sprite, ...updates } : sprite));
  }, []);

  const updateSpriteRect = useCallback((id: string, rectUpdates: Partial<Rect>) => {
    setSprites(s => s.map(sprite => {
      if (sprite.id !== id) return sprite;
      
      const newRect = { ...sprite.rect, ...rectUpdates };

      if (newRect.width < 1) newRect.width = 1;
      if (newRect.height < 1) newRect.height = 1;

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

  const handleImageImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageInfo({ name: file.name, size: file.size, width: 0, height: 0 });
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          setImageSize({ width: img.width, height: img.height });
          setImageInfo(info => info ? {...info, width: img.width, height: img.height} : null);
          setImage(e.target?.result as string);
          imageRef.current = img;
          setSprites([]);
          setSelectedSpriteId(null);
          setSelectedForExport(new Set());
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
  
  const workspaceContainerRef = useRef<HTMLDivElement>(null);

  const handleAddSprite = (rect?: Rect) => {
    const newId = `sprite_${Date.now()}`;
    
    let newSpriteRect: Rect;

    if (rect) {
      newSpriteRect = rect;
    } else {
      const newSpriteWidth = 64;
      const newSpriteHeight = 64;
      
      const viewportCenterX = (workspaceContainerRef.current && viewState.pan.x) ? (-viewState.pan.x + workspaceContainerRef.current.clientWidth / 2) / viewState.zoom : imageSize.width / 2;
      const viewportCenterY = (workspaceContainerRef.current && viewState.pan.y) ? (-viewState.pan.y + workspaceContainerRef.current.clientHeight / 2) / viewState.zoom : imageSize.height / 2;
      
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

  const handleGridSlice = (config: { rows: number; cols: number; offsetX: number; offsetY: number }) => {
    if (!imageSize.width) return;
    const { rows, cols, offsetX, offsetY } = config;
    const newSprites: Sprite[] = [];
    
    const availableWidth = imageSize.width - offsetX;
    const availableHeight = imageSize.height - offsetY;
    if (availableWidth <= 0 || availableHeight <= 0) return;

    const cellWidth = availableWidth / cols;
    const cellHeight = availableHeight / rows;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const id = `sprite_grid_${row}_${col}_${Date.now()}`;
        const rect = {
          x: Math.round(offsetX + col * cellWidth),
          y: Math.round(offsetY + row * cellHeight),
          width: Math.round(cellWidth),
          height: Math.round(cellHeight),
        };
        newSprites.push({
          id,
          name: `Sprite ${row * cols + col + 1}`,
          rect,
          pivot: { x: Math.round(cellWidth / 2), y: Math.round(cellHeight / 2) },
        });
      }
    }
    setSprites(newSprites);
    setSelectedForExport(new Set(newSprites.map(s => s.id)));
    setSelectedSpriteId(newSprites.length > 0 ? newSprites[0].id : null);
    if (!accordionValue.includes('sprites')) {
      setAccordionValue(v => ['sprites', ...v]);
    }
    toast({ title: "Grid Slice Complete", description: `${newSprites.length} sprites created.` });
  };
  
  const handleSetPivot = (id: string, preset: PivotPreset) => {
    const sprite = sprites.find(s => s.id === id);
    if (!sprite) return;
    const newPivot = getPivotCoords(preset, sprite.rect);
    updateSprite(id, { pivot: newPivot });
  };
  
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
        <ResizablePanel defaultSize={20} minSize={15} collapsible={true} collapsedSize={0}>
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
          />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel ref={workspaceContainerRef}>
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
            />
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
