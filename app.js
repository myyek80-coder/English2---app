let currentLevel = null;
let currentLesson = null;
let currentVocabIndex = 0;

async function loadIndex() {
  const res = await fetch('data/index.json');
  const data = await res.json();
  renderHome(data.levels);
}

function renderHome(levels) {
  const app = document.getElementById('app');
  app.innerHTML = `<div class="header">آموزش انگلیسی</div>`;

  levels.forEach(level => {
    const titleBar = document.createElement('div');
    titleBar.style.cssText = 'padding:14px 16px; color:#4f5bd5; font-weight:bold; background:white; border-bottom:2px solid #eef2ff;';
    titleBar.textContent = level.title;
    app.appendChild(titleBar);

    level.lessons.forEach((lesson, idx) => {
      const row = document.createElement('div');
      row.className = 'lesson-row';
      row.innerHTML = `
        <div class="lesson-hex" style="background:${lesson.color || '#f5a623'}">${idx + 1}</div>
        <div class="lesson-info">
          <div class="lesson-title-en">${lesson.title}</div>
          <div class="lesson-title-fa">${lesson.subtitle || ''}</div>
        </div>
        ${lesson.free ? '<span class="badge-free">رایگان</span>' : ''}
      `;
      row.onclick = () => loadLesson(lesson.file);
      app.appendChild(row);
    });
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
    <div class="header">${currentLesson.title}</div>
    <div class="section-card" onclick="showSection('vocab')">
      <div><h2>Vocabulary</h2><p>لغات</p></div>
      <span class="section-time">5' ⏱</span>
    </div>
    <div class="section-card" onclick="showSection('grammar')">
      <div><h2>Grammar</h2><p>گرامر</p></div>
      <span class="section-time">12' ⏱</span>
    </div>
    <div class="section-card" onclick="showSection('conversation')">
      <div><h2>Conversation</h2><p>مکالمه</p></div>
      <span class="section-time">2' ⏱</span>
    </div>
    <div class="section-card" onclick="showSection('speaking')">
      <div><h2>Speaking</h2><p>گفتار</p></div>
      <span class="section-time">2' ⏱</span>
    </div>
    <div class="section-card" onclick="showSection('listening')">
      <div><h2>Listening</h2><p>شنیدار</p></div>
      <span class="section-time">2' ⏱</span>
    </div>
    <div class="section-card" onclick="showSection('story')">
      <div><h2>Story</h2><p>داستان</p></div>
      <span class="section-time">3' ⏱</span>
    </div>
    <div class="btn-bar">
      <button class="btn-secondary" onclick="loadIndex()">⬅️ بازگشت</button>
    </div>
  `;
}

function showSection(section) {
  const app = document.getElementById('app');
  if (section === 'vocab') renderVocab(app);
  else if (section === 'grammar') renderGrammar(app);
  else if (section === 'conversation') renderConversation(app);
  else if (section === 'speaking') renderSpeaking(app);
  else if (section === 'listening') renderListening(app);
  else if (section === 'story') renderStory(app);
}

// ===== بخش لغات (اسلایدر) =====
function renderVocab(container) {
  const word = currentLesson.vocabulary[currentVocabIndex];
  container.innerHTML = `
    <div class="header">Vocabulary</div>
    <div class="progress-top">
      <span>لغت ${currentVocabIndex + 1} از ${currentLesson.vocabulary.length}</span>
      <span onclick="renderLessonMenu()" style="cursor:pointer;">✖</span>
    </div>
    <div class="word-container">
      <div class="word-img">${word.emoji || '📘'}</div>
      <div class="word-en" onclick="speak('${word.en}', 'en-US')">${word.en} 🔊</div>
      ${word.pron ? `<div class="word-pron">${word.pron}</div>` : ''}
      <div class="word-fa">${word.fa}</div>
      ${word.examples.map(ex => `
        <div class="example-box" onclick="speak('${ex.en}', 'en-US')">
          <div class="en">${ex.en} 🔊</div>
          <div class="fa">${ex.fa}</div>
        </div>
      `).join('')}
    </div>
    <div class="btn-bar">
      <button class="btn-secondary" ${currentVocabIndex === 0 ? 'disabled' : ''} onclick="prevVocab()">⬅️ قبلی</button>
      <button ${currentVocabIndex === currentLesson.vocabulary.length - 1 ? 'disabled' : ''} onclick="nextVocab()">بعدی ➡️</button>
    </div>
  `;
}

function prevVocab() {
  if (currentVocabIndex > 0) {
    currentVocabIndex--;
    renderVocab(document.getElementById('app'));
  }
}

function nextVocab() {
  if (currentVocabIndex < currentLesson.vocabulary.length - 1) {
    currentVocabIndex++;
    renderVocab(document.getElementById('app'));
  }
}

// ===== تلفظ =====
function speak(text, lang) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang || 'en-US';
  utter.rate = 0.9;
  speechSynthesis.speak(utter);
}

// ===== بخش‌های دیگر (فعلاً همان‌ها) =====
function renderGrammar(container) {
  const g = currentLesson.grammar;
  container.innerHTML = `<div class="header">Grammar</div><div class="word-container"><h2>${g.title}</h2><p>${g.text}</p><button onclick="speak(\`${g.text}\`, 'fa-IR')">🔊 شنیدن</button></div><div class="btn-bar"><button class="btn-secondary" onclick="renderLessonMenu()">⬅️ بازگشت</button></div>`;
}

function renderConversation(container) {
  const c = currentLesson.conversation;
  container.innerHTML = `<div class="header">Conversation</div><div class="word-container"><h2>${c.title}</h2>${c.lines.map(l => `<div class="example-box" onclick="speak('${l.en}','en-US')"><div class="en"><b>${l.speaker}:</b> ${l.en} 🔊</div><div class="fa">${l.fa}</div></div>`).join('')}</div><div class="btn-bar"><button class="btn-secondary" onclick="renderLessonMenu()">⬅️ بازگشت</button></div>`;
}

function renderSpeaking(container) {
  container.innerHTML = `<div class="header">Speaking</div><div class="word-container"><h2>گفتار</h2>${currentLesson.speaking.map(s => `<button style="width:100%;margin:6px 0" onclick="speak('${s.en}','en-US')">${s.en} 🔊</button>`).join('')}</div><div class="btn-bar"><button class="btn-secondary" onclick="renderLessonMenu()">⬅️ بازگشت</button></div>`;
}

function renderListening(container) {
  container.innerHTML = `<div class="header">Listening</div><div class="word-container"><h2>شنیدار</h2>${currentLesson.listening.map(item => `<div class="example-box"><button onclick="speak('${item.audioText}','en-US')">🔊 شنیدن</button></div>`).join('')}</div><div class="btn-bar"><button class="btn-secondary" onclick="renderLessonMenu()">⬅️ بازگشت</button></div>`;
}

function renderStory(container) {
  const s = currentLesson.story;
  container.innerHTML = `<div class="header">Story</div><div class="word-container"><h2>${s.title}</h2><div class="example-box" onclick="speak(\`${s.text}\`,'en-US')"><div class="en">${s.text} 🔊</div><div class="fa">${s.translation}</div></div></div><div class="btn-bar"><button class="btn-secondary" onclick="renderLessonMenu()">⬅️ بازگشت</button></div>`;
}

loadIndex();
