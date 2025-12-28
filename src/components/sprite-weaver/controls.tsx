"use client";

import React from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { LayoutGrid, Plus, Copy, Trash2, Image as ImageIcon } from 'lucide-react';
import type { Sprite } from './types';
import { cn } from '@/lib/utils';
import { Checkbox } from '../ui/checkbox';

interface ControlsPanelProps {
  sprites: Sprite[];
  selectedSpriteId: string | null;
  onGridSlice: (config: { rows: number; cols: number; offsetX: number; offsetY: number }) => void;
  onAddSprite: () => void;
  onSelectSprite: (id: string) => void;
  onDeleteSprite: (id: string) => void;
  onDuplicateSprite: (id: string) => void;
  imageLoaded: boolean;
  selectedForExport: Set<string>;
  onSetSelectedForExport: (value: Set<string> | ((prev: Set<string>) => Set<string>)) => void;
  accordionValue: string[];
  onAccordionValueChange: (value: string[]) => void;
}

export function ControlsPanel({
  sprites,
  selectedSpriteId,
  onGridSlice,
  onAddSprite,
  onSelectSprite,
  onDeleteSprite,
  onDuplicateSprite,
  imageLoaded,
  selectedForExport,
  onSetSelectedForExport,
  accordionValue,
  onAccordionValueChange,
}: ControlsPanelProps) {
  const [gridConfig, setGridConfig] = React.useState({ rows: 1, cols: 1, offsetX: 0, offsetY: 0 });

  const handleGridSlice = (e: React.FormEvent) => {
    e.preventDefault();
    onGridSlice(gridConfig);
  };
  
  const handleToggleAllForExport = (checked: boolean) => {
    if (checked) {
      onSetSelectedForExport(new Set(sprites.map(s => s.id)));
    } else {
      onSetSelectedForExport(new Set());
    }
  };

  const handleToggleSpriteForExport = (id: string, checked: boolean) => {
    onSetSelectedForExport(prev => {
      const next = new Set(prev);
      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  const allSelected = sprites.length > 0 && selectedForExport.size === sprites.length;
  const someSelected = selectedForExport.size > 0 && selectedForExport.size < sprites.length;

  return (
    <Card className="w-80 rounded-none border-t-0 border-l-0 border-b-0 border-r">
      <Accordion type="multiple" value={accordionValue} onValueChange={onAccordionValueChange} className="w-full">
        <AccordionItem value="slicing">
          <AccordionTrigger className="px-6">
            <div className="flex items-center gap-2">
              <LayoutGrid className="h-5 w-5" />
              <h3 className="font-semibold">Automatic Slicing</h3>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-6">
            <form onSubmit={handleGridSlice} className="grid gap-4">
              <p className="text-sm text-muted-foreground">Define a grid to automatically slice sprites.</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="rows">Rows</Label>
                  <Input id="rows" type="number" value={gridConfig.rows} onChange={(e) => setGridConfig(c => ({...c, rows: parseInt(e.target.value, 10) || 1}))} min="1" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cols">Columns</Label>
                  <Input id="cols" type="number" value={gridConfig.cols} onChange={(e) => setGridConfig(c => ({...c, cols: parseInt(e.target.value, 10) || 1}))} min="1" />
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="offsetX">Offset X</Label>
                  <Input id="offsetX" type="number" value={gridConfig.offsetX} onChange={(e) => setGridConfig(c => ({...c, offsetX: parseInt(e.target.value, 10) || 0}))} min="0" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="offsetY">Offset Y</Label>
                  <Input id="offsetY" type="number" value={gridConfig.offsetY} onChange={(e) => setGridConfig(c => ({...c, offsetY: parseInt(e.target.value, 10) || 0}))} min="0" />
                </div>
              </div>
              <Button type="submit" disabled={!imageLoaded}>Slice by Grid</Button>
            </form>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="sprites">
          <AccordionTrigger className="px-6">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5" />
              <h3 className="font-semibold">Sprite List</h3>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-0">
            <div className="flex items-center justify-between px-6 pb-2">
              <div className='flex items-center gap-2'>
                 <Checkbox 
                    id="select-all"
                    checked={allSelected || someSelected} 
                    onCheckedChange={handleToggleAllForExport}
                    aria-label="Select all sprites for export"
                    data-state={someSelected ? 'indeterminate' : (allSelected ? 'checked' : 'unchecked')}
                  />
                <Label htmlFor='select-all' className="text-sm text-muted-foreground">{selectedForExport.size} / {sprites.length} selected</Label>
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" onClick={onAddSprite} disabled={!imageLoaded}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Add new sprite</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <Separator />
            <ScrollArea className="h-[calc(100vh-480px)]">
              {sprites.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">No sprites defined.</p>
              ) : (
                <ul className="p-2">
                  {sprites.map(sprite => (
                    <li key={sprite.id}>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelectSprite(sprite.id)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelectSprite(sprite.id)}}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-md p-2 text-left text-sm transition-colors hover:bg-muted cursor-pointer",
                          selectedSpriteId === sprite.id && "bg-muted"
                        )}
                      >
                        <Checkbox 
                          id={`export-${sprite.id}`}
                          checked={selectedForExport.has(sprite.id)} 
                          onCheckedChange={(checked) => handleToggleSpriteForExport(sprite.id, !!checked)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Select ${sprite.name} for export`}
                        />
                        <span className="flex-1 truncate">{sprite.name}</span>
                        <div className="flex items-center gap-1">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); onDuplicateSprite(sprite.id); }}>
                                  <Copy className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent><p>Duplicate</p></TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); onDeleteSprite(sprite.id); }}>
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent><p>Delete</p></TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </Card>
  );
}
