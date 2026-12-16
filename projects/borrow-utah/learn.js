import { $, bar, button, fold, grid, link, saved, tile, title } from './shared.js'
import { calculator } from './tools.js'
const references = [
  ['https://dfi.utah.gov/wp-content/uploads/2026/10/Annual.pdf#page=61', 'Utah DFI · annual directory'],
  [
    'https://www.fdic.gov/resolutions/zions-2025-resolution-plan-public-section.pdf#page=3',
    'FDIC · Zions',
  ],
  [
    'https://www.canyonviewcu.com/documents/Canyon%20View_Brand%20Roll%20Out_FAQ.pdf#page=1',
    'Canyon View · name change',
  ],
  ['https://www.myfico.com/credit-education/whats-in-your-credit-score', 'FICO · scoring factors'],
  ['https://www.myfico.com/credit-education/what-is-a-fico-score', 'FICO · ranges'],
  [
    'https://www.consumerfinance.gov/consumer-tools/credit-reports-and-scores/how-to-rebuild-your-credit/',
    'CFPB · building credit',
  ],
  [
    'https://www.consumerfinance.gov/ask-cfpb/what-kind-of-credit-inquiry-has-no-effect-on-my-credit-score-en-321/',
    'CFPB · inquiries',
  ],
  [
    'https://www.consumerfinance.gov/ask-cfpb/is-it-possible-to-remove-accurate-negative-information-from-my-credit-report-en-1249/',
    'CFPB · disputes',
  ],
  [
    'https://www.consumerfinance.gov/ask-cfpb/what-is-a-grace-period-for-a-credit-card-en-47/',
    'CFPB · grace periods',
  ],
  [
    'https://files.consumerfinance.gov/f/documents/cfpb_ymyg-toolkit_reducing-debt-worksheet.pdf#page=1',
    'CFPB · debt strategies',
  ],
  [
    'https://www.consumerfinance.gov/ask-cfpb/what-should-i-do-if-i-cant-make-my-car-payments-en-849/',
    'CFPB · refinancing',
  ],
  [
    'https://www.consumerfinance.gov/ask-cfpb/what-is-the-difference-between-a-loan-interest-rate-and-the-apr-en-733/',
    'CFPB · APR',
  ],
]
export function sources() {
  return (
    title('Sources & disclosures') +
    `<section class="panel"><p>Independent concept. No endorsements, applications or personalized quotes. This directory covers selected Utah institutions, branches and products.</p><p>Verification dates mark review of public source material, including indexed excerpts. Published rates may have changed. Check terms, fees, discounts and eligibility directly before deciding.</p><p>“Not yet verified.” means we lack confirmed information. “Rate not published.” means the reviewed source provides no rate.</p><p>Only checklist progress and directory preferences are saved on this device. External sites have their own privacy policies.</p>${references.map(([u, l]) => '<p>' + link(u, l) + '</p>').join('')}${button('institutions', 'Institution sources')}</section>`
  )
}
const sections = {
  credit: [
    'Understand Credit',
    {
      how: 'How Credit Works',
      reports: 'Credit Reports',
      scores: 'Credit Scores',
      ranges: 'Credit Score Ranges',
      util: 'Credit Utilization',
      history: 'Credit History',
      thin: 'Thin Credit Files',
    },
  ],
  build: [
    'Build & Maintain Credit',
    { start: 'New to Credit', recover: 'Rebuilding Credit', keep: 'Maintaining Strong Credit' },
  ],
  debt: [
    'Manage Debt',
    {
      interest: 'Understanding Interest',
      snow: 'Debt Snowball',
      ice: 'Debt Avalanche',
      refi: 'Refinancing',
      combine: 'Debt Consolidation',
      plan: 'Debt Payoff Planning',
    },
  ],
}
const steps = {
  start: [
    'Compare annual fees and reporting. Consider a starter card or a secured card with a deposit you can afford.',
    'Put one affordable recurring expense on the card.',
    'Review each statement for errors and the amount due.',
    'Pay the full statement balance by the due date when possible. Always cover at least the minimum on time.',
    'Keep reported balances manageable. Check when your issuer reports.',
    'Repeat each month to build a record of on-time payments.',
  ],
  recover: [
    'Review all three credit reports.',
    'Dispute inaccuracies with the bureau and the company that provided the information. Keep copies.',
    'Contact lenders early about hardship options.',
    'Agree on a plan for past-due accounts you owe.',
    'Schedule payments and check available funds.',
    'Reduce revolving balances as your budget allows.',
    'Pause unnecessary applications.',
    'Avoid anyone promising to erase accurate negative history or guarantee a quick score increase.',
  ],
  keep: [
    'Schedule on-time payments and confirm they clear.',
    'Keep revolving balances manageable.',
    'Apply only when the account fits a need.',
    'Check annual fees and pay statements in full when possible.',
    'Monitor reports for unfamiliar activity.',
    'Consider keeping older accounts if fees and spending risks are low.',
    'Compare APR, total repayment and fees before borrowing.',
  ],
}
function checklist(id) {
  return `<section class="panel"><h2 id="count"></h2>${steps[id].map((s, i) => `<label class="check"><input type="checkbox" data-key="${id + i}" ${saved(id + i) === '1' ? 'checked' : ''}>${s}</label>`).join('')}</section>`
}
export function bindLearn() {
  if (!$('#count')) return
  const checks = [...document.querySelectorAll('[data-key]')]
  function update() {
    const n = checks.filter((c) => c.checked).length
    $('#count').innerHTML = n + ' of ' + checks.length + ' complete' + bar(n / checks.length)
  }
  checks.forEach(
    (c) =>
      (c.onchange = () => {
        saved(c.dataset.key, +c.checked)
        update()
      }),
  )
  update()
}
const factors = [
  [
    'Payment history',
    35,
    'On-time payments build a track record. A missed due date can mean fees before a late payment appears on a report.',
  ],
  [
    'Amounts owed',
    30,
    'Includes utilization. A $150 reported balance on a $600 card uses 25% of its limit.',
  ],
  ['Length of history', 15, 'Models can consider both your oldest account and average account age.'],
  [
    'Credit mix',
    10,
    'Cards are revolving credit. Auto loans are installments. You don’t need to borrow for variety.',
  ],
  ['New credit', 10, 'Several new accounts in a short time can signal risk.'],
]
const report =
  'A report records account history. A score summarizes risk using a snapshot of that data. Different bureaus or dates can yield different scores.'
