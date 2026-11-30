/** One entry per line in a text box <-> an array. */
export const toLines = (items: string[]): string => items.join('\n');

export const fromLines = (value: string): string[] =>
  value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);