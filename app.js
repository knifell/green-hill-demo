// ===== НАСТРОЙКИ =====
const WA = '996999355355';
const PRICE = { week: 12000, end: 15000, ny: 25000 }; // сутки: будни, пятница и суббота, Новый год
const MAX = 8;                                        // гостей
const BUSY = [[5, 8], [14, 16], [21, 23], [35, 37], [48, 51]]; // занятые ночи, дней от сегодня [с, по)
const MONTHS = 6;                                     // на сколько месяцев вперёд открыт календарь
// ===============================================================================================

const $ = id => document.getElementById(id);
const all = s => [...document.querySelectorAll(s)];
const T = new Date(); T.setHours(0, 0, 0, 0);
const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const between = (a, b) => Math.round((b - a) / 864e5);
const som = n => n.toLocaleString('ru-RU') + ' сом';
const day = d => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
const word = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;

const busy = d => BUSY.some(([a, b]) => between(T, d) >= a && between(T, d) < b);
const kind = d => {
  const m = d.getMonth(), n = d.getDate();
  if ((m === 11 && n >= 30) || (m === 0 && n <= 3)) return 'ny';
  return d.getDay() === 5 || d.getDay() === 6 ? 'end' : 'week';
};
const NAME = { week: 'Будни', end: 'Выходные', ny: 'Новый год' };

let from = null, to = null, shift = 0;
const nights = () => from && to ? Array.from({ length: between(from, to) }, (_, i) => add(from, i)) : [];
const free = (a, b) => { for (let d = a; d < b; d = add(d, 1)) if (busy(d)) return false; return true; };
const canEnd = d => from && !to && d > from && free(from, d);

// ---------- календарь ----------
const two = matchMedia('(min-width:700px)');
function month(first) {
  const box = document.createElement('div');
  box.className = 'cal';
  const name = first.toLocaleDateString('ru-RU', { month: 'long' });
  box.innerHTML = `<h3>${name} ${first.getFullYear()}</h3><div class="days">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(x => `<span>${x}</span>`).join('')}</div>`;
  const grid = box.lastChild;
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  for (let i = 0; i < count; i++) {
    const d = add(first, i), b = document.createElement('button');
    b.type = 'button';
    b.textContent = i + 1;
    b.dataset.d = +d;
    if (!i) b.style.gridColumnStart = (d.getDay() + 6) % 7 + 1;
    const past = d < T, taken = busy(d);
    b.disabled = past || (taken && !canEnd(d));
    if (taken && !past) b.classList.add('busy');
    if (from && +d === +from) b.classList.add('s', ...(to ? ['r'] : []));
    if (to && +d === +to) b.classList.add('e');
    if (from && to && d > from && d < to) b.classList.add('mid');
    b.setAttribute('aria-label', day(d) + (taken ? ', занято' : past ? '' : ', свободно'));
    if ((from && +d === +from) || (to && +d === +to)) b.setAttribute('aria-pressed', 'true');
    grid.append(b);
  }
  return box;
}
function drawCal() {
  const n = two.matches ? 2 : 1;
  const start = new Date(T.getFullYear(), T.getMonth() + shift, 1);
  $('cals').replaceChildren(...Array.from({ length: n }, (_, i) => month(new Date(start.getFullYear(), start.getMonth() + i, 1))));
  $('prev').disabled = shift === 0;
  $('next').disabled = shift + n > MONTHS;
}
$('cals').onclick = e => {
  const b = e.target.closest('button[data-d]');
  if (!b) return;
  const d = new Date(+b.dataset.d);
  if (canEnd(d)) to = d;
  else if (busy(d)) return;
  else { from = d; to = null; }
  draw();
  document.querySelector(`#cals [data-d="${+d}"]`)?.focus({ preventScroll: true });
};
$('prev').onclick = () => { shift--; drawCal(); };
$('next').onclick = () => { shift++; drawCal(); };
$('clear').onclick = () => { from = to = null; draw(); };
two.onchange = drawCal;

// ---------- сумма ----------
function lines() {
  const by = {};
  nights().forEach(d => by[kind(d)] = (by[kind(d)] || 0) + 1);
  return Object.entries(by).map(([k, n]) => [`${NAME[k]}, ${n} × ${PRICE[k].toLocaleString('ru-RU')}`, PRICE[k] * n]);
}
const total = () => lines().reduce((s, l) => s + l[1], 0);
const nText = () => { const n = nights().length; return `${n} ${word(n, 'сутки', 'суток', 'суток')}`; };
const sumHtml = () => lines().map(([t, s]) => `<p><span>${t}</span><span>${som(s)}</span></p>`).join('') + `<p class="t"><span>Итого</span><span>${som(total())}</span></p>`;