const inquiries =
  'A hard inquiry usually follows a credit application and may affect scores. Checking your own report is a soft inquiry and does not affect scores.'
const review = link('https://www.annualcreditreport.com/', 'Request credit reports')
const planner = button('tools/debt', 'Compare payoff methods', true)
const lessons = {
  how: () =>
    '<p>General FICO weightings for the wider population. Individual impact varies. Lenders may use other models.</p>' +
    factors.map(([name, n, body]) => fold(name + ' · ' + n + '%', bar(n / 100) + body)).join('') +
    fold('Hard vs. soft inquiries', inquiries) +
    fold('Reports vs. scores', report) +
    fold(
      'Statement vs. current balance',
      'A May 31 statement closes at $120. Spend $80 in June and the current balance becomes $200. The May statement still shows $120.',
    ) +
    fold(
      'Closing date vs. due date',
      'Closing ends the billing cycle. The due date is the deadline for payment. With a purchase grace period in effect, paying the full statement by then generally avoids purchase interest.',
    ) +
    button('learn/build/start', 'Try the card simulator'),
  reports: () =>
    '<p>' +
    report +
    '</p>' +
    fold(
      'What should I check?',
      'Match lenders, balances and payment status against your records. Dispute errors with both the reporting bureau and the information provider.',
    ) +
    review,
  scores: () =>
    '<p>' +
    report +
    '</p>' +
    fold('Does looking up my score hurt it?', inquiries) +
    button('learn/credit/how', 'Explore scoring factors'),
  ranges: () =>
    '<p>Common base FICO bands. Lenders set their own criteria.</p>' +
    [
      '300–579 · Poor',
      '580–669 · Fair',
      '670–739 · Good',
      '740–799 · Very good',
      '800–850 · Exceptional',
    ]
      .map((x, i) => x + bar((i + 1) / 5))
      .join(''),
  util: () =>
    '<p>Reported revolving balance divided by limit. A $300 balance on a $1,000 card uses 30%. Reporting dates can differ from due dates.</p>' +
    calculator('util'),
  history: () =>
    '<p>Older accounts can show a longer track record. A new account can lower average age.</p>' +
    fold(
      'Try the math',
      'An eight-year account and a two-year account average five years. Adding a new account brings the average to about three years and four months.',
    ),
  thin: () =>
    '<p>A thin file has little reported history. That can make risk harder to assess even if you’ve never paid late.</p>' +
    grid(
      ['Thin file', 'Established file'].map(
        (s, i) =>
          '<article class="panel"><h2>' +
          s +
          '</h2>' +
          bar(i ? 1 : 0.17) +
          (i ? 'Longer payment record' : 'Short payment record') +
          '</article>',
      ),
    ) +
    '<p>Limited history differs from poor payment history. One responsibly managed account that reports payments can help over time. There’s no universal account count for approval.</p>' +
    button('learn/build/start', 'Start With One Card'),
  start: () =>
    '<p>You can build credit without carrying debt or paying interest.</p>' +
    checklist('start') +
    calculator('card'),
  recover: () => '<p>Recovery has no fixed timeline.</p>' + review + checklist('recover'),
  keep: () =>
    '<p>Even excellent credit doesn’t guarantee approval or the lowest rate.</p>' + checklist('keep'),
  interest: () =>
    '<p>At 12% annual interest with monthly accrual, $1,000 costs $10 the first month. A $60 payment leaves $950. Next month’s interest is $9.50.</p>' +
    fold(
      'Rate vs. APR',
      'The interest rate prices borrowed money. APR can include required fees. Compare equivalent terms and check the dollar cost too.',
    ) +
    button('tools/loan', 'Calculate payments'),
  refi: () =>
    '<p>A replacement loan can lower monthly payments by extending the term. Compare fees and total remaining payments before switching.</p>' +
    button('tools/refi', 'Compare terms'),
  combine: () =>
    '<p>One loan can replace several payments. Compare fees, term and total cost. Reusing paid-off cards can leave you with both debts. Securing debt with a home puts it at risk.</p>' +
    button('loans/better/combine', 'Explore consolidation'),
  plan: () =>
    '<p>List minimums first. Choose an extra amount you can sustain after essential expenses.</p>' +
    planner,
}
export function learn(section, id) {
  if (!sections[section])
    return (
      title('Learn') +
      grid(
        Object.entries(sections).map(([k, [v]], i) =>
          tile('learn/' + k, v, '', ['book', 'chart', 'swap'][i]),
        ),
      )
    )
  const [name, list] = sections[section]
  if (!list[id])
    return (
      title(name) +
      grid(
        Object.entries(list).map(([k, v]) =>
          tile('learn/' + section + '/' + k, v, k === 'start' ? 'Start With One Card' : '', 'book'),
        ),
      )
    )
  const body =
    lessons[id]?.() ||
    '<p>Cover every minimum. Direct extra money to the ' +
      (id === 'snow'
        ? 'smallest balance for an earlier milestone.'
        : 'highest rate to limit interest.') +
      ' Roll each freed payment into the next target.</p>' +
      calculator('debt')
  return (
    title(id === 'start' ? 'Start With One Card' : list[id]) +
    '<section class="panel">' +
    body +
    '</section>'
  )
}
