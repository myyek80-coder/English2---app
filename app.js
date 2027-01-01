JavaScript

"use strict";

/* ===== تنظیمات و وضعیت برنامه ===== */
const APP = {
  indexPath: "data/index.json",
  root: document.getElementById("app"),
  levels: [],
  currentLevel: null,
  currentLesson: null,
  currentSection: null,
  currentWordIndex: 0,
  storyTranslationVisible: false,
  conversationTranslationVisible: true,
  quizAnswers: {},
  exerciseAnswers: {}
};

const SECTION_INFO = {
  vocabulary: { title: "آموزش لغات", description: "۲۰ لغت مهم همراه با معنی و مثال", icon: "📚" },
  grammar: { title: "آموزش گرامر", description: "یادگیری قواعد و انجام تمرین", icon: "📝" },
  conversation: { title: "مکالمه", description: "یادگیری مکالمه‌های روزمره", icon: "💬" },
  story: { title: "داستان", description: "یادگیری انگلیسی با داستان کوتاه", icon: "📖" },
  quiz: { title: "آزمون درس", description: "سنجش میزان یادگیری", icon: "🎯" }
};

/* ===== ابزارهای عمومی ===== */
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

const getArray = value => Array.isArray(value) ? value : [];
const getSafeColor = value =>
  /^#[0-9a-f]{3,8}$/i.test(String(value || "")) ? value : "#4f5bd5";

const byOrder = (a, b) => Number(a.order || 0) - Number(b.order || 0);
const splitSentences = text => String(text || "").match(/[^.!?]+[.!?]*/g) || [];

function showMessage(message, type = "error") {
  APP.root.innerHTML = `
    <div class="status-box ${type}">
      <div class="status-icon">${type === "error" ? "⚠️" : "ℹ️"}</div>
      <p>${escapeHTML(message)}</p>
      <button data-action="home">بازگشت به صفحه اصلی</button>
    </div>`;
}

