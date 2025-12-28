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
import type { Sprite, SliceConfig, SliceType } from './types';
import { cn } from '@/lib/utils';
import { Checkbox } from '../ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface ControlsPanelProps {
  sprites: Sprite[];
  selectedSpriteId: string | null;
  onGridSlice: () => void;
  onAddSprite: () => void;
  onSelectSprite: (id: string) => void;
  onDeleteSprite: (id: string) => void;
  onDuplicateSprite: (id: string) => void;
  imageLoaded: boolean;
  selectedForExport: Set<string>;
  onSetSelectedForExport: (value: Set<string> | ((prev: Set<string>) => Set<string>)) => void;
  accordionValue: string[];
  onAccordionValueChange: (value: string[]) => void;
  sliceConfig: SliceConfig;
  onSliceConfigChange: (config: Partial<SliceConfig>) => void;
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
  sliceConfig,
  onSliceConfigChange,
}: ControlsPanelProps) {

  const handleGridSlice = (e: React.FormEvent) => {
    e.preventDefault();
    onGridSlice();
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
    <Card className="w-full h-full rounded-none border-t-0 border-l-0 border-b-0">
      <Accordion type="multiple" value={accordionValue} onValueChange={onAccordionValueChange} className="w-full">
        <AccordionItem value="slicing">
          <AccordionTrigger className="px-6">
            <div className="flex items-center gap-2">
              <LayoutGrid className="h-5 w-5" />
              <h3 className="font-semibold">Slicing</h3>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-6">
            <Tabs value={sliceConfig.type} onValueChange={(value) => onSliceConfigChange({ type: value as SliceType })} className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="normal">Normal</TabsTrigger>
                <TabsTrigger value="count">By Count</TabsTrigger>
                <TabsTrigger value="size">By Size</TabsTrigger>
              </TabsList>
              <form onSubmit={handleGridSlice}>
                <TabsContent value="normal"></TabsContent>
                <TabsContent value="count">
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="cols">Columns</Label>
                                <Input id="cols" type="number" value={sliceConfig.cols} onChange={(e) => onSliceConfigChange({ cols: parseInt(e.target.value, 10) || 1 })} min="1" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="rows">Rows</Label>
                                <Input id="rows" type="number" value={sliceConfig.rows} onChange={(e) => onSliceConfigChange({ rows: parseInt(e.target.value, 10) || 1 })} min="1" />
                            </div>
                        </div>
                    </div>
                </TabsContent>
                <TabsContent value="size">
                   <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="cellWidth">Cell Width</Label>
                                <Input id="cellWidth" type="number" value={sliceConfig.cellWidth} onChange={(e) => onSliceConfigChange({ cellWidth: parseInt(e.target.value, 10) || 1 })} min="1" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="cellHeight">Cell Height</Label>
                                <Input id="cellHeight" type="number" value={sliceConfig.cellHeight} onChange={(e) => onSliceConfigChange({ cellHeight: parseInt(e.target.value, 10) || 1 })} min="1" />
                            </div>
                        </div>
                    </div>
                </TabsContent>

               {sliceConfig.type !== 'normal' && (
                <>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="offsetX">Offset X</Label>
                            <Input id="offsetX" type="number" value={sliceConfig.offsetX} onChange={(e) => onSliceConfigChange({ offsetX: parseInt(e.target.value, 10) || 0 })} min="0" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="offsetY">Offset Y</Label>
                            <Input id="offsetY" type="number" value={sliceConfig.offsetY} onChange={(e) => onSliceConfigChange({ offsetY: parseInt(e.target.value, 10) || 0 })} min="0" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="paddingX">Padding X</Label>
                            <Input id="paddingX" type="number" value={sliceConfig.paddingX} onChange={(e) => onSliceConfigChange({ paddingX: parseInt(e.target.value, 10) || 0 })} min="0" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="paddingY">Padding Y</Label>
                            <Input id="paddingY" type="number" value={sliceConfig.paddingY} onChange={(e) => onSliceConfigChange({ paddingY: parseInt(e.target.value, 10) || 0 })} min="0" />
                        </div>
                    </div>
                    <Button type="submit" disabled={!imageLoaded} className="w-full mt-4">Slice</Button>
                </>
               )}
              </form>
            </Tabs>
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
