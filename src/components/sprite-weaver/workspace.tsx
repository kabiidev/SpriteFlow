"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { Sprite, Rect, EditorSettings, Tool, Channel } from './types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ZoomIn, ZoomOut, Move, MousePointer } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface WorkspaceProps {
  containerRef: React.RefObject<HTMLDivElement>;
  image: string | null;
  imageSize: { width: number; height: number };
  sprites: Sprite[];
  selectedSpriteId: string | null;
  onSelectSprite: (id: string | null) => void;
  onUpdateSpriteRect: (id: string, rect: Partial<Rect>) => void;
  onAddSprite: (rect: Rect) => string;
  editorSettings: EditorSettings;
  onViewStateChange: (state: { zoom: number; pan: { x: number; y: number } }) => void;
  activeTool: Tool;
  onSetTool: (tool: Tool) => void;
  activeChannel: Channel;
  onSetChannel: (channel: Channel) => void;
}

type DragAction = 'move' | 'resize-tl' | 'resize-t' | 'resize-tr' | 'resize-r' | 'resize-br' | 'resize-b' | 'resize-bl' | 'resize-l' | 'pan' | 'create';

export function Workspace({ 
  containerRef, image, imageSize, sprites, selectedSpriteId, 
  onSelectSprite, onUpdateSpriteRect, onAddSprite, editorSettings, 
  onViewStateChange, activeTool, onSetTool, activeChannel, onSetChannel
}: WorkspaceProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragInfo, setDragInfo] = useState<{ action: DragAction; spriteId?: string; startRect: Rect; startMouse: { x: number; y: number; }; newRect?: Rect } | null>(null);

  useEffect(() => {
    onViewStateChange({ zoom, pan });
  }, [zoom, pan, onViewStateChange]);

  const centerAndFit = useCallback(() => {
    if (!imageSize.width || !containerRef.current) return;
    const { width: containerWidth, height: containerHeight } = containerRef.current.getBoundingClientRect();
    const zoomX = containerWidth / imageSize.width * 0.9;
    const zoomY = containerHeight / imageSize.height * 0.9;
    const newZoom = Math.min(zoomX, zoomY, 1);
    setZoom(newZoom);
    setPan({
      x: (containerWidth - imageSize.width * newZoom) / 2,
      y: (containerHeight - imageSize.height * newZoom) / 2,
    });
  }, [imageSize, containerRef]);

  useEffect(centerAndFit, [centerAndFit]);
  
  const getMousePosOnCanvas = (e: React.MouseEvent | MouseEvent) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - pan.x) / zoom;
    const y = (e.clientY - rect.top - pan.y) / zoom;
    return { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>, action: DragAction, spriteId?: string) => {
    e.preventDefault();
    e.stopPropagation();

    const mousePos = getMousePosOnCanvas(e);

    if (action === 'pan') {
       setDragInfo({ action: 'pan', startMouse: { x: e.clientX, y: e.clientY }, startRect: {x:0, y:0, width:0, height:0}});
       return;
    }

    if (activeTool === 'select' && action === 'move' && !spriteId) {
        onSelectSprite(null);
        const clampedMousePos = {
          x: Math.max(0, Math.min(mousePos.x, imageSize.width)),
          y: Math.max(0, Math.min(mousePos.y, imageSize.height)),
        };
        setDragInfo({ action: 'create', startMouse: clampedMousePos, startRect: { x: clampedMousePos.x, y: clampedMousePos.y, width: 0, height: 0 }});
        return;
    }

    if (spriteId) {
      const sprite = sprites.find(s => s.id === spriteId);
      if (sprite) {
        if(selectedSpriteId !== spriteId) onSelectSprite(spriteId);
        setDragInfo({
          action,
          spriteId,
          startRect: { ...sprite.rect },
          startMouse: mousePos,
        });
      }
    }
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!dragInfo || !imageSize.width) return;
    
    if (dragInfo.action === 'pan') {
       const dx = e.clientX - dragInfo.startMouse.x;
       const dy = e.clientY - dragInfo.startMouse.y;
       setPan(prev => ({x: prev.x + dx, y: prev.y + dy}));
       setDragInfo(prev => prev ? { ...prev, startMouse: { x: e.clientX, y: e.clientY } } : null);
       return;
    }

    const mousePos = getMousePosOnCanvas(e);
    const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
    
    if (dragInfo.action === 'create') {
        const { startMouse } = dragInfo;

        const clampedCurrentMouse = {
          x: clamp(mousePos.x, 0, imageSize.width),
          y: clamp(mousePos.y, 0, imageSize.height),
        };

        const newRect: Rect = {
            x: Math.min(startMouse.x, clampedCurrentMouse.x),
            y: Math.min(startMouse.y, clampedCurrentMouse.y),
            width: Math.abs(clampedCurrentMouse.x - startMouse.x),
            height: Math.abs(clampedCurrentMouse.y - startMouse.y),
        }
        setDragInfo(d => d ? {...d, newRect } : null);
        return;
    }
    
    const { action, spriteId, startRect, startMouse } = dragInfo;
    
    if (!spriteId) return;
    
    const dx = mousePos.x - startMouse.x;
    const dy = mousePos.y - startMouse.y;
    
    let newRect: Partial<Rect> = {};

    switch (action) {
      case 'move':
        newRect = { 
          x: clamp(startRect.x + dx, 0, imageSize.width - startRect.width),
          y: clamp(startRect.y + dy, 0, imageSize.height - startRect.height)
        };
        break;
      case 'resize-tl':
        newRect.x = startRect.x + dx;
        newRect.y = startRect.y + dy;
        newRect.width = startRect.width - dx;
        newRect.height = startRect.height - dy;
        break;
      case 'resize-t':
        newRect.y = startRect.y + dy;
        newRect.height = startRect.height - dy;
        break;
      case 'resize-tr':
        newRect.y = startRect.y + dy;
        newRect.width = startRect.width + dx;
        newRect.height = startRect.height - dy;
        break;
      case 'resize-r':
        newRect.width = startRect.width + dx;
        break;
      case 'resize-br':
        newRect.width = startRect.width + dx;
        newRect.height = startRect.height + dy;
        break;
      case 'resize-b':
        newRect.height = startRect.height + dy;
        break;
      case 'resize-bl':
        newRect.x = startRect.x + dx;
        newRect.width = startRect.width - dx;
        newRect.height = startRect.height + dy;
        break;
      case 'resize-l':
        newRect.x = startRect.x + dx;
        newRect.width = startRect.width - dx;
        break;
    }
    
    const finalRect = {...startRect, ...newRect};
    
    if (finalRect.width < 1) {
        finalRect.x = finalRect.x + finalRect.width - 1;
        finalRect.width = 1;
    }
    if (finalRect.height < 1) {
        finalRect.y = finalRect.y + finalRect.height - 1;
        finalRect.height = 1;
    }

    finalRect.x = clamp(finalRect.x, 0, imageSize.width - 1);
    finalRect.y = clamp(finalRect.y, 0, imageSize.height - 1);
    finalRect.width = clamp(finalRect.width, 1, imageSize.width - finalRect.x);
    finalRect.height = clamp(finalRect.height, 1, imageSize.height - finalRect.y);
    
    onUpdateSpriteRect(spriteId, {
      x: Math.round(finalRect.x || 0),
      y: Math.round(finalRect.y || 0),
      width: Math.round(finalRect.width || 0),
      height: Math.round(finalRect.height || 0),
    });
  }, [dragInfo, onUpdateSpriteRect, imageSize]);

  const handleMouseUp = useCallback(() => {
    if (dragInfo && dragInfo.action === 'create' && dragInfo.newRect) {
      if (dragInfo.newRect.width > 1 && dragInfo.newRect.height > 1) {
        const newId = onAddSprite(dragInfo.newRect);
        setDragInfo(prev => prev ? {
          ...prev,
          action: 'resize-br', // Switch to resize after creation
          spriteId: newId,
          startRect: dragInfo.newRect!,
        } : null);
        return; // Keep dragging to resize
      }
    }
    setDragInfo(null);
  }, [dragInfo, onAddSprite]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const scaleAmount = -e.deltaY * 0.001;
    const newZoom = Math.max(0.1, Math.min(20, zoom * (1 + scaleAmount)));
    
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const newPanX = mouseX - ((mouseX - pan.x) / zoom) * newZoom;
    const newPanY = mouseY - ((mouseY - pan.y) / zoom) * newZoom;

    setZoom(newZoom);
    setPan({x: newPanX, y: newPanY});
  };

  useEffect(() => {
    const currentContainer = containerRef.current;
    if (!currentContainer) return;
    
    const handleMouseMoveEvent = (e: MouseEvent) => handleMouseMove(e);
    const handleMouseUpEvent = (e: MouseEvent) => handleMouseUp();

    // Use window to capture mouse events outside the container
    window.addEventListener('mousemove', handleMouseMoveEvent);
    window.addEventListener('mouseup', handleMouseUpEvent);
    return () => {
      window.removeEventListener('mousemove', handleMouseMoveEvent);
      window.removeEventListener('mouseup', handleMouseUpEvent);
    };
  }, [handleMouseMove, handleMouseUp]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { 
      if (document.activeElement?.tagName === 'INPUT') return;
      if (e.key === ' ' && !dragInfo) {
        e.preventDefault();
        onSetTool('pan');
      }
      if (e.key.toLowerCase() === 'h') onSetTool('pan'); 
      if (e.key.toLowerCase() === 'v') onSetTool('select'); 
    }
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        onSetTool('select');
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    }
  }, [onSetTool, dragInfo]);
  
  const getCursor = () => {
    if (activeTool === 'pan' || (dragInfo?.action === 'pan')) return 'grab';
    if (dragInfo?.action === 'pan') return 'grabbing';
    if (activeTool === 'select' && !dragInfo) return 'crosshair';
    return 'default';
  }

  const { textureFilter, handleSize, pivotSize, showGrid } = editorSettings;
  const borderWidth = 1;
  const handleOffset = handleSize / 2;

  const gridPatternId = React.useId();
  const channelFilterId = React.useId();

  return (
    <div
      ref={containerRef}
      className="relative flex-1 bg-muted/30 overflow-hidden"
      style={{ cursor: getCursor() }}
      onWheel={handleWheel}
      onMouseDown={(e) => { 
        if ((activeTool === 'pan' && e.button === 0) || e.button === 1) handleMouseDown(e, 'pan');
        if (activeTool === 'select' && e.button === 0) handleMouseDown(e, 'move');
       }}
    >
      <div className="absolute inset-0" style={{
          background: "linear-gradient(45deg, hsl(var(--muted)) 25%, transparent 25%), linear-gradient(-45deg, hsl(var(--muted)) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, hsl(var(--muted)) 75%), linear-gradient(-45deg, transparent 75%, hsl(var(--muted)) 75%)",
          backgroundSize: "20px 20px",
          backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px"
        }}>
      </div>
      {!image && (
        <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <h2 className="text-2xl font-semibold">Welcome to Sprite Weaver</h2>
            <p className="max-w-md text-muted-foreground">Import a sprite sheet to begin. Use your mouse wheel to zoom, and hold spacebar or middle-click then drag to pan the workspace.</p>
        </div>
      )}
      <div
        className="absolute"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
          willChange: 'transform'
        }}
      >
        {image && (
          <div className="relative" style={{ width: imageSize.width, height: imageSize.height }}>
            <svg width={imageSize.width} height={imageSize.height} className="absolute top-0 left-0 pointer-events-none">
              <defs>
                  {showGrid && zoom > 4 && (
                    <pattern id={gridPatternId} x="0" y="0" width="1" height="1" patternUnits="userSpaceOnUse">
                        <path d="M 1 0 L 0 0 0 1" fill="none" stroke="hsl(var(--border) / 0.5)" strokeWidth={0.5 / zoom} />
                    </pattern>
                  )}
                  {activeChannel !== 'rgba' && (
                    <filter id={channelFilterId}>
                      <feColorMatrix type="matrix" values={
                        activeChannel === 'r' ? "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" :
                        activeChannel === 'g' ? "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" :
                        activeChannel === 'b' ? "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" :
                        "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.2126 0.7152 0.0722 0 0" // alpha to grayscale
                      } />
                    </filter>
                  )}
              </defs>

              <image 
                href={image}
                width={imageSize.width}
                height={imageSize.height}
                className={cn("pointer-events-none", textureFilter === 'point' ? 'image-pixelated' : '')}
                style={{ filter: activeChannel !== 'rgba' ? `url(#${channelFilterId})` : 'none' }}
              />
            
              {showGrid && zoom > 4 && image && (
                  <rect width="100%" height="100%" fill={`url(#${gridPatternId})`} />
              )}
            </svg>

            {dragInfo?.action === 'create' && dragInfo.newRect && (
              <div
                className="absolute border-accent"
                style={{
                  left: dragInfo.newRect.x,
                  top: dragInfo.newRect.y,
                  width: dragInfo.newRect.width,
                  height: dragInfo.newRect.height,
                  borderWidth: `${1 / zoom}px`,
                  boxSizing: 'border-box',
                }}
              />
            )}

            {sprites.map(sprite => (
              <div
                key={sprite.id}
                className={cn("absolute select-none", 
                  activeTool === 'select' && "cursor-move"
                )}
                style={{
                  left: sprite.rect.x,
                  top: sprite.rect.y,
                  width: sprite.rect.width,
                  height: sprite.rect.height,
                  boxSizing: 'border-box'
                }}
                onMouseDown={(e) => activeTool === 'select' && handleMouseDown(e, 'move', sprite.id)}
              >
                 <div 
                  className={cn("w-full h-full",
                    selectedSpriteId === sprite.id ? 'border-accent' : 'border-primary/50 hover:border-primary'
                  )}
                  style={{ borderWidth: `${borderWidth / zoom}px` }}
                 >
                {selectedSpriteId === sprite.id && (
                  <>
                    {/* Corners */}
                    <div className="absolute cursor-nwse-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth / zoom}px`, width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, left: `-${(handleOffset + borderWidth) / zoom}px`, top: `-${(handleOffset + borderWidth) / zoom}px` }} onMouseDown={(e) => handleMouseDown(e, 'resize-tl', sprite.id)} />
                    <div className="absolute cursor-nesw-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth / zoom}px`, width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, right: `-${(handleOffset + borderWidth) / zoom}px`, top: `-${(handleOffset + borderWidth) / zoom}px` }} onMouseDown={(e) => handleMouseDown(e, 'resize-tr', sprite.id)} />
                    <div className="absolute cursor-nesw-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth / zoom}px`, width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, left: `-${(handleOffset + borderWidth) / zoom}px`, bottom: `-${(handleOffset + borderWidth) / zoom}px` }} onMouseDown={(e) => handleMouseDown(e, 'resize-bl', sprite.id)} />
                    <div className="absolute cursor-nwse-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth / zoom}px`, width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, right: `-${(handleOffset + borderWidth) / zoom}px`, bottom: `-${(handleOffset + borderWidth) / zoom}px` }} onMouseDown={(e) => handleMouseDown(e, 'resize-br', sprite.id)} />
                    {/* Edges */}
                    <div className="absolute cursor-ns-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth / zoom}px`, width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, left: `calc(50% - ${handleOffset / zoom}px)`, top: `-${(handleOffset + borderWidth) / zoom}px` }} onMouseDown={(e) => handleMouseDown(e, 'resize-t', sprite.id)} />
                    <div className="absolute cursor-ns-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth / zoom}px`, width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, left: `calc(50% - ${handleOffset / zoom}px)`, bottom: `-${(handleOffset + borderWidth) / zoom}px` }} onMouseDown={(e) => handleMouseDown(e, 'resize-b', sprite.id)} />
                    <div className="absolute cursor-ew-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth / zoom}px`, width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, left: `-${(handleOffset + borderWidth) / zoom}px`, top: `calc(50% - ${handleOffset / zoom}px)` }} onMouseDown={(e) => handleMouseDown(e, 'resize-l', sprite.id)} />
                    <div className="absolute cursor-ew-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth / zoom}px`, width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, right: `-${(handleOffset + borderWidth) / zoom}px`, top: `calc(50% - ${handleOffset / zoom}px)` }} onMouseDown={(e) => handleMouseDown(e, 'resize-r', sprite.id)} />
                    {/* Pivot */}
                    <div className="pointer-events-none absolute rounded-full bg-destructive" style={{ width: `${pivotSize/zoom}px`, height: `${pivotSize/zoom}px`, left: `calc(${sprite.pivot.x}px - ${pivotSize/2/zoom}px)`, top: `calc(${sprite.pivot.y}px - ${pivotSize/2/zoom}px)` }}/>
                  </>
                )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <TooltipProvider>
        <div className="absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-2">
            <ToggleGroup type="single" value={activeTool} onValueChange={(value: Tool) => value && onSetTool(value)} className="bg-card rounded-lg border p-1">
                <Tooltip>
                    <TooltipTrigger asChild>
                        <ToggleGroupItem value="select" aria-label="Select tool">
                            <MousePointer className="h-4 w-4" />
                        </ToggleGroupItem>
                    </TooltipTrigger>
                    <TooltipContent><p>Select Tool (V)</p></TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <ToggleGroupItem value="pan" aria-label="Pan tool">
                            <Move className="h-4 w-4" />
                        </ToggleGroupItem>
                    </TooltipTrigger>
                    <TooltipContent><p>Pan Tool (H or Space)</p></TooltipContent>
                </Tooltip>
            </ToggleGroup>
            <ToggleGroup type="single" value={activeChannel} onValueChange={(value: Channel) => value && onSetChannel(value)} className="bg-card rounded-lg border p-1 text-xs font-semibold">
                <Tooltip><TooltipTrigger asChild><ToggleGroupItem value="rgba">RGBA</ToggleGroupItem></TooltipTrigger><TooltipContent><p>Show all channels</p></TooltipContent></Tooltip>
                <Tooltip><TooltipTrigger asChild><ToggleGroupItem value="r" className="text-red-500 hover:text-red-500">R</ToggleGroupItem></TooltipTrigger><TooltipContent><p>Red channel</p></TooltipContent></Tooltip>
                <Tooltip><TooltipTrigger asChild><ToggleGroupItem value="g" className="text-green-500 hover:text-green-500">G</ToggleGroupItem></TooltipTrigger><TooltipContent><p>Green channel</p></TooltipContent></Tooltip>
                <Tooltip><TooltipTrigger asChild><ToggleGroupItem value="b" className="text-blue-500 hover:text-blue-500">B</ToggleGroupItem></TooltipTrigger><TooltipContent><p>Blue channel</p></TooltipContent></Tooltip>
                <Tooltip><TooltipTrigger asChild><ToggleGroupItem value="a">A</ToggleGroupItem></TooltipTrigger><TooltipContent><p>Alpha channel</p></TooltipContent></Tooltip>
            </ToggleGroup>
        </div>
      </TooltipProvider>

      <div className="absolute bottom-4 right-4 flex flex-col gap-2">
        <Button variant="outline" size="icon" onClick={() => setZoom(z => Math.min(20, z * 1.2))}>
            <ZoomIn className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon" onClick={() => setZoom(z => Math.max(0.1, z / 1.2))}>
            <ZoomOut className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