function stopSpeaking() {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function playSequence(sentences) {
  if (!("speechSynthesis" in window)) {
    alert("مرورگر شما از پخش صوت پشتیبانی نمی‌کند.");
    return;
  }

  stopSpeaking();

  sentences.filter(Boolean).forEach(text => {
    const utterance = new SpeechSynthesisUtterance(String(text));
    utterance.lang = "en-US";
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  });
}

const speak = text => playSequence([text]);

/* ===== ذخیره پیشرفت درس ===== */
const STORAGE_KEY = "english_app_completed_lessons";

function getCompletedLessons() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function markLessonCompleted(lessonId) {
  if (!lessonId) return;

  const completed = getCompletedLessons();

  if (!completed.includes(lessonId)) {
    completed.push(lessonId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
  }
}

function isLessonCompleted(lessonId) {
  return getCompletedLessons().includes(lessonId);
}

/* ===== ذخیره پیشرفت بخش‌های آموزشی ===== */
const SECTION_PROGRESS_KEY = "english_app_section_progress";

function getSectionProgress() {
  try {
    return JSON.parse(localStorage.getItem(SECTION_PROGRESS_KEY)) || {};
  } catch {
    return {};
  }
}

function getSectionProgressKey(sectionId) {
  const levelId = APP.currentLevel?.id || "level";
  const lessonId = APP.currentLesson?.id || "lesson";

  return `${levelId}_${lessonId}_${sectionId}`;
}

function getSectionStatus(sectionId) {
  const progress = getSectionProgress();
  return progress[getSectionProgressKey(sectionId)] || "learning";
}

function setSectionStatus(sectionId, status) {
  if (!APP.currentLesson?.id) return;

  const progress = getSectionProgress();
  const key = getSectionProgressKey(sectionId);

  progress[key] = status;
  localStorage.setItem(SECTION_PROGRESS_KEY, JSON.stringify(progress));

  if (sectionId === "vocabulary") renderVocabulary();
  if (sectionId === "grammar") renderGrammar();
  if (sectionId === "conversation") renderConversation();
  if (sectionId === "story") renderStory();
  if (sectionId === "quiz") renderQuiz();
}

function renderSectionProgress(sectionId) {
  const learned = getSectionStatus(sectionId) === "learned";

  return `
    <section class="content-card section-progress-card">
      <h3>وضعیت یادگیری این بخش</h3>

      <p>
        ${learned
          ? "این بخش را یاد گرفته‌ای. آفرین! 🌟"
          : "اگر هنوز نیاز به تمرین داری، در حال یادگیری را انتخاب کن."}
      </p>

      <button
        class="full-button"
        data-action="mark-section"
        data-section="${sectionId}"
        data-status="learned"
        ${learned ? "disabled" : ""}
      >
        ✓ یاد گرفتم
      </button>

      <button
        class="btn-secondary full-button"
        data-action="mark-section"
        data-section="${sectionId}"
        data-status="learning"
        ${!learned ? "disabled" : ""}
      >
        در حال یادگیری
      </button>
    </section>
  `;
}

function renderSectionStatusBadge(sectionId) {
  const learned = getSectionStatus(sectionId) === "learned";

  return learned
    ? `<span class="badge-completed">✓ یاد گرفتم</span>`
    : `<span class="badge-free">در حال یادگیری</span>`;
}

/* ===== دریافت اطلاعات ===== */
async function fetchJSON(path) {
  const response = await fetch(path, { cache: "no-cache" });

  if (!response.ok) {
    throw new Error("فایل پیدا نشد: " + path);
  }

  return response.json();
}

async function loadIndex() {
  try {
    const data = await fetchJSON(APP.indexPath);

    if (!data || !Array.isArray(data.levels)) {
      throw new Error("ساختار index.json معتبر نیست.");
    }

    APP.levels = data.levels;
    renderHome();

  } catch (error) {
    console.error(error);
    showMessage("اطلاعات سایت بارگذاری نشد. اتصال اینترنت و مسیر فایل index.json را بررسی کن.");
  }
}

async function loadLesson(level, lesson) {
  stopSpeaking();

  APP.currentLevel = level;
  APP.currentLesson = lesson;
  APP.currentSection = null;
  APP.currentWordIndex = 0;
  APP.storyTranslationVisible = false;
  APP.conversationTranslationVisible = true;
  APP.quizAnswers = {};
  APP.exerciseAnswers = {};

  APP.root.innerHTML = `
    <div class="loading-box">
      <div class="loader"></div>
      <p>در حال بارگذاری درس...</p>
    </div>`;

  try {
    const data = await fetchJSON(lesson.file);

    if (!data || typeof data !== "object") {
      throw new Error("ساختار فایل درس معتبر نیست.");
    }

    lesson.data = data;
    renderLessonMenu();

  } catch (error) {
    console.error(error);
    showMessage("بارگذاری این درس با مشکل روبه‌رو شد. مسیر فایل درس را بررسی کن.");
  }
}

/* ===== هدر ===== */
function renderHeader(title, backAction = null) {
  return `
    <header class="header">
      <div class="header-inner">
        ${backAction
          ? `<button class="back-button" data-action="${backAction}">→ بازگشت</button>`
          : ""}
        <div class="header-title">${escapeHTML(title)}</div>
        <div class="header-space"></div>
      </div>
    </header>`;
}

function renderHeading(title, text, icon) {
  return `
    <section class="section-heading">
      <div>
        <h2>${title}</h2>
        <p>${text}</p>
      </div>
      <span class="heading-icon">${icon}</span>
    </section>`;
}

/* ===== صفحه اصلی ===== */
function renderHome() {
  stopSpeaking();

  APP.currentLevel = null;
  APP.currentLesson = null;
  APP.currentSection = null;

  const levels = [...APP.levels].sort(byOrder);

  APP.root.innerHTML = `
    ${renderHeader("آموزش زبان انگلیسی")}

    <main class="page">
      <section class="welcome-box">
        <div class="welcome-content">
          <span class="welcome-label">یادگیری قدم‌به‌قدم</span>
          <h1>انگلیسی را از صفر شروع کن!</h1>
          <p>از اولین کلمات تا سطح پیشرفته، همراه با آموزش و تمرین.</p>
        </div>
        <div class="welcome-emoji">🌍</div>
      </section>

      ${renderHeading("مسیر یادگیری", "سطح موردنظر خود را انتخاب کن.", "🎓")}

      <div class="levels-list">
        ${levels.map((level, index) => `
          <button class="level-card" data-action="level" data-id="${escapeHTML(level.id)}">
            <div class="level-number">${String(index + 1).padStart(2, "0")}</div>

            <div class="level-info">
              <h3>${escapeHTML(level.title)}</h3>
              <span class="level-subtitle">${escapeHTML(level.subtitle)}</span>
              <p>${escapeHTML(level.description)}</p>
              <span class="level-count">${getArray(level.lessons).length} درس</span>
            </div>

            <span class="level-arrow">←</span>
          </button>
        `).join("")}
      </div>

      <footer class="app-footer">آموزش انگلیسی از صفر تا پیشرفته</footer>
    </main>`;
}

/* ===== صفحه سطح ===== */
function renderLevel(level) {
  stopSpeaking();

  APP.currentLevel = level;
  APP.currentLesson = null;
  APP.currentSection = null;

  const lessons = [...getArray(level.lessons)].sort(byOrder);
  const completedCount = lessons.filter(l => isLessonCompleted(l.id)).length;
  const progressPercent = lessons.length
    ? Math.round((completedCount / lessons.length) * 100)
    : 0;

  APP.root.innerHTML = `
    ${renderHeader(level.title, "home")}

    <main class="page">
      <section class="level-intro">
        <span class="level-tag">${escapeHTML(level.subtitle)}</span>
        <h1>${escapeHTML(level.title)}</h1>
        <p>${escapeHTML(level.description)}</p>

        ${lessons.length ? `
          <div class="level-progress-box">
            <div class="level-progress-text">
              <span>پیشرفت شما: ${completedCount} از ${lessons.length} درس</span>
              <span>${progressPercent}٪</span>
            </div>

            <div class="progress-track">
              <div class="progress-fill" style="width:${progressPercent}%"></div>
            </div>
          </div>
        ` : ""}
      </section>

      ${renderHeading("درس‌های این سطح", `${lessons.length} درس در دسترس است.`, "📘")}

      ${lessons.length ? `
        <div class="lessons-list">
          ${lessons.map((lesson, index) => {
            const done = isLessonCompleted(lesson.id);

            return `
              <button class="lesson-row" data-action="lesson" data-id="${escapeHTML(lesson.id)}">
                <div class="lesson-hex" style="background:${getSafeColor(lesson.color)}">
                  ${done ? "✓" : index + 1}
                </div>

                <div class="lesson-info">
                  <div class="lesson-title-en">${escapeHTML(lesson.subtitle)}</div>
                  <div class="lesson-title-fa">${escapeHTML(lesson.title)}</div>
                  <div class="lesson-meta">⏱ ${Number(lesson.duration) || 0} دقیقه</div>
                </div>

                ${done
                  ? `<span class="badge-completed">تکمیل شد ✅</span>`
                  : `<span class="badge-free">رایگان</span>`}
              </button>
            `;
          }).join("")}
        </div>
      ` : `
        <div class="empty-state">
          <div>📭</div>
          <h3>هنوز درسی اضافه نشده</h3>
          <p>درس‌های این سطح در آینده اضافه خواهند شد.</p>
        </div>
      `}
    </main>`;
}

/* ===== فهرست بخش‌های درس ===== */
function renderLessonMenu() {
  stopSpeaking();

  const data = APP.currentLesson.data;

  const available = {
    vocabulary: getArray(data.vocabulary).length > 0,
    grammar: Boolean(data.grammar),
    conversation: getArray(data.conversation?.lines).length > 0,
    story: Boolean(data.story?.text),
    quiz: getArray(data.quiz).length > 0
  };

  APP.root.innerHTML = `
    ${renderHeader(APP.currentLevel.title, "level")}

    <main class="page">
      <section class="lesson-intro">
        <span class="lesson-tag">${escapeHTML(APP.currentLevel.subtitle)}</span>
        <h1>${escapeHTML(data.title || APP.currentLesson.title)}</h1>
        <p>بخش موردنظر را انتخاب کن و یادگیری را شروع کن.</p>
      </section>

      ${renderHeading("بخش‌های آموزشی", "هر بخش را جداگانه مطالعه کن.", "✨")}

      <div class="learning-sections">
        ${Object.keys(SECTION_INFO).filter(id => available[id]).map(id => `
          <button class="section-card" data-action="section" data-id="${id}">
            <div class="section-icon">${SECTION_INFO[id].icon}</div>

            <div class="section-info">
              <h2>${SECTION_INFO[id].title}</h2>
              <p>${SECTION_INFO[id].description}</p>
              ${renderSectionStatusBadge(id)}
            </div>

            <span class="section-arrow">←</span>
          </button>
        `).join("")}
      </div>
    </main>`;
}

function openSection(sectionId) {
  stopSpeaking();
  APP.currentSection = sectionId;

  if (sectionId === "vocabulary") {
    APP.currentWordIndex = 0;
    renderVocabulary();
  }

  if (sectionId === "grammar") {
    APP.exerciseAnswers = {};
    renderGrammar();
  }

  if (sectionId === "conversation") {
    renderConversation();
  }

  if (sectionId === "story") {
    APP.storyTranslationVisible = false;
    renderStory();
  }

  if (sectionId === "quiz") {
    APP.quizAnswers = {};
    renderQuiz();
  }
}

/* ===== لغات ===== */
function renderVocabulary() {
  const words = getArray(APP.currentLesson.data.vocabulary);

  if (!words.length) {
    return showMessage("برای این درس لغتی ثبت نشده است.");
  }

  const index = APP.currentWordIndex;
  const word = words[index];
  const percent = Math.round((index + 1) / words.length * 100);

  APP.root.innerHTML = `
    ${renderHeader("آموزش لغات", "menu")}

    <main class="page">
      <div class="progress-top">
        <span>لغت ${index + 1} از ${words.length}</span>
        <span>${percent}٪</span>
      </div>

      <div class="progress-track">
        <div class="progress-fill" style="width:${percent}%"></div>
      </div>

      <section class="word-container">
        <div class="word-img">
          ${word.image
            ? `<img src="${escapeHTML(word.image)}" alt="${escapeHTML(word.en)}" onerror="this.style.display='none'">`
            : `<span>${escapeHTML(word.emoji || "📘")}</span>`}
        </div>

        <div class="word-en" lang="en" dir="ltr">${escapeHTML(word.en)}</div>
        <div class="word-pron">${escapeHTML(word.pron)}</div>
        <div class="word-fa">${escapeHTML(word.fa)}</div>

        <button class="sound-button" data-action="speak" data-text="${escapeHTML(word.en)}">
          🔊 شنیدن تلفظ
        </button>

        <div class="examples-heading">مثال‌ها</div>

        ${getArray(word.examples).map(example => `
          <button class="example-box" data-action="speak" data-text="${escapeHTML(example.en)}">
            <div class="en" lang="en" dir="ltr">${escapeHTML(example.en)}</div>
            <div class="fa">${escapeHTML(example.fa)}</div>
            <span class="example-sound">🔊</span>
          </button>
        `).join("")}
      </section>

      <div class="btn-bar">
        <button class="btn-secondary" data-action="previous-word" ${index === 0 ? "disabled" : ""}>
          قبلی
        </button>

        <button data-action="next-word" ${index === words.length - 1 ? "disabled" : ""}>
          بعدی
        </button>
      </div>

      <div class="word-counter">${index + 1} / ${words.length}</div>

      ${index === words.length - 1
        ? renderSectionProgress("vocabulary")
        : ""}
    </main>`;
}

/* ===== گرامر ===== */
function renderGrammar() {
  const grammar = APP.currentLesson.data.grammar;

  if (!grammar) {
    return showMessage("محتوای گرامر موجود نیست.");
  }

  APP.root.innerHTML = `
    ${renderHeader("آموزش گرامر", "menu")}

    <main class="page">
      <section class="content-card">
        <div class="content-icon">📝</div>

        <h1>${escapeHTML(grammar.title || "گرامر درس")}</h1>

        <div class="grammar-text" dir="rtl">${escapeHTML(grammar.text)}</div>

        ${grammar.video ? `
          <div class="video-container">
            <video controls preload="metadata" src="${escapeHTML(grammar.video)}"></video>
          </div>
        ` : ""}
      </section>

      ${renderGrammarExercises(grammar)}

      ${renderSectionProgress("grammar")}
    </main>`;
}

function renderGrammarExercises(grammar) {
  const reorder = getArray(grammar.exerciseReorder);
  const fill = getArray(grammar.exerciseFill);

  if (!reorder.length && !fill.length) {
    return "";
  }

  return `
    <section class="content-card exercise-card">
      <h2>تمرین گرامر</h2>
      <p class="muted">پاسخ بده و نتیجه را بررسی کن.</p>

      ${fill.length ? `
        <h3 class="exercise-heading">جای خالی را کامل کن</h3>

        ${fill.map((item, index) => `
          <div class="exercise-item">
            <p lang="en" dir="ltr">${escapeHTML(item.sentence)}</p>

            <input
              type="text"
              class="exercise-input"
              data-fill-index="${index}"
              placeholder="پاسخ انگلیسی"
              autocomplete="off"
            >

            <div class="answer-feedback" id="fill-feedback-${index}"></div>
          </div>
        `).join("")}

        <button data-action="check-fill">بررسی پاسخ‌ها</button>
      ` : ""}

      ${reorder.length ? `
        <h3 class="exercise-heading">کلمات را مرتب کن</h3>

        ${reorder.map((item, index) => `
          <div class="exercise-item">
            <p>جمله شماره ${index + 1}</p>

            <div class="word-bank" id="word-bank-${index}" dir="ltr">
              ${getArray(item.words).map((word, wordIndex) => `
                <button
                  class="word-chip"
                  data-action="choose-word"
                  data-exercise="${index}"
                  data-word-index="${wordIndex}"
                >
                  ${escapeHTML(word)}
                </button>
              `).join("")}
            </div>

            <div class="selected-words" id="selected-words-${index}" dir="ltr"></div>

            <button class="btn-secondary" data-action="check-reorder" data-exercise="${index}">
              بررسی جمله
            </button>

            <button class="btn-secondary" data-action="reset-reorder" data-exercise="${index}">
              پاک کردن
            </button>

            <div class="answer-feedback" id="reorder-feedback-${index}"></div>
          </div>
        `).join("")}
      ` : ""}
    </section>`;
}

/* ===== مکالمه ===== */
function renderConversation() {
  const conversation = APP.currentLesson.data.conversation;
  const lines = getArray(conversation?.lines);

  if (!lines.length) {
    return showMessage("محتوای مکالمه موجود نیست.");
  }

  const visible = APP.conversationTranslationVisible;

  APP.root.innerHTML = `
    ${renderHeader("مکالمه", "menu")}

    <main class="page">
      <section class="content-card">

        <div class="conversation-heading">
          <h1 class="conversation-title-en" lang="en" dir="ltr">
            ${escapeHTML(conversation.title || "Meeting and Greeting")}
          </h1>

          <p class="conversation-title-fa">
            ${escapeHTML(conversation.titleFa || "آشنایی و احوال‌پرسی")}
          </p>
        </div>

        <div class="conversation-list">
          ${lines.map((line, index) => `
            <div class="conversation-line ${index % 2 === 0 ? "speaker-one" : "speaker-two"}">

              <div class="speaker-name" lang="en" dir="ltr">
                ${escapeHTML(line.speaker || "Speaker")}
              </div>

              <button
                class="conversation-message"
                data-action="speak"
                data-text="${escapeHTML(line.en)}"
              >
                <span class="conversation-en" lang="en" dir="ltr">
                  ${escapeHTML(line.en)}
                </span>

                ${visible ? `
                  <span class="conversation-fa">
                    ${escapeHTML(line.fa)}
                  </span>
                ` : ""}

                <span class="message-sound">🔊</span>
              </button>

            </div>
          `).join("")}
        </div>

        <button class="btn-secondary full-button" data-action="toggle-conversation">
          ${visible ? "مخفی کردن ترجمه فارسی" : "نمایش ترجمه فارسی"}
        </button>

        <button class="full-button" data-action="play-conversation">
          ▶ پخش مکالمه
        </button>

      </section>

      ${renderSectionProgress("conversation")}
    </main>`;
}

/* ===== داستان ===== */
const cleanWord = word => word.replace(/[.,!?;:"()]/g, "");

function renderStory() {
  const story = APP.currentLesson.data.story;

  if (!story?.text) {
    return showMessage("داستان این درس موجود نیست.");
  }

  const translations = splitSentences(story.translation);

  APP.root.innerHTML = `
    ${renderHeader("داستان", "menu")}

    <main class="page">
      <section class="content-card story-card">
        <div class="content-icon">📖</div>

        <h1>${escapeHTML(story.title || "داستان درس")}</h1>

        <p class="story-hint">
          برای شنیدن جمله 🔊 را بزن. برای معنی، روی کلمه بزن.
        </p>

        <div class="story-sentences">
          ${splitSentences(story.text).map((sentence, index) => `
            <div class="story-sentence">
              <button
                class="story-play"
                data-action="speak"
                data-text="${escapeHTML(sentence.trim())}"
              >
                🔊
              </button>

              <div class="story-line" lang="en" dir="ltr">
                ${sentence.trim().split(/\s+/).map(word => `
                  <span
                    class="story-word"
                    data-action="word"
                    data-word="${escapeHTML(cleanWord(word))}"
                  >
                    ${escapeHTML(word)}
                  </span>
                `).join(" ")}
              </div>

              ${APP.storyTranslationVisible
                ? `<div class="story-translation">${escapeHTML(translations[index])}</div>`
                : ""}
            </div>
          `).join("")}
        </div>

        <button class="btn-secondary full-button" data-action="toggle-story">
          ${APP.storyTranslationVisible ? "مخفی کردن ترجمه" : "نمایش ترجمه فارسی"}
        </button>

        <button class="full-button" data-action="play-story">
          ▶ پخش کامل داستان
        </button>
      </section>

      ${getArray(story.newWords).length ? `
        <section class="content-card">
          <h2>لغات جدید داستان</h2>

          ${story.newWords.map(word => `
            <div class="new-word-row">
              <strong lang="en" dir="ltr">${escapeHTML(word.en)}</strong>
              <span>${escapeHTML(word.fa)}</span>
            </div>
          `).join("")}
        </section>
      ` : ""}

      ${renderSectionProgress("story")}

      <div class="word-meaning-popup" id="word-popup" hidden></div>
    </main>`;
}

function showWordMeaning(selected) {
  const data = APP.currentLesson.data;
  const popup = document.getElementById("word-popup");

  const found = [
    ...getArray(data.vocabulary),
    ...getArray(data.story?.newWords)
  ].find(item =>
    String(item.en || "").toLowerCase() === selected.toLowerCase()
  );

  speak(selected);

  if (!popup) return;

  popup.textContent = found
    ? `${found.en} = ${found.fa}`
    : "معنی این کلمه هنوز ثبت نشده";

  popup.hidden = false;
}

/* ===== آزمون ===== */
function renderQuiz() {
  const questions = getArray(APP.currentLesson.data.quiz);

  if (!questions.length) {
    return showMessage("سؤال‌های آزمون هنوز اضافه نشده‌اند.");
  }

  APP.root.innerHTML = `
    ${renderHeader("آزمون درس", "menu")}

    <main class="page">
      <section class="content-card">
        <div class="content-icon">🎯</div>

        <h1>آزمون پایان درس</h1>

        <p class="muted">
          به سؤال‌ها پاسخ بده و در پایان نتیجه را مشاهده کن.
        </p>

        <div class="quiz-list">
          ${questions.map((question, index) => `
            <div class="quiz-question">
              <h3>
                سؤال ${index + 1}:
                <span lang="en" dir="ltr">${escapeHTML(question.question)}</span>
              </h3>

              <div class="quiz-options">
                ${getArray(question.options).map(option => `
                  <label class="quiz-option">
                    <input
                      type="radio"
                      name="question-${index}"
                      value="${escapeHTML(option)}"
                      data-question="${index}"
                    >
                    <span>${escapeHTML(option)}</span>
                  </label>
                `).join("")}
              </div>
            </div>
          `).join("")}
        </div>

        <button class="full-button" data-action="submit-quiz">
          ثبت پاسخ‌ها و مشاهده نتیجه
        </button>

        <div id="quiz-result"></div>
      </section>

      ${renderSectionProgress("quiz")}
    </main>`;
}

function submitQuiz() {
  const questions = getArray(APP.currentLesson.data.quiz);
  const result = document.getElementById("quiz-result");

  if (!result) return;

  let correct = 0;
  let unanswered = 0;

  questions.forEach((question, index) => {
    const answer = APP.quizAnswers[index];

    if (answer === undefined) {
      unanswered++;
    } else if (answer === String(question.answer)) {
      correct++;
    }
  });

  const percentage = Math.round(correct / questions.length * 100);
  const passed = percentage >= 70;

  if (passed && APP.currentLesson?.id) {
    markLessonCompleted(APP.currentLesson.id);
  }

  const message = passed
    ? "عالی بود! این درس با موفقیت تکمیل شد. 🌟"
    : percentage >= 50
      ? "خوب بود؛ برای ثبت تکمیل درس به حداقل ۷۰٪ نیاز داری. 👍"
      : "پیشنهاد می‌کنیم دوباره درس را مرور کنی. 📚";

  result.innerHTML = `
    <div class="quiz-result">
      <div class="result-score">${percentage}٪</div>

      <h2>${passed ? "تبریک! درس تکمیل شد" : "نتیجه آزمون"}</h2>

      <p>پاسخ صحیح: ${correct} از ${questions.length}</p>

      ${unanswered
        ? `<p>سؤال بدون پاسخ: ${unanswered}</p>`
        : ""}

      <p>${message}</p>
    </div>
  `;

  result.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

/* ===== تمرین‌ها ===== */
function updateSelectedWords(index) {
  const exercise = APP.currentLesson.data.grammar.exerciseReorder[index];
  const selected = APP.exerciseAnswers[index] || [];

  const container = document.getElementById(`selected-words-${index}`);
  const bank = document.getElementById(`word-bank-${index}`);

  if (!container) return;

  container.innerHTML = selected
    .map(i => `<span class="selected-chip">${escapeHTML(exercise.words[i])}</span>`)
    .join(" ");

  bank?.querySelectorAll(".word-chip").forEach(button => {
    button.disabled = selected.includes(Number(button.dataset.wordIndex));
  });
}

function setFeedback(id, ok) {
  const feedback = document.getElementById(id);

  if (!feedback) return;

  feedback.textContent = ok
    ? "آفرین! پاسخ درست است. ✅"
    : "هنوز درست نیست. دوباره تلاش کن. ❌";

  feedback.className = `answer-feedback ${ok ? "correct" : "incorrect"}`;
}

function checkReorder(index) {
  const exercise = APP.currentLesson.data.grammar.exerciseReorder[index];

  const normalize = text => String(text || "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.,!?;:]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const answer = (APP.exerciseAnswers[index] || [])
    .map(i => exercise.words[i])
    .join(" ");

  const correct = exercise.correct || exercise.answer;

  setFeedback(
    `reorder-feedback-${index}`,
    normalize(answer) === normalize(correct)
  );
}

function checkFillExercises() {
  getArray(APP.currentLesson.data.grammar.exerciseFill).forEach((item, index) => {
    const input = document.querySelector(`[data-fill-index="${index}"]`);

    if (!input) return;

    setFeedback(
      `fill-feedback-${index}`,
      input.value.trim().toLowerCase() === String(item.answer).trim().toLowerCase()
    );
  });
}

/* ===== رویدادها ===== */
const ACTIONS = {
  home: () => renderHome(),

  level: target => {
    const level = target.dataset.id
      ? APP.levels.find(l => l.id === target.dataset.id)
      : APP.currentLevel;

    if (level) renderLevel(level);
  },

  lesson: target => {
    const lesson = getArray(APP.currentLevel?.lessons)
      .find(item => item.id === target.dataset.id);

    if (lesson) loadLesson(APP.currentLevel, lesson);
  },

  menu: () => renderLessonMenu(),

  section: target => openSection(target.dataset.id),

  speak: target => speak(target.dataset.text),

  word: target => showWordMeaning(target.dataset.word),

  "previous-word": () => {
    if (APP.currentWordIndex > 0) {
      APP.currentWordIndex--;
      renderVocabulary();
    }
  },

  "next-word": () => {
    if (
      APP.currentWordIndex <
      getArray(APP.currentLesson.data.vocabulary).length - 1
    ) {
      APP.currentWordIndex++;
      renderVocabulary();
    }
  },

  "toggle-story": () => {
    APP.storyTranslationVisible = !APP.storyTranslationVisible;
    renderStory();
  },

  "toggle-conversation": () => {
    APP.conversationTranslationVisible = !APP.conversationTranslationVisible;
    renderConversation();
  },

  "play-story": () =>
    playSequence(splitSentences(APP.currentLesson.data.story.text)),

  "play-conversation": () =>
    playSequence(
      getArray(APP.currentLesson.data.conversation.lines)
        .map(line => line.en)
    ),

  "mark-section": target => {
    const sectionId = target.dataset.section;
    const status = target.dataset.status;

    if (
      !["vocabulary", "grammar", "conversation", "story", "quiz"].includes(sectionId)
    ) {
      return;
    }

    if (!["learned", "learning"].includes(status)) {
      return;
    }

    setSectionStatus(sectionId, status);
  },

  "choose-word": target => {
    const index = Number(target.dataset.exercise);
    const wordIndex = Number(target.dataset.wordIndex);

    const selected = (APP.exerciseAnswers[index] ||= []);

    if (!selected.includes(wordIndex)) {
      selected.push(wordIndex);
    }

    updateSelectedWords(index);
  },

  "check-reorder": target =>
    checkReorder(Number(target.dataset.exercise)),

  "reset-reorder": target => {
    const index = Number(target.dataset.exercise);

    APP.exerciseAnswers[index] = [];

    updateSelectedWords(index);

    const feedback = document.getElementById(`reorder-feedback-${index}`);

    if (feedback) {
      feedback.textContent = "";
      feedback.className = "answer-feedback";
    }
  },

  "check-fill": () => checkFillExercises(),

  "submit-quiz": () => submitQuiz()
};

/* ===== شروع برنامه ===== */
if (APP.root) {
  APP.root.addEventListener("click", event => {
    const popup = document.getElementById("word-popup");

    if (popup && !event.target.closest(".story-word")) {
      popup.hidden = true;
    }

    const target = event.target.closest("[data-action]");

    if (target) {
      ACTIONS[target.dataset.action]?.(target);
    }
  });

  APP.root.addEventListener("change", event => {
    if (event.target.matches('input[type="radio"][data-question]')) {
      APP.quizAnswers[Number(event.target.dataset.question)] = event.target.value;
    }
  });

  loadIndex();

} else {
  console.error("عنصر app در index.html پیدا نشد.");
}
