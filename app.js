
/* =====================================
   ENGLISH ACADEMY
   Main JavaScript
===================================== */

// اطلاعات فعلی سایت
let currentLevel = null;
let currentLesson = null;
let currentVocabIndex = 0;

// دسترسی به بخش اصلی سایت
const app = document.getElementById('app');

// بررسی وجود بخش اصلی
if (!app) {
  console.error('Element #app not found!');
}

// تبدیل اطلاعات به متن امن HTML
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

// بررسی آرایه
function getArray(value) {
  return Array.isArray(value) ? value : [];
}

// بررسی رنگ معتبر
function getSafeColor(color) {
  return /^#[0-9a-fA-F]{6}$/.test(color || '')
    ? color
    : '#f5a623';
}

// نمایش پیام
function showMessage(message) {
  app.innerHTML = `
    <div class="header">آموزش انگلیسی</div>
    <div class="word-container">
      <p>${escapeHTML(message)}</p>
      <button data-action="home">بازگشت به خانه</button>
    </div>
  `;
}

// =====================================
// 1. بارگذاری فهرست درس‌ها
// =====================================

async function loadIndex() {
  currentLevel = null;
  currentLesson = null;
  currentVocabIndex = 0;

  try {
    app.innerHTML = `
      <div class="header">آموزش انگلیسی</div>
      <div class="word-container">در حال بارگذاری...</div>
    `;

    const response = await fetch('./data/index.json');

    if (!response.ok) {
      throw new Error('فایل فهرست درس‌ها پیدا نشد.');
    }

    const data = await response.json();

    if (!data || !Array.isArray(data.levels)) {
      throw new Error('ساختار فایل فهرست درس‌ها معتبر نیست.');
    }

    renderHome(data.levels);

  } catch (error) {
    console.error(error);
    showMessage('بارگذاری اطلاعات با مشکل مواجه شد. لطفاً دوباره تلاش کنید.');
  }
}

// =====================================
// 2. نمایش صفحه اصلی
// =====================================

function renderHome(levels) {
  let html = `
    <div class="header">آموزش انگلیسی</div>
  `;

  if (levels.length === 0) {
    html += '<div class="word-container">هنوز سطحی اضافه نشده است.</div>';
  }

  levels.forEach(level => {
    const lessons = getArray(level.lessons);

    html += `
      <div class="level-title"
           style="padding:14px 16px;color:#4f5bd5;font-weight:bold;background:white;border-bottom:2px solid #eef2ff;">
        ${escapeHTML(level.title)}
      </div>
    `;

    if (lessons.length === 0) {
      html += `
        <div style="padding:14px 16px;color:#888;">
          درس‌ها به‌زودی اضافه می‌شوند.
        </div>
      `;
    }

    lessons.forEach((lesson, index) => {
      const color = getSafeColor(lesson.color);

      html += `
        <div class="lesson-row"
             role="button"
             tabindex="0"
             data-action="lesson"
             data-file="${escapeHTML(lesson.file)}">

          <div class="lesson-hex"
               style="background:${color}">
            ${index + 1}
          </div>

          <div class="lesson-info">
            <div class="lesson-title-en">
              ${escapeHTML(lesson.title)}
            </div>

            <div class="lesson-title-fa">
              ${escapeHTML(lesson.subtitle)}
            </div>
          </div>

          ${lesson.free === true
            ? '<span class="badge-free">رایگان</span>'
            : ''}
        </div>
      `;
    });
  });

  app.innerHTML = html;
}

// =====================================
// 3. بارگذاری محتوای درس
// =====================================

async function loadLesson(file) {
  try {
    // جلوگیری از مسیرهای نامعتبر
    if (
      typeof file !== 'string' ||
      !file.startsWith('data/') ||
      file.includes('..')
    ) {
      throw new Error('مسیر فایل درس معتبر نیست.');
    }

    app.innerHTML = `
      <div class="header">آموزش انگلیسی</div>
      <div class="word-container">در حال بارگذاری درس...</div>
    `;

    const response = await fetch('./' + file);

    if (!response.ok) {
      throw new Error('فایل درس پیدا نشد.');
    }

    const data = await response.json();

    if (!data || typeof data !== 'object') {
      throw new Error('اطلاعات درس معتبر نیست.');
    }

    currentLesson = data;
    currentVocabIndex = 0;

    renderLessonMenu();

  } catch (error) {
    console.error(error);
    showMessage('بارگذاری درس ناموفق بود. لطفاً دوباره تلاش کنید.');
  }
}

// =====================================
// 4. منوی بخش‌های آموزشی
// =====================================

