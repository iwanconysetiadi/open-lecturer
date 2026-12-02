import React from 'react';
import type { LinearFit, PlotKind, ScientificDataset } from './dataUtils';
import { numericValue } from './dataUtils';
import { SERIES_COLORS } from './seriesPalette';

type PlotGeometry = {
  width: number;
  height: number;
  left: number;
  top: number;
  plotWidth: number;
  plotHeight: number;
};

const REGULAR: PlotGeometry = {
  width: 980,
  height: 560,
  left: 82,
  top: 34,
  plotWidth: 872,
  plotHeight: 464,
};

const COMPACT: PlotGeometry = {
  width: 440,
  height: 300,
  left: 46,
  top: 16,
  plotWidth: 380,
  plotHeight: 250,
};

type ChartPreviewProps = {
  dataset: ScientificDataset;
  xColumn: string;
  yColumns: string[];
  kind: PlotKind;
  showUncertainty: boolean;
  showFit: boolean;
  fits: Record<string, LinearFit | null>;
  xLabel: string;
  yLabel: string;
  emptyLabel: string;
  compact?: boolean;
};

/** Format a tick without scientific clutter; large and tiny spans switch to exponent notation. */
function formatTick(value: number, span: number): string {
  const magnitude = Math.abs(value);
  if (magnitude !== 0 && (magnitude >= 100000 || magnitude < 0.001)) return value.toExponential(1);
  const decimals = span >= 20 ? 0 : span >= 2 ? 1 : 2;
  return value.toFixed(decimals);
}

