// The numbers under a list: the first page, the last, and the ones around the open one. A gap of one page is that page.
export function pageNumbers(page: number, pages: number): (number | "before" | "after")[] {
  const from = page <= 4 ? 2 : page >= pages - 3 ? Math.max(2, pages - 4) : page - 1;
  const to = page <= 4 ? Math.min(pages - 1, 5) : page >= pages - 3 ? pages - 1 : page + 1;
  const out: (number | "before" | "after")[] = [1];
  if (from === 3) out.push(2);
  else if (from > 3) out.push("before");
  for (let each = from; each <= to; each++) out.push(each);
  if (to === pages - 2) out.push(pages - 1);
  else if (to < pages - 2) out.push("after");
  if (pages > 1) out.push(pages);
  return out;
}