function renderLessonMenu() {
  if (!currentLesson) return;

  const sections = [
    ['vocab', 'Vocabulary', 'لغات', "5'"],
    ['grammar', 'Grammar', 'گرامر', "12'"],
    ['conversation', 'Conversation', 'مکالمه', "2'"],
    ['speaking', 'Speaking', 'گفتار', "2'"],
    ['listening', 'Listening', 'شنیدار', "2'"],
    ['story', 'Story', 'داستان', "3'"]
  ];

  app.innerHTML = `
    <div class="header">
      ${escapeHTML(currentLesson.title)}
    </div>

    ${sections.map(section => `
      <div class="section-card"
           role="button"
           tabindex="0"
           data-action="section"
           data-section="${section[0]}">

        <div>
          <h2>${section[1]}</h2>
          <p>${section[2]}</p>
        </div>

        <span class="section-time">
          ${section[3]} ⏱
        </span>

      </div>
    `).join('')}

    <div class="btn-bar">
      <button class="btn-secondary" data-action="home">
        ⬅️ بازگشت
      </button>
    </div>
  `;
}

// =====================================
// 5. انتخاب بخش آموزشی
// =====================================

function showSection(section) {
  if (!currentLesson) return;

  const container = app;

  const sections = {
    vocab: renderVocab,
    grammar: renderGrammar,
    conversation: renderConversation,
    speaking: renderSpeaking,
    listening: renderListening,
    story: renderStory
  };

  if (sections[section]) {
    sections[section](container);
  }
}

// =====================================
// 6. بخش لغات
// =====================================

function renderVocab(container) {
  const vocabulary = getArray(currentLesson.vocabulary);

  if (vocabulary.length === 0) {
    showMessage('هنوز لغتی برای این درس اضافه نشده است.');
    return;
  }

  const word = vocabulary[currentVocabIndex];

  if (!word) return;

  container.innerHTML = `
    <div class="header">Vocabulary</div>

    <div class="progress-top">
      <span>
        لغت ${currentVocabIndex + 1} از ${vocabulary.length}
      </span>

      <button class="btn-secondary"
              data-action="menu">
        ✖
      </button>
    </div>

    <div class="word-container">

      <div class="word-img">
        ${escapeHTML(word.emoji || '📘')}
      </div>

      <div class="word-en">
        ${escapeHTML(word.en)}
        <button data-action="speak"
                data-text="${escapeHTML(word.en)}">
          🔊
        </button>
      </div>

      ${word.pron
        ? `<div class="word-pron">${escapeHTML(word.pron)}</div>`
        : ''}

      <div class="word-fa">
        ${escapeHTML(word.fa)}
      </div>

      ${getArray(word.examples).map(example => `
        <div class="example-box"
             role="button"
             tabindex="0"
             data-action="speak"
             data-text="${escapeHTML(example.en)}">

          <div class="en">
            ${escapeHTML(example.en)} 🔊
          </div>

          <div class="fa">
            ${escapeHTML(example.fa)}
          </div>

        </div>
      `).join('')}

    </div>

    <div class="btn-bar">

      <button class="btn-secondary"
              data-action="prev"
              ${currentVocabIndex === 0 ? 'disabled' : ''}>
        ⬅️ قبلی
      </button>

      <button data-action="next"
              ${currentVocabIndex === vocabulary.length - 1 ? 'disabled' : ''}>
        بعدی ➡️
      </button>

    </div>
  `;
}

function prevVocab() {
  if (currentVocabIndex > 0) {
    currentVocabIndex--;
    renderVocab(app);
  }
}

function nextVocab() {
  const vocabulary = getArray(currentLesson?.vocabulary);

  if (currentVocabIndex < vocabulary.length - 1) {
    currentVocabIndex++;
    renderVocab(app);
  }
}

// =====================================
// 7. سیستم تلفظ
// =====================================

function speak(text, lang = 'en-US') {
  if (!('speechSynthesis' in window)) {
    alert('مرورگر شما از قابلیت تلفظ پشتیبانی نمی‌کند.');
    return;
  }

  if (!text) return;

  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);

  utterance.lang = lang;
  utterance.rate = 0.85;
  utterance.pitch = 1;

  speechSynthesis.speak(utterance);
}

// =====================================
// 8. بخش گرامر
// =====================================

function renderGrammar(container) {
  const grammar = currentLesson.grammar;

  if (!grammar) {
    showMessage('محتوای گرامر هنوز اضافه نشده است.');
    return;
  }

  container.innerHTML = `
    <div class="header">Grammar</div>

    <div class="word-container">
      <h2>${escapeHTML(grammar.title)}</h2>

      <p>${escapeHTML(grammar.text)}</p>

      <button data-action="speak-fa"
              data-text="${escapeHTML(grammar.text)}">
        🔊 شنیدن
      </button>
    </div>

    <div class="btn-bar">
      <button class="btn-secondary" data-action="menu">
        ⬅️ بازگشت
      </button>
    </div>
  `;
}

