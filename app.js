(function () {
  "use strict";

  var WORDS = [
    { id: "nne", igbo: "nne", english: "mother", emoji: "👩", src: "audio/nne.mp3" },
    { id: "nna", igbo: "nna", english: "father", emoji: "👨", src: "audio/nna.mp3" },
    {
      id: "nwanne-nwaanyi",
      igbo: "nwanne nwaanyị",
      english: "sister",
      emoji: "👧",
      src: "audio/nwanne-nwaanyi.mp3",
      subtitle: "Melody is Esther's nwanne nwaanyị"
    },
    { id: "otu", igbo: "otu", english: "one", emoji: "1️⃣", src: "audio/otu.mp3" },
    { id: "abuo", igbo: "abụọ", english: "two", emoji: "2️⃣", src: "audio/abuo.mp3" }
  ];

  var PAUSE_MS = 900;
  var audioMap = {};
  var playAllActive = false;
  var quizMode = false;
  var quizLocked = false;
  var currentQuiz = null;

  var cardsEl = document.getElementById("cards");
  var lessonView = document.getElementById("lesson-view");
  var quizView = document.getElementById("quiz-view");
  var quizChoices = document.getElementById("quiz-choices");
  var quizFeedback = document.getElementById("quiz-feedback");
  var starBurst = document.getElementById("star-burst");
  var playAllBtn = document.getElementById("play-all");
  var quizToggle = document.getElementById("quiz-toggle");
  var hearAgainBtn = document.getElementById("hear-again");

  function preload() {
    WORDS.forEach(function (word) {
      var audio = new Audio(word.src);
      audio.preload = "auto";
      audioMap[word.id] = audio;
    });
  }

  function stopAllAudio() {
    WORDS.forEach(function (word) {
      var audio = audioMap[word.id];
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch (e) {
        /* ignore if not ready */
      }
    });
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function playClip(id) {
    stopAllAudio();
    var audio = audioMap[id];
    return new Promise(function (resolve) {
      var settled = false;
      function done() {
        if (settled) return;
        settled = true;
        audio.removeEventListener("ended", done);
        audio.removeEventListener("error", done);
        resolve();
      }
      audio.addEventListener("ended", done);
      audio.addEventListener("error", done);
      var playPromise = audio.play();
      if (playPromise && playPromise.catch) {
        playPromise.catch(function () {
          done();
        });
      }
    });
  }

  function bounceCard(id) {
    var card = document.querySelector('[data-word-id="' + id + '"]');
    if (!card) return;
    card.classList.remove("playing");
    void card.offsetWidth;
    card.classList.add("playing");
    card.addEventListener(
      "animationend",
      function () {
        card.classList.remove("playing");
      },
      { once: true }
    );
  }

  function renderCards() {
    cardsEl.innerHTML = "";
    WORDS.forEach(function (word) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "card card-" + word.id;
      btn.dataset.wordId = word.id;
      btn.setAttribute("aria-label", "Play " + word.igbo + ", " + word.english);

      var emoji = document.createElement("div");
      emoji.className = "emoji";
      emoji.textContent = word.emoji;
      emoji.setAttribute("aria-hidden", "true");

      var igbo = document.createElement("p");
      igbo.className = "igbo";
      igbo.textContent = word.igbo;

      var english = document.createElement("p");
      english.className = "english";
      english.textContent = word.english;

      btn.appendChild(emoji);
      btn.appendChild(igbo);
      btn.appendChild(english);

      if (word.subtitle) {
        var sub = document.createElement("p");
        sub.className = "subtitle";
        sub.textContent = word.subtitle;
        btn.appendChild(sub);
      }

      btn.addEventListener("click", function () {
        if (quizMode) return;
        playAllActive = false;
        updatePlayAllButton();
        bounceCard(word.id);
        playClip(word.id);
      });

      cardsEl.appendChild(btn);
    });
  }

  function updatePlayAllButton() {
    playAllBtn.textContent = playAllActive ? "Stop" : "Play all";
    playAllBtn.setAttribute("aria-pressed", playAllActive ? "true" : "false");
  }

  async function playAll() {
    if (playAllActive) {
      playAllActive = false;
      stopAllAudio();
      updatePlayAllButton();
      return;
    }

    quizMode = false;
    showLesson();
    playAllActive = true;
    updatePlayAllButton();

    for (var i = 0; i < WORDS.length; i += 1) {
      if (!playAllActive) return;
      bounceCard(WORDS[i].id);
      await playClip(WORDS[i].id);
      if (!playAllActive) return;
      await wait(PAUSE_MS);
    }

    playAllActive = false;
    updatePlayAllButton();
  }

  function showLesson() {
    quizMode = false;
    quizView.hidden = true;
    lessonView.hidden = false;
    quizToggle.textContent = "Quiz";
    playAllBtn.hidden = false;
  }

  function showQuiz() {
    playAllActive = false;
    stopAllAudio();
    updatePlayAllButton();
    quizMode = true;
    lessonView.hidden = true;
    quizView.hidden = false;
    quizToggle.textContent = "Back to words";
    playAllBtn.hidden = true;
    startQuizRound();
  }

  function pickDistractor(answerId) {
    var others = WORDS.filter(function (word) {
      return word.id !== answerId;
    });
    return others[Math.floor(Math.random() * others.length)];
  }

  function shuffle(list) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function startQuizRound() {
    quizLocked = false;
    quizFeedback.textContent = "";
    quizFeedback.classList.remove("hint");
    starBurst.innerHTML = "";

    var answer = WORDS[Math.floor(Math.random() * WORDS.length)];
    if (currentQuiz && WORDS.length > 1 && answer.id === currentQuiz.id) {
      answer = WORDS[Math.floor(Math.random() * WORDS.length)];
    }
    currentQuiz = answer;

    var choices = shuffle([answer, pickDistractor(answer.id)]);
    quizChoices.innerHTML = "";

    choices.forEach(function (word) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-choice card-" + word.id;
      btn.dataset.wordId = word.id;
      btn.setAttribute("aria-label", word.english);

      var emoji = document.createElement("div");
      emoji.className = "emoji";
      emoji.textContent = word.emoji;
      emoji.setAttribute("aria-hidden", "true");
      btn.appendChild(emoji);

      btn.addEventListener("click", function () {
        onQuizChoice(word, btn);
      });

      quizChoices.appendChild(btn);
    });

    playClip(answer.id);
  }

  function onQuizChoice(word, btn) {
    if (!quizMode || quizLocked || !currentQuiz) return;

    if (word.id === currentQuiz.id) {
      quizLocked = true;
      btn.classList.add("correct");
      quizFeedback.classList.remove("hint");
      quizFeedback.textContent = "Great job!";
      burstStars(btn);
      wait(1600).then(function () {
        if (quizMode) startQuizRound();
      });
      return;
    }

    btn.classList.remove("listen-again");
    void btn.offsetWidth;
    btn.classList.add("listen-again");
    quizFeedback.classList.add("hint");
    quizFeedback.textContent = "Let's listen again.";
    playClip(currentQuiz.id);
  }

  function burstStars(originBtn) {
    var rect = originBtn.getBoundingClientRect();
    var originX = rect.left + rect.width / 2;
    var originY = rect.top + rect.height / 4;
    var marks = ["★", "✦", "★", "✧", "★", "✦", "★", "✧"];

    marks.forEach(function (mark, i) {
      var star = document.createElement("span");
      star.className = "star";
      star.textContent = mark;
      var angle = (i / marks.length) * Math.PI * 2 + Math.random() * 0.4;
      var dist = 90 + Math.random() * 120;
      star.style.setProperty("--x", originX + "px");
      star.style.setProperty("--y", originY + "px");
      star.style.setProperty("--dx", Math.cos(angle) * dist + "px");
      star.style.setProperty("--dy", Math.sin(angle) * dist - 80 + "px");
      star.style.setProperty("--size", 1.8 + Math.random() * 1.6 + "rem");
      star.style.animationDelay = i * 40 + "ms";
      starBurst.appendChild(star);
    });

    wait(1400).then(function () {
      starBurst.innerHTML = "";
    });
  }

  playAllBtn.addEventListener("click", playAll);
  quizToggle.addEventListener("click", function () {
    if (quizMode) {
      stopAllAudio();
      showLesson();
    } else {
      showQuiz();
    }
  });
  hearAgainBtn.addEventListener("click", function () {
    if (quizMode && currentQuiz && !quizLocked) {
      playClip(currentQuiz.id);
    }
  });

  renderCards();
  preload();
})();
