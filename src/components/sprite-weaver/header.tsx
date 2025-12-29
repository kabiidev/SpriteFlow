"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Download, Upload, Scissors, Cog, FileJson } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { type EditorSettings, type TextureFilter } from './types';
import { Switch } from '../ui/switch';
import { Separator } from '../ui/separator';

interface SpriteWeaverHeaderProps {
  onImageImport: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onJsonImport: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onExportSprites: () => void;
  onExportJson: () => void;
  imageImportInputRef: React.RefObject<HTMLInputElement>;
  jsonImportInputRef: React.RefObject<HTMLInputElement>;
  editorSettings: EditorSettings;
  onSettingsChange: (settings: Partial<EditorSettings>) => void;
  imageInfo: { name: string; size: number; width: number; height: number } | null;
  imageLoaded: boolean;
}

export function SpriteWeaverHeader({
  onImageImport,
  onJsonImport,
  onExportSprites,
  onExportJson,
  imageImportInputRef,
  jsonImportInputRef,
  editorSettings,
  onSettingsChange,
  imageLoaded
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
          ref={imageImportInputRef}
          onChange={onImageImport}
          accept="image/png, image/jpeg"
          className="hidden"
        />
        <input
          type="file"
          ref={jsonImportInputRef}
          onChange={onJsonImport}
          accept="application/json"
          className="hidden"
        />

        <Button
          variant="outline"
          onClick={() => imageImportInputRef.current?.click()}
        >
          <Upload className="h-4 w-4" />
          Import Sheet
        </Button>
        <Button variant="outline" onClick={() => jsonImportInputRef.current?.click()} disabled={!imageLoaded}>
          <FileJson className="h-4 w-4" />
           Import JSON
        </Button>

        <Separator orientation='vertical' className='h-8 mx-2' />

        <Button onClick={onExportSprites} variant="accent" disabled={!imageLoaded}>
          <Download className="h-4 w-4" />
          Export Sprites
        </Button>
        <Button onClick={onExportJson} variant="accent" disabled={!imageLoaded}>
            <FileJson className="h-4 w-4" />
            Export JSON
        </Button>

        <Separator orientation='vertical' className='h-8 mx-2' />

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon">
              <Cog className="h-4 w-4" />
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
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
