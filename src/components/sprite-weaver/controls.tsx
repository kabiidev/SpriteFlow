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
  imageLoaded: boolean;
  sliceConfig: SliceConfig;
  onSliceConfigChange: (config: Partial<SliceConfig>) => void;
  onSlice: () => void;
}

export function ControlsPanel({
  imageLoaded,
  sliceConfig,
  onSliceConfigChange,
  onSlice,
}: ControlsPanelProps) {

  const handleSliceParamChange = (field: keyof SliceConfig, value: string) => {
      const numValue = Math.round(parseInt(value, 10));
      if (isNaN(numValue)) return;
      onSliceConfigChange({ [field]: numValue });
  }

  return (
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
            <SelectItem value="grid-by-cell-size">Grid By Cell Size</SelectItem>
            <SelectItem value="grid-by-cell-count">Grid By Cell Count</SelectItem>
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
            </div>
        </>
      )}

      {sliceConfig.type === 'grid-by-cell-count' && (
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="column-count">Columns</Label>
            <Input id="column-count" type="number" value={sliceConfig.columnCount} onChange={(e) => handleSliceParamChange('columnCount', e.target.value)} min="1" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="row-count">Rows</Label>
            <Input id="row-count" type="number" value={sliceConfig.rowCount} onChange={(e) => handleSliceParamChange('rowCount', e.target.value)} min="1" />
          </div>
        </div>
      )}

      {(sliceConfig.type === 'grid-by-cell-size' || sliceConfig.type === 'grid-by-cell-count') && (
         <>
            <div className="grid grid-cols-2 gap-4">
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
  );
}