function draw() {
  drawCal();
  const ready = from && to;
  all('[data-in]').forEach(x => x.textContent = from ? day(from) : 'Выбрать');
  all('[data-out]').forEach(x => x.textContent = to ? day(to) : 'Выбрать');
  $('hint').textContent = ready ? `${day(from)} – ${day(to)}, ${nText()}, ${som(total())}` : from ? `Заезд ${day(from)}. Теперь выберите день выезда.` : 'Выберите день заезда.';
  $('clear').hidden = !from;
  $('sum').innerHTML = ready ? sumHtml() : '';
  $('barsum').textContent = ready ? som(total()) : 'от ' + som(PRICE.week);
  $('barsub').textContent = ready ? nText() : from ? 'выберите выезд' : 'за сутки';
  all('[data-go]').forEach(b => b.textContent = ready ? 'Забронировать' : 'Выбрать даты');
}
all('[data-price]').forEach(x => x.textContent = som(PRICE[x.dataset.price]));
$('from').innerHTML = `от <b>${som(PRICE.week)}</b> за сутки`;
all('[data-s]').forEach(b => b.onclick = () => $('g').value = Math.max(1, Math.min(MAX, +$('g').value + +b.dataset.s)));

// ---------- заявка ----------
all('[data-go]').forEach(b => b.onclick = () => {
  if (!(from && to)) return $('daty').scrollIntoView();
  $('bsum').innerHTML = `<p><span>Даты</span><span>${day(from)} – ${day(to)}</span></p><p><span>Гостей</span><span class="cnt2"><button type="button" data-g="-1" aria-label="Меньше гостей">−</button><b>${$('g').value}</b><button type="button" data-g="1" aria-label="Больше гостей">+</button></span></p>` + sumHtml();
  $('f').hidden = false; $('ok').hidden = true;
  $('b').showModal();
});
$('bsum').onclick = e => {
  const s = e.target.dataset.g;
  if (!s) return;
  $('g').value = Math.max(1, Math.min(MAX, +$('g').value + +s));
  $('bsum').querySelector('b').textContent = $('g').value;
};
$('f').onsubmit = e => {
  e.preventDefault();
  const note = $('cm').value.trim();
  const text = `Здравствуйте! Хочу забронировать коттедж Green Hill.\nЗаезд: ${day(from)}, с 14:00\nВыезд: ${day(to)}, до 12:00\nГостей: ${$('g').value}\nСумма: ${som(total())}\nИмя: ${$('nm').value.trim()}\nТелефон: ${$('ph').value.trim()}` + (note ? `\nПожелания: ${note}` : '');
  const url = `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
  $('again').href = url;
  open(url, '_blank', 'noopener');
  $('f').hidden = true; $('ok').hidden = false;
};
$('bx').onclick = $('done').onclick = () => $('b').close();
$('b').onclick = e => { if (e.target === $('b')) $('b').close(); };

// ---------- фото ----------
const PH = [['dom', 'Дом и двор'], ['dorozhka', 'Дорожка через сад'], ['bassein', 'Крытый бассейн'], ['parilka', 'Финская парилка'], ['otdyh', 'Место для отдыха у бассейна'], ['stol', 'Стол на террасе'], ['terrasa', 'Терраса с окнами в сад'], ['divan', 'Диваны на террасе'], ['barbekyu', 'Кухня и барбекю'], ['karaoke', 'Караоке'], ['sp1', 'Спальня'], ['sp2', 'Спальня в мансарде'], ['gostinaya', 'Комната с диваном'], ['kuhnya', 'Кухня в доме'], ['vanna', 'Санузел'], ['dush', 'Душ'], ['holl', 'Холл'], ['vhod', 'Вход на террасу'], ['sad', 'Сад'], ['naves', 'Двор под навесом']];
let i = 0;
const show = n => {
  i = (n + PH.length) % PH.length;
  $('vi').src = `img/${PH[i][0]}.webp`;
  $('vi').alt = $('vc').textContent = PH[i][1];
  $('vn').textContent = `${i + 1} из ${PH.length}`;
};
const openPic = p => { show(PH.findIndex(x => x[0] === p)); $('v').showModal(); };
all('[data-p]').forEach(b => b.onclick = () => openPic(b.dataset.p));
$('all').textContent = `Все ${PH.length} фото`;
$('all').onclick = () => openPic('dom');
$('p').onclick = () => show(i - 1);
$('q').onclick = () => show(i + 1);
$('x').onclick = () => $('v').close();
$('v').onkeydown = e => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); };
let x0 = null;
$('v').onpointerdown = e => x0 = e.clientX;
$('v').onpointerup = e => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) show(i + (e.clientX < x0 ? 1 : -1)); x0 = null; };

// галерея: полосы на компьютере, счётчик на телефоне
const strips = all('.gal button');
const wide = b => strips.forEach(s => s.classList.toggle('on', s === b));
strips.forEach(b => { b.onpointerenter = e => e.pointerType === 'mouse' && wide(b); b.onfocus = () => wide(b); });
$('gal').onscroll = () => $('cnt').textContent = `${Math.round($('gal').scrollLeft / $('gal').clientWidth) + 1} / ${strips.length}`;

draw();

// 3D-макет подгружается, только когда до него долистали
$('shot').onclick = () => openPic($('shot').dataset.p);
new IntersectionObserver((x, o) => {
  if (!x.at(-1).isIntersecting) return;
  o.disconnect();
  import('./scene.js').catch(e => { console.warn('3D недоступно', e); $('model').hidden = true; });
}, { rootMargin: '500px' }).observe($('stage'));
