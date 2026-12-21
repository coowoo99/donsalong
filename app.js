/* ==========================================================================
   돈살롱 · 연말정산 막차 계산기 (app.js)
   - 2026년 귀속 기준 / 2026-12-21 팩트체크 수치 반영
   - 외부 라이브러리 의존성 없음. 계산 로직은 순수 함수로 분리해 테스트 가능.
   ========================================================================== */
'use strict';

var DEADLINE = { year: 2026, month: 12, day: 31 };
var PENSION_LIMIT = 6000000;          /* 연금저축 단독 세액공제 한도 600만 원 */
var PENSION_COMBINED_LIMIT = 9000000; /* 연금저축 + IRP 합산 세액공제 한도 900만 원 */
var SITE_URL = 'https://coowoo99.github.io/donsalong/';
var CHECKLIST_STORAGE_KEY = 'donsalon_yearend_checklist_v1';

/* ------------------------------ format helpers ------------------------------ */

function fmtNumber(n) {
  var num = Number(n);
  if (!isFinite(num)) return '0';
  var neg = num < 0;
  num = Math.abs(num);
  var rounded = Math.round(num * 100) / 100;
  var parts = String(rounded).split('.');
  var intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  var out = intPart + (parts[1] ? '.' + parts[1] : '');
  return (neg ? '-' : '') + out;
}

function fmtWon(n) {
  var v = Number(n);
  if (!isFinite(v)) v = 0;
  return fmtNumber(Math.round(v)) + '원';
}

/* 원 단위 금액을 '만 원' 단위로 표시 (소수 첫째 자리까지) */
function fmtMan(won) {
  var v = Number(won);
  if (!isFinite(v)) v = 0;
  var man = Math.round(v / 1000) / 10;
  return fmtNumber(man) + '만 원';
}

function fmtPct(rate) {
  var v = Math.round(Number(rate) * 1000) / 10;
  return fmtNumber(v) + '%';
}

/* ------------------------------ date helpers (KST) ------------------------------ */

function pad2(n) {
  return n < 10 ? '0' + n : String(n);
}

/* 한국은 서머타임이 없으므로 UTC+9 고정 오프셋으로 KST 날짜를 구한다. */
function kstParts(date) {
  var d = date instanceof Date ? date : new Date();
  var kst = new Date(d.getTime() + 9 * 3600 * 1000);
  return { y: kst.getUTCFullYear(), m: kst.getUTCMonth() + 1, d: kst.getUTCDate() };
}

function kstDateLabel(date) {
  var p = kstParts(date);
  var utc = new Date(Date.UTC(p.y, p.m - 1, p.d));
  var days = ['일', '월', '화', '수', '목', '금', '토'];
  return p.y + '년 ' + p.m + '월 ' + p.d + '일 (' + days[utc.getUTCDay()] + ')';
}

function calcDday(date, deadline) {
  deadline = deadline || DEADLINE;
  var p = kstParts(date);
  var todayUtc = Date.UTC(p.y, p.m - 1, p.d);
  var targetUtc = Date.UTC(deadline.year, deadline.month - 1, deadline.day);
  var diff = Math.round((targetUtc - todayUtc) / 86400000);
  if (diff > 0) return { status: 'before', days: diff, label: 'D-' + diff };
  if (diff === 0) return { status: 'today', days: 0, label: 'D-DAY' };
  return { status: 'after', days: diff, label: '마감' };
}

/* ------------------------------ ① 연금저축·IRP 세액공제 ------------------------------ */

