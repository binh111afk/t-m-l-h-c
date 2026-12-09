/* Web tĩnh: dữ liệu và font được đóng gói cùng trang, không gọi API. */
(function () {
  'use strict';
  const CHAPTERS = [
    'Nhập môn nghề giáo',
    'Những vấn đề chung của Giáo dục học',
    'Hoạt động giáo dục ở nhà trường phổ thông',
    'Công tác chủ nhiệm lớp ở trường phổ thông',
    'Tổ chức hoạt động trải nghiệm ở nhà trường phổ thông',
  ];
  const LEVELS = { nb: 'Nhận biết', th: 'Thông hiểu', vd: 'Vận dụng' };
  const KEYS = ['A', 'B', 'C', 'D'];
  const STORAGE_KEY = 'de-ro:gdh-static:v1';
  function shuffled(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function drawExam(bank, mode) {
    if (!['mixed', '1', '2', '3', '4', '5'].includes(String(mode))) throw new Error('Bộ đề không hợp lệ.');
    const chapters = mode === 'mixed' ? [1, 2, 3, 4, 5] : [Number(mode)];
    const bonus = Math.floor(Math.random() * 5) + 1;
    const selected = chapters.flatMap(chapter => {
      const quotas = mode !== 'mixed' ? [16, 14, 10] : chapter === bonus ? [4, 2, 2] : [3, 3, 2];
      return ['nb', 'th', 'vd'].flatMap((level, index) => {
        const pool = bank.filter(q => q.chapter === chapter && q.level === level);
        if (pool.length < quotas[index]) throw new Error('Ngân hàng câu hỏi chưa đủ cho cấu trúc đề.');
        return shuffled(pool).slice(0, quotas[index]);
      });
    });
    return shuffled(selected).map(q => ({ ...q, order: shuffled([0, 1, 2, 3]) }));
  }
  function grade(questions, answers) {
    const answered = answers.filter(a => a !== null).length;
    const correct = questions.filter((q, i) => answers[i] !== null && q.order[answers[i]] === q.answer).length;
    return { answered, correct, wrong: answered - correct, unanswered: questions.length - answered, score: correct * 0.25 };
  }
  globalThis.GdhQuiz = { drawExam, grade };
  if (typeof document === 'undefined') return;
  const $ = id => document.getElementById(id);
  const bank = window.GDH_BANK;
  if (!Array.isArray(bank) || bank.length !== 1000) {
    $('questions').innerHTML = '<p class="notice" role="alert">Không tải được ngân hàng câu hỏi. Hãy giữ file gdh-data.js cạnh file HTML rồi mở lại trang.</p>';
    document.querySelectorAll('button').forEach(button => { button.disabled = true; });
    return;
  }
  const byId = new Map(bank.map(q => [q.id, q]));
  const escape = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  let state = restore() || makeState('mixed');
  let currentIndex = 0;
  let observer;
  let pendingAction = null;
  function makeState(mode) {
    return { mode: String(mode), questions: drawExam(bank, String(mode)), answers: Array(40).fill(null), submitted: false, reviewing: false };
  }
  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || saved.version !== 1 || !['mixed', '1', '2', '3', '4', '5'].includes(saved.mode) || !Array.isArray(saved.items) || saved.items.length !== 40 || !Array.isArray(saved.answers) || saved.answers.length !== 40 || typeof saved.submitted !== 'boolean') return null;
      const ids = new Set();
      const questions = saved.items.map(item => {
        const q = byId.get(item.id);
        if (!q || ids.has(item.id) || (saved.mode !== 'mixed' && q.chapter !== Number(saved.mode)) || !Array.isArray(item.order) || [...item.order].sort().join(',') !== '0,1,2,3') throw new Error('Bài lưu không hợp lệ.');
        ids.add(item.id);
        return { ...q, order: item.order };
      });
      if (!saved.answers.every(a => a === null || Number.isInteger(a) && a >= 0 && a <= 3)) return null;
      return { mode: saved.mode, questions, answers: saved.answers, submitted: saved.submitted, reviewing: saved.submitted && saved.reviewing === true };
    } catch { return null; }
  }
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, mode: state.mode, items: state.questions.map(q => ({ id: q.id, order: q.order })), answers: state.answers, submitted: state.submitted, reviewing: state.reviewing }));
      $('storage-status').hidden = true;
    } catch {
      $('storage-status').textContent = 'Trình duyệt không cho lưu bài. Kết quả hiện tại sẽ mất khi đóng hoặc tải lại trang.';
      $('storage-status').hidden = false;
    }
  }
  function renderQuestion(q, index) {
    return `<article class="question" id="q-${index + 1}" aria-labelledby="prompt-${index}">
      <div class="question-heading"><span class="question-number">Câu ${index + 1}</span><div class="question-tags">${state.mode === 'mixed' ? `<span class="chapter-tag">Chương ${q.chapter}</span>` : ''}<span class="badge">${LEVELS[q.level]}</span></div></div>
      <h2 class="prompt" id="prompt-${index}">${escape(q.prompt)}</h2>
      <div class="options" role="group" aria-labelledby="prompt-${index}">${q.order.map((original, position) => `<button type="button" class="option" data-question="${index}" data-option="${position}" aria-pressed="false"><span class="option-key">${KEYS[position]}</span><span>${escape(q.options[original])}</span></button>`).join('')}</div>
      <div class="feedback" id="feedback-${index}" aria-live="polite"><div class="feedback-inner"><div class="feedback-content"><p class="verdict"></p><p class="explanation"></p></div></div></div>
    </article>`;
  }
  function showFeedback(index) {
    const question = state.questions[index];
    const chosen = state.answers[index];
    if (chosen === null && !state.submitted) return;
    const right = question.order.indexOf(question.answer);
    const article = $(`q-${index + 1}`);
    article.querySelectorAll('.option').forEach((button, option) => {
      button.disabled = true;
      button.setAttribute('aria-pressed', String(option === chosen));
      button.classList.toggle('correct', option === right);
      button.classList.toggle('incorrect', option === chosen && chosen !== right);
      button.setAttribute('aria-label', `${KEYS[option]}. ${question.options[question.order[option]]}${option === right ? '. Đáp án đúng' : option === chosen ? '. Bạn chọn, chưa đúng' : ''}`);
    });
    const feedback = $(`feedback-${index}`);
    const verdict = feedback.querySelector('.verdict');
    verdict.classList.toggle('wrong', chosen !== right);
    verdict.textContent = chosen === null ? `Chưa trả lời · Đáp án ${KEYS[right]}` : chosen === right ? 'Đúng' : `Chưa đúng · Đáp án ${KEYS[right]}`;
    feedback.querySelector('.explanation').textContent = question.explanation;
    feedback.classList.add('open');
  }
  function mapMarkup(mobile) {
    return `${mobile ? '' : '<h2>Danh sách câu</h2>'}<p class="map-count" data-map-count></p><progress max="40" value="0" aria-label="Số câu đã làm"></progress><nav class="map-grid" aria-label="Đi đến câu hỏi">${state.questions.map((q, i) => `<button type="button" class="map-number" data-jump="${i}" aria-label="Câu ${i + 1}">${i + 1}</button>`).join('')}</nav><div class="map-legend"><span><i class="swatch right" aria-hidden="true"></i>Đúng</span><span><i class="swatch wrong" aria-hidden="true"></i>Sai</span><span><i class="swatch" aria-hidden="true"></i>Chưa làm</span></div>${mobile ? '' : '<button type="button" class="button primary map-submit" data-finish>Nộp bài</button>'}`;
  }
  function updateSummary() {
    const result = grade(state.questions, state.answers);
    document.querySelectorAll('[data-map-count]').forEach(el => { el.textContent = `Đã làm ${result.answered} / 40 câu`; });
    document.querySelectorAll('progress').forEach(el => { el.value = result.answered; });
    $('finish-count').textContent = `Đã làm ${result.answered} / 40 câu`;
    $('mobile-count').textContent = `${result.answered}/40`;
    document.querySelectorAll('[data-jump]').forEach(button => {
      const i = Number(button.dataset.jump);
      const answer = state.answers[i];
      const right = answer !== null && state.questions[i].order[answer] === state.questions[i].answer;
      button.classList.toggle('right', answer !== null && right);
      button.classList.toggle('wrong', answer !== null && !right);
      button.classList.toggle('current', i === currentIndex);
      button.setAttribute('aria-label', `Câu ${i + 1}, ${answer === null ? 'chưa làm' : right ? 'đúng' : 'sai'}`);
      if (i === currentIndex) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    });
    [$('finish'), $('mobile-finish'), ...document.querySelectorAll('[data-finish]')].forEach(button => { button.textContent = state.reviewing ? 'Làm đề mới' : state.submitted ? 'Xem kết quả' : 'Nộp bài'; });
  }
  function renderResult() {
    if (!state.submitted) return;
    const result = grade(state.questions, state.answers);
    $('result').innerHTML = `<div class="dialog-heading"><h2 id="result-title">Kết quả</h2><button class="button icon-button" type="button" id="close-result" aria-label="Đóng kết quả"><img class="icon" src="gdh-assets/icon-close.svg" alt=""></button></div><p class="result-score">${result.score.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}<span> / 10 điểm</span></p><p class="result-summary">${result.correct} đúng · ${result.wrong} sai · ${result.unanswered} chưa làm</p><div class="dialog-actions"><button class="button outline" type="button" id="review-result">Xem lại bài</button><button class="button primary" type="button" id="retry">Làm đề mới</button></div>`;
    $('close-result').addEventListener('click', () => $('result').close());
    $('review-result').addEventListener('click', () => $('result').close());
    $('retry').addEventListener('click', () => changeExam(state.mode));
  }
  function render() {
    if (observer) observer.disconnect();
    $('exam-title').textContent = state.mode === 'mixed' ? 'Đề tổng hợp 5 chương' : `Chương ${state.mode}: ${CHAPTERS[Number(state.mode) - 1]}`;
    document.title = `${state.mode === 'mixed' ? 'Đề tổng hợp' : `Chương ${state.mode}`} · Giáo dục học`;
    $('exam-meta').textContent = state.mode === 'mixed' ? '40 câu · 8 câu mỗi chương' : '40 câu · 16 nhận biết, 14 thông hiểu, 10 vận dụng';
    $('questions').innerHTML = state.questions.map(renderQuestion).join('');
    $('desktop-map').innerHTML = mapMarkup(false);
    $('mobile-map').innerHTML = mapMarkup(true);
    state.questions.forEach((q, index) => showFeedback(index));
    currentIndex = 0;
    updateSummary();
    renderResult();
    observeQuestions();
    save();
  }
  function observeQuestions() {
    if (!('IntersectionObserver' in window)) return;
    observer = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length) {
        currentIndex = Number(visible[0].target.id.slice(2)) - 1;
        updateSummary();
      }
    }, { rootMargin: '-95px 0px -55% 0px', threshold: 0 });
    document.querySelectorAll('.question').forEach(el => observer.observe(el));
  }
  function confirmAction(title, message, label, action) {
    pendingAction = action;
    $('confirm-title').textContent = title;
    $('confirm-message').textContent = message;
    $('confirm-action').textContent = label;
    $('confirm-dialog').returnValue = '';
    $('confirm-dialog').showModal();
  }
  function changeExam(mode) {
    const change = () => {
      if ($('map-dialog').open) $('map-dialog').close();
      if ($('result').open) $('result').close();
      state = makeState(String(mode));
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    if (!state.submitted && state.answers.some(a => a !== null)) confirmAction('Làm đề mới?', 'Bài đang làm sẽ được thay bằng đề mới.', 'Làm đề mới', change);
    else change();
  }
  const scrollBehavior = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  function showResult() {
    if ($('map-dialog').open) $('map-dialog').close();
    if (!$('result').open) $('result').showModal();
  }
  function submit() {
    if (state.reviewing) { changeExam(state.mode); return; }
    if (state.submitted) { showResult(); return; }
    const finish = () => {
      state.submitted = true;
      state.questions.forEach((q, i) => showFeedback(i));
      updateSummary(); renderResult(); save();
      showResult();
    };
    const { unanswered } = grade(state.questions, state.answers);
    if (unanswered) confirmAction('Nộp bài?', `Còn ${unanswered} câu chưa làm.`, 'Nộp bài', finish);
    else finish();
  }
  $('questions').addEventListener('click', event => {
    const button = event.target.closest('[data-option]');
    if (!button || state.submitted) return;
    const index = Number(button.dataset.question);
    if (state.answers[index] !== null) return;
    state.answers[index] = Number(button.dataset.option);
    showFeedback(index); updateSummary(); save();
  });
  document.addEventListener('click', event => {
    const jump = event.target.closest('[data-jump]');
    if (jump) {
      const index = Number(jump.dataset.jump);
      if ($('map-dialog').open) $('map-dialog').close();
      const question = $(`q-${index + 1}`);
      question.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      const target = question.querySelector('.option:not(:disabled)') || question;
      if (target === question) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
    if (event.target.closest('[data-finish]')) submit();
    const chapter = event.target.closest('[data-chapter]');
    if (chapter) changeExam(chapter.dataset.chapter);
  });
  $('new-exam').addEventListener('click', () => changeExam(state.mode));
  $('mixed-exam').addEventListener('click', () => changeExam('mixed'));
  $('finish').addEventListener('click', submit);
  $('mobile-finish').addEventListener('click', submit);
  $('open-map').addEventListener('click', () => $('map-dialog').showModal());
  $('close-map').addEventListener('click', () => $('map-dialog').close());
  for (const dialog of [$('map-dialog'), $('confirm-dialog'), $('result')]) {
    dialog.addEventListener('click', event => {
      const rect = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close('cancel');
    });
  }
  $('result').addEventListener('close', () => {
    if (!state.submitted || state.reviewing) return;
    state.reviewing = true;
    updateSummary();
    save();
  });
  $('confirm-dialog').addEventListener('close', () => {
    const action = pendingAction;
    pendingAction = null;
    if ($('confirm-dialog').returnValue === 'accept' && action) action();
  });
  const wideScreen = matchMedia('(min-width: 900px)');
  wideScreen.addEventListener('change', event => { if (event.matches && $('map-dialog').open) $('map-dialog').close(); });
  $('chapter-grid').innerHTML = CHAPTERS.map((title, i) => `<article class="chapter-card"><div class="chapter-card-heading"><span class="badge">Chương ${i + 1}</span><h3>${title}</h3></div><div class="chapter-card-body"><p>40 câu</p><button type="button" class="button outline" data-chapter="${i + 1}">Làm chương ${i + 1}</button></div></article>`).join('');
  let scrollQueued = false;
  function readingProgress() {
    const total = document.documentElement.scrollHeight - innerHeight;
    $('reading-progress').style.transform = `scaleX(${total > 0 ? Math.min(1, scrollY / total) : 0})`;
    scrollQueued = false;
  }
  addEventListener('scroll', () => { if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(readingProgress); } }, { passive: true });
  addEventListener('resize', readingProgress);
  render();
  readingProgress();
})();
