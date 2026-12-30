export type Matrice = [number, number, number, number, number, number];
export type Plage = { x: number; y: number; l: number; h: number };

export const IDENTITE: Matrice = [1, 0, 0, 1, 0, 0];

export const composer = ([a, b, c, d, e, f]: Matrice, [g, h, i, j, k, l]: Matrice): Matrice => [
  a * g + c * h,
  b * g + d * h,
  a * i + c * j,
  b * i + d * j,
  a * k + c * l + e,
  b * k + d * l + f,
];

export const appliquer = ([a, b, c, d, e, f]: Matrice, x: number, y: number): [number, number] => [a * x + c * y + e, b * x + d * y + f];

export function encadrer(points: [number, number][]): Plage {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, l: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
