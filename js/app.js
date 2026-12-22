'use strict';

console.log('app.js connected');

let originalPlayer;
let coverPlayer;

let sequenceRunning = false;
let battleVideoReady = false;
let playersAreReady = false;

let votingEnabled = false;
let hasVotedThisRound = false;

let battles = [];
let currentBattle = 0;
let votes = [];

// ==============================
// ✅ YOUTUBE API LOAD
// ==============================

if (!window.YT) {
  let tag = document.createElement('script');
  tag.src = "https://www.youtube.com/iframe_api";
  document.body.appendChild(tag);
}

// ==============================
// VIDEO DATA
// ==============================

const battlesData = [
  { original: "gJt1xSRmgfQ", cover: "ved4B_4DBrc" },
  { original: "8bw5h-WPYBQ", cover: "HcRQiNHrsoQ" },
  { original: "C9wp6BRdqZU", cover: "CWbXb7YxLNw" },
  { original: "lnvXl2XDnZs", cover: "efctwrcovJQ" },
  { original: "naoknj1ebqI", cover: "5EOFnnBQjp8" },
];

// ==============================
// ✅ FIX #1: CORRECT VOTES INIT
// ==============================
// ❌ OLD: used battles (empty at load time)
// ✅ NEW: use battlesData instead

let savedVotes = [];

try {
  const storedVotes = JSON.parse(localStorage.getItem('musicVotes'));

  if (Array.isArray(storedVotes)) {
    savedVotes = storedVotes;
  }
} catch (error) {
  console.warn("Unable to load saved votes:", error);
}

votes = battlesData.map((battle, index) => ({
  original: savedVotes[index]?.original ?? 0,
  cover: savedVotes[index]?.cover ?? 0
}));
// ==============================
// YOUTUBE SETUP
// ==============================

const startTime = 30;
const clipLength = 25;

let playersReady = 0;

function onPlayerReady() {
  playersReady++;
  console.log("Player ready:", playersReady);

  if (playersReady === 2) {
    console.log("Both players ready");
    playersAreReady = true;

    document.getElementById('start-btn').disabled = false;
    document.getElementById('start-btn').textContent = "Start Battle";

    setTimeout(() => {
      showBattle(0);
      loadBattleVideos(0);
    }, 500);
  }
}

function onYouTubeIframeAPIReady() {
  originalPlayer = new YT.Player('ytOriginal', {
    playerVars: { playsinline: 1, autoplay: 0, origin: window.location.origin },
    events: { onReady: onPlayerReady }
  });

  coverPlayer = new YT.Player('ytCover', {
    playerVars: { playsinline: 1, autoplay: 0, origin: window.location.origin },
    events: { onReady: onPlayerReady }
  });
}

// ==============================
// LOAD VIDEOS
// ==============================

function loadBattleVideos(index) {
  if (!playersAreReady) return;

  battleVideoReady = false;

  const data = battlesData[index];

  originalPlayer.cueVideoById({
    videoId: data.original,
    startSeconds: startTime
  });

  coverPlayer.cueVideoById({
    videoId: data.cover,
    startSeconds: startTime
  });
}

// ==============================
// ✅ FIX #2: BETTER VOTE DEBUGGING
// ==============================

function vote(index, choice) {
  console.log("VOTE CLICKED", {
    votingEnabled,
    hasVotedThisRound,
    currentBattle,
    index,
    choice
  });

  if (!votingEnabled) return;
  if (hasVotedThisRound) return;

  votes[index][choice]++;
  localStorage.setItem('musicVotes', JSON.stringify(votes));

  hasVotedThisRound = true;

  console.log("✅ Voted:", choice);

  // 🛑 STOP CURRENT VIDEOS
  originalPlayer.pauseVideo();
  coverPlayer.pauseVideo();

  // 🧹 CLEAR TIMER (important for later battles)
  if (window.battleTimer) {
    clearTimeout(window.battleTimer);
  }

  // 🚀 FORCE NEXT BATTLE
  setTimeout(() => {
    nextBattle();
  }, 400);
}
// ==============================
// DISPLAY CONTROL
// ==============================

function showBattle(index) {
  if (!battles.length) return;

  battles.forEach((battle, i) => {
    battle.style.display = i === index ? 'flex' : 'none';
  });

  const battle = battles[index];

  const originalImg = battle.querySelector('.original-img');
  const coverImg = battle.querySelector('.cover-img');

  if (originalImg) {
    originalImg.src = `https://img.youtube.com/vi/${battlesData[index].original}/0.jpg`;
  }

  if (coverImg) {
    coverImg.src = `https://img.youtube.com/vi/${battlesData[index].cover}/0.jpg`;
  }
}

// ==============================
// START BUTTON
// ==============================

