"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Pen } from 'lucide-react';
import type { Sprite, Rect } from './types';
import { Button } from '../ui/button';
import { getPivotCoords } from '@/lib/sprite-utils';
import { Crosshair } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { PivotPreset } from './types';
import { ScrollArea } from '../ui/scroll-area';

interface PropertiesPanelProps {
  selectedSprite: Sprite | undefined;
  onUpdateSprite: (id: string, updates: Partial<Sprite>) => void;
  onUpdateSpriteRect: (id: string, updates: Partial<Rect>) => void;
  onSetPivot: (id: string, preset: PivotPreset) => void;
  imageSize: { width: number; height: number };
}

const pivotPresets: { preset: PivotPreset; label: string }[] = [
  { preset: 'topLeft', label: 'Top Left' },
  { preset: 'topCenter', label: 'Top Center' },
  { preset: 'topRight', label: 'Top Right' },
  { preset: 'centerLeft', label: 'Center Left' },
  { preset: 'center', label: 'Center' },
  { preset: 'centerRight', label: 'Center Right' },
  { preset: 'bottomLeft', label: 'Bottom Left' },
  { preset: 'bottomCenter', label: 'Bottom Center' },
  { preset: 'bottomRight', label: 'Bottom Right' },
];

export function PropertiesPanel({ selectedSprite, onUpdateSprite, onUpdateSpriteRect, onSetPivot, imageSize }: PropertiesPanelProps) {
  if (!selectedSprite) {
    return (
      <Card className="h-full w-80 rounded-none border-t-0 border-r-0 border-l">
        <div className="flex h-full items-center justify-center">
          <p className="text-muted-foreground">Select a sprite to edit</p>
        </div>
      </Card>
    );
  }

  const handleRectChange = (field: keyof Rect, value: string) => {
    const numValue = parseInt(value, 10);
    if (isNaN(numValue) || !selectedSprite) {
      return;
    }
  
    const currentRect = selectedSprite.rect;
    let newRect: Partial<Rect> = {};
  
    if (field === 'x') {
      const clampedX = Math.max(0, Math.min(numValue, imageSize.width - currentRect.width));
      newRect.x = clampedX;
    } else if (field === 'y') {
      const clampedY = Math.max(0, Math.min(numValue, imageSize.height - currentRect.height));
      newRect.y = clampedY;
    } else if (field === 'width') {
      const clampedWidth = Math.max(1, Math.min(numValue, imageSize.width - currentRect.x));
      newRect.width = clampedWidth;
    } else if (field === 'height') {
      const clampedHeight = Math.max(1, Math.min(numValue, imageSize.height - currentRect.y));
      newRect.height = clampedHeight;
    }
    
    onUpdateSpriteRect(selectedSprite.id, newRect);
  };
  
  const handlePivotChange = (axis: 'x' | 'y', value: string) => {
    const { pivot, rect } = selectedSprite;
    let numValue = parseFloat(value);
    if (isNaN(numValue)) numValue = 0;
    
    if (axis === 'x') numValue = Math.max(0, Math.min(numValue, rect.width));
    if (axis === 'y') numValue = Math.max(0, Math.min(numValue, rect.height));
    
    onUpdateSprite(selectedSprite.id, { pivot: { ...pivot, [axis]: numValue } });
  }
  
  const setPivotWithPreset = (preset: PivotPreset) => {
    onSetPivot(selectedSprite.id, preset);
  };

  return (
    <Card className="h-full w-80 rounded-none border-t-0 border-r-0 border-l flex flex-col">
       <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <Pen className="h-5 w-5" />
            Sprite Properties
        </CardTitle>
      </CardHeader>
      <ScrollArea className="flex-1">
        <CardContent className="grid gap-6">
          <div className="space-y-2">
            <Label htmlFor="sprite-name">Name</Label>
            <Input 
              id="sprite-name" 
              value={selectedSprite.name} 
              onChange={(e) => onUpdateSprite(selectedSprite.id, { name: e.target.value })}
            />
          </div>
          
          <Separator />

          <div>
              <h4 className="mb-4 font-semibold">Transform</h4>
              <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                      <Label htmlFor="pos-x">X</Label>
                      <Input id="pos-x" type="number" value={Math.round(selectedSprite.rect.x)} onChange={e => handleRectChange('x', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                      <Label htmlFor="pos-y">Y</Label>
                      <Input id="pos-y" type="number" value={Math.round(selectedSprite.rect.y)} onChange={e => handleRectChange('y', e.target.value)} />
                  </div>
                  <div className="space-y-2">
                      <Label htmlFor="width">Width</Label>
                      <Input id="width" type="number" value={Math.round(selectedSprite.rect.width)} onChange={e => handleRectChange('width', e.target.value)} min="1" />
                  </div>
                  <div className="space-y-2">
                      <Label htmlFor="height">Height</Label>
                      <Input id="height" type="number" value={Math.round(selectedSprite.rect.height)} onChange={e => handleRectChange('height', e.target.value)} min="1" />
                  </div>
              </div>
          </div>

          <Separator />
          
          <div>
              <h4 className="mb-2 font-semibold flex items-center gap-2"><Crosshair className="h-4 w-4" /> Pivot Point</h4>
              <div className="space-y-4">
                  <div>
                      <Label className="text-xs text-muted-foreground">Presets</Label>
                      <TooltipProvider>
                      <div className="grid grid-cols-3 gap-1 mt-1">
                          {pivotPresets.map(({ preset, label }) => (
                          <Tooltip key={preset}>
                              <TooltipTrigger asChild>
                              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setPivotWithPreset(preset)}>
                                  <div className="h-3 w-3 rounded-full bg-primary/50" />
                              </Button>
                              </TooltipTrigger>
                              <TooltipContent><p>{label}</p></TooltipContent>
                          </Tooltip>
                          ))}
                      </div>
                      </TooltipProvider>
                  </div>
                  <div>
                      <Label className="text-xs text-muted-foreground">Custom Coordinates</Label>
                      <div className="grid grid-cols-2 gap-4 mt-1">
                          <div className="space-y-2">
                              <Label htmlFor="pivot-x" className="text-sm">Pivot X</Label>
                              <Input id="pivot-x" type="number" value={selectedSprite.pivot.x.toFixed(2)} onChange={e => handlePivotChange('x', e.target.value)} step="0.5" />
                          </div>
                          <div className="space-y-2">
                              <Label htmlFor="pivot-y" className="text-sm">Pivot Y</Label>
                              <Input id="pivot-y" type="number" value={selectedSprite.pivot.y.toFixed(2)} onChange={e => handlePivotChange('y', e.target.value)} step="0.5" />
                          </div>
                      </div>
                  </div>
              </div>
          </div>
        </CardContent>
      </ScrollArea>
    </Card>
  );
}
