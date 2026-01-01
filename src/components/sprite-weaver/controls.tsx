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
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Copy, Image as ImageIcon, Lock, Plus, Scissors, Trash2, Unlock } from 'lucide-react';
import type { SliceConfig, SliceType, Sprite } from './types';
import { cn } from '@/lib/utils';
import { Checkbox } from '../ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

interface ControlsPanelProps {
  sprites: Sprite[];
  selectedSpriteId: string | null;
  onAddSprite: () => void;
  onSelectSprite: (id: string) => void;
  onDeleteSprite: (id: string) => void;
  onDuplicateSprite: (id: string) => void;
  onUpdateSprite: (id: string, updates: Partial<Sprite>) => void;
  imageLoaded: boolean;
  selectedForExport: Set<string>;
  onSetSelectedForExport: (value: Set<string> | ((prev: Set<string>) => Set<string>)) => void;
  accordionValue: string[];
  onAccordionValueChange: (value: string[]) => void;
  sliceConfig: SliceConfig;
  onSliceConfigChange: (config: Partial<SliceConfig>) => void;
  onSlice: () => void;
}

export function ControlsPanel({
  sprites,
  selectedSpriteId,
  onAddSprite,
  onSelectSprite,
  onDeleteSprite,
  onDuplicateSprite,
  onUpdateSprite,
  imageLoaded,
  selectedForExport,
  onSetSelectedForExport,
  accordionValue,
  onAccordionValueChange,
  sliceConfig,
  onSliceConfigChange,
  onSlice,
}: ControlsPanelProps) {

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
  
  const handleSliceParamChange = (field: keyof SliceConfig, value: string) => {
      const numValue = parseInt(value, 10);
      if (isNaN(numValue)) return;
      onSliceConfigChange({ [field]: numValue });
  }

  return (
    <Card className="w-full h-full rounded-none border-t-0 border-l-0 border-b-0 flex flex-col">
      <Accordion type="multiple" value={accordionValue} onValueChange={onAccordionValueChange} className="w-full flex flex-col">
        <AccordionItem value="slicing">
          <AccordionTrigger className="px-6">
            <div className="flex items-center gap-2">
              <Scissors className="h-5 w-5" />
              <h3 className="font-semibold">Slicing</h3>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-6">
            <div className="grid gap-4">
              <div className='grid gap-2'>
                <Label htmlFor='slice-type'>Type</Label>
                <Select
                  value={sliceConfig.type}
                  onValueChange={(value) => onSliceConfigChange({ type: value as SliceType })}
                  disabled={!imageLoaded}
                >
                  <SelectTrigger id="slice-type">
                    <SelectValue placeholder="Select a slice type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="grid-by-cell-size">Grid by Cell Size</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {sliceConfig.type === 'grid-by-cell-size' && (
                <>
                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                          <Label htmlFor="cell-width">Cell Width</Label>
                          <Input id="cell-width" type="number" value={sliceConfig.cellWidth} onChange={(e) => handleSliceParamChange('cellWidth', e.target.value)} min="1" />
                      </div>
                      <div className="space-y-2">
                          <Label htmlFor="cell-height">Cell Height</Label>
                          <Input id="cell-height" type="number" value={sliceConfig.cellHeight} onChange={(e) => handleSliceParamChange('cellHeight', e.target.value)} min="1" />
                      </div>
                      <div className="space-y-2">
                          <Label htmlFor="offset-x">Offset X</Label>
                          <Input id="offset-x" type="number" value={sliceConfig.offsetX} onChange={(e) => handleSliceParamChange('offsetX', e.target.value)} />
                      </div>
                      <div className="space-y-2">
                          <Label htmlFor="offset-y">Offset Y</Label>
                          <Input id="offset-y" type="number" value={sliceConfig.offsetY} onChange={(e) => handleSliceParamChange('offsetY', e.target.value)} />
                      </div>
                       <div className="space-y-2">
                          <Label htmlFor="padding-x">Padding X</Label>
                          <Input id="padding-x" type="number" value={sliceConfig.paddingX} onChange={(e) => handleSliceParamChange('paddingX', e.target.value)} />
                      </div>
                      <div className="space-y-2">
                          <Label htmlFor="padding-y">Padding Y</Label>
                          <Input id="padding-y" type="number" value={sliceConfig.paddingY} onChange={(e) => handleSliceParamChange('paddingY', e.target.value)} />
                      </div>
                  </div>
                  <Button onClick={onSlice} disabled={!imageLoaded}>Slice</Button>
                </>
              )}
            </div>
          </AccordionContent>
        </AccordionItem>
      
        <Separator />

        <AccordionItem value="sprites" className="flex-1 flex flex-col min-h-0">
          <AccordionTrigger className="px-6">
            <div className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                <h3 className="font-semibold flex-1">Sprite List</h3>
            </div>
          </AccordionTrigger>
          <AccordionContent className="flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between px-6 py-2 border-b">
                <div className='flex items-center gap-2'>
                    <Checkbox 
                      id="select-all"
                      checked={allSelected || someSelected} 
                      onCheckedChange={(checked) => handleToggleAllForExport(!!checked)}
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
              <ScrollArea className="flex-1">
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
                                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); onUpdateSprite(sprite.id, { locked: !sprite.locked }); }}>
                                    {sprite.locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent><p>{sprite.locked ? "Unlock" : "Lock"} Sprite</p></TooltipContent>
                              </Tooltip>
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
