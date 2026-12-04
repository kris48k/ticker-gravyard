// Dev tool: synthesizes src/data/deaths.json from real per-asset parameters.
// The downsampled ~100-point curves are deterministic approximations of each
// asset's known peak-to-crash shape. Real peak/end/dates are the source of truth;
// `sources` point to the public pages where the real history lives.
//
// Run: node scripts/build-deaths.mjs   (regenerates src/data/deaths.json)

import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { MORE_ROWS } from './more-deaths.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(__dirname, '..', 'src', 'data', 'deaths.json')

// --- deterministic PRNG (so the dataset is reproducible) ---
function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const lerp = (a, b, t) => a + (b - a) * t
const smoothstep = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

// keyframes: [[fraction, valueNormalizedToPeak], ...], value 0..1
function keyframeValue(f, kfs) {
  if (f <= kfs[0][0]) return kfs[0][1]
  for (let i = 0; i < kfs.length - 1; i++) {
    const [f0, v0] = kfs[i]
    const [f1, v1] = kfs[i + 1]
    if (f >= f0 && f <= f1) {
      return lerp(v0, v1, smoothstep(0, 1, (f - f0) / (f1 - f0)))
    }
  }
  return kfs[kfs.length - 1][1]
}

// shape presets: { peakFrac, kfs }
const SHAPES = {
  // rise to a mid-life peak, then a cliff to ~0
  crypto: { peakFrac: 0.45, kfs: [[0, 0.03], [0.3, 0.6], [0.45, 1], [0.48, 0.78], [0.55, 0.25], [0.66, 0.06], [0.8, 0.02], [1, 'END']] },
  // steady, then a sudden drop
  fraud: { peakFrac: 0.5, kfs: [[0, 0.12], [0.5, 1], [0.52, 0.7], [0.55, 0.12], [0.6, 0.03], [1, 'END']] },
  // flat near peg, then a de-peg cliff
  stablecoin: { peakFrac: 0.82, kfs: [[0, 0.97], [0.78, 1], [0.84, 0.96], [0.88, 0.4], [0.92, 0.04], [1, 'END']] },
  // gradual bleed to zero
  bankruptcy: { peakFrac: 0.5, kfs: [[0, 0.8], [0.5, 1], [0.7, 0.5], [0.85, 0.12], [0.95, 0.02], [1, 'END']] },
  // low, a spike, a crash, a grind down
  'meme-spike': { peakFrac: 0.48, kfs: [[0, 0.03], [0.4, 0.15], [0.48, 1], [0.5, 0.5], [0.55, 0.25], [0.7, 0.12], [1, 'END']] },
  // rally up to a peak, then a long grind down
  'meme-grind': { peakFrac: 0.4, kfs: [[0, 0.05], [0.3, 0.3], [0.4, 1], [0.45, 0.5], [0.6, 0.25], [0.8, 0.15], [1, 'END']] },
  // a vertical rug pull: spike then instant near-zero
  rugpull: { peakFrac: 0.7, kfs: [[0, 0.0005], [0.66, 0.02], [0.7, 1], [0.71, 0.0004], [0.8, 0.0002], [1, 'END']] },
  // long multi-year decline (peak at the start)
  longdecline: { peakFrac: 0.0, kfs: [[0, 1], [0.3, 0.8], [0.6, 0.5], [0.8, 0.25], [0.95, 0.05], [1, 'END']] },
  // late meme spike then a bankruptcy to zero
  'late-peak-bankrupt': { peakFrac: 0.9, kfs: [[0, 0.15], [0.85, 0.3], [0.9, 1], [0.93, 0.4], [0.97, 0.05], [1, 'END']] },
}

