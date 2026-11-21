(() => {
  const player = document.getElementById("music");
  const song = document.getElementById("song");
  const toggle = player?.querySelector("[data-song-toggle]");
  const range = player?.querySelector("[data-song-range]");
  if (!song || !toggle || !range) return;

  const elapsed = player.querySelector("[data-song-elapsed]");
  const duration = player.querySelector("[data-song-duration]");
  const status = document.querySelector("[data-song-status]");
  let isDragging = false;
  let seekedToEnd = false;

  function clock(seconds) {
    const whole = Math.floor(seconds);
    return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
  }

  function announce(message) {
    if (status) status.textContent = message;
  }

  function updateTime() {
    const ready = Number.isFinite(song.duration) && song.duration > 0;
    range.disabled = !ready;
    const end = ready ? clock(Math.round(song.duration)) : "–:––";
    const position = isDragging ? range.valueAsNumber : song.currentTime || 0;
    const current = song.ended && ready && !isDragging ? end : clock(position);
    if (duration) duration.textContent = end;
    if (elapsed) elapsed.textContent = current;
    if (ready) {
      range.max = String(song.duration);
      if (!isDragging) range.value = String(position);
      range.setAttribute("aria-valuetext", current + " of " + end);
    }
    player.style.setProperty(
      "--song-progress",
      (ready ? (100 * position) / song.duration : 0) + "%",
    );
  }

  function updatePlayback() {
    const playing = !song.paused && !song.ended && !song.error;
    player.classList.toggle("is-playing", playing);
    toggle.setAttribute(
      "aria-label",
      (playing ? "Pause" : "Play") + " Carajillo Carajillo",
    );
  }

  toggle.addEventListener("click", async () => {
    announce("");
    if (!song.paused && !song.ended) {
      song.pause();
      return;
    }
    if (song.error) song.load();
    // Some browsers report ended=false after a paused seek to the end.
    if (song.ended || seekedToEnd || song.currentTime >= song.duration) {
      song.currentTime = 0;
      seekedToEnd = false;
    }
    try {
      await song.play();
    } catch (error) {
      if (error.name !== "AbortError")
        announce("The song couldn’t play. Try pressing play again.");
      updatePlayback();
    }
  });

  range.min = "0";
  range.step = "0.1";
  if (
    !range.getAttribute("aria-label") &&
    !range.getAttribute("aria-labelledby") &&
    !range.labels?.length
  ) {
    range.setAttribute("aria-label", "Song position");
  }
  range.addEventListener("input", () => {
    if (!Number.isFinite(song.duration)) return;
    seekedToEnd = range.valueAsNumber >= song.duration - 0.05;
    song.currentTime = range.valueAsNumber;
    updateTime();
  });
  range.addEventListener("pointerdown", () => {
    isDragging = true;
  });
  function finishDrag() {
    if (isDragging) {
      isDragging = false;
      updateTime();
    }
  }
  window.addEventListener("pointerup", finishDrag);
  window.addEventListener("pointercancel", finishDrag);
  window.addEventListener("blur", finishDrag);

  range.addEventListener("keydown", (event) => {
    if (!Number.isFinite(song.duration)) return;
    let next;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowDown":
        next = song.currentTime - 5;
        break;
      case "ArrowRight":
      case "ArrowUp":
        next = song.currentTime + 5;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = song.duration;
        break;
      default:
        return;
    }
    event.preventDefault();
    seekedToEnd = next >= song.duration;
    song.currentTime = Math.max(0, Math.min(song.duration, next));
    updateTime();
  });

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
    announce("The song couldn’t load. Try pressing play again.");
  });
  toggle.setAttribute("aria-controls", song.id);
  range.setAttribute("aria-controls", song.id);
  updateTime();
  updatePlayback();
  player.classList.add("player-ready");
  song.hidden = true;
})();
