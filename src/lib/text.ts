// Joins the last two words of a sentence with a no-break space, so a paragraph never ends on a
// lone word at any width. For copy kept in arrays; write `&nbsp;` by hand in static markup.
export const keepLast = (s: string): string => s.replace(/ (\S+)$/, " $1");
