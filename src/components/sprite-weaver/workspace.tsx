"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { Sprite, Rect, EditorSettings } from './types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ZoomIn, ZoomOut, Move } from 'lucide-react';

interface WorkspaceProps {
  image: string | null;
  imageSize: { width: number; height: number };
  sprites: Sprite[];
  selectedSpriteId: string | null;
  onSelectSprite: (id: string) => void;
  onUpdateSpriteRect: (id: string, rect: Partial<Rect>) => void;
  editorSettings: EditorSettings;
  onViewStateChange: (state: { zoom: number; pan: { x: number; y: number } }) => void;
}

type DragAction = 'move' | 'resize-tl' | 'resize-t' | 'resize-tr' | 'resize-r' | 'resize-br' | 'resize-b' | 'resize-bl' | 'resize-l' | 'pan';

export function Workspace({ image, imageSize, sprites, selectedSpriteId, onSelectSprite, onUpdateSpriteRect, editorSettings, onViewStateChange }: WorkspaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [dragInfo, setDragInfo] = useState<{ action: DragAction; spriteId: string; startRect: Rect; startMouse: { x: number; y: number; }; } | null>(null);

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
  }, [imageSize]);

  useEffect(centerAndFit, [centerAndFit]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>, action: DragAction, spriteId?: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (action === 'pan') {
      setIsPanning(true);
      setDragInfo({ action, spriteId: '', startRect: {x:0,y:0,width:0,height:0}, startMouse: { x: e.clientX, y: e.clientY } });
      return;
    }

    if (spriteId) {
      const sprite = sprites.find(s => s.id === spriteId);
      if (sprite) {
        onSelectSprite(spriteId);
        setDragInfo({
          action,
          spriteId,
          startRect: { ...sprite.rect },
          startMouse: { x: e.clientX / zoom, y: e.clientY / zoom },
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
    
    const dx = e.clientX / zoom - dragInfo.startMouse.x;
    const dy = e.clientY / zoom - dragInfo.startMouse.y;
    const { action, spriteId, startRect } = dragInfo;


    let newRect: Partial<Rect> = {};
    
    const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

    switch (action) {
      case 'move':
        newRect = { 
          x: clamp(startRect.x + dx, 0, imageSize.width - startRect.width),
          y: clamp(startRect.y + dy, 0, imageSize.height - startRect.height)
        };
        break;
      case 'resize-tl':
        newRect = { 
            x: clamp(startRect.x + dx, 0, startRect.x + startRect.width - 10),
            y: clamp(startRect.y + dy, 0, startRect.y + startRect.height - 10)
        };
        newRect.width = startRect.width - (newRect.x! - startRect.x);
        newRect.height = startRect.height - (newRect.y! - startRect.y);
        break;
      case 'resize-t':
        newRect = { y: clamp(startRect.y + dy, 0, startRect.y + startRect.height - 10) };
        newRect.height = startRect.height - (newRect.y! - startRect.y);
        break;
      case 'resize-tr':
        newRect = { y: clamp(startRect.y + dy, 0, startRect.y + startRect.height - 10) };
        newRect.height = startRect.height - (newRect.y! - startRect.y);
        newRect.width = clamp(startRect.width + dx, 10, imageSize.width - startRect.x);
        break;
      case 'resize-r':
        newRect = { width: clamp(startRect.width + dx, 10, imageSize.width - startRect.x) };
        break;
      case 'resize-br':
        newRect = { 
            width: clamp(startRect.width + dx, 10, imageSize.width - startRect.x),
            height: clamp(startRect.height + dy, 10, imageSize.height - startRect.y)
        };
        break;
      case 'resize-b':
        newRect = { height: clamp(startRect.height + dy, 10, imageSize.height - startRect.y) };
        break;
      case 'resize-bl':
        newRect = { x: clamp(startRect.x + dx, 0, startRect.x + startRect.width - 10) };
        newRect.width = startRect.width - (newRect.x! - startRect.x);
        newRect.height = clamp(startRect.height + dy, 10, imageSize.height - startRect.y);
        break;
      case 'resize-l':
        newRect = { x: clamp(startRect.x + dx, 0, startRect.x + startRect.width - 10) };
        newRect.width = startRect.width - (newRect.x! - startRect.x);
        break;
    }

    if (newRect.width && newRect.width < 10) newRect.width = 10;
    if (newRect.height && newRect.height < 10) newRect.height = 10;

    onUpdateSpriteRect(spriteId, newRect);
  }, [dragInfo, onUpdateSpriteRect, zoom, imageSize]);

  const handleMouseUp = useCallback(() => {
    if(dragInfo?.action === 'pan') setIsPanning(false);
    setDragInfo(null);
  }, [dragInfo]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const scaleAmount = -e.deltaY * 0.001;
    const newZoom = Math.max(0.1, Math.min(5, zoom + scaleAmount));
    
    const rect = containerRef.current!.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const newPanX = mouseX - ((mouseX - pan.x) / zoom) * newZoom;
    const newPanY = mouseY - ((mouseY - pan.y) / zoom) * newZoom;

    setZoom(newZoom);
    setPan({x: newPanX, y: newPanY});
  };

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { if(e.key === ' ') setIsPanning(true); };
    const handleKeyUp = (e: KeyboardEvent) => { if(e.key === ' ') { setIsPanning(false); setDragInfo(null); } };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const { textureFilter, borderWidth, handleSize, pivotSize } = editorSettings;
  const handleOffset = handleSize / 2;

  return (
    <div
      ref={containerRef}
      className={cn("relative flex-1 bg-muted/30 overflow-hidden", isPanning ? 'cursor-grabbing' : 'cursor-grab')}
      onWheel={handleWheel}
      onMouseDown={(e) => { if(isPanning) handleMouseDown(e, 'pan') }}
    >
      {!image && (
        <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <h2 className="text-2xl font-semibold">Welcome to Sprite Weaver</h2>
            <p className="max-w-md text-muted-foreground">Import a sprite sheet to begin. Use your mouse wheel to zoom, and hold spacebar then drag to pan the workspace.</p>
        </div>
      )}
      {image && (
        <div
          className="absolute"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
        >
          <img src={image} alt="Sprite Sheet" className={cn("pointer-events-none", textureFilter === 'point' ? 'image-pixelated' : '')} />
          {sprites.map(sprite => (
            <div
              key={sprite.id}
              className={cn("absolute cursor-move select-none", 
                selectedSpriteId === sprite.id ? 'border-accent' : 'border-primary/50 hover:border-primary'
              )}
              style={{
                left: sprite.rect.x,
                top: sprite.rect.y,
                width: sprite.rect.width,
                height: sprite.rect.height,
                borderWidth: `${borderWidth}px`,
              }}
              onMouseDown={(e) => handleMouseDown(e, 'move', sprite.id)}
            >
              {selectedSpriteId === sprite.id && (
                <>
                  {/* Corners */}
                  <div className="absolute cursor-nwse-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth}px`, width: `${handleSize}px`, height: `${handleSize}px`, left: `-${handleOffset+borderWidth}px`, top: `-${handleOffset+borderWidth}px` }} onMouseDown={(e) => handleMouseDown(e, 'resize-tl', sprite.id)} />
                  <div className="absolute cursor-nesw-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth}px`, width: `${handleSize}px`, height: `${handleSize}px`, right: `-${handleOffset+borderWidth}px`, top: `-${handleOffset+borderWidth}px` }} onMouseDown={(e) => handleMouseDown(e, 'resize-tr', sprite.id)} />
                  <div className="absolute cursor-nesw-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth}px`, width: `${handleSize}px`, height: `${handleSize}px`, left: `-${handleOffset+borderWidth}px`, bottom: `-${handleOffset+borderWidth}px` }} onMouseDown={(e) => handleMouseDown(e, 'resize-bl', sprite.id)} />
                  <div className="absolute cursor-nwse-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth}px`, width: `${handleSize}px`, height: `${handleSize}px`, right: `-${handleOffset+borderWidth}px`, bottom: `-${handleOffset+borderWidth}px` }} onMouseDown={(e) => handleMouseDown(e, 'resize-br', sprite.id)} />
                  {/* Edges */}
                  <div className="absolute cursor-ns-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth}px`, width: `${handleSize}px`, height: `${handleSize}px`, left: `calc(50% - ${handleOffset}px)`, top: `-${handleOffset+borderWidth}px` }} onMouseDown={(e) => handleMouseDown(e, 'resize-t', sprite.id)} />
                  <div className="absolute cursor-ns-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth}px`, width: `${handleSize}px`, height: `${handleSize}px`, left: `calc(50% - ${handleOffset}px)`, bottom: `-${handleOffset+borderWidth}px` }} onMouseDown={(e) => handleMouseDown(e, 'resize-b', sprite.id)} />
                  <div className="absolute cursor-ew-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth}px`, width: `${handleSize}px`, height: `${handleSize}px`, left: `-${handleOffset+borderWidth}px`, top: `calc(50% - ${handleOffset}px)` }} onMouseDown={(e) => handleMouseDown(e, 'resize-l', sprite.id)} />
                  <div className="absolute cursor-ew-resize rounded-full border-accent bg-card" style={{ borderWidth: `${borderWidth}px`, width: `${handleSize}px`, height: `${handleSize}px`, right: `-${handleOffset+borderWidth}px`, top: `calc(50% - ${handleOffset}px)` }} onMouseDown={(e) => handleMouseDown(e, 'resize-r', sprite.id)} />
                  {/* Pivot */}
                  <div className="pointer-events-none absolute rounded-full bg-destructive" style={{ width: `${pivotSize}px`, height: `${pivotSize}px`, left: `calc(${sprite.pivot.x}px - ${pivotSize/2}px)`, top: `calc(${sprite.pivot.y}px - ${pivotSize/2}px)` }}/>
                </>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="absolute bottom-4 right-4 flex flex-col gap-2">
        <Button variant="outline" size="icon" onClick={() => setZoom(z => Math.min(5, z + 0.2))}>
            <ZoomIn className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon" onClick={() => setZoom(z => Math.max(0.1, z - 0.2))}>
            <ZoomOut className="h-4 w-4" />
        </Button>
         <Button variant={isPanning ? 'secondary' : 'outline'} size="icon" onClick={() => setIsPanning(p => !p)}>
            <Move className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
