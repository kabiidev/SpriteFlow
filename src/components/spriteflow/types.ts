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

export type SliceType = 'none' | 'grid-by-cell-size' | 'grid-by-cell-count';

export type SliceConfig = {
  type: SliceType;
  cellWidth: number;
  cellHeight: number;
  columnCount: number;
  rowCount: number;
  offsetX: number;
  offsetY: number;
  paddingX: number;
  paddingY: number;
}
