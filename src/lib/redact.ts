/** Removes email addresses and phone numbers. Names, addresses and links are NOT removed. */
export function redact(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email removed]")
    .replace(/(?<![\w/])\+?\(?\d[\d ().-]{8,}\d(?![\w/])/g, (match) => {
      const digits = match.replace(/\D/g, "").length;
      const yearRange = /\b(19|20)\d\d\s*-\s*(19|20)\d\d\b/.test(match);
      return digits >= 10 && digits <= 15 && !yearRange ? "[phone removed]" : match;
    });
}
