export function limparIsbn(s: string): string {
  return s.replace(/[^0-9Xx]/g, "").toUpperCase();
}

/** Parece um ISBN digitado (10 ou 13 caracteres, com ou sem hífens). */
export function pareceIsbn(s: string): boolean {
  const l = limparIsbn(s);
  return (l.length === 10 || l.length === 13) && /^[0-9]{9}[0-9X]$|^[0-9]{13}$/.test(l);
}

export function isbn10Para13(isbn10: string): string | undefined {
  const l = limparIsbn(isbn10);
  if (l.length !== 10) return undefined;
  const base = "978" + l.slice(0, 9);
  let soma = 0;
  for (let i = 0; i < 12; i++) soma += Number(base[i]) * (i % 2 === 0 ? 1 : 3);
  return base + ((10 - (soma % 10)) % 10);
}

/** Forma canônica para comparar edições entre fontes: sempre ISBN-13. */
export function isbn13(s: string | undefined): string | undefined {
  if (!s) return undefined;
  const l = limparIsbn(s);
  if (l.length === 13) return l;
  if (l.length === 10) return isbn10Para13(l);
  return undefined;
}
