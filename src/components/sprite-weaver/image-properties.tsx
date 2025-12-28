
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileImage } from 'lucide-react';
import type { ImageInfo } from './main';

interface ImagePropertiesPanelProps {
  imageInfo: ImageInfo;
  imageSize: { width: number; height: number };
}

function formatBytes(bytes: number, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}


export function ImagePropertiesPanel({ imageInfo, imageSize }: ImagePropertiesPanelProps) {
  if (!imageInfo) {
    return (
        <Card className="w-80 rounded-none border-t-0 border-l-0 border-r-0">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <FileImage className="h-5 w-5" />
                    Image Properties
                </CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground">No image loaded.</p>
            </CardContent>
        </Card>
    )
  }

  return (
    <Card className="w-80 rounded-none border-t-0 border-l-0 border-r-0">
        <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
                <FileImage className="h-5 w-5" />
                Image Properties
            </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm">
            <div className="flex justify-between">
                <span className="text-muted-foreground">Name</span>
                <span className="font-medium truncate">{imageInfo.name}</span>
            </div>
            <div className="flex justify-between">
                <span className="text-muted-foreground">Dimensions</span>
                <span className="font-medium">{imageSize.width} x {imageSize.height}</span>
            </div>
            <div className="flex justify-between">
                <span className="text-muted-foreground">Size</span>
                <span className="font-medium">{formatBytes(imageInfo.size)}</span>
            </div>
        </CardContent>
    </Card>
  );
}
