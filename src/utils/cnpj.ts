export function normalizeCnpj(value: string) {
  const input = value.trim();
  const format =
    /^(?:[0-9A-Z]{12}[0-9]{2}|[0-9A-Z]{2}\.[0-9A-Z]{3}\.[0-9A-Z]{3}\/[0-9A-Z]{4}-[0-9]{2})$/i;
  if (!format.test(input)) return;
  const cnpj = input.toUpperCase().replace(/[./-]/g, "");
  if (/^(\d)\1+$/.test(cnpj)) return;

  const digit = (base: string) => {
    let weight = base.length - 7;
    let sum = 0;
    for (const character of base) {
      sum += (character.charCodeAt(0) - 48) * weight--;
      if (weight < 2) weight = 9;
    }
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };

  if (
    digit(cnpj.slice(0, 12)) === Number(cnpj[12]) &&
    digit(cnpj.slice(0, 13)) === Number(cnpj[13])
  )
    return cnpj;
}
