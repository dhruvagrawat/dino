import type { PixelMatrix } from "@/lib/pixels";

export interface Palette {
  X: string; // body
  A?: string; // accent
  E?: string; // eye glow
  D?: string; // visor / dark
  O?: string; // outline
}

export const OUTLINE = "#120e24";
export const VISOR = "#231b4a";

/** Renders a game sprite matrix as crisp SVG rects (one rect per horizontal run). */
export function PixelArt({
  matrix,
  palette,
  px = 6,
  className = "",
  title,
}: {
  matrix: PixelMatrix;
  palette: Palette;
  px?: number;
  className?: string;
  title?: string;
}) {
  const colors: Record<string, string | undefined> = {
    X: palette.X,
    A: palette.A ?? palette.X,
    E: palette.E ?? palette.A ?? "#fff",
    D: palette.D ?? VISOR,
    O: palette.O ?? OUTLINE,
  };
  const rects: React.ReactNode[] = [];
  matrix.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === ".") {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      const fill = colors[ch];
      if (fill) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={end - x} height={1.02} fill={fill} />);
      x = end;
    }
  });
  const w = matrix[0].length;
  const h = matrix.length;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w * px}
      height={h * px}
      className={className}
      shapeRendering="crispEdges"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {rects}
    </svg>
  );
}
