"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Cog, HelpCircle, Moon, Sun, Laptop } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog"
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { type EditorSettings, type TextureFilter } from './types';
import { Switch } from '../ui/switch';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
  MenubarSub,
  MenubarSubTrigger,
  MenubarSubContent,
} from "@/components/ui/menubar";
import { useTheme } from 'next-themes';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

interface SpriteWeaverHeaderProps {
  onImageImport: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onJsonImport: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onExportSprites: () => void;
  onExportJson: () => void;
  imageImportInputRef: React.RefObject<HTMLInputElement>;
  jsonImportInputRef: React.RefObject<HTMLInputElement>;
  editorSettings: EditorSettings;
  onSettingsChange: (settings: Partial<EditorSettings>) => void;
  imageInfo: { name: string; size: number; width: number; height: number } | null;
  imageLoaded: boolean;
}

const shortcuts = [
    { keys: ['Ctrl', 'O'], description: 'Import Spritesheet' },
    { keys: ['Ctrl', 'S'], description: 'Export Selected Sprites' },
    { keys: ['Ctrl', 'E'], description: 'Export JSON Data' },
    { keys: ['V'], description: 'Select Tool' },
    { keys: ['H'], description: 'Pan Tool' },
    { keys: ['Space (hold)'], description: 'Temporarily use Pan Tool' },
    { keys: ['Mouse Wheel'], description: 'Zoom In / Out' },
    { keys: ['Middle-click', 'Drag'], description: 'Pan Workspace' },
]

export function SpriteWeaverHeader({
  onImageImport,
  onJsonImport,
  onExportSprites,
  onExportJson,
  imageImportInputRef,
  jsonImportInputRef,
  editorSettings,
  onSettingsChange,
  imageLoaded
}: SpriteWeaverHeaderProps) {
  const { setTheme } = useTheme();
  const [helpOpen, setHelpOpen] = React.useState(false);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card px-4 md:px-6">
        <input
          type="file"
          ref={imageImportInputRef}
          onChange={onImageImport}
          accept="image/png, image/jpeg"
          className="hidden"
        />
        <input
          type="file"
          ref={jsonImportInputRef}
          onChange={onJsonImport}
          accept="application/json"
          className="hidden"
        />
        <Menubar className='border-none shadow-none'>
          <MenubarMenu>
            <MenubarTrigger>File</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onClick={() => imageImportInputRef.current?.click()}>
                Import Spritesheet <MenubarShortcut>Ctrl+O</MenubarShortcut>
              </MenubarItem>
              <MenubarItem onClick={() => jsonImportInputRef.current?.click()} disabled={!imageLoaded}>
                Import JSON
              </MenubarItem>
              <MenubarSeparator />
              <MenubarItem onClick={onExportSprites} disabled={!imageLoaded}>
                Export Sprites <MenubarShortcut>Ctrl+S</MenubarShortcut>
              </MenubarItem>
              <MenubarItem onClick={onExportJson} disabled={!imageLoaded}>
                Export JSON <MenubarShortcut>Ctrl+E</MenubarShortcut>
              </MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger>Help</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onClick={() => setHelpOpen(true)}>
                Keyboard Shortcuts
              </MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon">
              <Cog className="h-4 w-4" />
            </Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Settings</SheetTitle>
            </SheetHeader>
            <div className="grid gap-6 py-6">
              <div className="flex items-center justify-between">
                <Label>Show Pixel Grid</Label>
                <Switch 
                  checked={editorSettings.showGrid}
                  onCheckedChange={(checked) => onSettingsChange({ showGrid: checked })}
                />
              </div>
              <div className="grid gap-4">
                  <Label>Texture Filtering</Label>
                  <RadioGroup 
                    value={editorSettings.textureFilter} 
                    onValueChange={(value) => onSettingsChange({ textureFilter: value as TextureFilter })}
                  >
                      <div className="flex items-center space-x-2">
                          <RadioGroupItem value="point" id="r1" />
                          <Label htmlFor="r1">Point (Pixelated)</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                          <RadioGroupItem value="bilinear" id="r2" />
                          <Label htmlFor="r2">Bilinear (Smooth)</Label>
                      </div>
                  </RadioGroup>
              </div>
              <div className="grid gap-4">
                  <Label>Theme</Label>
                    <Menubar className='border-none shadow-none p-0 h-auto bg-transparent'>
                        <MenubarMenu>
                            <MenubarTrigger className='border w-full'>Select Theme</MenubarTrigger>
                            <MenubarContent>
                                <MenubarItem onClick={() => setTheme("light")}>
                                    <Sun className="mr-2 h-4 w-4" />
                                    <span>Light</span>
                                </MenubarItem>
                                <MenubarItem onClick={() => setTheme("dark")}>
                                    <Moon className="mr-2 h-4 w-4" />
                                    <span>Dark</span>
                                </MenubarItem>
                                <MenubarItem onClick={() => setTheme("system")}>
                                    <Laptop className="mr-2 h-4 w-4" />
                                    <span>System</span>
                                </MenubarItem>
                            </MenubarContent>
                        </MenubarMenu>
                    </Menubar>
              </div>
            </div>
          </SheetContent>
        </Sheet>
        
        <AlertDialog open={helpOpen} onOpenChange={setHelpOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                <AlertDialogTitle>Keyboard Shortcuts</AlertDialogTitle>
                <AlertDialogDescription>
                    Boost your productivity with these shortcuts.
                </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="max-h-[60vh] overflow-y-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                            <TableHead>Command</TableHead>
                            <TableHead className="text-right">Shortcut</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {shortcuts.map(shortcut => (
                            <TableRow key={shortcut.description}>
                                <TableCell>{shortcut.description}</TableCell>
                                <TableCell className="text-right">
                                    <div className="flex items-center justify-end gap-1">
                                        {shortcut.keys.map(key => (
                                            <kbd key={key} className="pointer-events-none inline-flex h-6 select-none items-center gap-1 rounded border bg-muted px-2 font-mono text-[12px] font-medium text-muted-foreground opacity-100">
                                                {key}
                                            </kbd>
                                        ))}
                                    </div>
                                </TableCell>
                            </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                <AlertDialogFooter>
                <AlertDialogCancel>Close</AlertDialogCancel>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </header>
  );
}
