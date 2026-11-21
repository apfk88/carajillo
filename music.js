(() => {
  const song = document.getElementById("song");
  if (!song) return;

  const elements = (name) => document.querySelectorAll(`[data-song-${name}]`);
  const buttons = elements("toggle");
  const ranges = elements("range");
  const elapsed = elements("elapsed");
  const duration = elements("duration");
  const labels = elements("label");
  const status = elements("status");

  function clock(seconds) {
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
  }

  function setText(nodes, text) {
    for (const node of nodes) {
      if (node.textContent !== text) node.textContent = text;
    }
  }

  function updateTime() {
    const ready = Number.isFinite(song.duration) && song.duration > 0;
    const end = ready ? clock(Math.round(song.duration)) : "–:––";
    const current = song.ended && ready ? end : clock(song.currentTime || 0);
    setText(elapsed, current);
    setText(duration, end);
    for (const range of ranges) {
      range.disabled = !ready;
      if (ready) {
        range.max = String(song.duration);
        range.value = String(song.currentTime);
        range.setAttribute("aria-valuetext", `${current} of ${end}`);
      }
    }
  }

  function updatePlayback() {
    const playing = !song.paused && !song.ended && !song.error;
    document.body.classList.toggle("is-playing", playing);
    setText(labels, playing ? "Pause the song" : "Play the song");
    for (const button of buttons) {
      button.setAttribute(
        "aria-label",
        `${playing ? "Pause" : "Play"} Carajillo Carajillo`,
      );
    }
  }

  async function toggleSong() {
    setText(status, "");
    if (!song.paused && !song.ended) {
      song.pause();
      return;
    }
    if (song.error) song.load();
    if (song.ended) song.currentTime = 0;
    try {
      await song.play();
    } catch (error) {
      if (error.name !== "AbortError") {
        setText(status, "The song couldn’t play. Tap play to try again.");
      }
      updatePlayback();
    }
  }

  for (const button of buttons) {
    button.setAttribute("aria-controls", song.id);
    button.addEventListener("click", toggleSong);
  }
  for (const range of ranges) {
    range.min = "0";
    range.step = "any";
    if (
      !range.hasAttribute("aria-label") &&
      !range.hasAttribute("aria-labelledby") &&
      !range.labels?.length
    ) {
      range.setAttribute("aria-label", "Song position");
    }
    range.addEventListener("input", () => {
      if (Number.isFinite(song.duration))
        song.currentTime = range.valueAsNumber;
    });
  }

  for (const event of [
    "loadedmetadata",
    "durationchange",
    "timeupdate",
    "seeked",
    "ended",
    "emptied",
  ]) {
    song.addEventListener(event, updateTime);
  }
  for (const event of ["play", "playing", "pause", "ended", "emptied"]) {
    song.addEventListener(event, updatePlayback);
  }
  song.addEventListener("error", () => {
    updatePlayback();
    setText(status, "The song couldn’t load. Tap play to try again.");
  });
  updatePlayback();
  updateTime();
})();
