// PINK DIVE: THE LETTER QUESTIONS ("NAME AN ANIMAL THAT STARTS WITH B"), 28 December 2026.
// These aren't written by hand: they're made out of all the answers that are already in the game (every animal from the
// fish, bird, reptile... questions together, every food, every artist...), cut up by their first letter.
// So every answer you add to one of those questions also counts here. How rare an answer is stays the same.

import type { Prompt } from "./prompts";
import { MORE } from "./more";
import { MORE2 } from "./more2";
import { MORE3 } from "./more3";

type Cat = Prompt["cat"];
type Tiers = [string, string, string, string, string];

// every country in the world, from the ones everybody says to the ones nobody does
const COUNTRIES: Tiers = [
  "usa|united states|america|united states of america, china, germany, france, italy, spain, uk|united kingdom|england|great britain|britain, japan, canada, brazil, australia, russia, india, mexico",
  "poland, netherlands|holland, sweden, norway, greece, turkey|turkiye, egypt, portugal, switzerland, austria, belgium, argentina, south korea|korea, ukraine, ireland, denmark, finland, slovakia, czech republic|czechia, hungary, croatia, south africa, thailand, israel, iran, iraq, cuba, colombia, chile, peru, nigeria, morocco, vietnam, indonesia, pakistan, scotland, wales, jamaica, new zealand, north korea, romania, bulgaria, serbia, iceland",
  "slovenia, albania, estonia, latvia, lithuania, belarus, moldova, luxembourg, malta, cyprus, monaco, vatican|vatican city, bosnia|bosnia and herzegovina, montenegro, north macedonia|macedonia, kosovo, georgia, armenia, azerbaijan, kazakhstan, afghanistan, syria, lebanon, jordan, saudi arabia, qatar, uae|united arab emirates, kuwait, yemen, oman, bangladesh, nepal, sri lanka, malaysia, singapore, philippines, cambodia, laos, myanmar|burma, mongolia, taiwan, algeria, tunisia, libya, sudan, ethiopia, kenya, somalia, tanzania, uganda, ghana, senegal, cameroon, congo|democratic republic of the congo|dr congo, angola, zimbabwe, madagascar, mali, ivory coast|cote d'ivoire, venezuela, ecuador, bolivia, paraguay, uruguay, panama, costa rica, guatemala, honduras, nicaragua, el salvador, haiti, dominican republic, puerto rico, bahamas",
  "liechtenstein, andorra, san marino, uzbekistan, turkmenistan, tajikistan, kyrgyzstan, bahrain, maldives, bhutan, brunei, palestine, mozambique, zambia, malawi, botswana, namibia, rwanda, burundi, gabon, togo, benin, niger, chad, burkina faso, mauritania, guinea, sierra leone, liberia, gambia|the gambia, south sudan, eritrea, djibouti, mauritius, seychelles, belize, guyana, suriname, trinidad|trinidad and tobago, barbados, fiji, papua new guinea, samoa, greenland, western sahara, somaliland",
  "tuvalu, nauru, kiribati, palau, vanuatu, tonga, micronesia, marshall islands, solomon islands, comoros, sao tome|sao tome and principe, cape verde|cabo verde, equatorial guinea, guinea bissau|guinea-bissau, central african republic, republic of the congo, lesotho, eswatini|swaziland, east timor|timor leste|timor-leste, saint lucia|st lucia, saint kitts and nevis|st kitts|st kitts and nevis, saint vincent|st vincent|saint vincent and the grenadines, grenada, dominica, antigua|antigua and barbuda, abkhazia, transnistria",
];

// which questions each kind is made of
const FROM: Record<string, string[]> = {
  animal: "fish bird africa-animal bug sea reptile farm starts-p mammal bigcat primate snake shark aussie cold rodent jungle raptor amphibian whale deepsea night horns petkind".split(" "),
  food: "fruit veg pasta cheese asia-dish breakfast dessert bread sauce nut soup italian mexican sushi spice cake indian french".split(" "),
  artist: "rapper band singer producer dj underground metal kpop group composer".split(" "),
  toon: "simpsons southpark rickmorty classic-toon superhero spongebob pokemon villain potter naruto onepiece dbz mario gamechar shrek lotr familyguy futurama jjk".split(" "),
};

