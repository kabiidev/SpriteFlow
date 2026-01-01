"use client";

import React from 'react';
import type { Sprite, Rect, EditorSettings, Tool, Channel, SliceConfig } from './types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ZoomIn, ZoomOut, Move, MousePointer, Minus, Plus } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface WorkspaceProps {
  image: string | null;
  imageSize: { width: number; height: number };
  sprites: Sprite[];
  selectedSpriteId: string | null;
  onSelectSprite: (id: string | null) => void;
  onUpdateSpriteRect: (id: string, rect: Partial<Rect>) => void;
  onAddSprite: (rect: Rect, name?: string) => string;
  editorSettings: EditorSettings;
  viewState: { zoom: number; pan: { x: number; y: number } };
  onViewStateChange: (state: { zoom: number; pan: { x: number; y: number } }) => void;
  activeTool: Tool;
  onSetTool: (tool: Tool) => void;
  activeChannel: Channel;
  onSetChannel: (channel: Channel) => void;
  onImageImport: (event: React.DragEvent<HTMLDivElement>) => void;
  onBrowseClick: () => void;
  sliceConfig: SliceConfig;
}

type DragAction = 'move' | 'resize-tl' | 'resize-t' | 'resize-tr' | 'resize-r' | 'resize-br' | 'resize-b' | 'resize-bl' | 'resize-l' | 'pan' | 'create';

/**
 * The main interactive area where the spritesheet is displayed and manipulated.
 * It handles rendering the image, sprites, grid, and all user interactions
 * like zooming, panning, and editing sprites.
 */
