type SeatPosition = { gridColumn: number; gridRow: number };

/** Distributes members around the perimeter while reserving the center for the brief. */
export function roomLayout(count: number): { columns: number; rows: number; seats: SeatPosition[] } {
  const columns = count <= 8 ? 3 : 5;
  const rows = Math.max(3, Math.ceil((count - columns * 2) / 2) + 2);
  const perimeter: SeatPosition[] = [];
  for (let column = 1; column <= columns; column++) perimeter.push({ gridColumn: column, gridRow: 1 });
  for (let row = 2; row <= rows; row++) perimeter.push({ gridColumn: columns, gridRow: row });
  for (let column = columns - 1; column >= 1; column--) perimeter.push({ gridColumn: column, gridRow: rows });
  for (let row = rows - 1; row >= 2; row--) perimeter.push({ gridColumn: 1, gridRow: row });
  const offset = Math.floor(columns / 2);
  return {
    columns,
    rows,
    seats: Array.from(
      { length: count },
      (_, index) => perimeter[(offset + Math.floor((index * perimeter.length) / count)) % perimeter.length]
    ),
  };
}
