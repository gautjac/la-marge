import type { Lang } from "./types";

type Dict = Record<string, { fr: string; en: string }>;

const S: Dict = {
  appName: { fr: "La Marge", en: "La Marge" },
  tagline: { fr: "Lire en répondant.", en: "Read by answering." },
  // nav
  library: { fr: "Bibliothèque", en: "Library" },
  carnet: { fr: "Carnet", en: "Carnet" },
  read: { fr: "Lire", en: "Read" },
  back: { fr: "Retour", en: "Back" },
  settings: { fr: "Réglages", en: "Settings" },
  // library
  yourShelf: { fr: "Votre étagère", en: "Your shelf" },
  emptyShelf: {
    fr: "Rien sur l'étagère. Chargez un texte pour commencer à lire — vraiment.",
    en: "Nothing on the shelf. Load a text to start reading — really reading.",
  },
  addText: { fr: "Charger un texte", en: "Load a text" },
  pasteText: { fr: "Coller du texte", en: "Paste text" },
  uploadEpub: { fr: "Téléverser un EPUB", en: "Upload EPUB" },
  uploadPdf: { fr: "Téléverser un PDF", en: "Upload PDF" },
  resume: { fr: "Reprendre", en: "Resume" },
  open: { fr: "Ouvrir", en: "Open" },
  delete: { fr: "Supprimer", en: "Delete" },
  confirmDelete: {
    fr: "Supprimer ce livre et toutes ses marginalia ?",
    en: "Delete this book and all its marginalia?",
  },
  sectionsResponded: { fr: "sections répondues", en: "sections answered" },
  of: { fr: "sur", en: "of" },
  // paste modal
  pasteTitle: { fr: "Coller un texte", en: "Paste a text" },
  titleLabel: { fr: "Titre", en: "Title" },
  authorLabel: { fr: "Auteur (optionnel)", en: "Author (optional)" },
  textLabel: { fr: "Le texte", en: "The text" },
  textPlaceholder: {
    fr: "Collez ici un essai, un chapitre, un long article…",
    en: "Paste an essay, a chapter, a long article here…",
  },
  load: { fr: "Charger", en: "Load" },
  cancel: { fr: "Annuler", en: "Cancel" },
  parsing: { fr: "Lecture du fichier…", en: "Parsing file…" },
  // reader
  section: { fr: "Section", en: "Section" },
  chapter: { fr: "Chapitre", en: "Chapter" },
  prev: { fr: "Précédent", en: "Previous" },
  next: { fr: "Suivant", en: "Next" },
  finishSection: { fr: "Répondre pour continuer", en: "Answer to continue" },
  askQuestion: { fr: "Demander la question", en: "Ask the question" },
  highlight: { fr: "Surligner", en: "Highlight" },
  withNote: { fr: "Avec une note", en: "With a note" },
  // gate
  gateTitle: { fr: "Une question avant d'avancer", en: "One question before you go on" },
  thinking: { fr: "La marge réfléchit…", en: "The margin is thinking…" },
  yourAnswer: { fr: "Votre réponse, dans vos mots", en: "Your answer, in your own words" },
  answerPlaceholder: {
    fr: "Pas de bonne réponse. Pensez à voix haute…",
    en: "No right answer. Think out loud…",
  },
  saveAnswer: { fr: "Garder dans la marge", en: "Keep in the margin" },
  skipGate: { fr: "Passer sans répondre", en: "Skip without answering" },
  relanceLabel: { fr: "La marge répond", en: "The margin replies" },
  answered: { fr: "Répondu", en: "Answered" },
  continue: { fr: "Continuer la lecture", en: "Continue reading" },
  regenerate: { fr: "Autre question", en: "Another question" },
  // carnet
  carnetTitle: { fr: "Votre carnet", en: "Your carnet" },
  carnetSub: {
    fr: "Tout ce que vous avez pensé en marge — questions, réponses, surlignements.",
    en: "Everything you thought in the margin — questions, answers, highlights.",
  },
  searchCarnet: { fr: "Chercher dans le carnet…", en: "Search the carnet…" },
  allBooks: { fr: "Tous les livres", en: "All books" },
  exportMd: { fr: "Exporter en Markdown", en: "Export to Markdown" },
  noMarginalia: {
    fr: "Pas encore de marginalia. Lisez, répondez, surlignez — ça se remplira.",
    en: "No marginalia yet. Read, answer, highlight — it will fill up.",
  },
  marginaliaCount: { fr: "réponses", en: "answers" },
  highlightsCount: { fr: "surlignements", en: "highlights" },
  questions: { fr: "Réponses", en: "Answers" },
  highlights: { fr: "Surlignements", en: "Highlights" },
  noteLabel: { fr: "Note", en: "Note" },
  editAnswer: { fr: "Modifier", en: "Edit" },
  save: { fr: "Garder", en: "Save" },
  // settings
  theme: { fr: "Ambiance", en: "Theme" },
  themePaper: { fr: "Papier", en: "Paper" },
  themeSepia: { fr: "Sépia", en: "Sepia" },
  themeNight: { fr: "Nuit", en: "Night" },
  typeSize: { fr: "Taille du texte", en: "Type size" },
  lineSpacing: { fr: "Interligne", en: "Line spacing" },
  readingFont: { fr: "Police de lecture", en: "Reading font" },
  language: { fr: "Langue", en: "Language" },
  requireGate: {
    fr: "Bloquer tant qu'on n'a pas répondu",
    en: "Block until answered",
  },
  requireGateHint: {
    fr: "Le cœur de La Marge. Désactivez seulement si vous êtes pressé.",
    en: "The heart of La Marge. Turn off only when you're rushing.",
  },
  // onboarding
  onbSkip: { fr: "Passer", en: "Skip" },
  onbNext: { fr: "Suivant", en: "Next" },
  onbStart: { fr: "Commencer à lire", en: "Start reading" },
  // streak
  streak: { fr: "Constance", en: "Streak" },
  // misc
  error: { fr: "Quelque chose a achoppé", en: "Something snagged" },
  retry: { fr: "Réessayer", en: "Retry" },
  words: { fr: "mots", en: "words" },
  page: { fr: "page", en: "page" },
  pages: { fr: "pages", en: "pages" },
  close: { fr: "Fermer", en: "Close" },
  loading: { fr: "Chargement…", en: "Loading…" },
  selectToHighlight: {
    fr: "Sélectionnez du texte pour le surligner.",
    en: "Select text to highlight it.",
  },
  addNote: { fr: "Ajouter une note", en: "Add a note" },
  noteOnHighlight: { fr: "Une note en marge…", en: "A note in the margin…" },
};

export function makeT(lang: Lang) {
  return (key: keyof typeof S): string => {
    const entry = S[key];
    if (!entry) return key;
    return entry[lang] ?? entry.fr;
  };
}

export type T = ReturnType<typeof makeT>;