const ChartPreview: React.FC<ChartPreviewProps> = ({
  dataset,
  xColumn,
  yColumns,
  kind,
  showUncertainty,
  showFit,
  fits,
  xLabel,
  yLabel,
  emptyLabel,
  compact = false,
}) => {
  const geometry = compact ? COMPACT : REGULAR;
  const { width, height, left, top, plotWidth, plotHeight } = geometry;
  const usableRows = dataset.rows
    .map((row) => ({ row, x: numericValue(row[xColumn]) }))
    .filter(({ x }) => Number.isFinite(x));
  const values = yColumns.flatMap((column) =>
    usableRows.map(({ row }) => numericValue(row[column])).filter((value) => Number.isFinite(value))
  );
  if (showFit) {
    yColumns.forEach((column) => {
      const fit = fits[column];
      if (fit && usableRows.length) {
        const xValues = usableRows.map(({ x }) => x);
        values.push(fit.slope * Math.min(...xValues) + fit.intercept, fit.slope * Math.max(...xValues) + fit.intercept);
      }
    });
  }

  if (!usableRows.length || !values.length) {
    return (
      <div
        className={`flex h-full items-center justify-center text-13px text-t-tertiary ${compact ? 'min-h-160px' : 'min-h-240px'}`}
      >
        {emptyLabel}
      </div>
    );
  }

  const xValues = usableRows.map(({ x }) => x);
  const xMin = Math.min(...xValues);
  const xMax = Math.max(...xValues);
  const yMinRaw = Math.min(...values);
  const yMaxRaw = Math.max(...values);
  const yPadding = (yMaxRaw - yMinRaw || Math.abs(yMaxRaw) || 1) * 0.12;
  const yMin = Math.min(0, yMinRaw - yPadding);
  const yMax = yMaxRaw + yPadding;
  const xSpan = xMax - xMin || 1;
  const ySpan = yMax - yMin || 1;
  const xScale = (value: number) => left + ((value - xMin) / xSpan) * plotWidth;
  const yScale = (value: number) => top + plotHeight - ((value - yMin) / ySpan) * plotHeight;
  const yTickCount = compact ? 3 : 5;
  const xTickCount = compact ? 3 : 6;
  const tickFont = compact ? 11 : 11.5;

  const seriesFirstMean =
    yColumns
      .flatMap((column) =>
        usableRows
          .slice(0, Math.max(1, Math.ceil(usableRows.length / 4)))
          .map(({ row }) => numericValue(row[column]))
          .filter(Number.isFinite)
      )
      .reduce((sum, value, _, list) => sum + value / list.length, 0) || 0;
  const seriesLastMean =
    yColumns
      .flatMap((column) =>
        usableRows
          .slice(Math.floor((usableRows.length * 3) / 4))
          .map(({ row }) => numericValue(row[column]))
          .filter(Number.isFinite)
      )
      .reduce((sum, value, _, list) => sum + value / list.length, 0) || 0;
  const legendOnLeft = seriesLastMean >= seriesFirstMean;
  const legendWidth = Math.max(...yColumns.map((column) => column.length), 4) * 6.1 + 34;
  const legendHeight = yColumns.length * 18 + 14;
  const legendX = legendOnLeft ? left + 14 : left + plotWidth - legendWidth - 14;
  const legendY = top + 14;

  return (
    <svg
      className='block h-full w-full'
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio='xMidYMid meet'
      role='img'
      aria-label={`${yLabel} by ${xLabel}`}
    >
      {Array.from({ length: yTickCount + 1 }, (_, index) => {
        const value = yMin + (ySpan * index) / yTickCount;
        const y = yScale(value);
        return (
          <g key={`y-${index}`}>
            <line
              x1={left}
              x2={left + plotWidth}
              y1={y}
              y2={y}
              stroke='var(--bg-3)'
              strokeWidth='1'
              strokeDasharray='2 6'
            />
            <line x1={left - 4} x2={left} y1={y} y2={y} stroke='var(--bg-4)' strokeWidth='1' />
            <text
              x={left - 10}
              y={y + 4}
              textAnchor='end'
              className='fill-t-secondary'
              fontSize={tickFont}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {formatTick(value, ySpan)}
            </text>
          </g>
        );
      })}
      {Array.from({ length: xTickCount + 1 }, (_, index) => {
        const value = xMin + (xSpan * index) / xTickCount;
        const x = xScale(value);
        return (
          <g key={`x-${index}`}>
            <line x1={x} x2={x} y1={top + plotHeight} y2={top + plotHeight + 4} stroke='var(--bg-4)' strokeWidth='1' />
            <text
              x={x}
              y={top + plotHeight + 20}
              textAnchor='middle'
              className='fill-t-secondary'
              fontSize={tickFont}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {formatTick(value, xSpan)}
            </text>
          </g>
        );
      })}
      <line x1={left} x2={left} y1={top} y2={top + plotHeight} stroke='var(--bg-4)' strokeWidth='1' />
      <line
        x1={left}
        x2={left + plotWidth}
        y1={top + plotHeight}
        y2={top + plotHeight}
        stroke='var(--bg-4)'
        strokeWidth='1'
      />

      {yColumns.map((column, seriesIndex) => {
        const color = SERIES_COLORS[seriesIndex % SERIES_COLORS.length];
        const points = usableRows
          .map(({ row, x }) => ({ row, x: xScale(x), yValue: numericValue(row[column]) }))
          .filter(({ yValue }) => Number.isFinite(yValue))
          .map(({ row, x, yValue }) => ({ row, x, y: yScale(yValue), yValue }));

        if (kind === 'bar') {
          const groupWidth = plotWidth / Math.max(points.length, 1);
          const barWidth = Math.max(3, (groupWidth * 0.72) / Math.max(yColumns.length, 1));
          return (
            <g key={column}>
              {points.map((point, pointIndex) => (
                <rect
                  key={`${column}-${pointIndex}`}
                  x={point.x - groupWidth * 0.36 + seriesIndex * barWidth}
                  y={point.y}
                  width={Math.max(2, barWidth - 2)}
                  height={Math.max(1, top + plotHeight - point.y)}
                  rx='2'
                  fill={color}
                  opacity='0.88'
                />
              ))}
            </g>
          );
        }

        return (
          <g key={column}>
            {showFit && fits[column] ? (
              <line
                x1={xScale(xMin)}
                x2={xScale(xMax)}
                y1={yScale(fits[column]!.slope * xMin + fits[column]!.intercept)}
                y2={yScale(fits[column]!.slope * xMax + fits[column]!.intercept)}
                stroke={color}
                strokeWidth='1.6'
                strokeDasharray='6 4'
                opacity='0.72'
              />
            ) : null}
            {kind === 'line' && points.length > 1 ? (
              <polyline
                points={points.map((point) => `${point.x},${point.y}`).join(' ')}
                fill='none'
                stroke={color}
                strokeWidth='1.9'
                strokeLinecap='round'
                strokeLinejoin='round'
              />
            ) : null}
            {points.map((point, pointIndex) => {
              const errorColumn = dataset.columns.find((candidate) =>
                [`${column}_sd`, `${column}_se`, `${column}_err`, `${column} SD`, `${column} SE`].includes(candidate)
              );
              const error = showUncertainty && errorColumn ? Number(point.row[errorColumn]) : 0;
              const errorTop = yScale(point.yValue + (Number.isFinite(error) ? error : 0));
              const errorBottom = yScale(point.yValue - (Number.isFinite(error) ? error : 0));
              return (
                <g key={`${column}-${pointIndex}`}>
                  {error > 0 ? (
                    <>
                      <line
                        x1={point.x}
                        x2={point.x}
                        y1={errorTop}
                        y2={errorBottom}
                        stroke={color}
                        strokeWidth='1.2'
                        opacity='0.9'
                      />
                      <line
                        x1={point.x - 4}
                        x2={point.x + 4}
                        y1={errorTop}
                        y2={errorTop}
                        stroke={color}
                        strokeWidth='1.2'
                      />
                      <line
                        x1={point.x - 4}
                        x2={point.x + 4}
                        y1={errorBottom}
                        y2={errorBottom}
                        stroke={color}
                        strokeWidth='1.2'
                      />
                    </>
                  ) : null}
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={kind === 'scatter' ? 3.8 : 3.1}
                    fill={color}
                    stroke='var(--bg-base)'
                    strokeWidth='1.5'
                  />
                </g>
              );
            })}
          </g>
        );
      })}

      {!compact && yColumns.length ? (
        <g>
          <rect
            x={legendX}
            y={legendY}
            width={legendWidth}
            height={legendHeight}
            rx='3'
            fill='var(--bg-base)'
            fillOpacity='0.94'
            stroke='var(--bg-3)'
            strokeWidth='1'
          />
          {yColumns.map((column, index) => {
            const color = SERIES_COLORS[index % SERIES_COLORS.length];
            const itemY = legendY + 14 + index * 18;
            return (
              <g key={`legend-${column}`}>
                {kind === 'bar' ? (
                  <rect x={legendX + 10} y={itemY - 5} width='12' height='8' rx='1.5' fill={color} />
                ) : kind === 'scatter' ? (
                  <circle cx={legendX + 16} cy={itemY - 1} r='3.2' fill={color} />
                ) : (
                  <>
                    <line
                      x1={legendX + 10}
                      x2={legendX + 23}
                      y1={itemY - 1}
                      y2={itemY - 1}
                      stroke={color}
                      strokeWidth='1.9'
                    />
                    <circle cx={legendX + 16.5} cy={itemY - 1} r='2.4' fill={color} />
                  </>
                )}
                <text x={legendX + 28} y={itemY + 3} className='fill-t-secondary' fontSize='11'>
                  {column}
                </text>
              </g>
            );
          })}
        </g>
      ) : null}

      {!compact ? (
        <>
          <text x={left + plotWidth / 2} y={height - 16} textAnchor='middle' className='fill-t-secondary' fontSize='12'>
            {xLabel}
          </text>
          <text
            x='20'
            y={top + plotHeight / 2}
            transform={`rotate(-90 20 ${top + plotHeight / 2})`}
            textAnchor='middle'
            className='fill-t-secondary'
            fontSize='12'
          >
            {yLabel}
          </text>
        </>
      ) : null}
    </svg>
  );
};

export default ChartPreview;
