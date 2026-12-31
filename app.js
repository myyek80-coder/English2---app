let currentLesson = null;
let currentVocabIndex = 0;

async function loadIndex() {
  const res = await fetch('data/index.json');
  const data = await res.json();
  renderHome(data.levels);
}

function renderHome(levels) {
  const app = document.getElementById('app');
  app.innerHTML = `<h1>آموزش انگلیسی</h1>`;
  levels.forEach(level => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<h2>${level.title}</h2>`;
    level.lessons.forEach(lesson => {
      const btn = document.createElement('button');
      btn.textContent = lesson.title;
      btn.onclick = () => loadLesson(lesson.file);
      card.appendChild(btn);
    });
    app.appendChild(card);
  });
}

async function loadLesson(file) {
  const res = await fetch(file);
  currentLesson = await res.json();
  currentVocabIndex = 0;
  renderLessonMenu();
}

function renderLessonMenu() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <h1>${currentLesson.title}</h1>
    <div class="nav">
      <button onclick="showSection('vocab')">لغات</button>
      <button onclick="showSection('grammar')">گرامر</button>
      <button onclick="showSection('conversation')">مکالمه</button>
      <button onclick="showSection('speaking')">گفتار</button>
      <button onclick="showSection('listening')">شنیدار</button>
      <button onclick="showSection('story')">داستان</button>
    </div>
    <div id="content"></div>
    <button class="secondary" onclick="loadIndex()">⬅️ بازگشت به خانه</button>
  `;
  showSection('vocab');
}

function showSection(section) {
  const content = document.getElementById('content');
  content.innerHTML = '';
  if (section === 'vocab') renderVocab(content);
  else if (section === 'grammar') renderGrammar(content);
  else if (section === 'conversation') renderConversation(content);
  else if (section === 'speaking') renderSpeaking(content);
  else if (section === 'listening') renderListening(content);
  else if (section === 'story') renderStory(content);
}

function renderVocab(container) {
  const word = currentLesson.vocabulary[currentVocabIndex];
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `
    <div class="progress">لغت ${currentVocabIndex + 1} از ${currentLesson.vocabulary.length}</div>
    ${word.image ? `<img src="${word.image}" style="width:100%; border-radius:12px;">` : `<div class="emoji">${word.emoji || '📘'}</div>`}
    <div class="word-en" onclick="speak('${word.en}', 'en-US')">${word.en} 🔊</div>
    <div class="word-fa">${word.fa}</div>
  `;
  word.examples.forEach(ex => {
    const exDiv = document.createElement('div');
    exDiv.className = 'example';
    exDiv.innerHTML = `
      <div class="example-en" onclick="speak('${ex.en}', 'en-US')">${ex.en} 🔊</div>
      <div class="example-fa">${ex.fa}</div>
    `;
    card.appendChild(exDiv);
  });
  const nav = document.createElement('div');
  nav.className = 'nav';
  if (currentVocabIndex > 0) {
    const prev = document.createElement('button');
    prev.className = 'secondary';
    prev.textContent = '⬅️ قبلی';
    prev.onclick = () => { currentVocabIndex--; showSection('vocab'); };
    nav.appendChild(prev);
  }
  if (currentVocabIndex < currentLesson.vocabulary.length - 1) {
    const next = document.createElement('button');
    next.textContent = 'بعدی ➡️';
    next.onclick = () => { currentVocabIndex++; showSection('vocab'); };
    nav.appendChild(next);
  }
  card.appendChild(nav);
  container.appendChild(card);
}

function speak(text, lang) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang || 'en-US';
  utter.rate = 0.9;
  speechSynthesis.speak(utter);
}

function renderGrammar(container) {
  const g = currentLesson.grammar;
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `<h2>${g.title}</h2><p>${g.text}</p>`;
  const btn = document.createElement('button');
  btn.textContent = '🔊 شنیدن توضیح';
  btn.onclick = () => speak(g.text, 'fa-IR');
  card.appendChild(btn);
  container.appendChild(card);
}

function renderConversation(container) {
  const c = currentLesson.conversation;
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `<h2>${c.title}</h2>`;
  c.lines.forEach(line => {
    const div = document.createElement('div');
    div.className = 'example';
    div.innerHTML = `<div class="example-en" onclick="speak('${line.en}', 'en-US')"><b>${line.speaker}:</b> ${line.en} 🔊</div><div class="example-fa">${line.fa}</div>`;
    card.appendChild(div);
  });
  container.appendChild(card);
}

function renderSpeaking(container) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `<h2>گفتار</h2>`;
  currentLesson.speaking.forEach(s => {
    const btn = document.createElement('button');
    btn.textContent = `${s.en} 🔊`;
    btn.onclick = () => speak(s.en, 'en-US');
    card.appendChild(btn);
  });
  container.appendChild(card);
}

function renderListening(container) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `<h2>شنیدار</h2>`;
  currentLesson.listening.forEach(item => {
    const div = document.createElement('div');
    div.className = 'example';
    const audioBtn = document.createElement('button');
    audioBtn.textContent = '🔊 شنیدن';
    audioBtn.onclick = () => speak(item.audioText, 'en-US');
    div.appendChild(audioBtn);
    if (item.options) {
      item.options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'option';
        btn.textContent = opt;
        btn.onclick = () => {
          if (opt === item.answer) btn.classList.add('correct');
          else btn.classList.add('wrong');
        };
        div.appendChild(btn);
      });
    }
    card.appendChild(div);
  });
  container.appendChild(card);
}

function renderStory(container) {
  const s = currentLesson.story;
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `<h2>${s.title}</h2><div class="example-en" onclick="speak(\`${s.text}\`, 'en-US')">${s.text} 🔊</div><div class="example-fa">${s.translation}</div>`;
  if (s.newWords) {
    s.newWords.forEach(w => {
      const div = document.createElement('div');
      div.className = 'example';
      div.innerHTML = `<div class="example-en" onclick="speak('${w.en}', 'en-US')">${w.en} 🔊</div><div class="example-fa">${w.fa}</div>`;
      card.appendChild(div);
    });
  }
  container.appendChild(card);
}

loadIndex();
