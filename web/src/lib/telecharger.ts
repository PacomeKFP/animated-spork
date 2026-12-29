export function telecharger(data: Blob, filename: string) {
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(data);
  lien.download = filename;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 10_000);
}
