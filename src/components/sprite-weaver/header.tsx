"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Download, Upload, Scissors, Cog } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { type EditorSettings, type TextureFilter } from './types';
import { Switch } from '../ui/switch';

interface SpriteWeaverHeaderProps {
  onImport: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onExport: () => void;
  importInputRef: React.RefObject<HTMLInputElement>;
  editorSettings: EditorSettings;
  onSettingsChange: (settings: Partial<EditorSettings>) => void;
}

export function SpriteWeaverHeader({
  onImport,
  onExport,
  importInputRef,
  editorSettings,
  onSettingsChange,
}: SpriteWeaverHeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card px-4 md:px-6">
      <div className="flex items-center gap-3">
        <Scissors className="h-7 w-7 text-primary" />
        <h1 className="text-xl font-bold tracking-tight">Sprite Weaver</h1>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="file"
          ref={importInputRef}
          onChange={onImport}
          accept="image/png, image/jpeg"
          className="hidden"
        />
        <Button
          variant="outline"
          onClick={() => importInputRef.current?.click()}
        >
          <Upload />
          Import Sheet
        </Button>
        <Button onClick={onExport} variant="accent">
          <Download />
          Export Sprites
        </Button>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon">
              <Cog />
            </Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Settings</SheetTitle>
            </SheetHeader>
            <div className="grid gap-6 py-6">
              <div className="flex items-center justify-between">
                <Label>Show Pixel Grid</Label>
                <Switch 
                  checked={editorSettings.showGrid}
                  onCheckedChange={(checked) => onSettingsChange({ showGrid: checked })}
                />
              </div>
              <div className="grid gap-4">
                  <Label>Texture Filtering</Label>
                  <RadioGroup 
                    value={editorSettings.textureFilter} 
                    onValueChange={(value) => onSettingsChange({ textureFilter: value as TextureFilter })}
                  >
                      <div className="flex items-center space-x-2">
                          <RadioGroupItem value="point" id="r1" />
                          <Label htmlFor="r1">Point (Pixelated)</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                          <RadioGroupItem value="bilinear" id="r2" />
                          <Label htmlFor="r2">Bilinear (Smooth)</Label>
                      </div>
                  </RadioGroup>
              </div>
              <div className="grid gap-4">
                <Label>Selection Border</Label>
                <Slider 
                  min={1} 
                  max={4} 
                  step={1} 
                  value={[editorSettings.borderWidth]} 
                  onValueChange={([value]) => onSettingsChange({ borderWidth: value })}
                />
              </div>
               <div className="grid gap-4">
                <Label>Resize Handle Size</Label>
                <Slider 
                  min={8} 
                  max={16} 
                  step={1} 
                  value={[editorSettings.handleSize]} 
                  onValueChange={([value]) => onSettingsChange({ handleSize: value })}
                />
              </div>
               <div className="grid gap-4">
                <Label>Pivot Handle Size</Label>
                <Slider 
                  min={4} 
                  max={12} 
                  step={1} 
                  value={[editorSettings.pivotSize]} 
                  onValueChange={([value]) => onSettingsChange({ pivotSize: value })}
                />
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