function calcPension(opts) {
  opts = opts || {};
  var isHigh = opts.bracket === 'high';
  var rate = isHigh ? 0.132 : 0.165;
  var p = Math.max(0, Math.round(Number(opts.pension) || 0));
  var i = Math.max(0, Math.round(Number(opts.irp) || 0));

  var pensionCounted = Math.min(p, PENSION_LIMIT);
  var irpCounted = Math.min(i, PENSION_COMBINED_LIMIT);
  var eligible = Math.min(pensionCounted + irpCounted, PENSION_COMBINED_LIMIT);

  var totalPaid = p + i;
  var excluded = Math.max(0, totalPaid - eligible);
  var refund = Math.round(eligible * rate);
  var remaining = PENSION_COMBINED_LIMIT - eligible;

  /* 연금저축 600만 원 초과분을 IRP로 옮겨 납입하면 공제로 살릴 수 있는 금액 */
  var excessPension = Math.max(0, p - PENSION_LIMIT);
  var moveToIrp = Math.min(excessPension, remaining);
  var extraRefundIfMoved = Math.round(moveToIrp * rate);

  return {
    bracket: isHigh ? 'high' : 'low',
    rate: rate,
    pension: p,
    irp: i,
    pensionCounted: pensionCounted,
    eligible: eligible,
    totalPaid: totalPaid,
    excluded: excluded,
    refund: refund,
    remaining: remaining,
    excessPension: excessPension,
    moveToIrp: moveToIrp,
    extraRefundIfMoved: extraRefundIfMoved,
    maxRefund: Math.round(PENSION_COMBINED_LIMIT * rate)
  };
}

/* ------------------------------ ② 신용카드 등 소득공제 ------------------------------ */
/*
  2026년 사용분 기준 (조세특례제한법 제126조의2, 2026-09-18 시행본 / 2025-12-23 개정)
  - 최저사용금액(문턱) = 총급여 × 25%, 공제율이 낮은 사용분부터 차감 (신용 15% → 체크·현금·문화 30% → 전통시장·대중교통 40%)
  - 공제율: 신용 15% / 체크·현금영수증 30% / 문화체육 30%(총급여 7천만 원 이하만) / 전통시장·대중교통 40%
  - 기본 한도(2026년 사용분부터 자녀 수 반영):
      총급여 7천만 원 이하  자녀 없음 300만 / 1명 350만 / 2명 이상 400만
      총급여 7천만 원 초과  자녀 없음 250만 / 1명 275만 / 2명 이상 300만
  - 기본 한도 초과분은 전통시장·대중교통·문화체육 공제액(≤7천만 이하) 한도 내에서 추가 공제
      추가 한도: 총급여 7천만 원 이하 최대 300만 원 / 초과 최대 200만 원
*/
function calcCard(input) {
  input = input || {};
  var gross = Math.max(0, Math.round(Number(input.gross) || 0));
  var credit = Math.max(0, Math.round(Number(input.credit) || 0));
  var debit = Math.max(0, Math.round(Number(input.debit) || 0));
  var traditional = Math.max(0, Math.round(Number(input.traditional) || 0));
  var cultureRaw = Math.max(0, Math.round(Number(input.culture) || 0));
  var over70m = gross > 70000000;
  var culture = over70m ? 0 : cultureRaw;
  var cultureExcluded = over70m ? cultureRaw : 0;
  var children = Number(input.children) >= 2 ? 2 : (Number(input.children) === 1 ? 1 : 0);

  var threshold = Math.round(gross * 0.25);
  var total = credit + debit + traditional + culture;

  var pre = credit * 0.15 + debit * 0.30 + culture * 0.30 + traditional * 0.40;

  /* 문턱(최저사용금액)에 해당하는 공제분 — 공제율이 낮은 순서로 차감 */
  var minus;
  if (threshold <= credit) {
    minus = threshold * 0.15;
  } else if (threshold <= credit + debit + culture) {
    minus = credit * 0.15 + (threshold - credit) * 0.30;
  } else {
    minus = credit * 0.15 + (debit + culture) * 0.30 + (threshold - credit - debit - culture) * 0.40;
  }
  if (minus > pre) minus = pre;

  var grossDeduction = Math.max(0, pre - minus);

  var baseCap, extraCap;
  if (!over70m) {
    baseCap = [3000000, 3500000, 4000000][children];
    extraCap = 3000000;
  } else {
    baseCap = [2500000, 2750000, 3000000][children];
    extraCap = 2000000;
  }

  var extraBasis = traditional * 0.40 + culture * 0.30;
  var basePart = Math.min(grossDeduction, baseCap);
  var extraPart = Math.min(Math.max(0, grossDeduction - baseCap), extraBasis, extraCap);
  var totalDeduction = Math.round(basePart + extraPart);

  return {
    gross: gross,
    credit: credit,
    debit: debit,
    traditional: traditional,
    culture: culture,
    cultureExcluded: cultureExcluded,
    children: children,
    over70m: over70m,
    threshold: threshold,
    total: total,
    pre: Math.round(pre),
    minus: Math.round(minus),
    grossDeduction: Math.round(grossDeduction),
    baseCap: baseCap,
    extraCap: extraCap,
    extraBasis: Math.round(extraBasis),
    basePart: Math.round(basePart),
    extraPart: Math.round(extraPart),
    baseCapped: grossDeduction > baseCap,
    totalDeduction: totalDeduction,
    gap: Math.max(0, threshold - total),
    excess: Math.max(0, total - threshold)
  };
}

