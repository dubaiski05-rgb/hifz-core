import { createPlan, getAyahCount } from '../dist/index.js';

const byId = (id) => document.getElementById(id);
const form = byId('settings');
const surah = byId('surah');
const first = byId('fromAyah');
const last = byId('toAyah');
const slider = byId('step');
const sequence = byId('sequence');
const previous = byId('previous');
const next = byId('next');
const error = byId('error');
const number = new Intl.NumberFormat('en');

let plan;
let index;
let visiblePage;

for (let s = 1; s <= 114; s++) {
  const label = 'Surah ' + s + ' · ' + getAyahCount(s) + ' ayahs';
  surah.add(new Option(label, String(s), s === 1, s === 1));
}

function updateLimits() {
  const max = getAyahCount(Number(surah.value));
  first.max = last.max = String(max);
  if (first.valueAsNumber > max) first.value = String(max);
  if (last.valueAsNumber > max) last.value = String(max);
}

function validateFields() {
  last.setCustomValidity(first.valueAsNumber > last.valueAsNumber
    ? 'The last ayah must be at least the first ayah.'
    : '');
  for (const counter of form.querySelectorAll('.counter')) {
    const input = counter.querySelector('input');
    counter.firstElementChild.disabled = input.valueAsNumber <= Number(input.min);
    counter.lastElementChild.disabled = input.valueAsNumber >= Number(input.max);
  }
}

// Two rows of six at most, even for the longest supported session.
function showPage(step) {
  const perPass = plan.totalSteps / step.passTotal;
  const rowsPerPass = Math.ceil(perPass / 6);
  const row = (step.pass - 1) * rowsPerPass + Math.floor((index % perPass) / 6);
  const page = Math.floor(row / 2);
  if (page === visiblePage) return;
  visiblePage = page;
  sequence.replaceChildren();

  for (let r = page * 2; r < page * 2 + 2; r++) {
    const pass = Math.floor(r / rowsPerPass);
    if (pass >= step.passTotal) break;
    const start = pass * perPass + (r % rowsPerPass) * 6;
    const stop = Math.min(start + 6, (pass + 1) * perPass);
    const line = document.createElement('div');
    line.className = 'pass-row';
    const label = document.createElement('span');
    label.textContent = 'Pass ' + (pass + 1);
    line.append(label);
    for (let i = start; i < stop; i++) {
      const item = plan.at(i);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.key;
      button.dataset.index = String(i);
      const description = 'Step ' + (i + 1) + ', ayah ' + item.key +
        ', repeat ' + item.repeat + ', pass ' + item.pass;
      button.setAttribute('aria-label', description);
      button.title = description;
      if (item.key.length >= 6) line.classList.add('wide');
      line.append(button);
    }
    sequence.append(line);
  }
}

function goTo(i) {
  const step = plan.at(i);
  if (!step) return;
  index = i;
  byId('ayah').textContent = step.key;
  byId('repeat').textContent = step.repeat + ' / ' + step.repeatTotal;
  byId('pass').textContent = step.pass + ' / ' + step.passTotal;
  byId('position').textContent = number.format(i + 1) + ' of ' + number.format(plan.totalSteps);
  slider.value = String(i + 1);
  previous.disabled = i === 0;
  next.disabled = plan.totalSteps === 1;
  next.querySelector('span').textContent = next.disabled
    ? 'Only step'
    : i + 1 === plan.totalSteps ? 'Restart' : 'Next step';
  showPage(step);
  for (const button of sequence.querySelectorAll('button')) {
    const target = Number(button.dataset.index);
    button.classList.toggle('past', target < i);
    if (target === i) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  }
}

function build() {
  const config = {};
  for (const [name, value] of new FormData(form)) config[name] = Number(value);
  try {
    plan = createPlan(config);
  } catch (reason) {
    error.textContent = reason.message;
    error.hidden = false;
    return;
  }
  error.hidden = true;
  const start = config.surah + ':' + config.fromAyah;
  const end = config.surah + ':' + config.toAyah;
  byId('selection').textContent = start === end ? 'Ayah ' + start : start + ' – ' + end;
  slider.max = String(plan.totalSteps);
  slider.disabled = plan.totalSteps === 1;
  visiblePage = undefined;
  goTo(0);
}

form.addEventListener('input', (event) => {
  if (event.target === surah) updateLimits();
  validateFields();
});
form.addEventListener('click', (event) => {
  const button = event.target.closest('[data-delta]');
  if (!button) return;
  const input = button.parentElement.querySelector('input');
  input.stepUp(Number(button.dataset.delta));
  validateFields();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  build();
  if (error.hidden) byId('preview').focus();
});
sequence.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button) goTo(Number(button.dataset.index));
});
slider.addEventListener('input', () => goTo(slider.valueAsNumber - 1));
previous.addEventListener('click', () => goTo(index - 1));
next.addEventListener('click', () => goTo((index + 1) % plan.totalSteps));

function reset() {
  form.reset();
  updateLimits();
  validateFields();
  build();
}

byId('reset').addEventListener('click', reset);
reset();
