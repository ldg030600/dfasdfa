const markets = ['코스피', '코스닥', '나스닥'];
const storageKey = 'stock-returns-holdings-v1';
const samples = [
  { name: '삼성전자', ticker: '005930', market: '코스피', quantity: 20, cost: 68000, price: 74200 },
  { name: 'SK하이닉스', ticker: '000660', market: '코스피', quantity: 5, cost: 192000, price: 215000 },
  { name: '에코프로', ticker: '086520', market: '코스닥', quantity: 8, cost: 88000, price: 79500 },
  { name: '애플', ticker: 'AAPL', market: '나스닥', quantity: 4, cost: 195, price: 218.4 },
  { name: '엔비디아', ticker: 'NVDA', market: '나스닥', quantity: 10, cost: 147, price: 139.75 },
];
const currency = market => market === '나스닥' ? 'USD' : 'KRW';
const money = (value, unit) => new Intl.NumberFormat('ko-KR', {
  style: 'currency', currency: unit, maximumFractionDigits: 2
}).format(value);
const percentage = new Intl.NumberFormat('ko-KR', {
  style: 'percent', signDisplay: 'exceptZero', minimumFractionDigits: 2, maximumFractionDigits: 2
});
const number = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 6 });
const tone = value => value > 0 ? 'gain' : value < 0 ? 'loss' : '';
const investment = stock => stock.cost * stock.quantity;
const valuation = stock => stock.price * stock.quantity;
const rate = stock => (stock.price - stock.cost) / stock.cost;

function valid(stock) {
  return typeof stock?.name === 'string' && stock.name.trim() &&
    typeof stock.ticker === 'string' && stock.ticker.trim() && markets.includes(stock.market) &&
    [stock.quantity, stock.cost, stock.price].every(value => Number.isFinite(value) && value <= 1e9) &&
    stock.quantity >= 0.000001 && stock.cost >= 0.000001 && stock.price >= 0;
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved) && saved.every(valid)) return saved;
  } catch {
    // The page can still be used if browser storage is unavailable.
  }
  return samples;
}

function element(tag, className, label) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (label !== undefined) node.textContent = label;
  return node;
}

let holdings = load();
let market = '';
const get = id => document.getElementById(id);
const rows = get('rows');
const search = get('search');
const detail = get('detail');
const editor = get('editor');
const form = get('form');
const marketField = form.elements.namedItem('market');
const filters = [...document.querySelectorAll('[data-market]')];

function renderSummary() {
  get('summaries').replaceChildren(...['KRW', 'USD'].map(unit => {
    const stocks = holdings.filter(stock => currency(stock.market) === unit);
    const total = stocks.reduce((sum, stock) => sum + valuation(stock), 0);
    const paid = stocks.reduce((sum, stock) => sum + investment(stock), 0);
    const profit = total - paid;
    const card = element('div', 'summary');
    card.append(
      element('p', '', unit === 'KRW' ? '국내 주식 평가액 · KRW' : '나스닥 주식 평가액 · USD'),
      element('strong', '', money(total, unit)),
      element('p', tone(profit), paid ? '평가손익 ' + (profit > 0 ? '+' : '') + money(profit, unit) + ' · ' + percentage.format(profit / paid) : '등록된 종목 없음')
    );
    return card;
  }));
}

function showDetail(stock) {
  const unit = currency(stock.market);
  get('detail-title').textContent = stock.name;
  const profit = valuation(stock) - investment(stock);
  const metrics = [
    ['티커', stock.ticker], ['시장', stock.market], ['보유 수량', number.format(stock.quantity) + '주'],
    ['평균 매수가', money(stock.cost, unit)], ['현재가', money(stock.price, unit)],
    ['매입금액', money(investment(stock), unit)], ['평가금액', money(valuation(stock), unit)],
    ['평가손익', money(profit, unit), tone(profit)], ['수익률', percentage.format(rate(stock)), tone(rate(stock))]
  ];
  get('detail-values').replaceChildren(...metrics.map(([label, value, style]) => {
    const row = element('div');
    row.append(element('dt', '', label), element('dd', style, value));
    return row;
  }));
  detail.showModal();
}

function renderRows() {
  const query = search.value.trim().toLocaleLowerCase('ko-KR');
  const filtered = holdings.filter(stock => (!market || stock.market === market) &&
    [stock.name, stock.ticker].some(value => value.toLocaleLowerCase('ko-KR').includes(query)));
  get('count').textContent = '종목 ' + filtered.length + '개';
  if (!filtered.length) {
    rows.replaceChildren(element('p', 'empty', '조건에 맞는 종목이 없습니다.'));
    return;
  }

  rows.replaceChildren(...filtered.map(stock => {
    const row = element('button', 'stock');
    row.type = 'button';
    row.addEventListener('click', () => showDetail(stock));
    const identity = element('span', 'identity');
    const name = element('span');
    name.append(element('strong', '', stock.name), element('small', '', stock.ticker + ' · ' + stock.market));
    identity.append(element('span', 'badge', Array.from(stock.name).slice(0, 2).join('')), name);
    identity.firstElementChild.setAttribute('aria-hidden', 'true');
    row.append(identity);
    const unit = currency(stock.market);
    for (const [label, value, style] of [
      ['평균 매수가', money(stock.cost, unit)],
      ['현재가', money(stock.price, unit)],
      ['수익률', percentage.format(rate(stock)), tone(rate(stock))]
    ]) {
      const stat = element('span', 'stat');
      stat.append(element('small', '', label), element('strong', style, value));
      row.append(stat);
    }
    return row;
  }));
}

function applyFilter(nextMarket) {
  market = nextMarket;
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.market === market)));
  renderRows();
}

function showCurrency() {
  document.querySelectorAll('[data-currency]').forEach(node => {
    node.textContent = currency(marketField.value);
  });
}

filters.forEach(button => button.addEventListener('click', () => applyFilter(button.dataset.market)));
search.addEventListener('input', renderRows);
document.querySelectorAll('[data-close]').forEach(button => {
  button.addEventListener('click', () => button.closest('dialog').close());
});
marketField.addEventListener('change', showCurrency);
get('add').addEventListener('click', () => {
  form.reset();
  if (market) marketField.value = market;
  showCurrency();
  get('error').hidden = true;
  editor.showModal();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(form);
  const stock = {
    name: fields.get('name').trim(),
    ticker: fields.get('ticker').trim().toUpperCase(),
    market: fields.get('market'),
    quantity: Number(fields.get('quantity')),
    cost: Number(fields.get('cost')),
    price: Number(fields.get('price'))
  };
  const error = get('error');
  if (!valid(stock)) {
    error.textContent = '종목명, 티커 및 가격과 수량을 확인해 주세요.';
    error.hidden = false;
    return;
  }
  const updated = [stock, ...holdings];
  try {
    localStorage.setItem(storageKey, JSON.stringify(updated));
  } catch {
    error.textContent = '브라우저 저장 공간에 접근할 수 없습니다. 저장 설정을 확인해 주세요.';
    error.hidden = false;
    return;
  }
  holdings = updated;
  search.value = '';
  applyFilter(stock.market);
  renderSummary();
  editor.close();
});

renderSummary();
renderRows();
