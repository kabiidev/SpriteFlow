"use client";

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { SpriteWeaverHeader } from './header';
import { ControlsPanel } from './controls';
import { PropertiesPanel } from './properties';
import { Workspace } from './workspace';
import type { Sprite, Rect, PivotPreset, EditorSettings, Tool, Channel, SliceConfig, SliceType } from './types';
import { useToast } from '@/hooks/use-toast';
import { exportSprites, downloadBlob } from '@/lib/sprite-utils';
import { getPivotCoords } from '@/lib/sprite-utils';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import { ScrollArea } from '../ui/scroll-area';
import { Separator } from '../ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { Copy, ImageIcon, Lock, Plus, Scissors, Trash2, Unlock } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The main component for the Sprite Weaver application.
 * Manages the overall state and logic, connecting all the panels and the workspace.
 */
export default function SpriteWeaverMain() {
  const { toast } = useToast();

  // State for the main spritesheet image
  const [image, setImage] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [imageInfo, setImageInfo] = useState<{ name: string; size: number; width: number; height: number; } | null>(null);

  // Refs for DOM elements
  const imageRef = useRef<HTMLImageElement | null>(null);
  const imageImportInputRef = useRef<HTMLInputElement>(null);
  const jsonImportInputRef = useRef<HTMLInputElement>(null);
  
  // State for sprite data and selection
  const [sprites, setSprites] = useState<Sprite[]>([]);
  const [selectedSpriteId, setSelectedSpriteId] = useState<string | null>(null);
  const [selectedForExport, setSelectedForExport] = useState<Set<string>>(new Set());
  
  // State for the workspace view (zoom, pan)
  const [viewState, setViewState] = useState({ zoom: 1, pan: { x: 0, y: 0 } });

  // State for UI elements like accordions
  const [accordionValue, setAccordionValue] = useState(['slicing']);
  
  // State for editor-wide settings
  const [editorSettings, setEditorSettings] = useState<EditorSettings>({
    textureFilter: 'point',
    showGrid: false,
    workspaceBackground: 'transparent',
    unlockedHoverColor: '#00FF0033',
    lockedHoverColor: '#FF000033',
  });

  // State for slicing configuration
  const [sliceConfig, setSliceConfig] = useState<SliceConfig>({
    type: 'none',
    cellWidth: 64,
    cellHeight: 64,
    columnCount: 1,
    rowCount: 1,
    offsetX: 0,
    offsetY: 0,
    paddingX: 0,
    paddingY: 0,
  });

  // State for the currently active tool in the workspace
  const [activeTool, setActiveTool] = useState<Tool>('select');
  const [activeChannel, setActiveChannel] = useState<Channel>('rgba');

  /**
   * Updates editor settings.
   */
  const handleSettingsChange = useCallback((settings: Partial<EditorSettings>) => {
    setEditorSettings(s => ({ ...s, ...settings }));
  }, []);

  const handleSliceConfigChange = (config: Partial<SliceConfig>) => {
    setSliceConfig(c => ({...c, ...config}))
  };

  /**
   * Updates a specific field of a sprite.
   */
  const updateSprite = useCallback((id: string, updates: Partial<Sprite>) => {
    setSprites(s => s.map(sprite => {
      if (sprite.id !== id) return sprite;
      
      const newSprite = { ...sprite, ...updates };

      if (newSprite.rect) {
        newSprite.rect = {
          x: Math.round(newSprite.rect.x),
          y: Math.round(newSprite.rect.y),
          width: Math.round(newSprite.rect.width),
          height: Math.round(newSprite.rect.height),
        };
      }
      
      return newSprite;
    }));
  }, []);

  /**
   * Updates the rectangle (position/size) of a sprite with clamping logic.
   */
  const updateSpriteRect = useCallback((id: string, rectUpdates: Partial<Rect>) => {
    setSprites(s => s.map(sprite => {
      if (sprite.id !== id) return sprite;
      
      let newRect = { ...sprite.rect, ...rectUpdates };

      // Round all values to prevent blurring and ensure integer coordinates
      newRect = {
        x: Math.round(newRect.x),
        y: Math.round(newRect.y),
        width: Math.round(newRect.width),
        height: Math.round(newRect.height),
      }

      // Ensure minimum dimensions
      if (newRect.width < 1) newRect.width = 1;
      if (newRect.height < 1) newRect.height = 1;
      
      // Clamp position within image boundaries
      if (imageSize.width > 0 && imageSize.height > 0) {
        if (newRect.x < 0) newRect.x = 0;
        if (newRect.y < 0) newRect.y = 0;
        
        if (newRect.x + newRect.width > imageSize.width) {
          newRect.x = imageSize.width - newRect.width;
        }
        if (newRect.y + newRect.height > imageSize.height) {
          newRect.y = imageSize.height - newRect.height;
        }
         // Re-clamp x/y in case width/height change caused it to go out of bounds
        if (newRect.x < 0) newRect.x = 0;
        if (newRect.y < 0) newRect.y = 0;
      }
      return { ...sprite, rect: newRect };
    }));
  }, [imageSize]);


  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
        toast({
            variant: 'destructive',
            title: 'Import Failed',
            description: 'Please select a valid image file (PNG, JPG).',
        });
        return;
    }

    setImageInfo({ name: file.name, size: file.size, width: 0, height: 0 });
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setImageSize({ width: img.width, height: img.height });
        setImageInfo(info => info ? { ...info, width: img.width, height: img.height } : null);
        setImage(e.target?.result as string);
        imageRef.current = img;

        setSprites([]);
        setSelectedSpriteId(null);
        setSelectedForExport(new Set());

        if (!accordionValue.includes('sprites')) {
            setAccordionValue(v => ['slicing','sprites', ...v]);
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

  /**
   * Handles the import of a new spritesheet image.
   */
  const handleImageImport = (event: React.ChangeEvent<HTMLInputElement> | React.DragEvent<HTMLDivElement>) => {
    let file: File | null = null;
    if ('dataTransfer' in event) { // Drag event
      if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
        file = event.dataTransfer.files[0];
        event.dataTransfer.clearData();
      }
    } else { // File input event
      if (event.target.files && event.target.files.length > 0) {
        file = event.target.files[0];
      }
    }

    if (file) {
      processImageFile(file);
    }
     // Reset the input value to allow re-importing the same file
    if ('target' in event && event.target) {
      (event.target as HTMLInputElement).value = '';
    }
  };
  
  /**
   * Adds a new sprite definition. Can be called with a predefined rect.
   * If no rect is provided, it creates a default one in the center of the current view.
   */
  const handleAddSprite = (rect?: Rect, name?: string) => {
    const newId = `sprite_${Date.now()}`;
    
    let newSpriteRect: Rect;

    if (rect) {
      newSpriteRect = rect;
    } else {
      // Create a new sprite in the center of the visible workspace area
      const newSpriteWidth = 64;
      const newSpriteHeight = 64;
      
      const viewportCenterX = viewState.pan.x ? (-viewState.pan.x + (document.body.clientWidth * 0.6) / 2) / viewState.zoom : imageSize.width / 2;
      const viewportCenterY = viewState.pan.y ? (-viewState.pan.y + (document.body.clientHeight * 0.6) / 2) / viewState.zoom : imageSize.height / 2;
      
      newSpriteRect = { 
        x: Math.round(Math.max(0, Math.min(viewportCenterX - newSpriteWidth / 2, imageSize.width - newSpriteWidth))), 
        y: Math.round(Math.max(0, Math.min(viewportCenterY - newSpriteHeight / 2, imageSize.height - newSpriteHeight))), 
        width: newSpriteWidth, 
        height: newSpriteHeight 
      };
    }

    const newSprite: Sprite = {
      id: newId,
      name: name || `New Sprite ${sprites.length + 1}`,
      rect: {
        x: Math.round(newSpriteRect.x),
        y: Math.round(newSpriteRect.y),
        width: Math.round(newSpriteRect.width),
        height: Math.round(newSpriteRect.height),
      },
      pivot: { x: Math.round(newSpriteRect.width/2), y: Math.round(newSpriteRect.height/2) },
      locked: false,
    };
    setSprites(s => [...s, newSprite]);
    setSelectedSpriteId(newId);
    if (!accordionValue.includes('sprites')) {
      setAccordionValue(v => ['sprites', ...v]);
    }
    return newId;
  };
  
  /**
   * Deletes a sprite by its ID.
   */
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

  /**
   * Duplicates an existing sprite.
   */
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

  const handleSlice = () => {
      setSprites([]); // Clear existing sprites
      setSelectedSpriteId(null);
      setSelectedForExport(new Set());

      let spriteCount = 0;
      const newSprites: Sprite[] = [];
      const baseName = imageInfo?.name.split('.')[0] || 'sprite';
      
      let sliceCellWidth = 0;
      let sliceCellHeight = 0;

      if (sliceConfig.type === 'grid-by-cell-size') {
        sliceCellWidth = sliceConfig.cellWidth;
        sliceCellHeight = sliceConfig.cellHeight;
      } else if (sliceConfig.type === 'grid-by-cell-count') {
        const { columnCount, rowCount, offsetX, offsetY, paddingX, paddingY } = sliceConfig;
         if (columnCount <= 0 || rowCount <= 0) {
              toast({ variant: 'destructive', title: 'Slicing Failed', description: 'Column and Row count must be greater than 0.' });
              return;
          }
          const availableWidth = imageSize.width - offsetX * 2 - paddingX * (columnCount > 1 ? columnCount - 1 : 0);
          const availableHeight = imageSize.height - offsetY * 2 - paddingY * (rowCount > 1 ? rowCount - 1 : 0);
          sliceCellWidth = Math.floor(availableWidth / columnCount);
          sliceCellHeight = Math.floor(availableHeight / rowCount);
      }
      
      const { offsetX, offsetY, paddingX, paddingY } = sliceConfig;

      if (sliceCellWidth <= 0 || sliceCellHeight <= 0) {
          toast({ variant: 'destructive', title: 'Slicing Failed', description: 'Calculated cell dimensions are invalid. Check parameters.' });
          return;
      }
      
      for (let y = offsetY; y < imageSize.height; y += sliceCellHeight + paddingY) {
          for (let x = offsetX; x < imageSize.width; x += sliceCellWidth + paddingX) {
              if (x + sliceCellWidth > imageSize.width || y + sliceCellHeight > imageSize.height) {
                  continue; // Skip cells that don't fit entirely
              }
              const rect = { x, y, width: sliceCellWidth, height: sliceCellHeight };
              const newId = `sprite_${Date.now()}_${spriteCount}`;
              const newSprite: Sprite = {
                  id: newId,
                  name: `${baseName}_${spriteCount}`,
                  rect,
                  pivot: { x: rect.width / 2, y: rect.height / 2 },
                  locked: false,
              };
              newSprites.push(newSprite);
              spriteCount++;
          }
      }
      setSprites(newSprites);

      if (newSprites.length > 0) {
          setSelectedSpriteId(newSprites[0].id);
          setAccordionValue(v => [...new Set([...v, 'sprites'])]);
      }
      toast({
          title: 'Slicing Complete',
          description: `${spriteCount} sprites were created.`,
      });
  };
  
  /**
   * Sets the pivot point of a sprite based on a preset.
   */
  const handleSetPivot = (id: string, preset: PivotPreset) => {
    const sprite = sprites.find(s => s.id === id);
    if (!sprite) return;
    const newPivot = getPivotCoords(preset, sprite.rect);
    updateSprite(id, { pivot: newPivot });
  };
  
  /**
   * Exports the selected sprites as individual PNGs or a ZIP file.
   */
  const handleExportSprites = useCallback(() => {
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
  }, [sprites, selectedForExport, toast]);

  /**
   * Exports sprite metadata to a JSON file.
   */
  const handleExportJson = useCallback(() => {
    if (sprites.length === 0) {
      toast({ variant: 'destructive', title: 'Export Failed', description: 'There are no sprites to export.' });
      return;
    }
    const jsonData = sprites.map(s => ({
      name: s.name,
      x: s.rect.x,
      y: s.rect.y,
      width: s.rect.width,
      height: s.rect.height,
      pivot: [s.pivot.x / s.rect.width, s.pivot.y / s.rect.height].map(v => isNaN(v) ? 0.5 : v),
      locked: !!s.locked,
    }));
    
    const jsonString = JSON.stringify(jsonData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    downloadBlob(blob, `${imageInfo?.name.split('.')[0] || 'sprites'}.json`);
    toast({ title: 'JSON Exported', description: 'Sprite data has been saved.' });
  }, [sprites, imageInfo, toast]);

  /**
   * Imports sprite metadata from a JSON file.
   */
  const handleImportJson = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const data = JSON.parse(content);
          
          if (!Array.isArray(data)) {
            throw new Error('JSON data must be an array.');
          }

          const newSprites: Sprite[] = data.map((item: any, index: number) => {
            // Basic validation
            if (typeof item.name !== 'string' || typeof item.x !== 'number' || typeof item.y !== 'number' || typeof item.width !== 'number' || typeof item.height !== 'number') {
              throw new Error(`Invalid data for sprite at index ${index}.`);
            }

            const rect: Rect = {
              x: item.x,
              y: item.y,
              width: item.width,
              height: item.height,
            };

            let pivot = { x: rect.width / 2, y: rect.height / 2 }; // Default pivot
            if (Array.isArray(item.pivot) && item.pivot.length === 2) {
              pivot.x = rect.width * item.pivot[0];
              pivot.y = rect.height * item.pivot[1];
            }

            return {
              id: `sprite_${Date.now()}_${index}`,
              name: item.name,
              rect,
              pivot,
              locked: !!item.locked,
            };
          });

          setSprites(newSprites);
          setSelectedSpriteId(newSprites[0]?.id || null);
          setSelectedForExport(new Set(newSprites.map(s => s.id)));

          toast({ title: 'JSON Imported', description: `${newSprites.length} sprites have been loaded.`});
        } catch (error: any) {
          toast({ variant: 'destructive', title: 'Import Failed', description: error.message || 'Could not parse JSON file.' });
        }
      };
      reader.readAsText(file);
    }
     // Reset the input value to allow re-importing the same file
     if (event.target) {
        (event.target as HTMLInputElement).value = '';
      }
  };

  // Find the currently selected sprite object from the array
  const selectedSprite = sprites.find(s => s.id === selectedSpriteId);

    // Keyboard shortcuts
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        const target = e.target as HTMLElement;
        const isInputFocused = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';

        if ((e.key === 'Delete' || e.key === 'Backspace') && selectedSpriteId && !isInputFocused) {
            e.preventDefault();
            handleDeleteSprite(selectedSpriteId);
        }
  
        if (e.ctrlKey || e.metaKey) {
          if (isInputFocused) return;
          switch (e.key.toLowerCase()) {
            case 'o':
              e.preventDefault();
              imageImportInputRef.current?.click();
              break;
            case 's':
              e.preventDefault();
              if(image) handleExportSprites();
              break;
            case 'e':
              e.preventDefault();
              if(image) handleExportJson();
              break;
          }
        }
      };
  
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        window.removeEventListener('keydown', handleKeyDown);
      };
    }, [image, selectedSpriteId, handleExportSprites, handleExportJson, handleDeleteSprite]);

  return (
    <div className="flex h-screen w-full flex-col bg-background text-foreground">
      <SpriteWeaverHeader
        onImageImport={handleImageImport}
        onJsonImport={handleImportJson}
        onExportSprites={handleExportSprites}
        onExportJson={handleExportJson}
        imageImportInputRef={imageImportInputRef}
        jsonImportInputRef={jsonImportInputRef}
        editorSettings={editorSettings}
        onSettingsChange={handleSettingsChange}
        imageLoaded={!!image}
      />
      <ResizablePanelGroup direction="horizontal" className="flex flex-1 overflow-hidden">
        <ResizablePanel defaultSize={25} minSize={18} maxSize={40} collapsible={true} collapsedSize={0}>
           <div className='flex flex-col h-full'>
              <Accordion type="multiple" value={accordionValue} onValueChange={setAccordionValue} className="w-full">
                <AccordionItem value="slicing">
                  <AccordionTrigger className="px-6">
                    <div className="flex items-center gap-2">
                      <Scissors className="h-5 w-5" />
                      <h3 className="font-semibold">Slicing</h3>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-6">
                    <ControlsPanel
                      sliceConfig={sliceConfig}
                      onSliceConfigChange={handleSliceConfigChange}
                      onSlice={handleSlice}
                      imageLoaded={!!image}
                    />
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
              <Separator />
               <div className="flex-1 min-h-0 flex flex-col">
                  <div className="flex items-center justify-between px-6 py-2 border-b">
                    <div className='flex items-center gap-2'>
                        <ImageIcon className="h-5 w-5" />
                        <h3 className="font-semibold flex-1">Sprite List</h3>
                    </div>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" onClick={() => handleAddSprite()} disabled={!image}>
                            <Plus className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Add new sprite</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <div className="flex items-center justify-between px-6 py-2 border-b">
                    <div className='flex items-center gap-2'>
                        <Checkbox 
                          id="select-all"
                          checked={sprites.length > 0 && selectedForExport.size === sprites.length}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedForExport(new Set(sprites.map(s => s.id)));
                            } else {
                              setSelectedForExport(new Set());
                            }
                          }}
                          aria-label="Select all sprites for export"
                          data-state={selectedForExport.size > 0 && selectedForExport.size < sprites.length ? 'indeterminate' : (sprites.length > 0 && selectedForExport.size === sprites.length ? 'checked' : 'unchecked')}
                        />
                      <Label htmlFor='select-all' className="text-sm text-muted-foreground">{selectedForExport.size} / {sprites.length} selected</Label>
                    </div>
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
                              onClick={() => setSelectedSpriteId(sprite.id)}
                              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelectedSpriteId(sprite.id)}}
                              className={cn(
                                "flex w-full items-center gap-2 rounded-md p-2 text-left text-sm transition-colors hover:bg-muted cursor-pointer",
                                selectedSpriteId === sprite.id && "bg-muted"
                              )}
                            >
                              <Checkbox 
                                id={`export-${sprite.id}`}
                                checked={selectedForExport.has(sprite.id)} 
                                onCheckedChange={(checked) => {
                                  setSelectedForExport(prev => {
                                    const next = new Set(prev);
                                    if (checked) {
                                      next.add(sprite.id);
                                    } else {
                                      next.delete(sprite.id);
                                    }
                                    return next;
                                  })
                                }}
                                onClick={(e) => e.stopPropagation()}
                                aria-label={`Select ${sprite.name} for export`}
                              />
                              <span className="flex-1 truncate">{sprite.name}</span>
                              <div className="flex items-center gap-1">
                                <TooltipProvider>
                                    <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); updateSprite(sprite.id, { locked: !sprite.locked }); }}>
                                        {sprite.locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent><p>{sprite.locked ? "Unlock" : "Lock"} Sprite</p></TooltipContent>
                                  </Tooltip>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); handleDuplicateSprite(sprite.id); }}>
                                        <Copy className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent><p>Duplicate</p></TooltipContent>
                                  </Tooltip>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); handleDeleteSprite(sprite.id); }}>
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
              </div>
            </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel>
            <Workspace
            image={image}
            imageSize={imageSize}
            sprites={sprites}
            selectedSpriteId={selectedSpriteId}
            onSelectSprite={setSelectedSpriteId}
            onUpdateSpriteRect={updateSpriteRect}
            onAddSprite={handleAddSprite}
            editorSettings={editorSettings}
            viewState={viewState}
            onViewStateChange={setViewState}
            activeTool={activeTool}
            onSetTool={setActiveTool}
            activeChannel={activeChannel}
            onSetChannel={setActiveChannel}
            onImageImport={handleImageImport}
            onBrowseClick={() => imageImportInputRef.current?.click()}
            sliceConfig={sliceConfig}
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
            imageLoaded={!!image}
            />
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
