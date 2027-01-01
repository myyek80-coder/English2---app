
"use strict";

/* =====================================
   تنظیمات و وضعیت برنامه
===================================== */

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
  exerciseAnswers: {},
  storyTimer: null
};

const SECTION_INFO = {
  vocabulary: {
    title: "آموزش لغات",
    description: "۲۰ لغت مهم همراه با معنی و مثال",
    icon: "📚"
  },
  grammar: {
    title: "آموزش گرامر",
    description: "یادگیری قواعد و انجام تمرین",
    icon: "📝"
  },
  conversation: {
    title: "مکالمه",
    description: "یادگیری مکالمه‌های روزمره",
    icon: "💬"
  },
  story: {
    title: "داستان",
    description: "یادگیری انگلیسی با داستان کوتاه",
    icon: "📖"
  },
  quiz: {
    title: "آزمون درس",
    description: "سنجش میزان یادگیری",
    icon: "🎯"
  }
};

/* =====================================
   ابزارهای عمومی
===================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function getArray(value) {
  return Array.isArray(value) ? value : [];
}

function getSafeColor(value) {
  return /^#[0-9a-f]{3,8}$/i.test(String(value || ""))
    ? value
    : "#4f5bd5";
}

function showMessage(message, type = "error") {
  APP.root.innerHTML = `
    <div class="status-box ${type}">
      <div class="status-icon">${type === "error" ? "⚠️" : "ℹ️"}</div>
      <p>${escapeHTML(message)}</p>
      <button data-action="home">بازگشت به صفحه اصلی</button>
    </div>
  `;
}

function speak(text) {
  if (!("speechSynthesis" in window)) {
    alert("مرورگر شما از پخش صوت پشتیبانی نمی‌کند.");
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(String(text));
  utterance.lang = "en-US";
  utterance.rate = 0.85;
  utterance.pitch = 1;

  window.speechSynthesis.speak(utterance);
}

function stopSpeaking() {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function getLessonCount(level) {
  return getArray(level.lessons).length;
}

function getLevelById(id) {
  return APP.levels.find(level => level.id === id);
}

/* =====================================
   دریافت اطلاعات
===================================== */

