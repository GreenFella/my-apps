import { countries } from './countries.js';

function region(id, name, codes) {
  return { id, name, codes: codes.split(' ') };
}

// Follow the UN geographic groupings, with Central America included in North
// America and the Caribbean islands available as their own practice region.
export const regions = [
  region('europe', 'Europe',
    'AL AD AT BY BE BA BG HR CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA'),
  region('north-america', 'North America', 'BZ CA CR SV GT HN MX NI PA US'),
  region('south-america', 'South America', 'AR BO BR CL CO EC GY PY PE SR UY VE'),
  region('asia', 'Asia',
    'AF AM AZ BH BD BT BN KH CN CY GE IN ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TW TJ TH TL TR TM AE UZ VN YE'),
  region('africa', 'Africa',
    'DZ AO BJ BW BF BI CV CM CF TD KM CI CD DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG CG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW'),
  region('oceania', 'Oceania', 'AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU'),
  region('caribbean', 'Caribbean', 'AG BS BB CU DM DO GD HT JM KN LC VC TT'),
];

// Use explicit alternatives instead of partial or fuzzy matches. In particular,
// "Congo" and "Korea" alone would each identify two different countries.
const aliases = {
  AE: ['UAE', 'Emirates'],
  AG: ['Antigua'],
  BA: ['Bosnia', 'BiH'],
  BN: ['Brunei Darussalam'],
  BO: ['Plurinational State of Bolivia'],
  BR: ['Brasil'],
  CD: ['DRC', 'DR Congo', 'DR of Congo', 'DR of the Congo', 'Democratic Republic of Congo',
    'Congo Kinshasa', 'Congo DR', 'Congo DRC', 'Zaire'],
  CF: ['CAR'],
  CG: ['Republic of Congo', 'Congo Brazzaville', 'Congo Republic'],
  CI: ['Ivory Coast'],
  CN: ['PRC', 'People’s Republic of China'],
  CV: ['Cape Verde'],
  CZ: ['Czech Republic'],
  DO: ['Dominican Rep', 'DR'],
  FM: ['Federated States of Micronesia', 'FSM'],
  GB: ['UK', 'GB', 'Britain', 'Great Britain', 'United Kingdom of Great Britain and Northern Ireland'],
  GN: ['Guinea Conakry'],
  IE: ['Republic of Ireland', 'Éire'],
  IR: ['Islamic Republic of Iran'],
  KG: ['Kyrgyz Republic'],
  KN: ['Saint Kitts', 'Saint Christopher and Nevis'],
  KP: ['DPRK', 'Democratic People’s Republic of Korea', 'N Korea'],
  KR: ['ROK', 'Republic of Korea', 'S Korea'],
  LA: ['Lao PDR', 'Lao People’s Democratic Republic'],
  MD: ['Republic of Moldova'],
  MH: ['Marshall Is'],
  MK: ['Macedonia', 'N Macedonia'],
  MM: ['Burma'],
  NL: ['Holland'],
  NZ: ['NZ', 'Aotearoa'],
  PG: ['PNG'],
  PS: ['State of Palestine'],
  RU: ['Russian Federation'],
  SA: ['Saudi', 'KSA', 'Kingdom of Saudi Arabia'],
  SB: ['Solomons', 'Solomon Is'],
  SK: ['Slovak Republic'],
  SS: ['S Sudan'],
  ST: ['São Tomé'],
  SY: ['Syrian Arab Republic'],
  SZ: ['Swaziland'],
  TL: ['East Timor'],
  TR: ['Turkey'],
  TT: ['Trinidad', 'T&T'],
  TW: ['Republic of China'],
  TZ: ['United Republic of Tanzania'],
  US: ['US', 'USA', 'US of A', 'United States of America', 'America'],
  VA: ['Vatican', 'Vatican City State', 'Holy See'],
  VC: ['Saint Vincent', 'Saint Vincent and Grenadines', 'SVG'],
  VE: ['Bolivarian Republic of Venezuela'],
  XK: ['Kosova'],
  ZA: ['Republic of South Africa', 'RSA', 'S Africa'],
};

function normalize(name) {
  return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/&/g, 'and').replace(/[\p{P}\s]/gu, '').replace(/^saint/, 'st');
}

const answers = new Map();
for (const [code, name] of Object.entries(countries)) {
  const accepted = new Set();
  for (const variant of [name, ...(aliases[code] ?? [])]) {
    accepted.add(normalize(variant));
    if (variant.includes(' and ')) accepted.add(normalize(variant.replace(' and ', ' ')));
  }
  answers.set(code, accepted);
}

export function matches(code, guess) {
  if (!answers.has(code) || typeof guess !== 'string') return false;
  return answers.get(code).has(normalize(guess.trim().replace(/^the\s+/i, '')));
}
