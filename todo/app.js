'use strict';

const $ = selector => document.querySelector(selector);
const key = 'den.tasks.v1';
const samples = [
  'Подготовить презентацию',
  'Купить продукты на ужин',
  'Прогуляться в парке',
  'Составить план на неделю',
  'Сделать зарядку'
].map((text, i) => ({text, done: i >= 3}));

function readTasks() {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return samples;
    const data = JSON.parse(raw);
    if (Array.isArray(data) && data.every(t =>
      typeof t?.text === 'string' && typeof t.done === 'boolean')) return data;
  } catch {}
  $('#warning').hidden = false;
  return [];
}

let tasks = readTasks();
let filter = 'all';
let removed = [];
let timer;

function save(name, value) {
  try {
    localStorage.setItem(name, value);
  } catch {
    $('#warning').hidden = false;
  }
}

function render() {
  const done = tasks.filter(t => t.done).length;
  $('#summary').textContent = 'Выполнено ' + done + ' из ' + tasks.length;
  $('#bar').style.width = (tasks.length ? done / tasks.length * 100 : 0) + '%';
  $('#left').textContent = 'Осталось: ' + (tasks.length - done);
  $('#clear').hidden = done === 0;
  for (const button of document.querySelectorAll('nav button')) {
    button.setAttribute('aria-pressed', button.dataset.filter === filter);
  }

  const list = $('ul');
  list.replaceChildren();
  tasks.forEach((task, index) => {
    if (filter !== 'all' && task.done !== (filter === 'done')) return;
    const row = $('template').content.firstElementChild.cloneNode(true);
    const check = row.querySelector('input');
    row.querySelector('span').textContent = task.text;
    check.checked = task.done;
    check.onchange = () => {
      task.done = check.checked;
      commit();
      if (filter === 'all') list.children[index].querySelector('input').focus();
      else $('nav [aria-pressed=true]').focus();
    };
    const button = row.querySelector('button');
    button.setAttribute('aria-label', 'Удалить «' + task.text + '»');
    button.onclick = () => remove(t => t === task);
    list.append(row);
  });

  $('#empty').hidden = list.children.length > 0;
  $('#empty').textContent = {
    all: 'Список пуст. Добавьте первую задачу!',
    active: 'Активных задач нет',
    done: 'Пока нет выполненных задач'
  }[filter];
}

function commit() {
  save(key, JSON.stringify(tasks));
  render();
}

function remove(matches) {
  removed = tasks.map((task, index) => ({task, index})).filter(r => matches(r.task));
  tasks = tasks.filter(t => !matches(t));
  commit();
  $('aside').hidden = false;
  $('aside span').textContent = removed.length === 1 ? 'Задача удалена' : 'Удалено задач: ' + removed.length;
  clearTimeout(timer);
  timer = setTimeout(() => {
    $('aside').hidden = true;
    removed = [];
  }, 6500);
}

$('#undo').onclick = () => {
  clearTimeout(timer);
  for (const {task, index} of removed) tasks.splice(index, 0, task);
  removed = [];
  $('aside').hidden = true;
  filter = 'all';
  commit();
};
$('#clear').onclick = () => remove(t => t.done);

const input = $('#task');
input.oninput = () => input.setCustomValidity('');
$('form').onsubmit = event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    input.setCustomValidity('Введите текст задачи');
    input.reportValidity();
    return;
  }
  tasks.push({text, done: false});
  if (filter === 'done') filter = 'all';
  input.value = '';
  commit();
  input.focus();
};
$('nav').onclick = event => {
  if (!event.target.dataset.filter) return;
  filter = event.target.dataset.filter;
  render();
};

function setTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  $('#theme').setAttribute('aria-pressed', dark);
  $('#theme svg').innerHTML = dark
    ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>'
    : '<path d="M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z"/>';
}
try { setTheme(localStorage.getItem('den.dark') === 'true'); } catch {}
$('#theme').onclick = () => {
  const dark = !document.documentElement.classList.contains('dark');
  setTheme(dark);
  save('den.dark', String(dark));
};

function updateDate() {
  $('time').textContent = new Date().toLocaleDateString('ru-RU', {
    weekday: 'long', day: 'numeric', month: 'long'
  });
}
updateDate();
setInterval(updateDate, 60000);
render();