/* ------------------------------ DOM helpers ------------------------------ */

function byId(id) {
  return typeof document !== 'undefined' ? document.getElementById(id) : null;
}

function setText(id, text) {
  var el = byId(id);
  if (el) el.textContent = text;
}

function fallbackCopy(text) {
  try {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    var ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (e) {
    return false;
  }
}

function copyTextWithFeedback(text, btn, idleLabel, doneLabel) {
  function finish(ok) {
    if (!btn) return;
    btn.textContent = ok ? doneLabel : '복사에 실패했어요. 주소창의 링크를 공유해 주세요.';
    if (typeof window !== 'undefined') {
      window.setTimeout(function () { btn.textContent = idleLabel; }, 2400);
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(
      function () { finish(true); },
      function () { finish(fallbackCopy(text)); }
    );
  } else {
    finish(fallbackCopy(text));
  }
}

/* ------------------------------ ① 연금저축·IRP UI ------------------------------ */

function initPensionCalc() {
  var root = byId('pension');
  if (!root) return;

  var bracketInputs = root.querySelectorAll('input[name="bracket"]');
  var pensionInput = byId('pension-input');
  var pensionSlider = byId('pension-slider');
  var irpInput = byId('irp-input');
  var irpSlider = byId('irp-slider');
  var fillMaxBtn = byId('fill-max-btn');
  var resetBtn = byId('pension-reset-btn');
  var shareBtn = byId('pension-share-btn');
  if (!pensionInput || !pensionSlider || !irpInput || !irpSlider) return;

  function getBracket() {
    for (var i = 0; i < bracketInputs.length; i++) {
      if (bracketInputs[i].checked) return bracketInputs[i].value;
    }
    return 'low';
  }

  function paintRange(slider) {
    var min = Number(slider.min) || 0;
    var max = Number(slider.max) || 1;
    var val = Number(slider.value) || 0;
    var pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    slider.style.setProperty('--fill', Math.max(0, Math.min(100, pct)).toFixed(1) + '%');
  }

  function readMan(input) {
    var max = Number(input.max) || 0;
    var raw = parseFloat(input.value);
    if (!isFinite(raw) || raw < 0) raw = 0;
    if (max > 0 && raw > max) raw = max;
    return Math.round(raw);
  }

  function readWon(input) {
    return readMan(input) * 10000;
  }

  function currentCalc() {
    return calcPension({ bracket: getBracket(), pension: readWon(pensionInput), irp: readWon(irpInput) });
  }

  function renderPension() {
    var r = currentCalc();

    setText('pension-refund', fmtNumber(r.refund));
    setText('pension-formula', '세액공제 대상 ' + fmtMan(r.eligible) + ' × ' + fmtPct(r.rate) + ' (지방소득세 포함)');

    var usedPct = Math.round((r.eligible / PENSION_COMBINED_LIMIT) * 100);
    var fillEl = byId('pension-meter-fill');
    if (fillEl) fillEl.style.width = Math.max(0, Math.min(100, usedPct)) + '%';
    setText('pension-meter-right', fmtMan(r.eligible) + ' 사용 (' + usedPct + '%)');

    setText('pension-total-paid', fmtMan(r.totalPaid));
    setText('pension-eligible', fmtMan(r.eligible));
    setText('pension-remaining', r.remaining > 0 ? fmtMan(r.remaining) : '0원');

    var note = byId('pension-note');
    if (note) {
      var msg;
      var warn = false;
      if (r.eligible <= 0) {
        msg = '납입액을 입력하면 예상 환급액이 여기에 표시돼요.';
      } else if (r.remaining === 0 && r.excluded === 0) {
        msg = '한도를 가득 채웠어요! 지금 구간 기준 최대 환급액은 ' + fmtWon(r.maxRefund) + '이에요.';
      } else if (r.excluded > 0 && r.moveToIrp > 0) {
        warn = true;
        msg = '한도 초과 ' + fmtMan(r.excluded) + '은 공제되지 않았어요. 연금저축 600만 원 초과분 ' + fmtMan(r.moveToIrp) + '을 IRP로 납입하면 ' + fmtWon(r.extraRefundIfMoved) + '을 더 돌려받을 수 있어요.';
      } else if (r.excluded > 0) {
        warn = true;
        msg = '합산 한도 900만 원을 넘어 ' + fmtMan(r.excluded) + '은 세액공제 대상에서 제외됐어요.';
      } else {
        msg = '한도까지 ' + fmtMan(r.remaining) + ' 남았어요. 더 납입하면 최대 ' + fmtWon(Math.round(r.remaining * r.rate)) + '을 더 돌려받을 수 있어요.';
      }
      note.textContent = msg;
      note.classList.toggle('is-warn', warn);
    }

    if (shareBtn) shareBtn.hidden = false;
  }

  function syncFromNumber(input, slider) {
    var max = Number(input.max) || 0;
    var raw = parseFloat(input.value);
    if (isFinite(raw) && max > 0 && raw > max) input.value = String(max);
    if (isFinite(raw) && raw < 0) input.value = '0';
    slider.value = String(readMan(input));
    paintRange(slider);
    renderPension();
  }

  function syncFromSlider(slider, input) {
    input.value = String(slider.value);
    paintRange(slider);
    renderPension();
  }

  function setBoth(input, slider, man) {
    input.value = String(man);
    slider.value = String(man);
    paintRange(slider);
  }

  pensionInput.addEventListener('input', function () { syncFromNumber(pensionInput, pensionSlider); });
  pensionInput.addEventListener('blur', function () {
    pensionInput.value = String(readMan(pensionInput));
    syncFromNumber(pensionInput, pensionSlider);
  });
  pensionSlider.addEventListener('input', function () { syncFromSlider(pensionSlider, pensionInput); });

  irpInput.addEventListener('input', function () { syncFromNumber(irpInput, irpSlider); });
  irpInput.addEventListener('blur', function () {
    irpInput.value = String(readMan(irpInput));
    syncFromNumber(irpInput, irpSlider);
  });
  irpSlider.addEventListener('input', function () { syncFromSlider(irpSlider, irpInput); });

  for (var i = 0; i < bracketInputs.length; i++) {
    bracketInputs[i].addEventListener('change', renderPension);
  }

  if (fillMaxBtn) {
    fillMaxBtn.addEventListener('click', function () {
      setBoth(pensionInput, pensionSlider, 600);
      setBoth(irpInput, irpSlider, 300);
      renderPension();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      setBoth(pensionInput, pensionSlider, 0);
      setBoth(irpInput, irpSlider, 0);
      renderPension();
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener('click', function () {
      var r = currentCalc();
      var bracketText = getBracket() === 'high' ? '총급여 5,500만 원 초과(13.2%)' : '총급여 5,500만 원 이하(16.5%)';
      var text = '[돈살롱 연말정산 막차 계산기]\n' +
        bracketText + ' · 연금저축 ' + fmtMan(r.pension) + ' + IRP ' + fmtMan(r.irp) + '\n' +
        '예상 세액공제 환급액: ' + fmtWon(r.refund) + '\n' +
        '12월 31일 마감! 내 환급액도 계산해 보세요 → ' + SITE_URL;
      copyTextWithFeedback(text, shareBtn, '결과 복사하기', '복사했어요 ✓');
    });
  }

  paintRange(pensionSlider);
  paintRange(irpSlider);
  renderPension();
}

/* ------------------------------ ② 카드 소득공제 UI ------------------------------ */

function initCardCalc() {
  var root = byId('cards');
  if (!root) return;

  var salaryInput = byId('card-salary');
  var creditInput = byId('card-credit');
  var debitInput = byId('card-debit');
  var traditionalInput = byId('card-traditional');
  var cultureInput = byId('card-culture');
  var childrenSelect = byId('card-children');
  var remainingInput = byId('card-remaining');
  var emptyBox = byId('card-empty');
  var resultsBox = byId('card-results');
  if (!salaryInput || !creditInput || !debitInput || !emptyBox || !resultsBox) return;

  function manOf(input) {
    if (!input) return 0;
    var n = parseFloat(input.value);
    if (!isFinite(n) || n < 0) return 0;
    return n;
  }

  function highlightPresets(selector, man) {
    var btns = root.querySelectorAll(selector);
    for (var i = 0; i < btns.length; i++) {
      var target = Number(btns[i].getAttribute('data-man'));
      btns[i].classList.toggle('is-active', Math.round(man) === target);
    }
  }

  function buildInput() {
    return {
      gross: Math.round(manOf(salaryInput) * 10000),
      credit: Math.round(manOf(creditInput) * 10000),
      debit: Math.round(manOf(debitInput) * 10000),
      traditional: Math.round(manOf(traditionalInput) * 10000),
      culture: Math.round(manOf(cultureInput) * 10000),
      children: Number(childrenSelect ? childrenSelect.value : 0) || 0
    };
  }

  function addRow(list, label, value, cls) {
    var li = document.createElement('li');
    if (cls) li.className = cls;
    var span = document.createElement('span');
    span.textContent = label;
    var strong = document.createElement('strong');
    strong.textContent = value;
    li.appendChild(span);
    li.appendChild(strong);
    list.appendChild(li);
  }

  function renderCard() {
    var salaryMan = manOf(salaryInput);
    var remainingMan = manOf(remainingInput);
    highlightPresets('.salary-preset', salaryMan);
    highlightPresets('.remaining-preset', remainingMan);

    var hasSalary = salaryInput.value.trim() !== '' && salaryMan > 0;
    if (!hasSalary) {
      emptyBox.hidden = false;
      resultsBox.hidden = true;
      return;
    }
    emptyBox.hidden = true;
    resultsBox.hidden = false;

    var input = buildInput();
    var r = calcCard(input);

    /* 문화체육 안내 문구: 총급여 7천만 원 초과 시 별도 30% 미적용 */
    var cultureHint = byId('card-culture-hint');
    if (cultureHint) {
      var hintText = r.over70m ? cultureHint.getAttribute('data-high-hint') : cultureHint.getAttribute('data-low-hint');
      if (hintText) cultureHint.textContent = hintText;
    }
    var cultureField = byId('card-culture-field');
    if (cultureField) cultureField.classList.toggle('is-dim', r.over70m);

    setText('card-threshold', fmtMan(r.threshold));
    setText('card-total', fmtMan(r.total));
    if (r.total < r.threshold) {
      setText('card-gap-label', '남은 문턱');
      setText('card-gap-value', fmtMan(r.gap));
    } else {
      setText('card-gap-label', '초과 금액');
      setText('card-gap-value', r.excess > 0 ? fmtMan(r.excess) : '0원');
    }

    /* 진행률 */
    var ratio = r.threshold > 0 ? (r.total / r.threshold) * 100 : 0;
    var fill = byId('card-progress-fill');
    if (fill) {
      fill.style.width = Math.min(100, Math.max(0, ratio)).toFixed(1) + '%';
      fill.classList.toggle('is-over', r.total >= r.threshold);
    }
    setText('card-progress-caption', '문턱의 ' + Math.round(ratio) + '%');
    var flag = byId('card-progress-flag');
    if (flag) {
      if (r.total > r.threshold) {
        flag.hidden = false;
        flag.textContent = '문턱 돌파!';
      } else if (r.total === r.threshold && r.threshold > 0) {
        flag.hidden = false;
        flag.textContent = '문턱 도달!';
      } else {
        flag.hidden = true;
      }
    }

    /* 결제수단 추천 */
    var advice = byId('card-advice');
    var titleText, textText, state;
    if (r.total < r.threshold) {
      state = 'before';
      titleText = '아직 25% 문턱 전이에요 — 남은 연말 결제는 체크카드·현금영수증으로!';
      textText = '문턱까지 ' + fmtMan(r.gap) + ' 남았어요. 문턱까지의 사용액은 어떤 결제수단으로 써도 소득공제가 0원이에요. 연말에 어차피 쓸 지출이 있다면 먼저 문턱을 넘기고, 문턱을 넘긴 금액부터는 체크카드·현금영수증(30%)이 신용카드(15%)보다 2배 유리해요.';
    } else if (r.credit >= r.threshold) {
      state = 'check';
      titleText = '남은 연말 결제는 체크카드·현금영수증!';
      textText = '이미 신용카드만으로 문턱(총급여의 25%)을 넘었어요. 신용카드 ' + fmtMan(r.credit) + ' vs 문턱 ' + fmtMan(r.threshold) + '. 남은 결제를 신용카드로 하면 15%, 체크카드·현금영수증으로 하면 30%가 공제돼요.';
    } else {
      state = 'mixed';
      titleText = '문턱은 넘겼어요 — 남은 결제는 체크카드·현금영수증!';
      textText = '문턱은 넘겼고, 신용카드는 문턱까지 ' + fmtMan(r.threshold - r.credit) + ' 여유가 있어요. 그 안에서는 신용카드도 괜찮지만, 문턱을 넘는 결제부터는 체크카드·현금영수증(30%)이 신용카드(15%)보다 2배 유리해요.';
    }
    if (r.baseCapped) {
      textText += ' 이미 기본 한도(' + fmtMan(r.baseCap) + ')를 가득 채웠어요 🎉 추가로는 전통시장·대중교통(40%) 추가 한도를 노려보세요.';
    }
    if (advice) advice.setAttribute('data-state', state);
    setText('card-advice-title', titleText);
    setText('card-advice-text', textText);

    /* 예상 소득공제액 & 계산 내역 */
    setText('card-deduction', fmtNumber(r.totalDeduction));
    var list = byId('card-breakdown');
    if (list) {
      list.innerHTML = '';
      if (r.credit > 0) addRow(list, '신용카드 ' + fmtMan(r.credit) + ' × 15%', fmtWon(r.credit * 0.15));
      if (r.debit > 0) addRow(list, '체크·현금 ' + fmtMan(r.debit) + ' × 30%', fmtWon(r.debit * 0.30));
      if (r.culture > 0) addRow(list, '문화체육 ' + fmtMan(r.culture) + ' × 30%', fmtWon(r.culture * 0.30));
      if (r.traditional > 0) addRow(list, '전통시장·대중교통 ' + fmtMan(r.traditional) + ' × 40%', fmtWon(r.traditional * 0.40));
      if (r.minus > 0) addRow(list, '(−) 문턱 차감 (25% = ' + fmtMan(r.threshold) + ')', '−' + fmtWon(r.minus), 'is-minus');
      if (r.baseCapped) addRow(list, '기본 한도 적용 (' + fmtMan(r.baseCap) + ')', '−' + fmtWon(r.grossDeduction - r.baseCap), 'is-minus');
      if (r.extraPart > 0) addRow(list, '한도 초과분 추가 공제', '+' + fmtWon(r.extraPart), 'is-plus');
      if (list.children.length === 0) addRow(list, '아직 카드 사용액이 없어요', fmtWon(0));
    }

    /* 한도 안내 */
    var childText = r.children === 0 ? '자녀 없음' : (r.children === 1 ? '자녀 1명' : '자녀 2명 이상');
    var noteParts = [];
    noteParts.push('기본 한도 ' + fmtMan(r.baseCap) + ' · ' + (r.over70m ? '총급여 7천만 원 초과' : '총급여 7천만 원 이하') + ' · ' + childText + ' · 추가 한도 최대 ' + fmtMan(r.extraCap));
    if (r.baseCapped) {
      noteParts.push('기본 한도를 가득 채웠어요. 일반 신용·체크카드 사용을 더 늘려도 소득공제는 늘지 않고, 전통시장·대중교통(40%)으로 추가 한도까지 더 받을 수 있어요.');
    }
    if (r.cultureExcluded > 0) {
      noteParts.push('총급여 7천만 원 초과로 문화체육 ' + fmtMan(r.cultureExcluded) + '은 계산에서 제외했어요. 신용·체크카드 사용액에 합산해 입력해 주세요.');
    }
    var limitNote = byId('card-limit-note');
    if (limitNote) {
      limitNote.textContent = noteParts.join(' ');
      limitNote.classList.toggle('is-cap', r.baseCapped);
    }

    /* 연말 남은 지출 시뮬레이터 */
    var simBox = byId('card-sim');
    if (simBox) {
      if (remainingMan > 0) {
        var remWon = Math.round(remainingMan * 10000);
        var withCredit = calcCard({
          gross: input.gross, credit: input.credit + remWon, debit: input.debit,
          traditional: input.traditional, culture: input.culture, children: input.children
        });
        var withDebit = calcCard({
          gross: input.gross, credit: input.credit, debit: input.debit + remWon,
          traditional: input.traditional, culture: input.culture, children: input.children
        });
        var gainCredit = withCredit.totalDeduction - r.totalDeduction;
        var gainDebit = withDebit.totalDeduction - r.totalDeduction;

        simBox.hidden = false;
        setText('card-sim-amount', fmtMan(remWon));
        setText('card-sim-credit', '+' + fmtWon(gainCredit));
        setText('card-sim-debit', '+' + fmtWon(gainDebit));

        var creditCardEl = byId('card-sim-credit-card');
        var debitCardEl = byId('card-sim-debit-card');
        if (creditCardEl) creditCardEl.classList.toggle('is-winner', gainCredit > gainDebit);
        if (debitCardEl) debitCardEl.classList.toggle('is-winner', gainDebit > gainCredit);

        var simResult = byId('card-sim-result');
        if (simResult) {
          simResult.classList.remove('is-neutral');
          if (gainDebit > gainCredit) {
            simResult.textContent = '체크카드·현금영수증이 ' + fmtWon(gainDebit - gainCredit) + ' 더 유리해요!';
          } else if (gainCredit > gainDebit) {
            simResult.textContent = '신용카드가 ' + fmtWon(gainCredit - gainDebit) + ' 더 유리해요!';
          } else if (gainCredit === 0) {
            simResult.classList.add('is-neutral');
            if (r.total + remWon < r.threshold) {
              simResult.textContent = '아직 문턱을 넘지 못해 추가 공제가 0원이에요. 문턱까지 ' + fmtMan(r.threshold - (r.total + remWon)) + ' 더 남았어요.';
            } else if (r.total + remWon === r.threshold) {
              simResult.textContent = '딱 문턱에 도달했어요. 문턱을 넘는 금액부터 공제가 시작돼요!';
            } else if (r.baseCapped) {
              simResult.textContent = '이미 기본 한도를 가득 채워 추가 공제가 없어요. 전통시장·대중교통(40%)은 추가 한도로 더 받을 수 있어요.';
            } else {
              simResult.textContent = '추가되는 소득공제가 없어요.';
            }
          } else {
            simResult.classList.add('is-neutral');
            simResult.textContent = '어느 쪽으로 써도 공제가 ' + fmtWon(gainDebit) + ' 늘어나요. 신용카드가 문턱을 넘는 순간부터는 체크·현금(30%)이 유리해요.';
          }
        }
      } else {
        simBox.hidden = true;
      }
    }
  }

  var numericIds = ['card-salary', 'card-credit', 'card-debit', 'card-traditional', 'card-culture', 'card-remaining'];
  for (var i = 0; i < numericIds.length; i++) {
    var el = byId(numericIds[i]);
    if (el) el.addEventListener('input', renderCard);
  }
  if (childrenSelect) childrenSelect.addEventListener('change', renderCard);

  var salaryPresets = root.querySelectorAll('.salary-preset');
  for (var j = 0; j < salaryPresets.length; j++) {
    salaryPresets[j].addEventListener('click', function (ev) {
      salaryInput.value = ev.currentTarget.getAttribute('data-man');
      renderCard();
    });
  }
  var remainingPresets = root.querySelectorAll('.remaining-preset');
  for (var k = 0; k < remainingPresets.length; k++) {
    remainingPresets[k].addEventListener('click', function (ev) {
      if (remainingInput) remainingInput.value = ev.currentTarget.getAttribute('data-man');
      renderCard();
    });
  }

  renderCard();
}

/* ------------------------------ ③ 체크리스트 (localStorage) ------------------------------ */

function readChecklistState() {
  try {
    var raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    var data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return data;
  } catch (e) {
    return {};
  }
}

function writeChecklistState(state) {
  try {
    window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
  }
}

function initChecklist() {
  var list = byId('checklist-list');
  if (!list) return;
  var inputs = list.querySelectorAll('.check-input');
  var total = inputs.length;
  if (!total) return;

  var state = readChecklistState();
  var countEl = byId('checklist-count');
  var subEl = byId('checklist-sub');
  var barEl = byId('checklist-bar-fill');
  var barWrap = byId('checklist-progressbar');
  var completeEl = byId('checklist-complete');
  var resetBtn = byId('checklist-reset');

  function renderChecklist() {
    var done = 0;
    for (var i = 0; i < total; i++) {
      var input = inputs[i];
      var key = input.getAttribute('data-item');
      var checked = !!state[key];
      input.checked = checked;
      var item = input.closest ? input.closest('.check-item') : null;
      if (item) item.classList.toggle('is-done', checked);
      if (checked) done++;
    }
    if (countEl) countEl.textContent = String(done);
    if (barEl) barEl.style.width = (done / total) * 100 + '%';
    if (barWrap) barWrap.setAttribute('aria-valuenow', String(done));
    if (completeEl) completeEl.hidden = done !== total;
    if (subEl) {
      var msg;
      if (done === 0) msg = '연말정산 막차, 오늘 하나씩 체크해 보세요!';
      else if (done < 3) msg = '좋은 출발이에요! 남은 항목도 하나씩 챙겨요.';
      else if (done < total) msg = '거의 다 왔어요! 남은 항목을 확인해 보세요.';
      else msg = '5가지 모두 완료! 연말정산 막차 성공 🎉';
      subEl.textContent = msg;
    }
  }

  for (var i = 0; i < total; i++) {
    inputs[i].addEventListener('change', function (ev) {
      var target = ev.currentTarget;
      var key = target.getAttribute('data-item');
      if (target.checked) state[key] = true;
      else delete state[key];
      writeChecklistState(state);
      renderChecklist();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      state = {};
      writeChecklistState(state);
      renderChecklist();
    });
  }

  renderChecklist();
}

/* ------------------------------ hero D-day ------------------------------ */

function initHero() {
  var badge = byId('dday-badge');
  var label = byId('dday-label');
  var prefix = byId('dday-prefix');
  var todayLabel = byId('today-label');
  if (!badge || !label) return;

  var now = new Date();
  var d = calcDday(now);
  label.textContent = d.label;
  if (d.status === 'today') {
    if (prefix) prefix.textContent = '오늘 마감';
  } else if (d.status === 'after') {
    badge.classList.add('is-closed');
    if (prefix) prefix.textContent = '2026년 연말정산 마감';
    label.textContent = '종료';
  } else if (prefix) {
    prefix.textContent = '12월 31일 마감';
  }

  if (todayLabel) {
    todayLabel.textContent = kstDateLabel(now);
    var p = kstParts(now);
    todayLabel.setAttribute('datetime', p.y + '-' + pad2(p.m) + '-' + pad2(p.d));
  }

  var yearEl = byId('footer-year');
  if (yearEl) yearEl.textContent = String(kstParts(now).y);
}

/* ------------------------------ init ------------------------------ */

function init() {
  initHero();
  initPensionCalc();
  initCardCalc();
  initChecklist();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    calcPension: calcPension,
    calcCard: calcCard,
    calcDday: calcDday,
    kstParts: kstParts,
    kstDateLabel: kstDateLabel,
    fmtNumber: fmtNumber,
    fmtWon: fmtWon,
    fmtMan: fmtMan,
    fmtPct: fmtPct,
    PENSION_LIMIT: PENSION_LIMIT,
    PENSION_COMBINED_LIMIT: PENSION_COMBINED_LIMIT,
    DEADLINE: DEADLINE
  };
}