export function Workspace({ 
  image, imageSize, sprites, selectedSpriteId, 
  onSelectSprite, onUpdateSpriteRect, onAddSprite, editorSettings, 
  viewState, onViewStateChange, activeTool, onSetTool, activeChannel, onSetChannel,
  onImageImport, onBrowseClick, sliceConfig
}: WorkspaceProps) {
  // Ref to the main container div, used to calculate dimensions for centering/panning.
  const containerRef = React.useRef<HTMLDivElement>(null);
  
  const { zoom, pan } = viewState;
  
  // State for drag operations (moving, resizing, panning, creating).
  const [dragInfo, setDragInfo] = React.useState<{ 
    action: DragAction; 
    spriteId?: string; 
    startRect: Rect; 
    startMouse: { x: number; y: number; }; 
    newRect?: Rect 
  } | null>(null);

  const [isDraggingOver, setIsDraggingOver] = React.useState(false);

  const { textureFilter, showGrid, workspaceBackground, unlockedHoverColor, lockedHoverColor } = editorSettings;

  /**
   * Centers and fits the image within the workspace view.
   * This is called when a new image is loaded.
   */
  const centerAndFit = React.useCallback(() => {
    if (!imageSize.width || !containerRef.current) return;
    const { width: containerWidth, height: containerHeight } = containerRef.current.getBoundingClientRect();
    const zoomX = containerWidth / imageSize.width * 0.9;
    const zoomY = containerHeight / imageSize.height * 0.9;
    const newZoom = Math.min(zoomX, zoomY, 1);

    onViewStateChange({
        zoom: newZoom,
        pan: {
            x: (containerWidth - imageSize.width * newZoom) / 2,
            y: (containerHeight - imageSize.height * newZoom) / 2,
        }
    });
  }, [imageSize, onViewStateChange]);

  // Effect to center the image whenever a new one is loaded.
  React.useEffect(() => {
    if (image) {
      centerAndFit();
    }
  }, [image, centerAndFit]);
  
  /**
   * Calculates the mouse position on the scaled and panned canvas.
   * This is a crucial utility for all mouse interactions.
   */
  const getMousePosOnCanvas = React.useCallback((e: React.MouseEvent | MouseEvent) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - pan.x) / zoom;
    const y = (e.clientY - rect.top - pan.y) / zoom;
    return { x, y };
  }, [pan, zoom]);

  const handleZoom = (direction: 'in' | 'out') => {
    const scaleAmount = direction === 'in' ? 1.2 : 1 / 1.2;
    const newZoom = Math.max(0.1, Math.min(10, zoom * scaleAmount));
    
    if (containerRef.current) {
        const { width: containerWidth, height: containerHeight } = containerRef.current.getBoundingClientRect();
        const mouseX = containerWidth / 2;
        const mouseY = containerHeight / 2;

        const newPanX = mouseX - ((mouseX - pan.x) / zoom) * newZoom;
        const newPanY = mouseY - ((mouseY - pan.y) / zoom) * newZoom;

        onViewStateChange({ zoom: newZoom, pan: {x: newPanX, y: newPanY }});
    }
  };


  /**
   * Handles the mouse down event to initiate a drag action (pan, create, move, resize).
   */
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>, action: DragAction, spriteId?: string) => {
    e.preventDefault();
    e.stopPropagation();

    const mousePos = getMousePosOnCanvas(e);

    // Pan action (middle mouse or spacebar + left click).
    if (action === 'pan') {
       setDragInfo({ action: 'pan', startMouse: { x: e.clientX, y: e.clientY }, startRect: {x:0, y:0, width:0, height:0}});
       return;
    }

    // Create action (clicking on empty space with select tool).
    if (activeTool === 'select' && action === 'move' && !spriteId) {
        onSelectSprite(null);
        const clampedMousePos = {
          x: Math.max(0, Math.min(mousePos.x, imageSize.width)),
          y: Math.max(0, Math.min(mousePos.y, imageSize.height)),
        };
        setDragInfo({ action: 'create', startMouse: clampedMousePos, startRect: { x: clampedMousePos.x, y: clampedMousePos.y, width: 0, height: 0 }});
        return;
    }

    // Move or resize action on an existing sprite.
    if (spriteId) {
      const sprite = sprites.find(s => s.id === spriteId);
      if (sprite) {
        if(sprite.locked) return; // Do not allow interaction if locked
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

  /**
   * Handles the mouse move event to update the state during a drag action.
   * This function contains the core logic for panning, resizing, and creating.
   */
  const handleMouseMove = React.useCallback((e: MouseEvent) => {
    if (!dragInfo || !imageSize.width) return;
    
    const mousePos = getMousePosOnCanvas(e);

    // Handle panning.
    if (dragInfo.action === 'pan') {
       const dx = e.clientX - dragInfo.startMouse.x;
       const dy = e.clientY - dragInfo.startMouse.y;
       onViewStateChange({ zoom, pan: {x: pan.x + dx, y: pan.y + dy }});
       setDragInfo(prev => prev ? { ...prev, startMouse: { x: e.clientX, y: e.clientY } } : null);
       return;
    }

    // Utility to clamp values within a range.
    const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
    
    // Handle sprite creation.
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

    // Calculate new rectangle based on the specific resize/move action.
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
    
    // Prevent negative width/height by swapping coordinates if needed.
    if (finalRect.width < 1) {
        finalRect.x = finalRect.x + finalRect.width - 1;
        finalRect.width = 1;
    }
    if (finalRect.height < 1) {
        finalRect.y = finalRect.y + finalRect.height - 1;
        finalRect.height = 1;
    }

    // Final clamping to ensure the rect is within the image bounds.
    finalRect.x = clamp(finalRect.x, 0, imageSize.width - 1);
    finalRect.y = clamp(finalRect.y, 0, imageSize.height - 1);
    finalRect.width = clamp(finalRect.width, 1, imageSize.width - finalRect.x);
    finalRect.height = clamp(finalRect.height, 1, imageSize.height - finalRect.y);
    
    // Update the sprite's rect in the main state.
    onUpdateSpriteRect(spriteId, {
      x: Math.round(finalRect.x),
      y: Math.round(finalRect.y),
      width: Math.round(finalRect.width),
      height: Math.round(finalRect.height),
    });
  }, [dragInfo, onUpdateSpriteRect, imageSize, getMousePosOnCanvas, onViewStateChange, pan, zoom]);

  /**
   * Handles the mouse up event to finalize a drag action.
   */
  const handleMouseUp = React.useCallback(() => {
    // If a new sprite was being created, add it to the state.
    if (dragInfo?.action === 'create' && dragInfo.newRect) {
      if (dragInfo.newRect.width > 1 && dragInfo.newRect.height > 1) {
        onAddSprite(dragInfo.newRect);
      }
    }
    // End the drag operation.
    setDragInfo(null);
  }, [dragInfo, onAddSprite]);

  /**
   * Handles the mouse wheel event for zooming in and out.
   */
  const handleWheel = (e: React.WheelEvent) => {
    if (!containerRef.current) return;
    
    e.preventDefault();
  
    // Calculate new zoom level.
    const scaleAmount = e.deltaY * -0.001;
    const newZoom = Math.max(0.1, Math.min(10, zoom * (1 + scaleAmount)));
  
    // Get mouse position relative to the container.
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
  
    // Calculate new pan to keep the point under the mouse stationary.
    const newPanX = mouseX - ((mouseX - pan.x) / zoom) * newZoom;
    const newPanY = mouseY - ((mouseY - pan.y) / zoom) * newZoom;
  
    onViewStateChange({ zoom: newZoom, pan: { x: newPanX, y: newPanY } });
  };


  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (!image) { // Only allow drop if no image is loaded
      onImageImport(e);
    }
  };


  // Effect to add and remove global mouse event listeners for drag operations.
  React.useEffect(() => {
    const handleMouseMoveEvent = (e: MouseEvent) => handleMouseMove(e);
    const handleMouseUpEvent = () => handleMouseUp();

    window.addEventListener('mousemove', handleMouseMoveEvent);
    window.addEventListener('mouseup', handleMouseUpEvent);
    return () => {
      window.removeEventListener('mousemove', handleMouseMoveEvent);
      window.removeEventListener('mouseup', handleMouseUpEvent);
    };
  }, [handleMouseMove, handleMouseUp]);

  // Effect to handle keyboard shortcuts for tool selection.
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { 
      // Don't interfere with text inputs.
      if (document.activeElement?.tagName === 'INPUT') return;
      // Hold spacebar to pan.
      if (e.key === ' ' && !dragInfo) {
        e.preventDefault();
        onSetTool('pan');
      }
      // 'H' for pan/hand tool, 'V' for select tool.
      if (e.key.toLowerCase() === 'h') onSetTool('pan'); 
      if (e.key.toLowerCase() === 'v') onSetTool('select'); 
    }
    const handleKeyUp = (e: KeyboardEvent) => {
      // Release spacebar to return to select tool.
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
  
  /**
   * Determines the cursor style based on the active tool and drag action.
   */
  const getCursor = () => {
    if (activeTool === 'pan' || (dragInfo?.action === 'pan')) return 'grab';
    if (dragInfo?.action === 'pan') return 'grabbing';
    if (activeTool === 'select' && !dragInfo) return 'crosshair';
    return 'default';
  }
  
  // Constants for handle sizes.
  const handleSize = 8;
  const pivotSize = 6;

  // Unique IDs for SVG definitions.
  const channelFilterId = React.useId();
  const gridPatternId = React.useId();
  const sliceGridPatternId = React.useId();
  
  return (
    <div
      ref={containerRef}
      className="relative flex-1 bg-black overflow-hidden h-full"
      style={{ cursor: getCursor() }}
      onWheel={handleWheel}
      onMouseDown={(e) => { 
        if (!image) return;
        // Middle mouse button or pan tool for panning.
        if ((activeTool === 'pan' && e.button === 0) || e.button === 1) handleMouseDown(e, 'pan');
        // Left mouse button for select tool.
        if (activeTool === 'select' && e.button === 0) handleMouseDown(e, 'move');
       }}
       onDragOver={handleDragOver}
       onDragLeave={handleDragLeave}
       onDrop={handleDrop}
    >
      {/* Welcome message / Drop Zone when no image is loaded */}
      {!image && (
        <div className="absolute inset-0 flex h-full flex-col items-center justify-center p-8 z-10">
            <div 
              onClick={onBrowseClick}
              className={cn(
                "flex flex-col items-center justify-center w-full h-full rounded-lg border-2 border-dashed border-muted-foreground/30 transition-colors cursor-pointer hover:bg-muted/50 hover:border-accent",
                isDraggingOver && "border-accent bg-accent/20"
              )}
            >
              <div className="text-center">
                  <img src="/logo.png" alt="Sprite Weaver Logo" className="mx-auto h-48 w-48" />
                  <h3 className="mt-4 text-lg font-semibold text-foreground">
                    Drag and drop your spritesheet here
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    or <span className="text-accent font-medium">click to browse</span>
                  </p>
                  <p className="mt-4 text-xs text-muted-foreground/80">
                    Supports PNG and JPG files
                  </p>
              </div>
            </div>
        </div>
      )}

      {/* Main canvas area, transformed by pan and zoom */}
      <div
        className={cn(
            "absolute",
            !image && 'opacity-0 pointer-events-none' // Hide if no image
        )}
        style={{
          transform: `translate(${Math.round(pan.x)}px, ${Math.round(pan.y)}px) scale(${zoom})`,
          transformOrigin: '0 0',
          willChange: 'transform'
        }}
      >
        {image && (
          <div className="relative" style={{ width: imageSize.width, height: imageSize.height }}>
            
            {/* SVG definitions for filters and patterns */}
            <svg width={0} height={0} className="absolute">
              <defs>
                {/* Color matrix filter for viewing individual RGBA channels */}
                <filter id={channelFilterId}>
                    <feColorMatrix type="matrix" values={
                      activeChannel === 'r' ? "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" :
                      activeChannel === 'g' ? "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" :
                      activeChannel === 'b' ? "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" :
                      activeChannel === 'a' ? "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" :
                      "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"
                    } />
                </filter>
                 {/* SVG pattern for the pixel grid. */}
                 <pattern
                    id={gridPatternId}
                    width={1}
                    height={1}
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 1 0 L 0 0 0 1"
                      fill="none"
                      stroke="hsl(var(--border) / 0.5)"
                      strokeWidth={1 / zoom}
                    />
                  </pattern>

                  {/* SVG pattern for the slice grid */}
                  {sliceConfig.type === 'grid-by-cell-size' && sliceConfig.cellWidth > 0 && sliceConfig.cellHeight > 0 && (
                    <pattern
                      id={sliceGridPatternId}
                      x={sliceConfig.offsetX}
                      y={sliceConfig.offsetY}
                      width={sliceConfig.cellWidth + sliceConfig.paddingX}
                      height={sliceConfig.cellHeight + sliceConfig.paddingY}
                      patternUnits="userSpaceOnUse"
                    >
                      <rect
                        width={sliceConfig.cellWidth}
                        height={sliceConfig.cellHeight}
                        fill="none"
                        stroke="hsla(54, 91%, 60%, 0.7)"
                        strokeWidth={1 / zoom}
                      />
                    </pattern>
                  )}
              </defs>
            </svg>
            
            {/* Layer 0: The image background (checkered for transparency) */}
            <div
                className={cn("absolute top-0 left-0", {
                  "checkerboard": workspaceBackground === 'transparent',
                  "bg-white": workspaceBackground === 'white',
                  "bg-black": workspaceBackground === 'black',
                })}
                style={{ width: imageSize.width, height: imageSize.height }}
              />
            
            {/* Layer 1: The spritesheet image */}
            <div
                className="absolute top-0 left-0"
                style={{ width: imageSize.width, height: imageSize.height, willChange: 'transform' }}
            >
                <img 
                    src={image}
                    width={imageSize.width}
                    height={imageSize.height}
                    className={cn(
                        "absolute top-0 left-0 pointer-events-none",
                        textureFilter === 'point' ? 'image-pixelated' : ''
                    )}
                    style={{ filter: activeChannel !== 'rgba' ? `url(#${channelFilterId})` : 'none' }}
                    alt="Sprite Sheet"
                />
            </div>
            
            {/* Layer 2: The pixel grid (visible only when zoomed in) */}
             {showGrid && zoom > 4 && (
              <svg width={imageSize.width} height={imageSize.height} className="absolute top-0 left-0 pointer-events-none">
                <rect width={imageSize.width} height={imageSize.height} fill={`url(#${gridPatternId})`} />
              </svg>
            )}

            {/* Layer 2.5: The slice grid */}
            {sliceConfig.type === 'grid-by-cell-size' && (
              <svg width={imageSize.width} height={imageSize.height} className="absolute top-0 left-0 pointer-events-none">
                <rect width={imageSize.width} height={imageSize.height} fill={`url(#${sliceGridPatternId})`} />
              </svg>
            )}

            {/* Layer 3: The selection marquee for creating a new sprite or showing the selected one */}
            <svg 
              className="absolute top-0 left-0 w-full h-full pointer-events-none"
              style={{ width: imageSize.width, height: imageSize.height }}
              viewBox={`0 0 ${imageSize.width} ${imageSize.height}`}
              >
                {/* Marquee for creating a new sprite */}
                {dragInfo?.action === 'create' && dragInfo.newRect && (
                    <rect
                      x={dragInfo.newRect.x}
                      y={dragInfo.newRect.y}
                      width={dragInfo.newRect.width}
                      height={dragInfo.newRect.height}
                      fill="none"
                      stroke="hsl(var(--accent))"
                      strokeWidth={1 / zoom}
                    />
                )}
                {/* Marquee for the selected sprite */}
                {sprites.map(sprite => (
                   selectedSpriteId === sprite.id && (
                     <rect
                        key={`marquee-${sprite.id}`}
                        x={sprite.rect.x}
                        y={sprite.rect.y}
                        width={sprite.rect.width}
                        height={sprite.rect.height}
                        fill="none"
                        stroke={sprite.locked ? "hsl(var(--destructive))" : "hsl(var(--accent))"}
                        strokeWidth={1 / zoom}
                        className="pointer-events-none"
                      />
                   )
                ))}
            </svg>

            {/* Layer 4: The defined sprites and their interaction handles */}
            {sprites.map(sprite => (
              <div
                key={sprite.id}
                className={cn("absolute select-none group", 
                  activeTool === 'select' && !sprite.locked && "cursor-move",
                )}
                style={{
                  left: sprite.rect.x,
                  top: sprite.rect.y,
                  width: sprite.rect.width,
                  height: sprite.rect.height,
                  boxSizing: 'content-box',
                }}
                onMouseDown={(e) => activeTool === 'select' && handleMouseDown(e, 'move', sprite.id)}
              >
                 <div
                  className="absolute inset-0 transition-colors group-hover:bg-[var(--hover-color)]"
                  style={{ 
                    '--hover-color': sprite.locked ? lockedHoverColor : unlockedHoverColor 
                  } as React.CSSProperties}
                />
                {/* Resize handles and pivot point for the selected sprite */}
                {selectedSpriteId === sprite.id && !sprite.locked && (
                  <>
                    {/* Corners */}
                    <div className="absolute cursor-nwse-resize rounded-full border border-accent bg-card" style={{ width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, left: `0`, top: `0`, transform: 'translate(-50%, -50%)' }} onMouseDown={(e) => handleMouseDown(e, 'resize-tl', sprite.id)} />
                    <div className="absolute cursor-nesw-resize rounded-full border border-accent bg-card" style={{ width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, right: `0`, top: `0`, transform: 'translate(50%, -50%)' }} onMouseDown={(e) => handleMouseDown(e, 'resize-tr', sprite.id)} />
                    <div className="absolute cursor-nesw-resize rounded-full border border-accent bg-card" style={{ width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, left: `0`, bottom: `0`, transform: 'translate(-50%, 50%)' }} onMouseDown={(e) => handleMouseDown(e, 'resize-bl', sprite.id)} />
                    <div className="absolute cursor-nwse-resize rounded-full border border-accent bg-card" style={{ width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, right: `0`, bottom: `0`, transform: 'translate(50%, 50%)' }} onMouseDown={(e) => handleMouseDown(e, 'resize-br', sprite.id)} />
                    {/* Edges */}
                    <div className="absolute cursor-ns-resize rounded-full border border-accent bg-card" style={{ width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, left: `50%`, top: `0`, transform: 'translate(-50%, -50%)' }} onMouseDown={(e) => handleMouseDown(e, 'resize-t', sprite.id)} />
                    <div className="absolute cursor-ns-resize rounded-full border border-accent bg-card" style={{ width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, left: `50%`, bottom: `0`, transform: 'translate(-50%, 50%)' }} onMouseDown={(e) => handleMouseDown(e, 'resize-b', sprite.id)} />
                    <div className="absolute cursor-ew-resize rounded-full border border-accent bg-card" style={{ width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, left: `0`, top: `50%`, transform: 'translate(-50%, -50%)' }} onMouseDown={(e) => handleMouseDown(e, 'resize-l', sprite.id)} />
                    <div className="absolute cursor-ew-resize rounded-full border border-accent bg-card" style={{ width: `${handleSize / zoom}px`, height: `${handleSize / zoom}px`, right: `0`, top: `50%`, transform: 'translate(50%, -50%)' }} onMouseDown={(e) => handleMouseDown(e, 'resize-r', sprite.id)} />
                  </>
                )}
                {/* Pivot */}
                 {selectedSpriteId === sprite.id && <div className="pointer-events-none absolute rounded-full bg-destructive" style={{ width: `${pivotSize/zoom}px`, height: `${pivotSize/zoom}px`, left: `calc(${sprite.pivot.x}px - ${pivotSize/2/zoom}px)`, top: `calc(${sprite.pivot.y}px - ${pivotSize/2/zoom}px)` }}/>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Workspace UI Overlays (Toolbar, Zoom controls) */}
      {image && (
        <TooltipProvider>
          <div className="absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-2">
              {/* Tool Selector */}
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

              {/* Zoom Controls */}
              <div className='flex items-center gap-1 bg-card rounded-lg border p-1'>
                  <Tooltip>
                      <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('out')} disabled={!image}>
                              <Minus className="h-4 w-4" />
                          </Button>
                      </TooltipTrigger>
                      <TooltipContent><p>Zoom Out</p></TooltipContent>
                  </Tooltip>
                  <Tooltip>
                      <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 w-16 text-xs" onClick={centerAndFit} disabled={!image}>
                            {Math.round(zoom * 100)}%
                          </Button>
                      </TooltipTrigger>
                      <TooltipContent><p>Reset Zoom</p></TooltipContent>
                  </Tooltip>
                  <Tooltip>
                      <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleZoom('in')} disabled={!image}>
                              <Plus className="h-4 w-4" />
                          </Button>
                      </TooltipTrigger>
                      <TooltipContent><p>Zoom In</p></TooltipContent>
                  </Tooltip>
              </div>

              {/* Channel Selector */}
              <ToggleGroup type="single" value={activeChannel} onValueChange={(value: Channel) => value && onSetChannel(value)} className="bg-card rounded-lg border p-1 text-xs font-semibold">
                  <Tooltip><TooltipTrigger asChild><ToggleGroupItem value="rgba">RGBA</ToggleGroupItem></TooltipTrigger><TooltipContent><p>Show all channels</p></TooltipContent></Tooltip>
                  <Tooltip><TooltipTrigger asChild><ToggleGroupItem value="r" className="text-red-500 hover:text-red-500">R</ToggleGroupItem></TooltipTrigger><TooltipContent><p>Red channel</p></TooltipContent></Tooltip>
                  <Tooltip><TooltipTrigger asChild><ToggleGroupItem value="g" className="text-green-500 hover:text-green-500">G</ToggleGroupItem></TooltipTrigger><TooltipContent><p>Green channel</p></TooltipContent></Tooltip>
                  <Tooltip><TooltipTrigger asChild><ToggleGroupItem value="b" className="text-blue-500 hover:text-blue-500">B</ToggleGroupItem></TooltipTrigger><TooltipContent><p>Blue channel</p></TooltipContent></Tooltip>
                  <Tooltip><TooltipTrigger asChild><ToggleGroupItem value="a">A</ToggleGroupItem></TooltipTrigger><TooltipContent><p>Alpha channel</p></TooltipContent></Tooltip>
              </ToggleGroup>
          </div>
        </TooltipProvider>
      )}
    </div>
  );
}

    