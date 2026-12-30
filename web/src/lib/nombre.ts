/** « 1 page », « 2 pages ». */
export const denombrer = (total: number, nom: string) => `${total.toLocaleString("fr-FR")} ${nom}${total > 1 ? "s" : ""}`;
