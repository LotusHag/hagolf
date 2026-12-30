/** Places down a board, 1, 2, 3: a row `level` with the one above it shares its place, and both are `tied`. */
export function placed(rows, level) {
  rows.forEach((x, i) => { x.place = i && level(x, rows[i - 1]) ? rows[i - 1].place : i + 1; });
  for (const x of rows) x.tied = rows.filter(y => y.place === x.place).length > 1;
  return rows;
}
