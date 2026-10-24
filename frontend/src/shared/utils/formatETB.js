export function formatETB(amount) {
  const val = Number(amount) || 0;
  return `${val.toFixed(2)} ETB`;
}