document.getElementById('start-btn').addEventListener('click', () => {
  if (!playersAreReady) return;

  console.log("START CLICKED");

  currentBattle = -1;
  sequenceRunning = false;

  document.getElementById('overlay').classList.add('active');
  document.body.classList.add('dimmed');

  nextBattle();
});

// ==============================
// PLAY SEQUENCE
// ==============================

function nextBattle() {
  if (window.battleTimer) clearTimeout(window.battleTimer);

  sequenceRunning = false;
  hasVotedThisRound = false;
  votingEnabled = false;

  currentBattle++;
  console.log("Advancing to battle index:", currentBattle);

  if (currentBattle >= battlesData.length) {
    console.log("All battles complete");

    document.getElementById('overlay').classList.remove('active');
    document.body.classList.remove('dimmed');

    resetVotingUI();

    originalPlayer.stopVideo();
    coverPlayer.stopVideo();

    showResultsChart();
    return;
  }

  showBattle(currentBattle);
  loadBattleVideos(currentBattle);

  setTimeout(() => {
    playBattleSequence();
  }, 800);
}

function playBattleSequence() {
  if (sequenceRunning) return;

  sequenceRunning = true;
  hasVotedThisRound = false;
  votingEnabled = false;

  resetVotingUI();

  document.getElementById('vote-message').textContent = "Listen carefully...";

  // ▶ ORIGINAL
  originalPlayer.playVideo();

  setTimeout(() => {
    originalPlayer.pauseVideo();

    // ▶ COVER (small delay feels nicer)
    setTimeout(() => {
      coverPlayer.playVideo();

      // 🔥 ENABLE VOTING AFTER 5s
      setTimeout(() => {
        votingEnabled = true;

        document.getElementById('vote-message').textContent = "🔥 VOTE NOW!";

        const v1 = document.getElementById('vote-original');
        const v2 = document.getElementById('vote-cover');

        v1.classList.add('vote-glow');
        v2.classList.add('vote-glow');

        v1.style.opacity = 1;
        v2.style.opacity = 1;

        v1.disabled = false;
        v2.disabled = false;

      }, 5000);

    }, 400);

  }, clipLength * 1000);

  // ⏭ AUTO NEXT (only if no vote)
  if (window.battleTimer) clearTimeout(window.battleTimer);

  window.battleTimer = setTimeout(() => {
    if (!hasVotedThisRound) {
      nextBattle();
    }
  }, clipLength * 2.2 * 1000);
}

// ==============================
// RESULTS
// ==============================

function showResultsChart() {
  document.getElementById('results-section').hidden = false;

  const totalOriginal = votes.reduce((sum, v) => sum + v.original, 0);
  const totalCover = votes.reduce((sum, v) => sum + v.cover, 0);

  const ctx = document.getElementById('resultsChart').getContext('2d');

  new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Original', 'Cover'],
      datasets: [{
        data: [totalOriginal, totalCover],
        backgroundColor: ['#4caf50', '#2196f3']
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: '#ffffff',
            font: {
              size: 16
            }
          }
        }
      }
    }
  });
}

// ==============================
// DOM READY
// ==============================

window.addEventListener('DOMContentLoaded', () => {
  battles = Array.from(document.querySelectorAll('.battle'));

  document.getElementById('vote-original').addEventListener('click', () => {
    console.log("BUTTON CLICKED: ORIGINAL"); // ✅ DEBUG
    vote(currentBattle, 'original');
  });

  document.getElementById('vote-cover').addEventListener('click', () => {
    console.log("BUTTON CLICKED: COVER"); // ✅ DEBUG
    vote(currentBattle, 'cover');
  });

  document.getElementById('play-original').addEventListener('click', () => {
    if (!playersAreReady) return;

    originalPlayer.loadVideoById({
      videoId: battlesData[currentBattle].original,
      startSeconds: startTime
    });
  });

  document.getElementById('play-cover').addEventListener('click', () => {
    if (!playersAreReady) return;

    coverPlayer.loadVideoById({
      videoId: battlesData[currentBattle].cover,
      startSeconds: startTime
    });
  });
});

// ==============================
// UI RESET
// ==============================

function resetVotingUI() {
  votingEnabled = false;

  document.getElementById('vote-message').textContent = "Listen carefully...";

  const v1 = document.getElementById('vote-original');
  const v2 = document.getElementById('vote-cover');

  v1.classList.remove('vote-glow');
  v2.classList.remove('vote-glow');

  // ==============================
  // ✅ FIX #4: DISABLE BUTTONS WHEN NOT VOTING
  // ==============================

  v1.disabled = true;
  v2.disabled = true;

  v1.style.opacity = 0.3;
  v2.style.opacity = 0.3;


}


