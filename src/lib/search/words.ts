/** Turns what someone typed into words the guides use. */

/** Written apart, or run together, these are one thing. Joined first, so "in" is not lost and "log" does not find "logo". */
const TOGETHER: [RegExp, string][] = [
  [/\b(log|sign)[\s-]*(in|on)\b/giu, " signin "],
  [/\b(log|sign)[\s-]*(out|off)\b/giu, " signout "],
  [/\bsign(ing)?[\s-]*up\b|\bregister(ing)?\b/giu, " signup "],
  [/\b(to[\s-]?do)[\s-]*(list|item)?s?\b/giu, " todo "],
  [/\b2[\s-]?fa\b|\btwo[\s-]?(factor|step)\b/giu, " twofactor "],
  [/\be-mail/giu, "email"],
  [/\bco-worker/giu, "coworker"],
  [/\b(clock|punch)(ing)?[\s-]*(in|out)\b/giu, " clockin "],
  [/\b(days?|time)[\s-]+off\b|\b(call(ing)? in|off|am) sick\b/giu, " dayoff "],
  [/\badd(ing)?\s+((a|an|my|new|more|another|our)\s+)*(co-?workers?|colleagues?|team ?mates?|employees?|staff|workers?|person|people|members?|users?|someone|somebody)\b(?!\s+to\s+(\p{L}+\s+)?(projects?|tasks?)\b)/giu, " invite "],
  // The emails Taskonomy sends, not the address you sign in with.
  [/\btoo many (e-?mails?|messages|alerts|notifications)\b|\b(stop|fewer|less) (the |these |getting )?(e-?mails|alerts|notifications)\b/giu, " notification "],
  // "Turn off" says what to do, not what the matter is.
  [/\b(turn|switch)(ing)?[\s-]+(on|off)\s+(?=\p{L})/giu, " "],
];

/** Each word on the left also finds the ones on the right. A phrase needs all its words. */
const ALSO: Record<string, string[]> = {
  add: ["create"],
  work: ["task"],
  seat: ["person"],
  signin: ["sign & in", "login"],
  signout: ["sign & out", "logout"],
  signup: ["create & account"],
  todo: ["task"],
  twofactor: ["two & factor", "authenticator"],
  forgot: ["reset"],
  forgotten: ["reset"],
  billing: ["plan"],
  payment: ["billing", "plan"],
  pay: ["billing", "plan"],
  price: ["pricing", "plan"],
  cost: ["price", "pricing", "plan"],
  expensive: ["price", "pricing", "plan"],
  subscription: ["plan"],
  unsubscribe: ["cancel"],
  salary: ["payslip", "payroll"],
  holiday: ["leave"],
  vacation: ["leave"],
  dayoff: ["leave"],
  sick: ["leave"],
  teammate: ["member"],
  colleague: ["member"],
  coworker: ["member"],
  worker: ["member"],
  person: ["member"],
  employee: ["member"],
  staff: ["member"],
  company: ["workspace"],
  agency: ["workspace"],
  organization: ["workspace"],
  organisation: ["workspace"],
  photo: ["picture"],
  chat: ["message"],
  alert: ["notification"],
  mobile: ["phone"],
  app: ["install & phone"],
  download: ["install & phone", "export"],
  clockin: ["check & in", "attendance"],
  customer: ["client", "contact", "crm"],
  deadline: ["due"],
  delete: ["remove"],
  fire: ["remove"],
};

/** They say that something is wrong or wanted, not what. Left out unless nothing else was typed. */
const FILLER = new Set(["problem", "problems", "issue", "issues", "trouble", "help", "please", "cannot", "cant", "wont", "unable", "want", "need", "get", "use", "using", "see", "show", "find", "know", "wants", "someone", "somebody", "much", "many", "way", "add", "take", "taking", "list", "works", "working", "broken"]);

const clean = (query: string) =>
  query
    .replace(/\p{L}+n['’]t(?!\p{L})/giu, " ") // "doesn't", "can't"
    .replace(/['’](s|re|ve|ll|d|m)(?!\p{L})/giu, " ");

/** Letters and digits only, so nothing typed can break the query syntax. */
export function wordsIn(query: string): string[] {
  const joined = TOGETHER.reduce((text, [pattern, word]) => text.replace(pattern, word), clean(query));
  const words = (joined.match(/[\p{L}\p{N}]+/gu) ?? []).map((word) => word.toLowerCase());
  const telling = words.filter((word) => !FILLER.has(word));
  return telling.length ? telling : words;
}

/** "coworkers" means the same as "coworker". */
const alsoFor = (word: string): string[] => [word, word.replace(/s$/u, "")].map((name) => (Object.hasOwn(ALSO, name) ? ALSO[name] : [])).find((ways) => ways.length) ?? [];

/** The words as a database query: each one, or anything it can also be called. With `start`, the start of a word is enough for what was typed, but not for the other names: "task" must not find "Taskonomy". */
export const tsquery = (words: string[], join: "&" | "|", start = true): string =>
  words
    .map((word) => [start ? `${word}:*` : word, ...alsoFor(word)].map((way) => `(${way})`).join(" | "))
    .map((group) => `(${group})`)
    .join(` ${join} `);

/** The words as a title would say them. */
export const asTitle = (words: string[]) => words.map((word) => ({ signin: "sign in", signout: "sign out", signup: "sign up" })[word] ?? word).join(" ");

/** True when nothing typed says what the matter is. */
export const saysNothing = (words: string[]) => words.every((word) => FILLER.has(word));

/** How many letters to change, add, drop or swap to turn one word into the other. */
function distance(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = last;
    last = row;
  }
  return last[b.length];
}

/** The words with typing mistakes put right, going by the words that are in the guides. Null when there is nothing to put right. */
export function corrected(words: string[], known: string[]): string[] | null {
  const every = [...known, ...Object.keys(ALSO)];
  let changed = false;
  const fixed = words.map((word) => {
    // A short word is one letter away from too many others.
    if (word.length < 4 || every.some((other) => other.startsWith(word))) return word;
    const allowed = word.length < 8 ? 1 : 2;
    let best = word;
    let fewest = allowed + 1;
    for (const other of every) {
      if (Math.abs(other.length - word.length) > allowed) continue;
      const away = distance(word, other);
      if (away < fewest) [best, fewest] = [other, away];
    }
    changed ||= best !== word;
    return best;
  });
  return changed ? fixed : null;
}

/** Pages people look for by typing. They hold no text to search, so they are found by these words. */
const PAGES = [
  { title: "Get help from our team", href: "/contact", topic: "Write to us", about: "Send us a message and a person will reply by email.", words: /\b(contact|support|human|(real|live|actual) person|agent|call you|phone number|email address|speak|talk to|customer service|help ?desk|(not|isn.?t|stopped) working|broken)\b|^\s*help( me)?( please)?\W*$/i },
  { title: "My tickets", href: "/tickets", topic: "Your questions", about: "See the questions you sent us, and our answers.", words: /\b(my|where).*\b(tickets?|requests?|questions?|repl(y|ies))\b|\btickets?\b/i },
  { title: "All guides", href: "/docs", topic: "Guides", about: "Step-by-step help for every part of Taskonomy. New here? Begin with Getting started.", words: /\b(get(ting)? started|how (to|do i|do you|does one) use taskonomy|new here|beginners?|tutorials?)\b/i },
] as const;

export const pagesFor = (query: string) => PAGES.filter((page) => page.words.test(query));
