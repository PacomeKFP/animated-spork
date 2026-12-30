const MOIS = "janv|f[ée]vr|mars|avr|mai|juin|juil|ao[ûu]t|sept|oct|nov|d[ée]c|jan|feb|mar|apr|may|june?|july?|aug|sep|dec";
const DATES = new RegExp(`\\b(19|20)\\d{2}\\b|pr[ée]sent|aujourd|en cours|actuel|since|depuis|\\b(${MOIS})[a-zéû]*\\.?\\b`, "i");
const TITRES = [
  "profil|[àa] propos|pr[ée]sentation|r[ée]sum[ée]|objectifs?|accroche|exp[ée]riences?|parcours|formations?|[ée]tudes|dipl[ôo]mes?|cursus|comp[ée]tences?",
  "aptitudes|savoir|langues?|projets?|r[ée]alisations|certifications?|centres? d.int[ée]r|loisirs|int[ée]r[êe]ts|atouts|qualit[ée]s|soft|hard skills|skills|outils",
  "logiciels|informatique|technologies|engagements?|b[ée]n[ée]volat|vie associative|associati|r[ée]f[ée]rences|publications?|distinctions?|prix|contacts?",
  "coordonn[ée]es|infos?|informations?|activit[ée]s|summary|about|education|work|professional|experience|employment|projects?|languages?|interests?|hobbies",
  "certificates?|awards|volunteer|leadership|achievements|extracurricular|activities|permis|mobilit[ée]|divers|autres|technical",
];
const RUBRIQUE = new RegExp(`^(\\W*)(mes |my |autres? )?(${TITRES.join("|")})`, "i");
const ADRESSE = /@|linkedin|github|https?:|www\.|(^|\s)(\+|0)\d[\d\s().-]{7,}\d/i;
const CONTACT = /\b\d{5}\s+\p{Lu}|\(\d{2}\)|permis|\d\s+ans\b/iu;

export const estDate = (texte: string) => texte.length < 48 && DATES.test(texte);
export const estRubrique = (texte: string) => texte.length < 44 && !/[.:,;]$/.test(texte.trim()) && RUBRIQUE.test(texte.trim());
export const estAdresse = (texte: string) => ADRESSE.test(texte);
export const estContact = (texte: string) => estAdresse(texte) || CONTACT.test(texte);
export const enCapitales = (texte: string) => /\p{L}{2}/u.test(texte) && texte === texte.toUpperCase();
