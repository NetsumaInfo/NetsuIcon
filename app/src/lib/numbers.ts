/**
 * Writes the decimal numbers of a text the way a language writes them: `2.914` is `2,914` and `57%` is `57 %` in French. Only a
 * number standing alone is changed: the digits of an id (`p1.translate`, `v1.2`) and of a colour stay as they are.
 */
export function localNumbers(text: string, language: string): string {
  const format = new Intl.NumberFormat(language, { maximumFractionDigits: 3, useGrouping: false });
  const written = text.replace(/(?<![\w#.])\d+\.\d+(?!\w|\.\w)/g, (number) => format.format(Number(number)));
  // French keeps a number and its % together, with a space that never breaks.
  return language.startsWith('fr') ? written.replace(/(\d)%/g, '$1\u00a0%') : written;
}
