// Surface definition interface
export interface SurfaceDef {
  id: string;
  name: string;
  rangeX: [number, number];
  rangeY: [number, number];
  fn: (x: number, y: number) => number;
  grad?: (x: number, y: number) => [number, number]; // analytical gradient; FD used if absent
  pathology: string;
  notes: string;
}