// =====================================
// 9. بخش مکالمه
// =====================================

function renderConversation(container) {
  const conversation = currentLesson.conversation;

  if (!conversation) {
    showMessage('محتوای مکالمه هنوز اضافه نشده است.');
    return;
  }

  container.innerHTML = `
    <div class="header">Conversation</div>

    <div class="word-container">

      <h2>${escapeHTML(conversation.title)}</h2>

      ${getArray(conversation.lines).map(line => `
        <div class="example-box"
             role="button"
             tabindex="0"
             data-action="speak"
             data-text="${escapeHTML(line.en)}">

          <div class="en">
            <b>${escapeHTML(line.speaker)}:</b>
            ${escapeHTML(line.en)} 🔊
          </div>

          <div class="fa">
            ${escapeHTML(line.fa)}
          </div>

        </div>
      `).join('')}

    </div>

    <div class="btn-bar">
      <button class="btn-secondary" data-action="menu">
        ⬅️ بازگشت
      </button>
    </div>
  `;
}

// =====================================
// 10. بخش گفتار
// =====================================

function renderSpeaking(container) {
  const speaking = getArray(currentLesson.speaking);

  container.innerHTML = `
    <div class="header">Speaking</div>

    <div class="word-container">
      <h2>تمرین گفتار</h2>

      ${speaking.length
        ? speaking.map(item => `
          <button style="width:100%;margin:6px 0"
                  data-action="speak"
                  data-text="${escapeHTML(item.en)}">
            ${escapeHTML(item.en)} 🔊
          </button>
        `).join('')
        : '<p>تمرین گفتار هنوز اضافه نشده است.</p>'}
    </div>

    <div class="btn-bar">
      <button class="btn-secondary" data-action="menu">
        ⬅️ بازگشت
      </button>
    </div>
  `;
}

// =====================================
// 11. بخش شنیدار
// =====================================

function renderListening(container) {
  const listening = getArray(currentLesson.listening);

  container.innerHTML = `
    <div class="header">Listening</div>

    <div class="word-container">
      <h2>تمرین شنیدار</h2>

      ${listening.length
        ? listening.map((item, index) => `
          <div class="example-box">
            <p>تمرین ${index + 1}</p>

            <button data-action="speak"
                    data-text="${escapeHTML(item.audioText)}">
              🔊 شنیدن
            </button>
          </div>
        `).join('')
        : '<p>تمرین شنیدار هنوز اضافه نشده است.</p>'}
    </div>

    <div class="btn-bar">
      <button class="btn-secondary" data-action="menu">
        ⬅️ بازگشت
      </button>
    </div>
  `;
}

// =====================================
// 12. بخش داستان
// =====================================

function renderStory(container) {
  const story = currentLesson.story;

  if (!story) {
    showMessage('داستان این درس هنوز اضافه نشده است.');
    return;
  }

  container.innerHTML = `
    <div class="header">Story</div>

    <div class="word-container">

      <h2>${escapeHTML(story.title)}</h2>

      <div class="example-box">

        <div class="en">
          ${escapeHTML(story.text)}
        </div>

        <button data-action="speak"
                data-text="${escapeHTML(story.text)}">
          🔊 شنیدن داستان
        </button>

        <div class="fa">
          ${escapeHTML(story.translation)}
        </div>

      </div>

    </div>

    <div class="btn-bar">
      <button class="btn-secondary" data-action="menu">
        ⬅️ بازگشت
      </button>
    </div>
  `;
}

// =====================================
// 13. مدیریت کلیک‌ها
// =====================================

app.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');

  if (!target || !app.contains(target)) return;

  const action = target.dataset.action;

  switch (action) {

    case 'home':
      loadIndex();
      break;

    case 'lesson':
      loadLesson(target.dataset.file);
      break;

    case 'section':
      showSection(target.dataset.section);
      break;

    case 'menu':
      renderLessonMenu();
      break;

    case 'prev':
      prevVocab();
      break;

    case 'next':
      nextVocab();
      break;

    case 'speak':
      speak(target.dataset.text, 'en-US');
      break;

    case 'speak-fa':
      speak(target.dataset.text, 'fa-IR');
      break;
  }
});

// پشتیبانی از کلید Enter و Space
app.addEventListener('keydown', event => {
  if (
    (event.key === 'Enter' || event.key === ' ') &&
    event.target.matches(
      '.lesson-row, .section-card, .example-box'
    )
  ) {
    event.preventDefault();
    event.target.click();
  }
});

// =====================================
// 14. شروع برنامه
// =====================================

loadIndex();
