export function plural(quantos: number, um: string, varios: string): string {
  return quantos === 1 ? um : varios;
}
