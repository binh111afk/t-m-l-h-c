/* Chạy: node tools/test-gdh-on-tap.cjs */
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.join(__dirname, '..');
const context = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync(path.join(root, 'gdh-data.js'), 'utf8'), context);
vm.runInContext(fs.readFileSync(path.join(root, 'gdh-on-tap.js'), 'utf8'), context);
const bank = context.window.GDH_BANK;
const { drawExam, grade } = context.GdhQuiz;
assert.equal(bank.length, 1000);
assert.equal(new Set(bank.map(q => q.id)).size, 1000);
for (const q of bank) {
  assert.equal(q.options.length, 4);
  assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3);
  assert.ok(q.prompt && q.explanation);
}
for (const mode of ['mixed', '1', '2', '3', '4', '5']) {
  for (let iteration = 0; iteration < 100; iteration++) {
    const exam = drawExam(bank, mode);
    assert.equal(exam.length, 40);
    assert.equal(new Set(exam.map(q => q.id)).size, 40);
    for (const [level, count] of [['nb', 16], ['th', 14], ['vd', 10]]) assert.equal(exam.filter(q => q.level === level).length, count);
    for (const chapter of mode === 'mixed' ? [1, 2, 3, 4, 5] : [Number(mode)]) assert.equal(exam.filter(q => q.chapter === chapter).length, mode === 'mixed' ? 8 : 40);
    for (const q of exam) assert.equal([...q.order].sort().join(','), '0,1,2,3');
    const perfect = exam.map(q => q.order.indexOf(q.answer));
    assert.equal(grade(exam, perfect).score, 10);
    assert.equal(grade(exam, perfect.map(a => (a + 1) % 4)).wrong, 40);
    assert.equal(grade(exam, Array(40).fill(null)).unanswered, 40);
    assert.equal(grade(exam, [perfect[0], ...Array(39).fill(null)]).score, .25);
  }
}
assert.throws(() => drawExam(bank, 'invalid'));
assert.throws(() => drawExam([], 'mixed'));
console.log('PASS: 1.000 câu hợp lệ; 600 đề đúng ma trận, không trùng, xáo đáp án và chấm điểm chính xác.');
