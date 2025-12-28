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
};

export type TextureFilter = 'point' | 'bilinear';

export type EditorSettings = {
  textureFilter: TextureFilter;
  borderWidth: number;
  handleSize: number;
  pivotSize: number;
  showGrid: boolean;
};

export type Tool = 'select' | 'pan';

export type Channel = 'rgba' | 'r' | 'g' | 'b' | 'a';