const plain = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’.$!]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^(the|a|an) /, "");

type Name = { names: string[]; tier: number };
const banks = new Map<string, Name[]>();
function bank(kind: string, all: () => Prompt[]): Name[] {
  const had = banks.get(kind);
  if (had) return had;
  const lines: Tiers[] = [];
  if (kind === "country") lines.push(COUNTRIES);
  else
    for (const id of FROM[kind]) {
      const p = all().find((x) => x.id === id);
      if (p) lines.push(p.t);
      for (const more of [MORE, MORE2, MORE3]) if (more[id]) lines.push(more[id]);
    }
  const by = new Map<string, Name>();
  for (const t of lines)
    t.forEach((line, tier) => {
      for (const entry of line.split(",")) {
        const names = entry.split("|").map((n) => n.trim()).filter(Boolean);
        if (!names.length) continue;
        const k = plain(names[0]);
        const old = by.get(k);
        // (the same answer in two questions: the easier one counts)
        if (old) {
          old.tier = Math.min(old.tier, tier);
          for (const n of names) if (!old.names.includes(n)) old.names.push(n);
        } else by.set(k, { names, tier });
      }
    });
  const out = [...by.values()];
  banks.set(kind, out);
  return out;
}

type Rule = { starts?: string; ends?: string[]; max?: number };
/** does this name fit the question's rule? (first letter / ending / at most so many letters) */
export function fits(name: string, r: Rule): boolean {
  const k = plain(name);
  if (r.starts && !k.startsWith(r.starts)) return false;
  if (r.ends && !r.ends.some((e) => k.endsWith(e))) return false;
  if (r.max && (k.length > r.max || k.includes(" "))) return false;
  return k.length > 1;
}

// the answers are only worked out when the question is really asked (that keeps the page quick to open)
function make(all: () => Prompt[], id: string, cat: Cat, q: string, kind: string, rule: Rule): Prompt {
  let t: Tiers | null = null;
  return {
    id,
    cat,
    q,
    rule,
    get t() {
      if (t) return t;
      const rows: string[][] = [[], [], [], [], []];
      for (const n of bank(kind, all)) {
        const ok = n.names.filter((x) => fits(x, rule));
        if (ok.length) rows[n.tier].push(ok.join("|"));
      }
      return (t = rows.map((r) => r.join(",")) as Tiers);
    },
  };
}

export function letterPrompts(all: () => Prompt[]): Prompt[] {
  const out: Prompt[] = [];
  const letters = (kind: string, cat: Cat, what: string, list: string) => {
    for (const l of list) out.push(make(all, `${kind}-${l}`, cat, `${what} THAT STARTS WITH ${l.toUpperCase()}`, kind, { starts: l }));
  };
  letters("animal", "ANIMALS", "NAME AN ANIMAL", "abcdefghklmorstw");
  letters("food", "FOOD", "NAME A FOOD OR A DISH", "abcfghklmoprst");
  letters("country", "EARTH", "NAME A COUNTRY", "abcegilmnpstu");
  letters("artist", "MUSIC", "NAME A MUSIC ARTIST, A BAND OR A DJ", "abcdgjklmnprst");
  letters("toon", "FILM & CARTOONS", "NAME A CHARACTER (CARTOON, ANIME, COMICS OR GAMES)", "bcdgkmprst");
  out.push(make(all, "animal-short", "ANIMALS", "NAME AN ANIMAL WITH 4 LETTERS OR LESS", "animal", { max: 4 }));
  out.push(make(all, "food-short", "FOOD", "NAME A FOOD WITH 4 LETTERS OR LESS", "food", { max: 4 }));
  out.push(make(all, "country-short", "EARTH", "NAME A COUNTRY WITH 5 LETTERS OR LESS", "country", { max: 5 }));
  out.push(make(all, "country-land", "EARTH", "NAME A COUNTRY THAT ENDS WITH LAND OR LANDS", "country", { ends: ["land", "lands"] }));
  out.push(make(all, "country-ia", "EARTH", "NAME A COUNTRY THAT ENDS WITH IA", "country", { ends: ["ia"] }));
  return out;
}
