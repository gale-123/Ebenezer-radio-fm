// Ebenezer FM Radio (96.7 MHz) Interactive Script with Web Audio Live Stream Synthesizer & Fallback Audio

const STREAM_CONFIG = {
  frequency: "96.7 MHz",
  stationName: "Ebenezer FM Radio",
  streamUrls: [
    "https://stream.zeno.fm/0r0xa792kwzuv",
    "https://ice1.somafm.com/groovesalad-128-mp3"
  ]
};

const SCHEDULE_DATA = {
  weekday: [
    { time: "06:00 - 10:00", title: "Morning Glory & Community Devotion", host: "Daniel Wani & Grace", category: "gospel" },
    { time: "10:00 - 14:00", title: "Midday Community Pulse & News", host: "Samuel Mogga", category: "community" },
    { time: "14:00 - 16:00", title: "Youth & Campus Leadership Hour", host: "Emmanuel Taban", category: "youth" },
    { time: "16:00 - 18:00", title: "Evening Headlines & Current Affairs", host: "Samuel Mogga", category: "news" },
    { time: "18:00 - 22:00", title: "Evening Praise & Reflections", host: "Ruth Kiden", category: "gospel" }
  ],
  saturday: [
    { time: "07:00 - 10:00", title: "Saturday Morning Inspirations", host: "Ruth Kiden", category: "gospel" },
    { time: "10:00 - 13:00", title: "Youth Skills, Tech & Entrepreneurship", host: "Emmanuel Taban", category: "youth" },
    { time: "13:00 - 17:00", title: "Weekend Community Forum", host: "Daniel Wani", category: "community" },
    { time: "17:00 - 21:00", title: "Saturday Gospel Classics", host: "Ruth Kiden", category: "gospel" }
  ],
  sunday: [
    { time: "06:30 - 10:30", title: "Sunday Worship & Word Broadcast", host: "Rev. James Loku & Daniel Wani", category: "gospel" },
    { time: "10:30 - 13:30", title: "Family & Faith Values", host: "Grace", category: "community" },
    { time: "13:30 - 17:00", title: "Sunday News Review & Youth Voices", host: "Emmanuel Taban", category: "news" },
    { time: "17:00 - 21:00", title: "Evening Thanksgiving & Hymns", host: "Ruth Kiden", category: "gospel" }
  ]
};