async function loadIndex() {
  try {
    const response = await fetch(APP.indexPath, {
      cache: "no-cache"
    });

    if (!response.ok) {
      throw new Error("دریافت اطلاعات سطح‌ها ناموفق بود.");
    }

    const data = await response.json();

    if (!data || !Array.isArray(data.levels)) {
      throw new Error("ساختار فایل index.json معتبر نیست.");
    }

    APP.levels = data.levels;
    renderHome();

  } catch (error) {
    console.error(error);

    showMessage(
      "اطلاعات سایت بارگذاری نشد. اتصال اینترنت و مسیر فایل index.json را بررسی کن."
    );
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
    </div>
  `;

  try {
    const response = await fetch(lesson.file, {
      cache: "no-cache"
    });

    if (!response.ok) {
      throw new Error("فایل درس پیدا نشد.");
    }

    const data = await response.json();

    if (!data || typeof data !== "object") {
      throw new Error("ساختار فایل درس معتبر نیست.");
    }

    APP.currentLesson.data = data;

    renderLessonMenu();

  } catch (error) {
    console.error(error);

    showMessage(
      "بارگذاری این درس با مشکل روبه‌رو شد. مسیر فایل درس را بررسی کن."
    );
  }
}

/* =====================================
   هدر و مسیر بازگشت
===================================== */

function renderHeader(title, backAction = null) {
  return `
    <header class="header">
      <div class="header-inner">
        ${
          backAction
            ? `<button class="back-button" data-action="${backAction}">→ بازگشت</button>`
            : ""
        }

        <div class="header-title">${escapeHTML(title)}</div>

        <div class="header-space"></div>
      </div>
    </header>
  `;
}

/* =====================================
   صفحه اصلی
===================================== */

function renderHome() {
  stopSpeaking();

  APP.currentLevel = null;
  APP.currentLesson = null;
  APP.currentSection = null;

  const levels = [...APP.levels].sort(
    (a, b) => Number(a.order || 0) - Number(b.order || 0)
  );

  APP.root.innerHTML = `
    ${renderHeader("آموزش زبان انگلیسی")}

    <main class="page">

      <section class="welcome-box">
        <div class="welcome-content">
          <span class="welcome-label">یادگیری قدم‌به‌قدم</span>
          <h1>انگلیسی را از صفر شروع کن!</h1>
          <p>
            از اولین کلمات تا سطح پیشرفته، همراه با آموزش و تمرین.
          </p>
        </div>
        <div class="welcome-emoji">🌍</div>
      </section>

      <section class="section-heading">
        <div>
          <h2>مسیر یادگیری</h2>
          <p>سطح موردنظر خود را انتخاب کن.</p>
        </div>
        <span class="heading-icon">🎓</span>
      </section>

      <div class="levels-list">
        ${levels.map((level, index) => {
          const count = getLessonCount(level);

          return `
            <button
              class="level-card"
              data-action="level"
              data-id="${escapeHTML(level.id)}"
            >
              <div class="level-number">
                ${String(index + 1).padStart(2, "0")}
              </div>

              <div class="level-info">
                <h3>${escapeHTML(level.title)}</h3>
                <span class="level-subtitle">
                  ${escapeHTML(level.subtitle || "")}
                </span>
                <p>${escapeHTML(level.description || "")}</p>
                <span class="level-count">
                  ${count} درس
                </span>
              </div>

              <span class="level-arrow">←</span>
            </button>
          `;
        }).join("")}
      </div>

      <footer class="app-footer">
        آموزش انگلیسی از صفر تا پیشرفته
      </footer>

    </main>
  `;
}

/* =====================================
   صفحه سطح
===================================== */

function renderLevel(level) {
  APP.currentLevel = level;
  APP.currentLesson = null;
  APP.currentSection = null;

  const lessons = [...getArray(level.lessons)].sort(
    (a, b) => Number(a.order || 0) - Number(b.order || 0)
  );

  APP.root.innerHTML = `
    ${renderHeader(level.title, "home")}

    <main class="page">

      <section class="level-intro">
        <span class="level-tag">${escapeHTML(level.subtitle || "")}</span>
        <h1>${escapeHTML(level.title)}</h1>
        <p>${escapeHTML(level.description || "")}</p>
      </section>

      <section class="section-heading">
        <div>
          <h2>درس‌های این سطح</h2>
          <p>${lessons.length} درس در دسترس است.</p>
        </div>
        <span class="heading-icon">📘</span>
      </section>

      ${
        lessons.length
          ? `
            <div class="lessons-list">
              ${lessons.map((lesson, index) => `
                <button
                  class="lesson-row"
                  data-action="lesson"
                  data-id="${escapeHTML(lesson.id)}"
                >
                  <div
                    class="lesson-hex"
                    style="background:${getSafeColor(lesson.color)}"
                  >
                    ${index + 1}
                  </div>

                  <div class="lesson-info">
                    <div class="lesson-title-en">
                      ${escapeHTML(lesson.subtitle || "")}
                    </div>

                    <div class="lesson-title-fa">
                      ${escapeHTML(lesson.title)}
                    </div>

                    <div class="lesson-meta">
                      ⏱ ${Number(lesson.duration) || 0} دقیقه
                    </div>
                  </div>

                  <span class="badge-free">رایگان</span>
                </button>
              `).join("")}
            </div>
          `
          : `
            <div class="empty-state">
              <div>📭</div>
              <h3>هنوز درسی اضافه نشده</h3>
              <p>درس‌های این سطح در آینده اضافه خواهند شد.</p>
            </div>
          `
      }

    </main>
  `;
}

/* =====================================
   فهرست بخش‌های درس
===================================== */

function renderLessonMenu() {
  const data = APP.currentLesson.data;

  const availableSections = [
    {
      id: "vocabulary",
      available: getArray(data.vocabulary).length > 0
    },
    {
      id: "grammar",
      available: Boolean(data.grammar)
    },
    {
      id: "conversation",
      available: getArray(data.conversation?.lines).length > 0
    },
    {
      id: "story",
      available: Boolean(data.story?.text)
    },
    {
      id: "quiz",
      available: getArray(data.quiz).length > 0
    }
  ].filter(section => section.available);

  APP.currentSection = null;

  APP.root.innerHTML = `
    ${renderHeader(APP.currentLevel.title, "level")}

    <main class="page">

      <section class="lesson-intro">
        <span class="lesson-tag">${escapeHTML(APP.currentLevel.subtitle || "")}</span>
        <h1>${escapeHTML(data.title || APP.currentLesson.title)}</h1>
        <p>بخش موردنظر را انتخاب کن و یادگیری را شروع کن.</p>
      </section>

      <section class="section-heading">
        <div>
          <h2>بخش‌های آموزشی</h2>
          <p>هر بخش را جداگانه مطالعه کن.</p>
        </div>
        <span class="heading-icon">✨</span>
      </section>

      <div class="learning-sections">
        ${availableSections.map(section => {
          const info = SECTION_INFO[section.id];

          return `
            <button
              class="section-card"
              data-action="section"
              data-id="${section.id}"
            >
              <div class="section-icon">${info.icon}</div>

              <div class="section-info">
                <h2>${info.title}</h2>
                <p>${info.description}</p>
              </div>

              <span class="section-arrow">←</span>
            </button>
          `;
        }).join("")}
      </div>

    </main>
  `;
}

/* =====================================
   ورود به یک بخش
===================================== */

function openSection(sectionId) {
  stopSpeaking();

  APP.currentSection = sectionId;

  switch (sectionId) {
    case "vocabulary":
      APP.currentWordIndex = 0;
      renderVocabulary();
      break;

    case "grammar":
      renderGrammar();
      break;

    case "conversation":
      renderConversation();
      break;

    case "story":
      APP.storyTranslationVisible = false;
      renderStory();
      break;

    case "quiz":
      APP.quizAnswers = {};
      renderQuiz();
      break;
  }
}

/* =====================================
   لغات
===================================== */

function renderVocabulary() {
  const words = getArray(APP.currentLesson.data.vocabulary);

  if (!words.length) {
    showMessage("برای این درس لغتی ثبت نشده است.");
    return;
  }

  const index = APP.currentWordIndex;
  const word = words[index];

  APP.root.innerHTML = `
    ${renderHeader("آموزش لغات", "menu")}

    <main class="page">

      <div class="progress-top">
        <span>لغت ${index + 1} از ${words.length}</span>
        <span>${Math.round((index + 1) / words.length * 100)}٪</span>
      </div>

      <div class="progress-track">
        <div
          class="progress-fill"
          style="width:${(index + 1) / words.length * 100}%"
        ></div>
      </div>

      <section class="word-container">

        <div class="word-img">
          ${
            word.image
              ? `<img src="${escapeHTML(word.image)}" alt="${escapeHTML(word.en)}" onerror="this.style.display='none'">`
              : `<span>${escapeHTML(word.emoji || "📘")}</span>`
          }
        </div>

        <div class="word-en" lang="en" dir="ltr">
          ${escapeHTML(word.en)}
        </div>

        <div class="word-pron">
          ${escapeHTML(word.pron || "")}
        </div>

        <div class="word-fa">
          ${escapeHTML(word.fa)}
        </div>

        <button
          class="sound-button"
          data-action="speak"
          data-text="${escapeHTML(word.en)}"
        >
          🔊 شنیدن تلفظ
        </button>

        <div class="examples-heading">مثال‌ها</div>

        ${
          getArray(word.examples).map(example => `
            <button
              class="example-box"
              data-action="example-speak"
              data-text="${escapeHTML(example.en)}"
            >
              <div class="en" lang="en" dir="ltr">
                ${escapeHTML(example.en)}
              </div>

              <div class="fa">
                ${escapeHTML(example.fa)}
              </div>

              <span class="example-sound">🔊</span>
            </button>
          `).join("")
        }

      </section>

      <div class="btn-bar">
        <button
          class="btn-secondary"
          data-action="previous-word"
          ${index === 0 ? "disabled" : ""}
        >
          قبلی
        </button>

        <button
          data-action="next-word"
          ${index === words.length - 1 ? "disabled" : ""}
        >
          بعدی
        </button>
      </div>

      <div class="word-counter">
        ${index + 1} / ${words.length}
      </div>

    </main>
  `;
}

/* =====================================
   گرامر
===================================== */

function renderGrammar() {
  const grammar = APP.currentLesson.data.grammar;

  if (!grammar) {
    showMessage("محتوای گرامر موجود نیست.");
    return;
  }

  APP.root.innerHTML = `
    ${renderHeader("آموزش گرامر", "menu")}

    <main class="page">

      <section class="content-card">

        <div class="content-icon">📝</div>

        <h1>${escapeHTML(grammar.title || "گرامر درس")}</h1>

        <div class="grammar-text" dir="rtl">
          ${escapeHTML(grammar.text || "")}
        </div>

        ${
          grammar.video
            ? `
              <div class="video-container">
                <video controls preload="metadata">
                  <source src="${escapeHTML(grammar.video)}">
                  مرورگر شما از پخش ویدیو پشتیبانی نمی‌کند.
                </video>
              </div>
            `
            : ""
        }

      </section>

      ${renderGrammarExercises(grammar)}

    </main>
  `;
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

      ${
        fill.length
          ? `
            <h3 class="exercise-heading">جای خالی را کامل کن</h3>

            ${fill.map((item, index) => `
              <div class="exercise-item">
                <p lang="en" dir="ltr">
                  ${escapeHTML(item.sentence)}
                </p>

                <input
                  type="text"
                  class="exercise-input"
                  data-fill-index="${index}"
                  placeholder="پاسخ انگلیسی"
                  autocomplete="off"
                />

                <div
                  class="answer-feedback"
                  id="fill-feedback-${index}"
                ></div>
              </div>
            `).join("")}

            <button data-action="check-fill">
              بررسی پاسخ‌ها
            </button>
          `
          : ""
      }

      ${
        reorder.length
          ? `
            <h3 class="exercise-heading">کلمات را مرتب کن</h3>

            ${reorder.map((item, index) => `
              <div class="exercise-item">
                <p>جمله شماره ${index + 1}</p>

                <div
                  class="word-bank"
                  id="word-bank-${index}"
                >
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

                <div
                  class="selected-words"
                  id="selected-words-${index}"
                ></div>

                <button
                  class="btn-secondary"
                  data-action="check-reorder"
                  data-exercise="${index}"
                >
                  بررسی جمله
                </button>

                <button
                  class="btn-secondary"
                  data-action="reset-reorder"
                  data-exercise="${index}"
                >
                  پاک کردن
                </button>

                <div
                  class="answer-feedback"
                  id="reorder-feedback-${index}"
                ></div>
              </div>
            `).join("")}
          `
          : ""
      }

    </section>
  `;
}

/* =====================================
   مکالمه
===================================== */

function renderConversation() {
  const conversation = APP.currentLesson.data.conversation;
  const lines = getArray(conversation?.lines);

  if (!lines.length) {
    showMessage("محتوای مکالمه موجود نیست.");
    return;
  }

  APP.root.innerHTML = `
    ${renderHeader("مکالمه", "menu")}

    <main class="page">

      <section class="content-card">

        <h1>${escapeHTML(conversation.title || "مکالمه")}</h1>

        <div class="conversation-list">

          ${lines.map((line, index) => `
            <div class="conversation-line ${index % 2 === 0 ? "speaker-one" : "speaker-two"}">

              <div class="speaker-name">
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

                <span class="conversation-fa ${APP.conversationTranslationVisible ? "" : "hidden"}">
                  ${escapeHTML(line.fa || "")}
                </span>

                <span class="message-sound">🔊</span>
              </button>

            </div>
          `).join("")}

        </div>

        <button
          class="btn-secondary full-button"
          data-action="toggle-conversation"
        >
          ${APP.conversationTranslationVisible ? "مخفی کردن ترجمه فارسی" : "نمایش ترجمه فارسی"}
        </button>

        <button
          class="full-button"
          data-action="play-conversation"
        >
          ▶ پخش مکالمه
        </button>

      </section>

    </main>
  `;
}

/* =====================================
   داستان
===================================== */

function renderStory() {
  const story = APP.currentLesson.data.story;

  if (!story || !story.text) {
    showMessage("داستان این درس موجود نیست.");
    return;
  }

  const sentences = story.text.match(/[^.!?]+[.!?]?/g) || [story.text];

  APP.root.innerHTML = `
    ${renderHeader("داستان", "menu")}

    <main class="page">

      <section class="content-card story-card">

        <div class="content-icon">📖</div>

        <h1>${escapeHTML(story.title || "داستان درس")}</h1>

        <p class="story-hint">
          روی هر جمله بزن تا آن را بشنوی.
          برای معنی کلمات، روی کلمه موردنظر لمس طولانی کن.
        </p>

        <div class="story-sentences">

          ${sentences.map((sentence, index) => `
            <div class="story-sentence">

              <button
                class="story-play"
                data-action="speak"
                data-text="${escapeHTML(sentence.trim())}"
              >
                🔊
              </button>

              <div class="story-line" lang="en" dir="ltr">
                ${escapeHTML(sentence.trim()).split(/\s+/).map(word => `
                  <span
                    class="story-word"
                    data-word="${escapeHTML(word.replace(/[.,!?]/g, ""))}"
                  >${escapeHTML(word)}</span>
                `).join(" ")}
              </div>

              ${
                APP.storyTranslationVisible
                  ? `
                    <div class="story-translation">
                      ${escapeHTML(
                        getArray(story.translation.split(/[.!?]+/))[index] || ""
                      )}
                    </div>
                  `
                  : ""
              }

            </div>
          `).join("")}

        </div>

        <button
          class="btn-secondary full-button"
          data-action="toggle-story"
        >
          ${APP.storyTranslationVisible ? "مخفی کردن ترجمه" : "نمایش ترجمه فارسی"}
        </button>

        <button
          class="full-button"
          data-action="play-story"
        >
          ▶ پخش کامل داستان
        </button>

      </section>

      ${
        getArray(story.newWords).length
          ? `
            <section class="content-card">
              <h2>لغات جدید داستان</h2>

              ${story.newWords.map(word => `
                <div class="new-word-row">
                  <strong lang="en" dir="ltr">${escapeHTML(word.en)}</strong>
                  <span>${escapeHTML(word.fa)}</span>
                </div>
              `).join("")}
            </section>
          `
          : ""
      }

      <div class="word-meaning-popup" id="word-popup" hidden></div>

    </main>
  `;

  attachStoryWordEvents();
}

/* =====================================
   معنی کلمه با لمس طولانی
===================================== */

function attachStoryWordEvents() {
  const words = APP.root.querySelectorAll(".story-word");
  const popup = document.getElementById("word-popup");

  let pressTimer = null;

  words.forEach(element => {
    const showMeaning = () => {
      const selected = element.dataset.word.toLowerCase();

      const vocabulary = getArray(APP.currentLesson.data.vocabulary);
      const newWords = getArray(APP.currentLesson.data.story?.newWords);

      const found = [...vocabulary, ...newWords].find(
        item => String(item.en || "").toLowerCase() === selected
      );

      if (!found) return;

      popup.textContent = `${found.en} = ${found.fa}`;
      popup.hidden = false;
    };

    element.addEventListener("pointerdown", () => {
      pressTimer = setTimeout(showMeaning, 550);
    });

    element.addEventListener("pointerup", () => {
      clearTimeout(pressTimer);
    });

    element.addEventListener("pointerleave", () => {
      clearTimeout(pressTimer);
    });

    element.addEventListener("contextmenu", event => {
      event.preventDefault();
      showMeaning();
    });
  });

  APP.root.addEventListener("click", event => {
    if (popup && !event.target.closest(".story-word")) {
      popup.hidden = true;
    }
  }, { once: true });
}

/* =====================================
   آزمون
===================================== */

function renderQuiz() {
  const questions = getArray(APP.currentLesson.data.quiz);

  if (!questions.length) {
    showMessage("سؤال‌های آزمون هنوز اضافه نشده‌اند.");
    return;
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
                <span lang="en" dir="ltr">
                  ${escapeHTML(question.question)}
                </span>
              </h3>

              <div class="quiz-options">

                ${getArray(question.options).map(option => `
                  <label class="quiz-option">
                    <input
                      type="radio"
                      name="question-${index}"
                      value="${escapeHTML(option)}"
                      data-question="${index}"
                      ${APP.quizAnswers[index] === option ? "checked" : ""}
                    />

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

    </main>
  `;
}

/* =====================================
   مدیریت تمرین‌ها
===================================== */

function chooseExerciseWord(exerciseIndex, wordIndex) {
  const exercise = getArray(
    APP.currentLesson.data.grammar?.exerciseReorder
  )[exerciseIndex];

  if (!exercise) return;

  if (!APP.exerciseAnswers[exerciseIndex]) {
    APP.exerciseAnswers[exerciseIndex] = [];
  }

  const selected = APP.exerciseAnswers[exerciseIndex];

  if (selected.includes(wordIndex)) return;

  selected.push(wordIndex);
  updateSelectedWords(exerciseIndex);
}

function updateSelectedWords(index) {
  const exercise = APP.currentLesson.data.grammar.exerciseReorder[index];
  const selected = APP.exerciseAnswers[index] || [];
  const container = document.getElementById(`selected-words-${index}`);

  if (!container) return;

  container.innerHTML = selected.map(wordIndex => `
    <span class="selected-chip">
      ${escapeHTML(exercise.words[wordIndex])}
    </span>
  `).join("");

  const bank = document.getElementById(`word-bank-${index}`);

  if (bank) {
    bank.querySelectorAll(".word-chip").forEach(button => {
      button.disabled = selected.includes(
        Number(button.dataset.wordIndex)
      );
    });
  }
}

function checkReorder(index) {
  const exercise = APP.currentLesson.data.grammar.exerciseReorder[index];
  const selected = APP.exerciseAnswers[index] || [];

  const answerWords = selected.map(
    wordIndex => exercise.words[wordIndex]
  );

  const correctWords = String(exercise.correct || "")
    .replace(/[.!?]+$/g, "")
    .trim()
    .split(/\s+/);

  const normalizeWord = word =>
    String(word)
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[.,!?;:]/g, "")
      .trim();

  const answer = answerWords.map(normalizeWord);
  const correct = correctWords.map(normalizeWord);

  const feedback = document.getElementById(`reorder-feedback-${index}`);

  if (!feedback) return;

  const isCorrect =
    answer.length === correct.length &&
    answer.every((word, i) => word === correct[i]);

  if (isCorrect) {
    feedback.textContent = "آفرین! پاسخ درست است. ✅";
    feedback.className = "answer-feedback correct";
  } else {
    feedback.textContent = "هنوز درست نیست. دوباره تلاش کن. ❌";
    feedback.className = "answer-feedback incorrect";
  }
}


function checkFillExercises() {
  const exercises = getArray(
    APP.currentLesson.data.grammar.exerciseFill
  );

  exercises.forEach((item, index) => {
    const input = document.querySelector(`[data-fill-index="${index}"]`);
    const feedback = document.getElementById(`fill-feedback-${index}`);

    if (!input || !feedback) return;

    const correct = input.value.trim().toLowerCase() ===
      String(item.answer).trim().toLowerCase();

    feedback.textContent = correct
      ? "پاسخ درست است. ✅"
      : "پاسخ درست نیست. دوباره تلاش کن.";

    feedback.className = `answer-feedback ${correct ? "correct" : "incorrect"}`;
  });
}

function submitQuiz() {
  const questions = getArray(APP.currentLesson.data.quiz);

  let correct = 0;
  let unanswered = 0;

  questions.forEach((question, index) => {
    const answer = APP.quizAnswers[index];

    if (!answer) {
      unanswered++;
    } else if (answer === question.answer) {
      correct++;
    }
  });

  const result = document.getElementById("quiz-result");

  if (!result) return;

  const percentage = Math.round(correct / questions.length * 100);

  result.innerHTML = `
    <div class="quiz-result">
      <div class="result-score">${percentage}٪</div>
      <h2>نتیجه آزمون</h2>
      <p>پاسخ صحیح: ${correct} از ${questions.length}</p>
      ${
        unanswered
          ? `<p>سؤال بدون پاسخ: ${unanswered}</p>`
          : ""
      }
      <p>
        ${
          percentage >= 80
            ? "عالی بود! به همین شکل ادامه بده. 🌟"
            : percentage >= 50
              ? "خوب بود؛ با کمی تمرین بهتر می‌شوی. 👍"
              : "پیشنهاد می‌کنیم دوباره درس را مرور کنی. 📚"
        }
      </p>
    </div>
  `;

  result.scrollIntoView({ behavior: "smooth", block: "center" });
}

/* =====================================
   پخش کامل مکالمه و داستان
===================================== */

function playSequence(sentences) {
  stopSpeaking();

  const items = sentences.filter(Boolean);
  let index = 0;

  function playNext() {
    if (index >= items.length) return;

    const utterance = new SpeechSynthesisUtterance(items[index]);
    utterance.lang = "en-US";
    utterance.rate = 0.85;

    utterance.onend = () => {
      index++;
      playNext();
    };

    utterance.onerror = () => {
      stopSpeaking();
    };

    window.speechSynthesis.speak(utterance);
  }

  playNext();
}

/* =====================================
   رویدادهای برنامه
===================================== */

APP.root.addEventListener("click", event => {
  const target = event.target.closest("[data-action]");

  if (!target) return;

  const action = target.dataset.action;
  const id = target.dataset.id;

  switch (action) {

    case "home":
      renderHome();
      break;

    case "level":
      {
        const level = getLevelById(id);
        if (level) renderLevel(level);
      }
      break;

    case "lesson":
      {
        const lesson = getArray(APP.currentLevel?.lessons)
          .find(item => item.id === id);

        if (lesson) loadLesson(APP.currentLevel, lesson);
      }
      break;

    case "level":
      break;

    case "menu":
      renderLessonMenu();
      break;

    case "section":
      openSection(id);
      break;

    case "speak":
    case "example-speak":
      speak(target.dataset.text);
      break;

    case "previous-word":
      if (APP.currentWordIndex > 0) {
        APP.currentWordIndex--;
        renderVocabulary();
      }
      break;

    case "next-word":
      if (
        APP.currentWordIndex <
        getArray(APP.currentLesson.data.vocabulary).length - 1
      ) {
        APP.currentWordIndex++;
        renderVocabulary();
      }
      break;

    case "toggle-story":
      APP.storyTranslationVisible = !APP.storyTranslationVisible;
      renderStory();
      break;

    case "toggle-conversation":
      APP.conversationTranslationVisible =
        !APP.conversationTranslationVisible;
      renderConversation();
      break;

    case "play-story":
      {
        const text = APP.currentLesson.data.story.text;
        const sentences = text.match(/[^.!?]+[.!?]?/g) || [text];
        playSequence(sentences);
      }
      break;

    case "play-conversation":
      playSequence(
        getArray(APP.currentLesson.data.conversation.lines)
          .map(line => line.en)
      );
      break;

    case "choose-word":
      chooseExerciseWord(
        Number(target.dataset.exercise),
        Number(target.dataset.wordIndex)
      );
      break;

    case "check-reorder":
      checkReorder(Number(target.dataset.exercise));
      break;

    case "reset-reorder":
      {
        const index = Number(target.dataset.exercise);
        APP.exerciseAnswers[index] = [];
        updateSelectedWords(index);

        const feedback = document.getElementById(
          `reorder-feedback-${index}`
        );

        if (feedback) {
          feedback.textContent = "";
          feedback.className = "answer-feedback";
        }
      }
      break;

    case "check-fill":
      checkFillExercises();
      break;

    case "submit-quiz":
      submitQuiz();
      break;
  }
});

APP.root.addEventListener("change", event => {
  const target = event.target;

  if (
    target.matches('input[type="radio"][data-question]')
  ) {
    APP.quizAnswers[Number(target.dataset.question)] = target.value;
  }
});

/* =====================================
   شروع برنامه
===================================== */

if (APP.root) {
  loadIndex();
} else {
  console.error("عنصر app در index.html پیدا نشد.");
}
