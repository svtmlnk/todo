// player.js — музыкальный мини-плеер: треки из проекта, панель показывается/убирается кнопкой.

const TRACKS = [
  { src: "./assets/audio/chiralium.mp3", title: "Chiralium" },
  { src: "./assets/audio/crossroads.mp3", title: "Crossroads" },
  { src: "./assets/audio/moss_grotto.mp3", title: "Moss Grotto" },
];

export function initPlayer() {
  const audio = document.getElementById("audio");
  const playBtn = document.getElementById("play");
  const prevBtn = document.getElementById("prev");
  const nextBtn = document.getElementById("next");
  const trackTitle = document.getElementById("track-title");
  const trackIndexEl = document.getElementById("track-index");
  const fill = document.getElementById("fill");
  const progress = document.getElementById("progress");
  const panel = document.getElementById("player-panel");
  const toggle = document.getElementById("player-toggle");

  let trackIndex = 0;
  let playing = false;

  function syncTrackInfo() {
    trackTitle.textContent = TRACKS[trackIndex].title;
    trackIndexEl.textContent = `${trackIndex + 1} / ${TRACKS.length}`;
  }

  function syncPlayBtn() {
    playBtn.querySelector(".icon-play").style.display = playing ? "none" : "";
    playBtn.querySelector(".icon-pause").style.display = playing ? "" : "none";
    playBtn.setAttribute("aria-label", playing ? "Пауза" : "Играть");
  }

  function loadTrack(i, autoplay) {
    trackIndex = (i + TRACKS.length) % TRACKS.length;
    audio.src = TRACKS[trackIndex].src;
    syncTrackInfo();
    if (autoplay) {
      audio.play().catch(() => { playing = false; syncPlayBtn(); });
    }
  }

  // Показать/убрать панель плеера по кнопке
  function setPanel(open) {
    panel.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }
  toggle.addEventListener("click", () => setPanel(!panel.classList.contains("open")));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && panel.classList.contains("open")) {
      setPanel(false);
      toggle.focus();
    }
  });

  playBtn.addEventListener("click", () => {
    if (!audio.src) loadTrack(trackIndex, false);
    if (playing) audio.pause();
    else audio.play().catch(() => {});
  });
  prevBtn.addEventListener("click", () => loadTrack(trackIndex - 1, playing));
  nextBtn.addEventListener("click", () => loadTrack(trackIndex + 1, playing));

  audio.addEventListener("ended", () => loadTrack(trackIndex + 1, true));
  audio.addEventListener("play", () => { playing = true; syncPlayBtn(); });
  audio.addEventListener("pause", () => { playing = false; syncPlayBtn(); });

  // Перемотка кликом и стрелками
  function seekTo(clientX) {
    if (!audio.duration) return;
    const rect = progress.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    audio.currentTime = ratio * audio.duration;
  }
  progress.addEventListener("click", (e) => seekTo(e.clientX));
  progress.addEventListener("keydown", (e) => {
    if (!audio.duration) return;
    if (e.key === "ArrowRight") { audio.currentTime = Math.min(audio.duration, audio.currentTime + 5); e.preventDefault(); }
    if (e.key === "ArrowLeft") { audio.currentTime = Math.max(0, audio.currentTime - 5); e.preventDefault(); }
  });

  audio.addEventListener("timeupdate", () => {
    const ratio = audio.duration ? audio.currentTime / audio.duration : 0;
    fill.style.transform = `scaleX(${ratio})`;
    progress.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
  });

  loadTrack(0, false);
}