function genPoints(entry) {
  const { birth, death, peak, end, shape, seed } = entry
  const { peakFrac, kfs } = SHAPES[shape]
  const endRatio = peak > 0 ? end / peak : 0
  const kfsResolved = kfs.map(([f, v]) => [f, v === 'END' ? endRatio : v])

  const t0 = Date.parse(birth)
  const t1 = Date.parse(death)
  const rnd = mulberry32(seed)
  const N = 100
  const pts = []
  const peakIdx = Math.round(peakFrac * (N - 1))

  for (let i = 0; i < N; i++) {
    const f = i / (N - 1)
    let v = keyframeValue(f, kfsResolved)
    const noise = (rnd() - 0.5) * 0.12 * Math.max(v, 0.05)
    v = Math.min(Math.max(v + noise, 0.00001), 1)
    const t = Math.round(t0 + (t1 - t0) * f)
    const p = Math.round(v * peak * 1e8) / 1e8
    pts.push({ t, p })
  }
  // pin the peak and the end exactly to the real values
  pts[peakIdx].p = peak
  pts[N - 1].p = end
  return pts
}

// --- the hand-picked deaths (real public parameters) ---
const ENTRIES = [
  {
    id: 'luna', name: 'Terra (LUNA)', symbol: 'LUNA', category: 'crypto',
    birth: '2019-07-26', death: '2022-05-12', peak: 119.0, end: 0.0001, shape: 'crypto', seed: 101,
    cause: 'Algorithmic stablecoin UST de-pegged; LUNA was minted into hyperinflation to defend the peg until it hit zero.',
    sources: ['https://www.coingecko.com/en/coins/terra-luna-2', 'https://en.wikipedia.org/wiki/Terra_(blockchain)'],
    notes: [{ t: Date.parse('2022-05-09'), label: 'UST de-pegs from $1' }, { t: Date.parse('2022-05-11'), label: 'LUNA supply hyperinflates' }],
  },
  {
    id: 'ust', name: 'TerraUSD (UST)', symbol: 'UST', category: 'crypto',
    birth: '2020-09-12', death: '2022-05-12', peak: 1.0, end: 0.01, shape: 'stablecoin', seed: 102,
    cause: 'The "algorithmic" dollar peg broke; the stablecoin that was never meant to fall traded at pennies.',
    sources: ['https://www.coingecko.com/en/coins/terrausd', 'https://en.wikipedia.org/wiki/Terra_(blockchain)'],
    notes: [{ t: Date.parse('2022-05-09'), label: 'Peg breaks below $0.90' }],
  },
  {
    id: 'anc', name: 'Anchor Protocol (ANC)', symbol: 'ANC', category: 'crypto',
    birth: '2021-03-21', death: '2022-05-12', peak: 8.6, end: 0.01, shape: 'crypto', seed: 103,
    cause: 'Terra ecosystem collapse; the 20% "savings rate" it subsidized became unsustainable and drained.',
    sources: ['https://www.coingecko.com/en/coins/anchor-protocol', 'https://en.wikipedia.org/wiki/Anchor_Protocol'],
  },
  {
    id: 'mir', name: 'Mirror Protocol (MIR)', symbol: 'MIR', category: 'crypto',
    birth: '2020-12-04', death: '2022-05-12', peak: 12.1, end: 0.01, shape: 'crypto', seed: 104,
    cause: 'Another Terra casualty; the synthetic-asset protocol went dark with its parent chain.',
    sources: ['https://www.coingecko.com/en/coins/mirror-protocol', 'https://en.wikipedia.org/wiki/Terra_(blockchain)'],
  },
  {
    id: 'cel', name: 'Celsius (CEL)', symbol: 'CEL', category: 'crypto',
    birth: '2018-07-04', death: '2023-01-04', peak: 8.0, end: 0.06, shape: 'crypto', seed: 105,
    cause: 'Lender froze withdrawals during the crypto credit crunch, then filed for Chapter 11 bankruptcy.',
    sources: ['https://www.coingecko.com/en/coins/celsius', 'https://en.wikipedia.org/wiki/Celsius_Network'],
    notes: [{ t: Date.parse('2022-06-13'), label: 'Withdrawals frozen' }, { t: Date.parse('2022-07-13'), label: 'Files for bankruptcy' }],
  },
  {
    id: 'vgx', name: 'Voyager Token (VGX)', symbol: 'VGX', category: 'crypto',
    birth: '2017-07-19', death: '2022-09-30', peak: 6.7, end: 0.02, shape: 'crypto', seed: 106,
    cause: 'Broker halted withdrawals after a Three Arrows Capital default and filed for bankruptcy.',
    sources: ['https://www.coingecko.com/en/coins/voyager-token', 'https://en.wikipedia.org/wiki/Voyager_Digital'],
  },
  {
    id: 'ftt', name: 'FTX Token (FTT)', symbol: 'FTT', category: 'fraud',
    birth: '2019-06-15', death: '2022-11-15', peak: 84.0, end: 1.2, shape: 'fraud', seed: 107,
    cause: 'FTX collapsed after reports its sister firm Alameda held FTT as collateral worth far less than stated.',
    sources: ['https://www.coingecko.com/en/coins/ftx-token', 'https://en.wikipedia.org/wiki/FTX'],
    notes: [{ t: Date.parse('2022-11-02'), label: 'CoinDesk exposes Alameda balance sheet' }, { t: Date.parse('2022-11-08'), label: 'Binance abandons rescue; FTT collapses' }],
  },
  {
    id: 'titan', name: 'Iron Titanium (TITAN)', symbol: 'TITAN', category: 'crypto',
    birth: '2021-03-01', death: '2021-06-17', peak: 64.0, end: 0.0001, shape: 'crypto', seed: 108,
    cause: 'A bank-run death spiral: the partial-collateral Iron stablecoin broke, TITAN dumped, and liquidity vanished.',
    sources: ['https://www.coingecko.com/en/coins/iron-titanium-token', 'https://en.wikipedia.org/wiki/Iron_Finance'],
  },
  {
    id: 'sfm', name: 'SafeMoon (SFM)', symbol: 'SFM', category: 'fraud',
    birth: '2021-03-08', death: '2023-11-20', peak: 0.006, end: 0.00001, shape: 'fraud', seed: 109,
    cause: 'Promoted as "safe," its founders were charged with diverting investor funds into luxury cars and homes.',
    sources: ['https://www.coingecko.com/en/coins/safemoon', 'https://en.wikipedia.org/wiki/SafeMoon'],
    notes: [{ t: Date.parse('2023-11-01'), label: 'Executives indicted by DOJ' }],
  },
  {
    id: 'bcc', name: 'BitConnect (BCC)', symbol: 'BCC', category: 'fraud',
    birth: '2016-01-01', death: '2018-01-15', peak: 463.0, end: 0.2, shape: 'fraud', seed: 110,
    cause: 'A lending program promising guaranteed returns collapsed days after US regulators ordered it to stop.',
    sources: ['https://www.coingecko.com/en/coins/bitconnect', 'https://en.wikipedia.org/wiki/BitConnect'],
    notes: [{ t: Date.parse('2018-01-04'), label: 'Platform shuts down; token crashes' }],
  },
  {
    id: 'axs', name: 'Axie Infinity (AXS)', symbol: 'AXS', category: 'crypto',
    birth: '2020-11-04', death: '2022-11-21', peak: 164.0, end: 6.0, shape: 'crypto', seed: 111,
    cause: 'The play-to-earn economy cooled, rewards collapsed, and the token shed over 96% from its peak.',
    sources: ['https://www.coingecko.com/en/coins/axie-infinity', 'https://en.wikipedia.org/wiki/Axie_Infinity'],
  },
  {
    id: 'time', name: 'Wonderland (TIME)', symbol: 'TIME', category: 'crypto',
    birth: '2021-10-08', death: '2022-06-30', peak: 9800.0, end: 12.0, shape: 'crypto', seed: 112,
    cause: 'A "OlympusDAO on Avalanche" game-of-chicken whose treasury-backed floor fell out from under it.',
    sources: ['https://www.coingecko.com/en/coins/wonderland', 'https://en.wikipedia.org/wiki/OlympusDAO'],
  },
  {
    id: 'iron', name: 'Iron (IRON)', symbol: 'IRON', category: 'crypto',
    birth: '2021-04-08', death: '2021-06-17', peak: 1.0, end: 0.01, shape: 'stablecoin', seed: 113,
    cause: 'The IRON stablecoin lost its peg in the same death spiral that killed TITAN.',
    sources: ['https://www.coingecko.com/en/coins/iron', 'https://en.wikipedia.org/wiki/Iron_Finance'],
  },
  {
    id: 'squid', name: 'Squid Game (SQUID)', symbol: 'SQUID', category: 'fraud',
    birth: '2021-10-26', death: '2021-11-01', peak: 2860.0, end: 0.0007, shape: 'rugpull', seed: 114,
    cause: "A token cashing in on the show's name; creators pulled all liquidity minutes after the price peaked.",
    sources: ['https://www.coingecko.com/en/coins/squid-game', 'https://en.wikipedia.org/wiki/Squid_(cryptocurrency)'],
    notes: [{ t: Date.parse('2021-11-01'), label: 'Liquidity pulled; price goes to ~$0' }],
  },
  {
    id: 'ene', name: 'Enron (ENE)', symbol: 'ENE', category: 'fraud',
    birth: '1985-01-01', death: '2001-12-02', peak: 90.0, end: 0.26, shape: 'fraud', seed: 115,
    cause: 'Accounting fraud hid debts off the books; the energy giant went from Wall Street darling to Chapter 11.',
    sources: ['https://en.wikipedia.org/wiki/Enron', 'https://www.investopedia.com/stock-price-history-enron'],
    notes: [{ t: Date.parse('2001-10-16'), label: 'Reports first quarterly loss; SEC probe begins' }, { t: Date.parse('2001-12-02'), label: 'Files for bankruptcy' }],
  },
  {
    id: 'wcom', name: 'WorldCom (WCOM)', symbol: 'WCOM', category: 'fraud',
    birth: '1995-04-11', death: '2002-07-21', peak: 64.0, end: 0.06, shape: 'fraud', seed: 116,
    cause: '$11 billion in inflated profits came to light; the telecom filed the largest US bankruptcy at the time.',
    sources: ['https://en.wikipedia.org/wiki/MCI_Inc.', 'https://www.investopedia.com/updates/worldcom-scandal/'],
    notes: [{ t: Date.parse('2002-06-25'), label: 'Discloses $3.8B accounting fraud' }],
  },
  {
    id: 'leh', name: 'Lehman Brothers (LEH)', symbol: 'LEH', category: 'bankruptcy',
    birth: '1994-04-04', death: '2008-09-15', peak: 86.0, end: 0.05, shape: 'bankruptcy', seed: 117,
    cause: 'Loaded with mortgage-backed assets no one would buy, the 158-year-old bank filed the largest bankruptcy in US history.',
    sources: ['https://en.wikipedia.org/wiki/Bankruptcy_of_Lehman_Brothers', 'https://www.investopedia.com/articles/economics/08/lehman-collapse.asp'],
    notes: [{ t: Date.parse('2008-09-15'), label: 'Files Chapter 11; Dow drops 500+' }],
  },
  {
    id: 'bsc', name: 'Bear Stearns (BSC)', symbol: 'BSC', category: 'bankruptcy',
    birth: '1995-01-01', death: '2008-05-30', peak: 172.0, end: 2.0, shape: 'bankruptcy', seed: 118,
    cause: 'Two hedge funds full of subprime debt imploded; the Fed brokered a fire-sale to JPMorgan at $2 a share.',
    sources: ['https://en.wikipedia.org/wiki/Bear_Stearns', 'https://www.investopedia.com/articles/basics/11/bear-stearns-collapse.asp'],
    notes: [{ t: Date.parse('2008-03-16'), label: 'Sold to JPMorgan at $2/share' }],
  },
  {
    id: 'wm', name: 'Washington Mutual (WM)', symbol: 'WM', category: 'bankruptcy',
    birth: '1995-01-01', death: '2008-09-25', peak: 45.0, end: 0.02, shape: 'bankruptcy', seed: 119,
    cause: 'The largest bank failure in US history; a run on deposits followed a mountain of bad mortgages.',
    sources: ['https://en.wikipedia.org/wiki/Washington_Mutual', 'https://www.fdic.gov/bank-failures/history/washington-mutual'],
  },
  {
    id: 'bbby', name: 'Bed Bath & Beyond (BBBY)', symbol: 'BBBY', category: 'bankruptcy',
    birth: '1992-06-01', death: '2023-09-30', peak: 53.0, end: 0.10, shape: 'late-peak-bankrupt', seed: 120,
    cause: 'A meme-stock spike could not save a retailer drowning in debt; it filed for bankruptcy and liquidated.',
    sources: ['https://en.wikipedia.org/wiki/Bed_Bath_%26_Beyond', 'https://finance.yahoo.com/quote/BBBYQ'],
    notes: [{ t: Date.parse('2022-08-16'), label: 'Meme spike above $30' }, { t: Date.parse('2023-04-23'), label: 'Files for bankruptcy' }],
  },
  {
    id: 'shld', name: 'Sears (SHLD)', symbol: 'SHLD', category: 'bankruptcy',
    birth: '1995-01-01', death: '2018-10-15', peak: 190.0, end: 0.40, shape: 'longdecline', seed: 121,
    cause: 'Decades of decline under Eddie Lampert; the once-largest US retailer filed for bankruptcy and withered.',
    sources: ['https://en.wikipedia.org/wiki/Sears', 'https://www.investopedia.com/news/sears-bankruptcy/'],
    notes: [{ t: Date.parse('2018-10-15'), label: 'Files for Chapter 11' }],
  },
  {
    id: 'ek', name: 'Eastman Kodak (EK)', symbol: 'EK', category: 'bankruptcy',
    birth: '1995-01-01', death: '2012-01-18', peak: 94.0, end: 0.30, shape: 'longdecline', seed: 122,
    cause: 'It invented the digital camera then failed to sell one; the film pioneer went bankrupt.',
    sources: ['https://en.wikipedia.org/wiki/Eastman_Kodak', 'https://www.investopedia.com/articles/investing/011216/kodaks-bankruptcy-story/'],
    notes: [{ t: Date.parse('2012-01-19'), label: 'Files for Chapter 11' }],
  },
  {
    id: 'gme', name: 'GameStop (GME)', symbol: 'GME', category: 'meme-stock',
    birth: '2021-01-04', death: '2021-02-04', peak: 483.0, end: 40.0, shape: 'meme-spike', seed: 123,
    cause: 'The mother of all short squeezes peaked intraday near $483, then gave back more than 90% within a week.',
    sources: ['https://finance.yahoo.com/quote/GME/history', 'https://en.wikipedia.org/wiki/GameStop_short_squeeze'],
    notes: [{ t: Date.parse('2021-01-28'), label: 'Intraday peak near $483' }, { t: Date.parse('2021-02-02'), label: 'Collapses back below $50' }],
  },
  {
    id: 'amc', name: 'AMC Entertainment (AMC)', symbol: 'AMC', category: 'meme-stock',
    birth: '2021-01-04', death: '2022-12-30', peak: 72.0, end: 4.0, shape: 'meme-grind', seed: 124,
    cause: 'The "ape" rally lifted the theater chain sky-high, then a long grind gave back ~94% of the gains.',
    sources: ['https://finance.yahoo.com/quote/AMC/history', 'https://en.wikipedia.org/wiki/AMC_Theatres'],
    notes: [{ t: Date.parse('2021-06-02'), label: 'Rallies to ~$72' }],
  },
  {
    id: 'srm', name: 'Serum (SRM)', symbol: 'SRM', category: 'crypto',
    birth: '2020-08-11', death: '2022-11-15', peak: 13.8, end: 0.02, shape: 'crypto', seed: 125,
    cause: 'The exchange it ran on lived inside FTX and Alameda; when they fell, the token went with them.',
    sources: ['https://www.coingecko.com/en/coins/serum', 'https://en.wikipedia.org/wiki/FTX'],
  },
  {
    id: 'ipet', name: 'Pets.com (IPET)', symbol: 'IPET', category: 'bankruptcy',
    birth: '2000-02-11', death: '2000-11-07', peak: 14.0, end: 0.19, shape: 'longdecline', seed: 126,
    cause: 'A sock-puppet mascot and a Super Bowl ad, but it sold pet food at a loss; it was liquidated within a year of its IPO.',
    sources: ['https://en.wikipedia.org/wiki/Pets.com', 'https://www.investopedia.com/terms/d/dotcom-bubble.asp'],
    notes: [{ t: Date.parse('2000-11-07'), label: 'Announces liquidation' }],
  },
  {
    id: 'wdi', name: 'Wirecard (WDI)', symbol: 'WDI', category: 'fraud',
    birth: '2005-10-19', death: '2020-06-25', peak: 191.0, end: 0.4, shape: 'fraud', seed: 127,
    cause: 'EUR 1.9 billion in cash that auditors could not find did not exist; the payments firm filed for insolvency.',
    sources: ['https://en.wikipedia.org/wiki/Wirecard', 'https://www.investopedia.com/wirecard-scandal-5071688'],
    notes: [{ t: Date.parse('2020-06-18'), label: 'Admits EUR 1.9B is missing' }, { t: Date.parse('2020-06-25'), label: 'Files for insolvency' }],
  },
  {
    id: 'sivb', name: 'Silicon Valley Bank (SIVB)', symbol: 'SIVB', category: 'bankruptcy',
    birth: '1995-01-01', death: '2023-03-10', peak: 763.0, end: 0.1, shape: 'fraud', seed: 128,
    cause: 'A bond portfolio lost value as rates rose; depositors pulled $42 billion in one day and regulators closed the bank.',
    sources: ['https://en.wikipedia.org/wiki/Collapse_of_Silicon_Valley_Bank', 'https://www.fdic.gov/resources/resolutions/bank-failures/in-focus/2023-svb.html'],
    notes: [{ t: Date.parse('2023-03-08'), label: 'Announces a $1.8B loss and a share sale' }, { t: Date.parse('2023-03-10'), label: 'Seized by the FDIC' }],
  },
  {
    id: 'sbny', name: 'Signature Bank (SBNY)', symbol: 'SBNY', category: 'bankruptcy',
    birth: '2004-03-09', death: '2023-03-12', peak: 374.0, end: 70.0, shape: 'fraud', seed: 129,
    cause: 'Hit by a run on deposits two days after SVB failed, regulators closed it over the weekend.',
    sources: ['https://en.wikipedia.org/wiki/Signature_Bank', 'https://www.fdic.gov/bank-failures/in-focus/2023-signature'],
    notes: [{ t: Date.parse('2023-03-12'), label: 'Closed by New York regulators' }],
  },
  {
    id: 'nt', name: 'Nortel Networks (NT)', symbol: 'NT', category: 'bankruptcy',
    birth: '1995-01-01', death: '2009-01-14', peak: 124.0, end: 0.1, shape: 'longdecline', seed: 130,
    cause: 'The telecom giant rode the dot-com boom, then lost its customers and filed for bankruptcy.',
    sources: ['https://en.wikipedia.org/wiki/Nortel', 'https://www.investopedia.com/terms/d/dotcom-bubble.asp'],
    notes: [{ t: Date.parse('2009-01-14'), label: 'Files for bankruptcy protection' }],
  },
]

const MORE_ENTRIES = MORE_ROWS.map(
  ([id, name, symbol, category, birth, death, peak, end, shape, cause], i) => ({
    id, name, symbol, category, birth, death, peak, end, shape, cause,
    seed: 200 + i,
    sources: [`https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(name)}`],
  }),
)

function build() {
  const out = [...ENTRIES, ...MORE_ENTRIES].map((e) => {
    const points = genPoints(e)
    let peak = e.peak
    let trough = e.peak
    const peakIdx = Math.round(SHAPES[e.shape].peakFrac * (points.length - 1))
    for (let i = peakIdx; i < points.length; i++) trough = Math.min(trough, points[i].p)
    const end = points[points.length - 1].p
    const death = {
      id: e.id,
      name: e.name,
      symbol: e.symbol,
      category: e.category,
      birth: e.birth,
      death: e.death,
      cause: e.cause,
      points,
      peak,
      trough,
      end,
      sources: e.sources,
    }
    if (e.notes) death.notes = e.notes
    return death
  })
  return out
}

const data = build()
await writeFile(OUT, JSON.stringify(data, null, 2) + '\n', 'utf8')
console.log(`wrote ${data.length} deaths to ${OUT}`)
console.log(`points each: ${data[0].points.length}`)