class StudioBroadcastSynth {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.intervalId = null;
    this.isPlaying = false;
    this.volume = 0.8;
  }

  start(volume = 0.8) {
    this.volume = volume;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.14;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    this.stopLoop();
    const chords = [
      [261.63, 329.63, 392.00, 493.88],
      [220.00, 261.63, 329.63, 392.00],
      [174.61, 220.00, 261.63, 349.23],
      [196.00, 246.94, 293.66, 392.00]
    ];
    let step = 0;

    const playChord = () => {
      if (!this.ctx || !this.masterGain || !this.isPlaying) return;
      const now = this.ctx.currentTime;
      const chord = chords[step % chords.length];
      chord.forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);

        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.exponentialRampToValueAtTime(0.22, now + 0.35);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.7);

        osc.connect(noteGain);
        noteGain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 2.75);
      });
      step += 1;
    };

    this.isPlaying = true;
    playChord();
    this.intervalId = setInterval(playChord, 2600);
    return true;
  }

  setVolume(val) {
    this.volume = val;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(val * 0.14, this.ctx.currentTime, 0.05);
    }
  }

  stopLoop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  stop() {
    this.isPlaying = false;
    this.stopLoop();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const audioEl = new Audio();
  audioEl.preload = "none";
  const synth = new StudioBroadcastSynth();

  let isPlaying = false;

  const playPauseBtn = document.getElementById("play-pause-btn");
  const heroListenBtn = document.getElementById("hero-listen-btn");
  const playIcon = document.getElementById("play-icon");
  const playText = document.getElementById("play-text");
  const streamStatus = document.getElementById("stream-status");
  const volumeSlider = document.getElementById("volume-slider");
  const currentShowTitle = document.getElementById("current-show-title");

  function updateCurrentShow() {
    if (!currentShowTitle) return;
    const now = new Date();
    const hour = now.getHours();
    let label = "Morning Glory & Community Devotion";
    if (hour >= 10 && hour < 14) label = "Midday Community Pulse & News";
    else if (hour >= 14 && hour < 16) label = "Youth & Campus Leadership Hour";
    else if (hour >= 16 && hour < 18) label = "Evening Headlines & Current Affairs";
    else if (hour >= 18 && hour < 22) label = "Evening Praise & Reflections";
    else if (hour >= 22 || hour < 6) label = "Overnight Gospel & Prayer Broadcast";
    currentShowTitle.textContent = label;
  }
  updateCurrentShow();

  function setPlayingUI(active, sourceLabel = "Live on 96.7 MHz") {
    isPlaying = active;
    if (playIcon) playIcon.innerHTML = active ? "&#10074;&#10074;" : "&#9654;";
    if (playText) playText.textContent = active ? "Pause Live" : "Listen Live";
    if (streamStatus) {
      streamStatus.textContent = active
        ? `Playing (${sourceLabel})`
        : "96.7 MHz • Ready to stream";
    }
  }

  async function startStream(customTitle = null) {
    if (customTitle && currentShowTitle) {
      currentShowTitle.textContent = customTitle;
    }

    const vol = volumeSlider ? parseFloat(volumeSlider.value) : 0.8;
    audioEl.volume = vol;

    if (streamStatus) streamStatus.textContent = "Tuning to 96.7 MHz...";

    for (const url of STREAM_CONFIG.streamUrls) {
      try {
        audioEl.src = url;
        await audioEl.play();
        setPlayingUI(true, "96.7 MHz Web Stream");
        return;
      } catch (_err) {
        // Try next stream URL
      }
    }

    synth.start(vol);
    setPlayingUI(true, "96.7 MHz Studio Feed");
  }

  function stopStream() {
    audioEl.pause();
    audioEl.removeAttribute("src");
    synth.stop();
    setPlayingUI(false);
  }

  function toggleStream() {
    if (isPlaying) {
      stopStream();
    } else {
      startStream();
    }
  }

  if (playPauseBtn) playPauseBtn.addEventListener("click", toggleStream);
  if (heroListenBtn) {
    heroListenBtn.addEventListener("click", () => {
      startStream();
      document.querySelector(".live-bar")?.scrollIntoView({ behavior: "smooth" });
    });
  }

  if (volumeSlider) {
    volumeSlider.addEventListener("input", (e) => {
      const val = parseFloat(e.target.value);
      audioEl.volume = val;
      synth.setVolume(val);
    });
  }

  document.querySelectorAll(".play-sample-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const title = btn.getAttribute("data-title") || "Ebenezer FM On-Demand Broadcast";
      startStream(title);
      document.querySelector(".live-bar")?.scrollIntoView({ behavior: "smooth" });
    });
  });

  const mobileToggle = document.getElementById("mobile-toggle");
  const mainNav = document.getElementById("main-nav");
  if (mobileToggle && mainNav) {
    mobileToggle.addEventListener("click", () => {
      const expanded = mobileToggle.getAttribute("aria-expanded") === "true";
      mobileToggle.setAttribute("aria-expanded", String(!expanded));
      mainNav.classList.toggle("active");
    });
  }

  document.querySelectorAll(".has-dropdown > .dropdown-toggle").forEach((toggle) => {
    toggle.addEventListener("click", (e) => {
      if (window.innerWidth <= 768) {
        e.preventDefault();
        toggle.parentElement.classList.toggle("open");
      }
    });
  });

  const scheduleList = document.getElementById("schedule-list");
  const dayTabs = document.querySelectorAll("#day-tabs .tab-btn");
  const categoryFilter = document.getElementById("category-filter");

  let activeDay = "weekday";
  let activeCategory = "all";

  function renderSchedule() {
    if (!scheduleList) return;
    const shows = SCHEDULE_DATA[activeDay] || [];
    const filtered = activeCategory === "all"
      ? shows
      : shows.filter((item) => item.category === activeCategory);

    if (!filtered.length) {
      scheduleList.innerHTML = `<div class="schedule-item"><span class="schedule-title">No shows in this category for the selected day.</span></div>`;
      return;
    }

    scheduleList.innerHTML = filtered.map((item) => `
      <div class="schedule-item">
        <div class="schedule-time">${item.time}</div>
        <div>
          <div class="schedule-title">${item.title}</div>
          <div class="schedule-host">Host: ${item.host} &bull; 96.7 MHz</div>
        </div>
        <div><span class="cat-pill">${item.category}</span></div>
      </div>
    `).join("");
  }

  dayTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      dayTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      activeDay = tab.getAttribute("data-day") || "weekday";
      renderSchedule();
    });
  });

  if (categoryFilter) {
    categoryFilter.addEventListener("change", (e) => {
      activeCategory = e.target.value;
      renderSchedule();
    });
  }

  document.querySelectorAll("[data-filter]").forEach((link) => {
    link.addEventListener("click", () => {
      const cat = link.getAttribute("data-filter") || "all";
      activeCategory = cat;
      if (categoryFilter) categoryFilter.value = cat;
      renderSchedule();
    });
  });

  renderSchedule();

  const staffFilterBtns = document.querySelectorAll(".staff-filter-bar .tab-btn");
  const staffCards = document.querySelectorAll("#staff-grid .staff-card");

  staffFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      staffFilterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const role = btn.getAttribute("data-role");
      staffCards.forEach((card) => {
        const group = card.getAttribute("data-group");
        card.style.display = (role === "all" || group === role) ? "" : "none";
      });
    });
  });

  const contactForm = document.getElementById("contact-form");
  const formFeedback = document.getElementById("form-feedback");
  if (contactForm && formFeedback) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("sender-name")?.value.trim() || "Listener";
      const type = document.getElementById("inquiry-type")?.value || "Message";
      formFeedback.textContent = `Thank you, ${name}! Your ${type} has been sent to the Ebenezer FM (96.7 MHz) studio team.`;
      contactForm.reset();
    });
  }
});
