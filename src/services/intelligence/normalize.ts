/** Deliberately small aliases. Roman Tamil has no single spelling standard; never collapse
 * negation, tense, person, or vowel length just to improve a rule hit. */
const aliases: Record<string, string> = {
  naanu: 'naan',
  neenga: 'neenga', nenga: 'neenga',
  illai: 'illa',
  pannuren: 'panren', panraen: 'panren',
  kedaicha: 'kedacha', kidaicha: 'kedacha',
  kandipa: 'kandippa',
  yaru: 'yaaru',
  daa: 'da',
  seri: 'seri',
  jeicha: 'jeicha', jeyicha: 'jeicha',
  varuvaanga: 'varuvaanga', varuvanga: 'varuvaanga',
};

export function normalizeMessage(input: string): string {
  const lower = input.normalize('NFKC').toLocaleLowerCase('en')
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, ' ');
  const withoutNoise = lower.split(/(@[\p{L}\p{M}\p{N}_]+)/gu).map(part => part.startsWith('@') ? part : part
    // Keep punctuation and emoji as boundaries and evidence. Collapse only obvious
    // expressive repetitions, leaving ordinary doubles (panna, illa) intact.
    .replace(/([a-z])\1{2,}/g, '$1$1')
    .replace(/[^\p{L}\p{M}\p{N}'"?!.,:;()\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\uFE0F\s]/gu, ' ')).join('')
    .replace(/\s+/g, ' ').trim();
  const tanglishContext = /\b(?:naan|nee|neenga|panna|pannuren|panren|tharen|da|daa|enna|yaaru|idhu|illa|mudiyuma)\b/.test(withoutNoise);
  return withoutNoise.replace(/\b[a-z]+\b/g, (token, offset: number, full: string) => {
    if (full[offset - 1] === '@') return token;
    if (tanglishContext && token === 'nan') return 'naan';
    if (tanglishContext && token === 'ni') return 'nee';
    if (tanglishContext && token === 'ila') return 'illa';
    if (tanglishContext && token === 'sari') return 'seri';
    return aliases[token] ?? token;
  });
}

export function tokenizeMessage(normalized: string): string[] {
  return normalized.match(/@[\p{L}\p{M}\p{N}_]+|[\p{L}\p{M}\p{N}]+(?:'[\p{L}\p{M}\p{N}]+)?|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200d\p{Extended_Pictographic})*/gu) ?? [];
}
