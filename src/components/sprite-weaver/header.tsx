"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Download, Upload, Scissors } from 'lucide-react';

interface SpriteWeaverHeaderProps {
  onImport: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onExport: () => void;
  importInputRef: React.RefObject<HTMLInputElement>;
}

export function SpriteWeaverHeader({
  onImport,
  onExport,
  importInputRef,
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
      </div>
    </header>
  );
}
