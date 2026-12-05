export type InkPoint = {
  x: number;
  y: number;
  p?: number;
  t?: number;
};

export type InkStroke = {
  points: InkPoint[];
  color: string;
  width: number;
};

export type InkPayload = {
  version: 1;
  strokes: InkStroke[];
};

export type InkNotebook = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  page_count?: number;
};

export type InkPage = {
  id: string;
  notebook_id: string;
  page_index: number;
  title: string;
  strokes_json: string;
  created_at: string;
  updated_at: string;
};

export function emptyInk(): InkPayload {
  return { version: 1, strokes: [] };
}
