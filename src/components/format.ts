export function toFaNumber(value: number) {
  return new Intl.NumberFormat("fa-IR").format(value);
}
