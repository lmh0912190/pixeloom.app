'use client';

import { useState, useCallback, useRef } from 'react';
import type { MosaicSnapshot, MosaicBlock } from '@mosaic/shared';
import { GRID_COLS, GRID_ROWS } from '@mosaic/shared';
import { Tooltip } from './Tooltip';

interface Props {
  snapshot: MosaicSnapshot;
  onOpenTileClick?: () => void;
}

interface HoverState {
  blockId: string | null;
  block: MosaicBlock | null;
  mouseX: number;
  mouseY: number;
}

export function MosaicGrid({ snapshot, onOpenTileClick }: Props) {
  const [hover, setHover] = useState<HoverState>({ blockId: null, block: null, mouseX: 0, mouseY: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const { cells, blocks, grid, theme } = snapshot;

  // Build lookup map: "x,y" -> cell index
  const cellMap = new Map<string, (typeof cells)[0]>();
  for (const cell of cells) {
    cellMap.set(`${cell.x},${cell.y}`, cell);
  }

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const cellW = rect.width / grid.cols;
    const cellH = rect.height / grid.rows;
    const gx = Math.floor((e.clientX - rect.left) / cellW);
    const gy = Math.floor((e.clientY - rect.top) / cellH);
    const cell = cellMap.get(`${gx},${gy}`);

    if (cell?.b) {
      const block = blocks[cell.b];
      if (hover.blockId !== cell.b) {
        setHover({ blockId: cell.b, block: block || null, mouseX: e.clientX, mouseY: e.clientY });
      } else {
        setHover(h => ({ ...h, mouseX: e.clientX, mouseY: e.clientY }));
      }
    } else if (hover.blockId !== null) {
      setHover({ blockId: null, block: null, mouseX: 0, mouseY: 0 });
    }
  }, [cellMap, blocks, hover.blockId, grid]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const cellW = rect.width / grid.cols;
    const cellH = rect.height / grid.rows;
    const gx = Math.floor((e.clientX - rect.left) / cellW);
    const gy = Math.floor((e.clientY - rect.top) / cellH);
    const cell = cellMap.get(`${gx},${gy}`);

    if (cell?.b) {
      const block = blocks[cell.b];
      if (block?.ad?.url) {
        window.open(`https://${block.ad.url}`, '_blank', 'noopener,noreferrer');
      }
    } else if (cell) {
      onOpenTileClick?.();
    }
  }, [cellMap, blocks, grid, onOpenTileClick]);

  const handleMouseLeave = useCallback(() => {
    setHover({ blockId: null, block: null, mouseX: 0, mouseY: 0 });
  }, []);

  return (
    <div style={{ position: 'relative' }}>
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${grid.cols}, 1fr)`,
          maxWidth: '1400px',
          margin: '0 auto',
          borderRadius: '8px',
          overflow: 'hidden',
          cursor: 'crosshair',
          aspectRatio: `${grid.cols}/${grid.rows}`,
          width: '100%',
        }}
      >
        {cells.map((cell) => {
          const isHighlightedBlock = hover.blockId && cell.b === hover.blockId;
          const isDimmed = hover.blockId && !isHighlightedBlock;

          return (
            <div
              key={`${cell.x}-${cell.y}`}
              style={{
                backgroundColor: cell.c,
                transition: 'filter 0.15s, opacity 0.15s, transform 0.2s cubic-bezier(0.34,1.56,0.64,1)',
                filter: isHighlightedBlock ? 'brightness(1.25)' : 'none',
                opacity: isDimmed ? 0.75 : 1,
                transform: isHighlightedBlock ? 'scale(1.1)' : 'none',
                position: 'relative',
                zIndex: isHighlightedBlock ? 10 : 1,
              }}
            />
          );
        })}
      </div>

      {hover.block && (
        <Tooltip
          block={hover.block}
          mouseX={hover.mouseX}
          mouseY={hover.mouseY}
          accent={theme.accent}
        />
      )}
    </div>
  );
}
