export type Rect = { x: number; y: number; width: number; height: number };

export type PivotPreset =
  | 'topLeft' | 'topCenter' | 'topRight'
  | 'centerLeft' | 'center' | 'centerRight'
  | 'bottomLeft' | 'bottomCenter' | 'bottomRight';

export type Sprite = {
  id: string;
  name: string;
  rect: Rect;
  pivot: { x: number; y: number };
  locked: boolean;
};

export type TextureFilter = 'point' | 'bilinear';
export type WorkspaceBackground = 'transparent' | 'white' | 'black';

export type EditorSettings = {
  textureFilter: TextureFilter;
  showGrid: boolean;
  workspaceBackground: WorkspaceBackground;
  unlockedHoverColor: string;
  lockedHoverColor: string;
};

export type Tool = 'select' | 'pan';

export type Channel = 'rgba' | 'r' | 'g' | 'b' | 'a';

export type SliceType = 'normal' | 'count' | 'size';

export type SliceConfig = {
  type: SliceType;
  cols: number;
  rows: number;
  offsetX: number;
  offsetY: number;
  paddingX: number;
  paddingY: number;
  cellWidth: number;
  cellHeight: number;
}
