export type CountryMapping = {
  name: string;
  fifaCode: string;
  iso2: string;
  flagEmoji: string;
  aliases?: string[];
};

/** Subdivision flags render correctly on modern platforms (vs generic black 🏴). */
const FLAGS = {
  england: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
  scotland: "🏴󠁧󠁢󠁳󠁣󠁴󠁿",
  wales: "🏴󠁧󠁢󠁷󠁬󠁳󠁿",
  northernIreland: "🏴󠁧󠁢󠁮󠁩󠁲󠁿",
} as const;

export const countryMappings: CountryMapping[] = [
  { name: "Argentina", fifaCode: "ARG", iso2: "AR", flagEmoji: "🇦🇷" },
  { name: "France", fifaCode: "FRA", iso2: "FR", flagEmoji: "🇫🇷" },
  { name: "United States", fifaCode: "USA", iso2: "US", flagEmoji: "🇺🇸", aliases: ["USA", "US", "United States of America"] },
  { name: "Brazil", fifaCode: "BRA", iso2: "BR", flagEmoji: "🇧🇷" },
  { name: "England", fifaCode: "ENG", iso2: "GB", flagEmoji: FLAGS.england },
  { name: "Germany", fifaCode: "GER", iso2: "DE", flagEmoji: "🇩🇪" },
  { name: "Spain", fifaCode: "ESP", iso2: "ES", flagEmoji: "🇪🇸" },
  { name: "Portugal", fifaCode: "POR", iso2: "PT", flagEmoji: "🇵🇹" },
  { name: "Japan", fifaCode: "JPN", iso2: "JP", flagEmoji: "🇯🇵" },
  { name: "Netherlands", fifaCode: "NED", iso2: "NL", flagEmoji: "🇳🇱", aliases: ["Holland"] },
  { name: "Mexico", fifaCode: "MEX", iso2: "MX", flagEmoji: "🇲🇽" },
  { name: "Canada", fifaCode: "CAN", iso2: "CA", flagEmoji: "🇨🇦" },
  { name: "South Korea", fifaCode: "KOR", iso2: "KR", flagEmoji: "🇰🇷", aliases: ["Korea Republic", "Republic of Korea", "Korea"] },
  { name: "Qatar", fifaCode: "QAT", iso2: "QA", flagEmoji: "🇶🇦" },
  { name: "Haiti", fifaCode: "HAI", iso2: "HT", flagEmoji: "🇭🇹" },
  { name: "Morocco", fifaCode: "MAR", iso2: "MA", flagEmoji: "🇲🇦" },
  { name: "Croatia", fifaCode: "CRO", iso2: "HR", flagEmoji: "🇭🇷" },
  { name: "Belgium", fifaCode: "BEL", iso2: "BE", flagEmoji: "🇧🇪" },
  { name: "Uruguay", fifaCode: "URU", iso2: "UY", flagEmoji: "🇺🇾" },
  { name: "Colombia", fifaCode: "COL", iso2: "CO", flagEmoji: "🇨🇴" },
  { name: "Senegal", fifaCode: "SEN", iso2: "SN", flagEmoji: "🇸🇳" },
  { name: "Switzerland", fifaCode: "SUI", iso2: "CH", flagEmoji: "🇨🇭" },
  { name: "Serbia", fifaCode: "SRB", iso2: "RS", flagEmoji: "🇷🇸" },
  { name: "Denmark", fifaCode: "DEN", iso2: "DK", flagEmoji: "🇩🇰" },
  { name: "Poland", fifaCode: "POL", iso2: "PL", flagEmoji: "🇵🇱" },
  { name: "Cameroon", fifaCode: "CMR", iso2: "CM", flagEmoji: "🇨🇲" },
  { name: "Ghana", fifaCode: "GHA", iso2: "GH", flagEmoji: "🇬🇭" },
  { name: "Tunisia", fifaCode: "TUN", iso2: "TN", flagEmoji: "🇹🇳" },
  { name: "Iran", fifaCode: "IRN", iso2: "IR", flagEmoji: "🇮🇷", aliases: ["IR Iran"] },
  { name: "Australia", fifaCode: "AUS", iso2: "AU", flagEmoji: "🇦🇺" },
  { name: "Saudi Arabia", fifaCode: "KSA", iso2: "SA", flagEmoji: "🇸🇦" },
  { name: "Ecuador", fifaCode: "ECU", iso2: "EC", flagEmoji: "🇪🇨" },
  { name: "Costa Rica", fifaCode: "CRC", iso2: "CR", flagEmoji: "🇨🇷" },
  { name: "Wales", fifaCode: "WAL", iso2: "GB", flagEmoji: FLAGS.wales },
  { name: "Scotland", fifaCode: "SCO", iso2: "GB", flagEmoji: FLAGS.scotland },
  { name: "Northern Ireland", fifaCode: "NIR", iso2: "GB", flagEmoji: FLAGS.northernIreland },
  { name: "Turkey", fifaCode: "TUR", iso2: "TR", flagEmoji: "🇹🇷", aliases: ["Türkiye"] },
  { name: "Ukraine", fifaCode: "UKR", iso2: "UA", flagEmoji: "🇺🇦" },
  { name: "Sweden", fifaCode: "SWE", iso2: "SE", flagEmoji: "🇸🇪" },
  { name: "Norway", fifaCode: "NOR", iso2: "NO", flagEmoji: "🇳🇴" },
  { name: "Algeria", fifaCode: "ALG", iso2: "DZ", flagEmoji: "🇩🇿" },
  { name: "Egypt", fifaCode: "EGY", iso2: "EG", flagEmoji: "🇪🇬" },
  { name: "Nigeria", fifaCode: "NGA", iso2: "NG", flagEmoji: "🇳🇬" },
  { name: "Ivory Coast", fifaCode: "CIV", iso2: "CI", flagEmoji: "🇨🇮", aliases: ["Cote d'Ivoire", "Côte d'Ivoire"] },
  { name: "Mali", fifaCode: "MLI", iso2: "ML", flagEmoji: "🇲🇱" },
  { name: "Panama", fifaCode: "PAN", iso2: "PA", flagEmoji: "🇵🇦" },
  { name: "Jamaica", fifaCode: "JAM", iso2: "JM", flagEmoji: "🇯🇲" },
  { name: "Honduras", fifaCode: "HON", iso2: "HN", flagEmoji: "🇭🇳" },
  { name: "El Salvador", fifaCode: "SLV", iso2: "SV", flagEmoji: "🇸🇻" },
  { name: "Paraguay", fifaCode: "PAR", iso2: "PY", flagEmoji: "🇵🇾" },
  { name: "Peru", fifaCode: "PER", iso2: "PE", flagEmoji: "🇵🇪" },
  { name: "Chile", fifaCode: "CHI", iso2: "CL", flagEmoji: "🇨🇱" },
  { name: "Venezuela", fifaCode: "VEN", iso2: "VE", flagEmoji: "🇻🇪" },
  { name: "Bolivia", fifaCode: "BOL", iso2: "BO", flagEmoji: "🇧🇴" },
  { name: "New Zealand", fifaCode: "NZL", iso2: "NZ", flagEmoji: "🇳🇿" },
  { name: "Austria", fifaCode: "AUT", iso2: "AT", flagEmoji: "🇦🇹" },
  { name: "Czech Republic", fifaCode: "CZE", iso2: "CZ", flagEmoji: "🇨🇿", aliases: ["Czechia"] },
  { name: "Slovakia", fifaCode: "SVK", iso2: "SK", flagEmoji: "🇸🇰" },
  { name: "Slovenia", fifaCode: "SVN", iso2: "SI", flagEmoji: "🇸🇮" },
  { name: "Greece", fifaCode: "GRE", iso2: "GR", flagEmoji: "🇬🇷" },
  { name: "Romania", fifaCode: "ROU", iso2: "RO", flagEmoji: "🇷🇴" },
  { name: "Georgia", fifaCode: "GEO", iso2: "GE", flagEmoji: "🇬🇪" },
  { name: "Uzbekistan", fifaCode: "UZB", iso2: "UZ", flagEmoji: "🇺🇿" },
  { name: "Jordan", fifaCode: "JOR", iso2: "JO", flagEmoji: "🇯🇴" },
  { name: "Iraq", fifaCode: "IRQ", iso2: "IQ", flagEmoji: "🇮🇶" },
  { name: "United Arab Emirates", fifaCode: "UAE", iso2: "AE", flagEmoji: "🇦🇪", aliases: ["UAE"] },
  { name: "South Africa", fifaCode: "RSA", iso2: "ZA", flagEmoji: "🇿🇦" },
  { name: "DR Congo", fifaCode: "COD", iso2: "CD", flagEmoji: "🇨🇩", aliases: ["Congo DR", "Democratic Republic of the Congo", "Congo"] },
  { name: "Angola", fifaCode: "ANG", iso2: "AO", flagEmoji: "🇦🇴" },
  { name: "Cape Verde", fifaCode: "CPV", iso2: "CV", flagEmoji: "🇨🇻", aliases: ["Cape Verde Islands"] },
  { name: "Guinea", fifaCode: "GUI", iso2: "GN", flagEmoji: "🇬🇳" },
  { name: "Burkina Faso", fifaCode: "BFA", iso2: "BF", flagEmoji: "🇧🇫" },
  { name: "Bosnia and Herzegovina", fifaCode: "BIH", iso2: "BA", flagEmoji: "🇧🇦", aliases: ["Bosnia & Herzegovina", "Bosnia-Herzegovina", "Bosnia"] },
  { name: "Curaçao", fifaCode: "CUW", iso2: "CW", flagEmoji: "🇨🇼", aliases: ["Curacao"] },
  { name: "Hungary", fifaCode: "HUN", iso2: "HU", flagEmoji: "🇭🇺" },
  { name: "Italy", fifaCode: "ITA", iso2: "IT", flagEmoji: "🇮🇹" },
  { name: "Russia", fifaCode: "RUS", iso2: "RU", flagEmoji: "🇷🇺" },
  { name: "China", fifaCode: "CHN", iso2: "CN", flagEmoji: "🇨🇳" },
  { name: "Thailand", fifaCode: "THA", iso2: "TH", flagEmoji: "🇹🇭" },
  { name: "Vietnam", fifaCode: "VIE", iso2: "VN", flagEmoji: "🇻🇳" },
  { name: "Indonesia", fifaCode: "IDN", iso2: "ID", flagEmoji: "🇮🇩" },
  { name: "India", fifaCode: "IND", iso2: "IN", flagEmoji: "🇮🇳" },
  {
    name: "UEFA Playoff A winner",
    fifaCode: "UEF",
    iso2: "EU",
    flagEmoji: "🇪🇺",
    aliases: ["UEFA Playoff A", "Playoff A winner"],
  },
  {
    name: "UEFA Playoff B winner",
    fifaCode: "UEF",
    iso2: "EU",
    flagEmoji: "🇪🇺",
    aliases: ["UEFA Playoff B", "Playoff B winner"],
  },
  {
    name: "UEFA Playoff C winner",
    fifaCode: "UEF",
    iso2: "EU",
    flagEmoji: "🇪🇺",
    aliases: ["UEFA Playoff C", "Playoff C winner"],
  },
  {
    name: "UEFA Playoff D winner",
    fifaCode: "UEF",
    iso2: "EU",
    flagEmoji: "🇪🇺",
    aliases: ["UEFA Playoff D", "Playoff D winner"],
  },
  {
    name: "Inter-confederation Playoff 1",
    fifaCode: "ICP",
    iso2: "XX",
    flagEmoji: "🌎",
    aliases: ["Inter confederation Playoff 1"],
  },
  {
    name: "Inter-confederation Playoff 2",
    fifaCode: "ICP",
    iso2: "XX",
    flagEmoji: "🌎",
    aliases: ["Inter confederation Playoff 2"],
  },
];

function normalizeCountryKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const countryLookup = new Map<string, CountryMapping>();

function registerLookupKey(key: string, mapping: CountryMapping) {
  const normalized = normalizeCountryKey(key);
  if (!normalized || countryLookup.has(normalized)) {
    return;
  }
  countryLookup.set(normalized, mapping);
}

for (const mapping of countryMappings) {
  registerLookupKey(mapping.name, mapping);
  registerLookupKey(mapping.fifaCode, mapping);
  registerLookupKey(mapping.iso2, mapping);
  for (const alias of mapping.aliases ?? []) {
    registerLookupKey(alias, mapping);
  }
}

export function getCountryByName(name: string) {
  if (!name?.trim()) {
    return undefined;
  }

  const normalized = normalizeCountryKey(name);
  const direct = countryLookup.get(normalized);
  if (direct) {
    return direct;
  }

  // Fuzzy: "Bosnia Herzegovina" style keys after stripping punctuation.
  for (const [key, mapping] of countryLookup.entries()) {
    if (normalized.includes(key) || key.includes(normalized)) {
      if (key.length >= 4) {
        return mapping;
      }
    }
  }

  return undefined;
}

export function getFlagByCountryName(name: string) {
  return getCountryByName(name)?.flagEmoji ?? "🏳️";
}

export function getFifaCodeByCountryName(name: string) {
  return getCountryByName(name)?.fifaCode ?? "UNK";
}

export function getFlagByCountryNameOrCode(input?: string, fallbackCode?: string) {
  if (input) {
    const byName = getCountryByName(input);
    if (byName) {
      return byName.flagEmoji;
    }
  }

  if (fallbackCode) {
    const byCode = getCountryByName(fallbackCode);
    if (byCode) {
      return byCode.flagEmoji;
    }
  }

  return "🏳️";
}
