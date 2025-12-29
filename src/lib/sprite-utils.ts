"use client";

import { type Sprite, type Rect, type PivotPreset } from '@/components/sprite-weaver/types';
import JSZip from 'jszip';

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

async function getSpriteBlob(image: HTMLImageElement, sprite: Sprite): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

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

  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportSprites(
  image: HTMLImageElement,
  sprites: Sprite[]
): Promise<void> {

  if (sprites.length === 1) {
    const sprite = sprites[0];
    const blob = await getSpriteBlob(image, sprite);
    if (blob) {
      downloadBlob(blob, `${sprite.name}.png`);
    }
  } else if (sprites.length > 1) {
    const zip = new JSZip();
    for (const sprite of sprites) {
      const blob = await getSpriteBlob(image, sprite);
      if (blob) {
        zip.file(`${sprite.name}.png`, blob);
      }
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, 'sprites.zip');
  }
}
