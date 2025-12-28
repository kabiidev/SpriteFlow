"use client";

import React, { useState, useRef, useCallback } from 'react';
import { SpriteWeaverHeader } from './header';
import { ControlsPanel } from './controls';
import { PropertiesPanel } from './properties';
import { Workspace } from './workspace';
import type { Sprite, Rect, PivotPreset } from './types';
import { useToast } from '@/hooks/use-toast';
import { exportSprites, getPivotCoords } from '@/lib/sprite-utils';

export default function SpriteWeaverMain() {
  const { toast } = useToast();
  const [image, setImage] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const imageRef = useRef<HTMLImageElement | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  
  const [sprites, setSprites] = useState<Sprite[]>([]);
  const [selectedSpriteId, setSelectedSpriteId] = useState<string | null>(null);
  const [pixelsPerUnit, setPixelsPerUnit] = useState(100); // For export

  const updateSprite = useCallback((id: string, updates: Partial<Sprite>) => {
    setSprites(s => s.map(sprite => sprite.id === id ? { ...sprite, ...updates } : sprite));
  }, []);

  const updateSpriteRect = useCallback((id: string, rectUpdates: Partial<Rect>) => {
    setSprites(s => s.map(sprite => {
      if (sprite.id !== id) return sprite;
      const newRect = { ...sprite.rect, ...rectUpdates };
      return { ...sprite, rect: newRect };
    }));
  }, []);

  const handleImageImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          setImageSize({ width: img.width, height: img.height });
          setImage(e.target?.result as string);
          imageRef.current = img;
          setSprites([]);
          setSelectedSpriteId(null);
          toast({
            title: "Sprite sheet loaded",
            description: `${img.width}x${img.height}px`,
          });
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handleAddSprite = () => {
    const newId = `sprite_${Date.now()}`;
    const newSprite: Sprite = {
      id: newId,
      name: `New Sprite ${sprites.length + 1}`,
      rect: { x: 20, y: 20, width: 64, height: 64 },
      pivot: { x: 32, y: 32 },
    };
    setSprites(s => [...s, newSprite]);
    setSelectedSpriteId(newId);
  };
  
  const handleDeleteSprite = (id: string) => {
    setSprites(s => s.filter(sprite => sprite.id !== id));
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
  };

  const handleGridSlice = (config: { rows: number; cols: number; padding: number; offset: number; }) => {
    if (!imageSize.width) return;
    const { rows, cols } = config;
    const newSprites: Sprite[] = [];
    const cellWidth = imageSize.width / cols;
    const cellHeight = imageSize.height / rows;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const id = `sprite_grid_${row}_${col}`;
        const rect = {
          x: col * cellWidth,
          y: row * cellHeight,
          width: cellWidth,
          height: cellHeight,
        };
        newSprites.push({
          id,
          name: `Sprite ${row * cols + col + 1}`,
          rect,
          pivot: { x: cellWidth / 2, y: cellHeight / 2 },
        });
      }
    }
    setSprites(newSprites);
    setSelectedSpriteId(newSprites.length > 0 ? newSprites[0].id : null);
    toast({ title: "Grid Slice Complete", description: `${newSprites.length} sprites created.` });
  };
  
  const handleSetPivot = (id: string, preset: PivotPreset) => {
    const sprite = sprites.find(s => s.id === id);
    if (!sprite) return;
    const newPivot = getPivotCoords(preset, sprite.rect);
    updateSprite(id, { pivot: newPivot });
  };
  
  const handleExport = () => {
    if (!imageRef.current || sprites.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Export Failed',
        description: 'Please import an image and define sprites first.',
      });
      return;
    }
    exportSprites(imageRef.current, sprites, pixelsPerUnit);
    toast({ title: 'Exporting Sprites', description: 'Your sprites are being downloaded.' });
  };

  const selectedSprite = sprites.find(s => s.id === selectedSpriteId);

  return (
    <div className="flex h-screen w-full flex-col bg-background text-foreground">
      <SpriteWeaverHeader
        onImport={handleImageImport}
        onExport={handleExport}
        importInputRef={importInputRef}
      />
      <div className="flex flex-1 overflow-hidden">
        <ControlsPanel
          sprites={sprites}
          selectedSpriteId={selectedSpriteId}
          onGridSlice={handleGridSlice}
          onAddSprite={handleAddSprite}
          onSelectSprite={setSelectedSpriteId}
          onDeleteSprite={handleDeleteSprite}
          onDuplicateSprite={handleDuplicateSprite}
          imageLoaded={!!image}
        />
        <Workspace
          image={image}
          imageSize={imageSize}
          sprites={sprites}
          selectedSpriteId={selectedSpriteId}
          onSelectSprite={setSelectedSpriteId}
          onUpdateSpriteRect={updateSpriteRect}
        />
        <PropertiesPanel
          selectedSprite={selectedSprite}
          onUpdateSprite={updateSprite}
          onUpdateSpriteRect={updateSpriteRect}
          onSetPivot={handleSetPivot}
        />
      </div>
    </div>
  );
}
