"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Moon, Sun, Laptop } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { type EditorSettings, type TextureFilter, type WorkspaceBackground } from './types';
import { Switch } from '../ui/switch';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from "@/components/ui/menubar";
import { useTheme } from 'next-themes';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { ToggleGroup, ToggleGroupItem } from '../ui/toggle-group';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { Separator } from '../ui/separator';
import { ScrollArea } from '../ui/scroll-area';

interface SpriteFlowHeaderProps {
  onImageImport: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onJsonImport: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onExportSprites: () => void;
  onExportJson: () => void;
  imageImportInputRef: React.RefObject<HTMLInputElement>;
  jsonImportInputRef: React.RefObject<HTMLInputElement>;
  editorSettings: EditorSettings;
  onSettingsChange: (settings: Partial<EditorSettings>) => void;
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
    { keys: ['Del / Backspace'], description: 'Delete Selected Sprite' },
]

export function SpriteFlowHeader({
  onImageImport,
  onJsonImport,
  onExportSprites,
  onExportJson,
  imageImportInputRef,
  jsonImportInputRef,
  editorSettings,
  onSettingsChange,
  imageLoaded
}: SpriteFlowHeaderProps) {
  const { theme, setTheme } = useTheme();
  const [helpOpen, setHelpOpen] = React.useState(false);

  const openLink = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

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
        <div className="flex items-center gap-2">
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
                    <SheetTrigger asChild>
                        <MenubarTrigger>Settings</MenubarTrigger>
                    </SheetTrigger>
                </MenubarMenu>
            </Menubar>
        </div>
        
        <div className="flex items-center gap-2">
           <Sheet>
            <Menubar className='border-none shadow-none'>
                 <MenubarMenu>
                    <MenubarTrigger onClick={() => openLink('https://forms.office.com/r/RBBsZBAFwb')}>Feedback</MenubarTrigger>
                </MenubarMenu>
                <MenubarMenu>
                    <MenubarTrigger>Help</MenubarTrigger>
                    <MenubarContent>
                    <MenubarItem onClick={() => setHelpOpen(true)}>
                        Keyboard Shortcuts
                    </MenubarItem>
                    <MenubarItem onClick={() => openLink('https://forms.office.com/r/FHTVUiuPFh')}>
                        Report a Bug
                    </MenubarItem>
                    </MenubarContent>
                </MenubarMenu>
            </Menubar>
            <SheetContent className="flex flex-col">
                <SheetHeader>
                <SheetTitle>Settings</SheetTitle>
                </SheetHeader>
                <ScrollArea className="flex-1 pr-6">
                  <div className="grid gap-6 py-6">
                  <div className="grid gap-4">
                      <Label className="text-sm font-medium">Appearance</Label>
                      <div className="grid gap-4">
                          <Label className="text-xs text-muted-foreground">Theme</Label>
                          <TooltipProvider>
                          <ToggleGroup type="single" value={theme} onValueChange={(value) => value && setTheme(value)} className="grid grid-cols-3 gap-2">
                              <Tooltip>
                                  <TooltipTrigger asChild>
                                      <ToggleGroupItem value="light" aria-label="Light theme">
                                          <Sun className="h-5 w-5" />
                                      </ToggleGroupItem>
                                  </TooltipTrigger>
                                  <TooltipContent><p>Light</p></TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                  <TooltipTrigger asChild>
                                      <ToggleGroupItem value="dark" aria-label="Dark theme">
                                          <Moon className="h-5 w-5" />
                                      </ToggleGroupItem>
                                  </TooltipTrigger>
                                  <TooltipContent><p>Dark</p></TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                  <TooltipTrigger asChild>
                                      <ToggleGroupItem value="system" aria-label="System theme">
                                          <Laptop className="h-5 w-5" />
                                      </ToggleGroupItem>
                                  </TooltipTrigger>
                                  <TooltipContent><p>System</p></TooltipContent>
                              </Tooltip>
                          </ToggleGroup>
                          </TooltipProvider>
                      </div>
                  </div>
                  <Separator />
                  <div className="grid gap-4">
                      <Label className="text-sm font-medium">Editor</Label>
                      <div className="flex items-center justify-between">
                      <Label className='text-xs text-muted-foreground'>Show Pixel Grid</Label>
                      <Switch 
                          checked={editorSettings.showGrid}
                          onCheckedChange={(checked) => onSettingsChange({ showGrid: checked })}
                      />
                      </div>
                      <div className="grid gap-4">
                          <Label className="text-xs text-muted-foreground">Texture Filtering</Label>
                          <RadioGroup 
                          value={editorSettings.textureFilter} 
                          onValueChange={(value) => onSettingsChange({ textureFilter: value as TextureFilter })}
                          className="text-sm"
                          >
                              <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="point" id="r1" />
                                  <Label htmlFor="r1" className="font-normal">Point (Pixelated)</Label>
                              </div>
                              <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="bilinear" id="r2" />
                                  <Label htmlFor="r2" className="font-normal">Bilinear (Smooth)</Label>
                              </div>
                          </RadioGroup>
                      </div>
                      <div className="grid gap-4">
                          <Label className="text-xs text-muted-foreground">Image Background</Label>
                          <RadioGroup 
                          value={editorSettings.workspaceBackground} 
                          onValueChange={(value) => onSettingsChange({ workspaceBackground: value as WorkspaceBackground })}
                          className="text-sm"
                          >
                              <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="transparent" id="bg-transparent" />
                                  <Label htmlFor="bg-transparent" className="font-normal flex items-center gap-2">
                                  <div className="h-4 w-4 rounded-sm checkerboard border"/>
                                  Transparent
                                  </Label>
                              </div>
                              <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="white" id="bg-white" />
                                  <Label htmlFor="bg-white" className="font-normal flex items-center gap-2">
                                  <div className="h-4 w-4 rounded-sm bg-white border"/>
                                  White
                                  </Label>
                              </div>
                              <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="black" id="bg-black" />
                                  <Label htmlFor="bg-black" className="font-normal flex items-center gap-2">
                                  <div className="h-4 w-4 rounded-sm bg-black border"/>
                                  Black
                                  </Label>
                              </div>
                          </RadioGroup>
                      </div>
                      <div className="grid gap-4">
                      <Label className="text-xs text-muted-foreground">Hover Colors</Label>
                      <div className='flex items-center justify-between'>
                          <Label htmlFor="unlocked-hover-color" className='text-xs font-normal'>Unlocked</Label>
                          <div className='relative'>
                          <Input 
                              id="unlocked-hover-color" 
                              type="text" 
                              className="w-32 h-8 pr-10" 
                              value={editorSettings.unlockedHoverColor}
                              onChange={(e) => onSettingsChange({ unlockedHoverColor: e.target.value })}
                          />
                          <Input 
                              type="color" 
                              className="absolute top-1 right-1 h-6 w-8 p-0 border-none bg-transparent cursor-pointer"
                              value={editorSettings.unlockedHoverColor.slice(0, 7)}
                              onChange={(e) => onSettingsChange({ unlockedHoverColor: e.target.value + editorSettings.unlockedHoverColor.slice(7) })}
                          />
                          </div>
                      </div>
                      <div className='flex items-center justify-between'>
                          <Label htmlFor="locked-hover-color" className='text-xs font-normal'>Locked</Label>
                          <div className='relative'>
                          <Input 
                              id="locked-hover-color" 
                              type="text" 
                              className="w-32 h-8 pr-10" 
                              value={editorSettings.lockedHoverColor}
                              onChange={(e) => onSettingsChange({ lockedHoverColor: e.target.value })}
                          />
                          <Input 
                              type="color" 
                              className="absolute top-1 right-1 h-6 w-8 p-0 border-none bg-transparent cursor-pointer"
                              value={editorSettings.lockedHoverColor.slice(0, 7)}
                              onChange={(e) => onSettingsChange({ lockedHoverColor: e.target.value + editorSettings.lockedHoverColor.slice(7) })}
                          />
                          </div>
                      </div>
                      </div>
                  </div>
                  </div>
                </ScrollArea>
            </SheetContent>
            </Sheet>
        </div>
        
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
