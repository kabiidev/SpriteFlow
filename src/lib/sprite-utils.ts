"use client";

import { type Sprite, type Rect, type PivotPreset } from '@/components/sprite-weaver/types';

export function getPivotCoords(preset: PivotPreset, rect: Rect): { x: number; y: number } {
  const { width, height } = rect;
  switch (preset) {
    case 'topLeft': return { x: 0, y: 0 };
    case 'topCenter': return { x: width / 2, y: 0 };
    case 'topRight': return { x: width, y: 0 };
    case 'centerLeft': return { x: 0, y: height / 2 };
    case 'center': return { x: width / 2, y: height / 2 };
    case 'centerRight': return { x: width, y: height / 2 };
    case 'bottomLeft': return { x: 0, y: height };
    case 'bottomCenter': return { x: width / 2, y: height };
    case 'bottomRight': return { x: width, y: height };
    default: return { x: 0, y: 0 };
  }
}

export async function exportSprites(
  image: HTMLImageElement,
  sprites: Sprite[],
  pixelsPerUnit: number
): Promise<void> {
  for (const sprite of sprites) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    canvas.width = sprite.rect.width;
    canvas.height = sprite.rect.height;

    ctx.drawImage(
      image,
      sprite.rect.x,
      sprite.rect.y,
      sprite.rect.width,
      sprite.rect.height,
      0,
      0,
      sprite.rect.width,
      sprite.rect.height
    );

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${sprite.name}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}
