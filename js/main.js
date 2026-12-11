(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ');

  /* ---------- header ---------- */
  const header = $('.header');
  const onScroll = () => header.classList.toggle('scrolled', scrollY > 10);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  $('.burger').addEventListener('click', () => document.body.classList.toggle('menu-open'));
  $$('.nav a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));

  /* ---------- reveal + counters ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('.count', e.target).forEach(countUp);
    io.unobserve(e.target);
  }), { threshold: .1, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 80 + 'ms'; io.observe(el); });
  function countUp(el) {
    const to = +el.dataset.to, dec = +(el.dataset.dec || 0), d = 1400, t0 = performance.now();
    const step = t => {
      const p = Math.min((t - t0) / d, 1), v = to * (1 - Math.pow(1 - p, 3));
      el.textContent = dec ? v.toFixed(dec).replace('.', ',') : Math.round(v);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- hero paw trail ---------- */
  const paws = $('.hero__paws');
  if (paws && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const trail = (y0, delay) => {
      for (let i = 0; i < 9; i++) {
        const s = document.createElement('span');
        s.innerHTML = '<svg><use href="#paw"/></svg>';
        s.style.left = (4 + i * 6) + '%';
        s.style.top = (y0 + (i % 2 ? 4 : -2)) + '%';
        s.style.transform = `rotate(${80 + (i % 2 ? 12 : -12)}deg)`;
        s.style.animationDelay = (delay + i * .35) + 's';
        paws.appendChild(s);
      }
    };
    trail(78, 0); trail(18, 3);
  }

  /* ---------- toast ---------- */
  const toastEl = $('#toast'); let toastT;
  const toast = msg => { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 3200); };

  /* ---------- modals ---------- */
  const openModal = id => { $(id).classList.add('open'); $(id).setAttribute('aria-hidden', 'false'); };
  const closeModals = () => $$('.modal').forEach(m => { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); });
  $$('[data-modal]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    $('#modalTopic').textContent = b.dataset.topic ? 'Тема: ' + b.dataset.topic : 'Расскажем об условиях и ответим на вопросы';
    $('#modal form').dataset.topic = b.dataset.topic || '';
    openModal('#modal');
  }));
  $$('.modal').forEach(m => m.addEventListener('click', e => {
    if (e.target === m || e.target.closest('.modal__x') || e.target.closest('[data-close]')) closeModals();
  }));
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeModals(); closeLb(); } });

  /* ---------- phone mask ---------- */
  const mask = el => {
    el.addEventListener('focus', () => { if (!el.value) el.value = '+7 ('; });
    el.addEventListener('blur', () => { if (el.value.replace(/\D/g, '').length <= 1) el.value = ''; });
    el.addEventListener('input', () => {
      let d = el.value.replace(/\D/g, '');
      if (d.startsWith('8')) d = '7' + d.slice(1);
      if (!d.startsWith('7')) d = '7' + d;
      d = d.slice(0, 11);
      let r = '+7';
      if (d.length > 1) r += ' (' + d.slice(1, 4);
      if (d.length >= 4) r += ') ' + d.slice(4, 7);
      if (d.length >= 7) r += '-' + d.slice(7, 9);
      if (d.length >= 9) r += '-' + d.slice(9, 11);
      el.value = r;
    });
  };
  $$('[data-mask]').forEach(mask);
  const phoneOk = v => v.replace(/\D/g, '').length === 11;

  /* ---------- leads storage (demo) ---------- */
  const saveLead = data => {
    const all = JSON.parse(localStorage.getItem('druga_leads') || '[]');
    all.push({ ...data, created: new Date().toISOString() });
    localStorage.setItem('druga_leads', JSON.stringify(all));
  };
  const validate = form => {
    let ok = true;
    $$('[required]', form).forEach(el => {
      const bad = el.type === 'checkbox' ? !el.checked : el.type === 'tel' ? !phoneOk(el.value) : !el.value.trim();
      const target = el.type === 'checkbox' ? (el.closest('.fld--check') || el) : el;
      target.classList.toggle('invalid', bad);
      if (bad) { ok = false; if (target === el) setTimeout(() => el.classList.remove('invalid'), 2500); }
    });
    return ok;
  };

  $$('form[data-lead]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate(f)) return toast('Пожалуйста, заполните имя и телефон');
    saveLead({ type: f.dataset.lead, topic: f.dataset.topic || '', name: f.name.value, phone: f.phone.value });
    f.reset(); closeModals();
    $('#successText').textContent = 'Мы перезвоним вам в ближайшее время. Спасибо, что выбираете «ДРУГ»!';
    openModal('#success');
  }));

  /* ---------- calculator ---------- */
  const TARIFF = {
    dog: [[5, 1600], [15, 1500], [22, 1400], [60, 1300], [Infinity, 1200]],
    cat: [[5, 1000], [15, 900], [22, 800], [60, 700], [Infinity, 600]],
  };
  const FOOD = 100, TRANSFER = 2000;
  const IMG = { dog: 'assets/img/gretta-1.jpg', cat: 'assets/img/mulchi-1.jpg' };
  const form = $('#bookForm');
  const dFrom = $('#dFrom'), dTo = $('#dTo'), cnt = $('#petCount');
  const sumList = $('#sumList'), sumPrice = $('#sumPrice'), sumImg = $('#sumImg');

  const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  dFrom.min = dTo.min = iso(today);
  dFrom.value = iso(addDays(today, 7));
  dTo.value = iso(addDays(today, 16));

  const kind = () => form.kind.value;
  const days = () => {
    if (!dFrom.value || !dTo.value) return 0;
    const n = Math.round((parse(dTo.value) - parse(dFrom.value)) / 864e5) + 1; // первый и последний день — полностью
    return n > 0 ? n : 0;
  };
  const rateFor = (k, n) => TARIFF[k].find(([max]) => n <= max)[1];
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; };

  let shown = 0, animId = 0;
  const animatePrice = to => {
    const id = ++animId, from = shown, d = 600, t0 = performance.now();
    const step = t => {
      if (id !== animId) return;
      const p = Math.min((t - t0) / d, 1);
      sumPrice.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => { if (id === animId) sumPrice.textContent = fmt(to); }, d + 80);
    shown = to;
  };

  const calc = () => {
    const k = kind(), n = days(), c = +cnt.value || 1;
    const lines = [];
    let total = 0;
    if (n) {
      const r = rateFor(k, n);
      total += r * n * c;
      lines.push([`${k === 'dog' ? 'Проживание собаки' : 'Проживание кошки'}${c > 1 ? ' ×' + c : ''}: ${n} ${plural(n, 'день', 'дня', 'дней')} × ${fmt(r)} ₽`, r * n * c]);
      if ($('#optFood').checked) { total += FOOD * n * c; lines.push([`Питание от гостиницы`, FOOD * n * c]); }
    }
    if ($('#optTransfer').checked) { total += TRANSFER; lines.push(['Трансфер', TRANSFER]); }
    if ($('#optWash').checked) {
      if (kind() === 'cat') lines.push([`Мойка${c > 1 ? ' ×' + c : ''}`, 'индивидуально']); // цена для кошек уточняется
      else { const w = +form.washSize.value; total += w * c; lines.push([`Мойка${c > 1 ? ' ×' + c : ''}`, w * c]); }
    }
    sumList.innerHTML = lines.length
      ? lines.map(([t, v]) => `<li><span>${t}</span><b>${typeof v === 'number' ? fmt(v) + ' ₽' : v}</b></li>`).join('')
      : '<li><span>Выберите даты проживания</span><b>—</b></li>';
    animatePrice(total);
    return { k, n, c, total };
  };

  form.addEventListener('change', e => {
    if (e.target.name === 'kind') {
      sumImg.classList.add('swap');
      setTimeout(() => { sumImg.src = IMG[kind()]; sumImg.classList.remove('swap'); }, 300);
      $('#foodHint').textContent = kind() === 'dog'
        ? 'каша: рис, греча или геркулес с курицей — +100 ₽/день за питомца'
        : 'сухой корм — +100 ₽/день за питомца';
    }
    if (e.target.id === 'optWash' || e.target.name === 'kind') {
      const cat = kind() === 'cat';
      $('#washSizes').hidden = cat || !$('#optWash').checked; // у кошек нет деления по размеру породы
      $('#washHint').textContent = cat ? 'мойка, сушка, вычёсывание — цена индивидуальная' : 'мойка, сушка, вычёсывание';
    }
    if (e.target === dFrom && dTo.value && dTo.value < dFrom.value) dTo.value = dFrom.value;
    if (e.target === dFrom || e.target === dTo) { dTo.min = dFrom.value || iso(today); renderCal(); }
    calc();
  });
  $$('.num button').forEach(b => b.addEventListener('click', () => {
    cnt.value = Math.min(5, Math.max(1, (+cnt.value || 1) + +b.dataset.step)); calc();
  }));

  // buttons that preselect a pet and scroll to the form
  $$('[data-book]').forEach(b => b.addEventListener('click', () => {
    const r = form.querySelector(`input[name=kind][value=${b.dataset.book}]`);
    r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true }));
    $('#booking').scrollIntoView({ behavior: 'smooth' });
  }));

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!days()) { dFrom.classList.add('invalid'); dTo.classList.add('invalid'); setTimeout(() => { dFrom.classList.remove('invalid'); dTo.classList.remove('invalid'); }, 2500); return toast('Укажите даты заезда и выезда'); }
    if (!validate(form)) return toast('Заполните обязательные поля, отмеченные *');
    const r = calc();
    const fd = Object.fromEntries(new FormData(form));
    saveLead({ type: 'booking', ...fd, days: r.n, total: r.total });
    const f = parse(dFrom.value).toLocaleDateString('ru-RU'), t = parse(dTo.value).toLocaleDateString('ru-RU');
    $('#successText').textContent = `${fd.petName} ждёт заселения с ${f} по ${t}. Предварительная стоимость — от ${fmt(r.total)} ₽. Мы перезвоним, чтобы подтвердить бронь.`;
    openModal('#success');
    ['petName', 'breed', 'age', 'about', 'name', 'phone'].forEach(n => form[n].value = '');
    form.vaccine.checked = false;
  });

  /* ---------- occupancy calendar (demo data) ---------- */
  const calGrid = $('#calGrid'), calTitle = $('#calTitle');
  let view = new Date(today.getFullYear(), today.getMonth(), 1);
  // детерминированная «загрузка» для демо — одинакова при каждом открытии
  const status = d => {
    const s = Math.sin(d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) * 10000;
    const r = s - Math.floor(s);
    const holiday = (d.getMonth() === 11 && d.getDate() >= 28) || (d.getMonth() === 0 && d.getDate() <= 8);
    if (holiday) return r < .55 ? 'busy' : 'few';
    return r < .12 ? 'busy' : r < .32 ? 'few' : 'free';
  };
  const LABEL = { free: 'есть', few: 'мало', busy: 'нет' };
  function renderCal() {
    const y = view.getFullYear(), m = view.getMonth();
    calTitle.textContent = view.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }).replace(/\s?г\.$/, '');
    const first = (new Date(y, m, 1).getDay() + 6) % 7, total = new Date(y, m + 1, 0).getDate();
    const from = dFrom.value, to = dTo.value;
    let html = '';
    for (let i = 0; i < first; i++) html += '<button class="empty" tabindex="-1" aria-hidden="true"></button>';
    for (let d = 1; d <= total; d++) {
      const dt = new Date(y, m, d), key = iso(dt);
      let cls = dt < today ? 'past' : status(dt);
      if (key === from || key === to) cls += ' sel';
      else if (from && to && key > from && key < to) cls += ' range';
      const dis = cls.startsWith('past') || cls.startsWith('busy');
      html += `<button type="button" class="${cls}" data-date="${key}" ${dis ? 'disabled' : ''} aria-label="${d} — мест ${LABEL[cls.split(' ')[0]] || ''}">${d}${cls.startsWith('past') ? '' : `<small>${LABEL[cls.split(' ')[0]]}</small>`}</button>`;
    }
    calGrid.innerHTML = html;
  }
  let pickStage = 0;
  calGrid.addEventListener('click', e => {
    const b = e.target.closest('button[data-date]');
    if (!b || b.disabled) return;
    const key = b.dataset.date;
    if (pickStage === 0 || key < dFrom.value) {
      dFrom.value = key; dTo.value = ''; pickStage = 1;
      toast('Дата заезда выбрана — теперь выберите дату выезда');
    } else {
      dTo.value = key; pickStage = 0;
      toast('Даты подставлены в форму бронирования');
      setTimeout(() => $('#booking').scrollIntoView({ behavior: 'smooth' }), 700);
    }
    dTo.min = dFrom.value;
    renderCal(); calc();
  });
  $$('[data-cal]').forEach(b => b.addEventListener('click', () => {
    const next = new Date(view.getFullYear(), view.getMonth() + +b.dataset.cal, 1);
    if (next < new Date(today.getFullYear(), today.getMonth(), 1)) return;
    view = next; renderCal();
  }));
  // браузер может восстановить галочки после перезагрузки — синхронизируем размеры мойки
  $('#washSizes').hidden = kind() === 'cat' || !$('#optWash').checked;
  renderCal();
  calc();

  /* ---------- lightbox ---------- */
  const lb = $('#lb'), lbImg = $('img', lb);
  const items = $$('.gallery a');
  let lbI = 0;
  const showLb = () => { lbImg.src = items[lbI].getAttribute('href'); lbImg.style.animation = 'none'; lbImg.offsetHeight; lbImg.style.animation = ''; };
  function closeLb() { lb.classList.remove('open'); }
  items.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); lbI = i; showLb(); lb.classList.add('open'); }));
  $('.lb__prev').onclick = e => { e.stopPropagation(); lbI = (lbI - 1 + items.length) % items.length; showLb(); };
  $('.lb__next').onclick = e => { e.stopPropagation(); lbI = (lbI + 1) % items.length; showLb(); };
  lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.lb__x')) closeLb(); });
  addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'ArrowLeft') $('.lb__prev').click();
    if (e.key === 'ArrowRight') $('.lb__next').click();
  });

  /* ---------- guests rail: duplicate for seamless loop ---------- */
  const track = $('#guestsTrack');
  track.innerHTML += track.innerHTML;
  $$('.guest', track).slice(track.children.length / 2).forEach(g => g.setAttribute('aria-hidden', 'true'));
  // прокрутка скриптом: на iPhone широкий анимированный слой не отрисовывается
  const rail = track.parentElement;
  let railPos = 0, railHold = 0, railLast = 0, railVisible = false;
  const half = () => track.scrollWidth / 2;
  const pauseRail = ms => { railHold = performance.now() + ms; };
  rail.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pauseRail(1e9); });
  rail.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') pauseRail(0); });
  let touching = false, programmatic = false;
  rail.addEventListener('touchstart', () => { touching = true; pauseRail(1e9); }, { passive: true });
  rail.addEventListener('touchend', () => { touching = false; pauseRail(2000); }, { passive: true });
  rail.addEventListener('touchcancel', () => { touching = false; pauseRail(2000); }, { passive: true });
  // любая прокрутка не от скрипта (свайп, инерция, колёсико) — ждём, пока успокоится
  rail.addEventListener('scroll', () => {
    if (programmatic) { programmatic = false; return; }
    railPos = rail.scrollLeft;
    if (!touching && railHold < 1e8) pauseRail(2000);
  }, { passive: true });
  new IntersectionObserver(([e]) => { railVisible = e.isIntersecting; }).observe(rail);
  const railStep = t => {
    const dt = Math.min(64, t - (railLast || t)); railLast = t;
    if (railVisible && t >= railHold && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      const h = half();
      railPos += h / 60000 * dt;                 // полный круг за 60 с, как раньше
      if (railPos >= h) railPos -= h;
      if (Math.abs(rail.scrollLeft - railPos) >= .5) { programmatic = true; rail.scrollLeft = railPos; }
    }
    requestAnimationFrame(railStep);
  };
  requestAnimationFrame(railStep);

  /* ---------- logo → в самый верх ---------- */
  $$('.logo').forEach(l => l.addEventListener('click', e => {
    e.preventDefault();
    document.body.classList.remove('menu-open');
    scrollTo({ top: 0, behavior: 'smooth' });
  }));

  /* ---------- «Ниже: …» подсказка для телефона ---------- */
  const SECTIONS = [
    ['#why', 'Почему мы'], ['#prices', 'Цены'], ['#booking', 'Бронирование'],
    ['#calendar', 'Свободные места'], ['#rooms', 'Условия'], ['#guests', 'Наши гости'],
    ['#rules', 'Правила'], ['#reviews', 'Отзывы'], ['#faq', 'Вопросы'], ['#contacts', 'Контакты'],
  ].map(([s, label]) => ({ el: $(s), label })).filter(x => x.el);
  const hint = $('#nextHint'), hintLabel = $('#nextHintLabel');
  let nextSec = null;
  const updateHint = () => {
    const nearEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 300;
    nextSec = SECTIONS.find(s => s.el.getBoundingClientRect().top > innerHeight * .55) || null;
    hint.classList.toggle('hide', nearEnd || !nextSec);
    if (nextSec && hintLabel.textContent !== nextSec.label) hintLabel.textContent = nextSec.label;
  };
  addEventListener('scroll', updateHint, { passive: true });
  addEventListener('resize', updateHint);
  hint.addEventListener('click', () => { if (nextSec) nextSec.el.scrollIntoView({ behavior: 'smooth' }); });
  updateHint();

  /* ---------- soft parallax on hero blobs ---------- */
  const blobs = $$('.blob');
  if (matchMedia('(pointer:fine)').matches) {
    addEventListener('mousemove', e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      blobs.forEach((b, i) => { b.style.translate = `${x * (i + 1) * 10}px ${y * (i + 1) * 10}px`; });
    }, { passive: true });
  }
})();
