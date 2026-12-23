<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { enhance } from "$app/forms";
  import { fade } from "svelte/transition";
  import { vibrate, HAPTIC_PATTERNS } from "$lib/haptics";
  import {
    Bell,
    Check,
    CloudRain,
    Flower2,
    Infinity as InfinityIcon,
    Moon,
    Music,
    Pause,
    Play,
    RotateCcw,
    Sparkles,
    Square,
    Sun,
    Trees,
    Volume2,
    VolumeX,
    Waves,
  } from "@lucide/svelte";

  type Track = {
    id: string;
    name: string;
    subtitle: string;
    file: string | null;
    group: "music" | "classic";
    icon: "mute" | "peace" | "lotus" | "dawn" | "bowls" | "night" | "music" | "forest" | "rain" | "ocean";
  };

  const tracks: Track[] = [
    { id: "meditation-peace", name: "ท่วงทำนองแห่งความสงบ", subtitle: "ฮาร์ปและเปียโนนุ่ม 432Hz", file: "/music/meditation-peace.mp3", group: "music", icon: "peace" },
    { id: "meditation-lotus", name: "ดอกบัวกลางวารี", subtitle: "ทำนองตะวันออกและขันทิเบต", file: "/music/meditation-lotus.mp3", group: "music", icon: "lotus" },
    { id: "meditation-dawn", name: "แสงอรุณยามเช้า", subtitle: "ท่วงทำนองอบอุ่นละมุนใจ", file: "/music/meditation-dawn.mp3", group: "music", icon: "dawn" },
    { id: "meditation-bowls", name: "ขันทิเบตและดนตรีบำบัด", subtitle: "ขันทิเบต 432Hz คอร์ดบำบัด", file: "/music/meditation-bowls.mp3", group: "music", icon: "bowls" },
    { id: "meditation-night", name: "นิทราอันสงบ", subtitle: "เปียโนช้าๆ อุ่นใจก่อนนอน", file: "/music/meditation-night.mp3", group: "music", icon: "night" },
    { id: "relaxing", name: "ผ่อนคลาย (เดิม)", subtitle: "เพลงเดิมจากแอปเก่า", file: "/music/relaxing.mp3", group: "classic", icon: "music" },
    { id: "forest", name: "ป่า (เดิม)", subtitle: "เสียงเดิมจากแอปเก่า", file: "/music/forest.mp3", group: "classic", icon: "forest" },
    { id: "rain", name: "ฝน (เดิม)", subtitle: "เสียงเดิมจากแอปเก่า", file: "/music/rain.mp3", group: "classic", icon: "rain" },
    { id: "ocean", name: "คลื่น (เดิม)", subtitle: "เสียงเดิมจากแอปเก่า", file: "/music/ocean.mp3", group: "classic", icon: "ocean" },
    { id: "none", name: "เงียบสงบ", subtitle: "มีเฉพาะเสียงระฆังเริ่ม-จบ", file: null, group: "classic", icon: "mute" },
  ];

  const durationPresets = [5, 10, 15, 20, 30, 45];

  let selectedTrackId = "meditation-peace";
  let durationMinutes = 10;
  let isUnlimited = false;
  let volume = 0.65;
  let muted = false;

  let timeLeft = durationMinutes * 60;
  let elapsedSeconds = 0;
  let isRunning = false;
  let isPaused = false;
  let completed = false;
  let completedMinutes = 10;
  let saving = false;
  let note = "";

  let timerInterval: ReturnType<typeof setInterval> | undefined;
  let startTime = 0;
  let endTime = 0;

  let bellAudio: HTMLAudioElement | null = null;
  let bgAudio: HTMLAudioElement | null = null;
  let previewAudio: HTMLAudioElement | null = null;
  let previewTrackId: string | null = null;
  let previewTimeout: ReturnType<typeof setTimeout> | undefined;
  let wakeLock: WakeLockSentinel | null = null;

  $: selectedTrack = tracks.find((t) => t.id === selectedTrackId) ?? tracks[0];
  $: effectiveVolume = muted ? 0 : volume;
  $: if (bgAudio) bgAudio.volume = effectiveVolume;
  $: if (previewAudio) previewAudio.volume = effectiveVolume;

  // SVG progress circle math
  const RING_R = 112;
  const RING_C = 2 * Math.PI * RING_R;
  $: progressRatio = isUnlimited
    ? (elapsedSeconds % 60) / 60
    : durationMinutes > 0
      ? Math.min(1, Math.max(0, (durationMinutes * 60 - timeLeft) / (durationMinutes * 60)))
      : 0;
  $: ringOffset = RING_C * (1 - progressRatio);

  function formatClock(totalSeconds: number) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  async function requestWakeLock() {
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    try {
      if (!wakeLock || wakeLock.released) {
        wakeLock = await navigator.wakeLock.request("screen");
      }
    } catch {}
  }

  async function releaseWakeLock() {
    if (!wakeLock) return;
    try {
      await wakeLock.release();
    } catch {}
    wakeLock = null;
  }

  function handleVisibilityChange() {
    if (document.visibilityState === "visible" && isRunning && !isPaused) {
      void requestWakeLock();
    }
  }

  function stopPreview() {
    if (previewTimeout) clearTimeout(previewTimeout);
    previewTimeout = undefined;
    if (previewAudio) {
      previewAudio.pause();
      previewAudio.currentTime = 0;
      previewAudio = null;
    }
    previewTrackId = null;
  }

  function togglePreview(track: Track) {
    if (!track.file) return;
    if (previewTrackId === track.id) {
      stopPreview();
      return;
    }
    stopPreview();
    previewAudio = new Audio(track.file);
    previewAudio.volume = effectiveVolume;
    previewAudio.play().catch(() => {});
    previewTrackId = track.id;
    previewTimeout = setTimeout(stopPreview, 12000);
  }

  function chooseTrack(id: string) {
    if (previewTrackId && previewTrackId !== id) stopPreview();
    selectedTrackId = id;
    try {
      localStorage.setItem("ya_meditation_track", id);
    } catch {}
  }

  function chooseDuration(mins: number) {
    isUnlimited = false;
    durationMinutes = mins;
    timeLeft = mins * 60;
    try {
      localStorage.setItem("ya_meditation_duration", String(mins));
    } catch {}
  }

  function playBell() {
    if (!bellAudio) return;
    try {
      bellAudio.currentTime = 0;
      bellAudio.volume = Math.min(1, Math.max(0.35, volume));
      bellAudio.play().catch(() => {});
    } catch {}
  }

  function startSession() {
    stopPreview();
    vibrate(HAPTIC_PATTERNS.TAP);

    // Play start singing bowl (also unlocks iOS Safari audio context!)
    playBell();

    if (selectedTrack.file) {
      bgAudio = new Audio(selectedTrack.file);
      bgAudio.loop = true;
      bgAudio.volume = effectiveVolume;
      bgAudio.play().catch(() => {});
    }

    if (isUnlimited) {
      elapsedSeconds = 0;
      startTime = Date.now();
    } else {
      timeLeft = durationMinutes * 60;
      endTime = Date.now() + timeLeft * 1000;
    }

    isRunning = true;
    isPaused = false;
    completed = false;
    note = "";
    void requestWakeLock();
    startTick();
  }

  function startTick() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      const now = Date.now();
      if (isUnlimited) {
        elapsedSeconds = Math.floor((now - startTime) / 1000);
      } else {
        const remaining = Math.ceil((endTime - now) / 1000);
        if (remaining > 0) {
          timeLeft = remaining;
        } else {
          timeLeft = 0;
          finishSession(false);
        }
      }
    }, 200);
  }

  function pauseSession() {
    vibrate(HAPTIC_PATTERNS.TAP);
    isPaused = true;
    if (timerInterval) clearInterval(timerInterval);
    if (bgAudio) bgAudio.pause();
    void releaseWakeLock();
  }

  function resumeSession() {
    vibrate(HAPTIC_PATTERNS.TAP);
    isPaused = false;
    if (isUnlimited) {
      startTime = Date.now() - elapsedSeconds * 1000;
    } else {
      endTime = Date.now() + timeLeft * 1000;
    }
    if (bgAudio) bgAudio.play().catch(() => {});
    void requestWakeLock();
    startTick();
  }

  function finishSession(early: boolean) {
    if (timerInterval) clearInterval(timerInterval);
    void releaseWakeLock();
    if (bgAudio) {
      bgAudio.pause();
      bgAudio.currentTime = 0;
      bgAudio = null;
    }

    if (isUnlimited) {
      completedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    } else if (early) {
      const doneSecs = durationMinutes * 60 - timeLeft;
      completedMinutes = Math.max(1, Math.round(doneSecs / 60));
    } else {
      completedMinutes = durationMinutes;
    }

    isRunning = false;
    isPaused = false;
    completed = true;
    vibrate(HAPTIC_PATTERNS.TIMER_COMPLETE);
    playBell();
  }

  function cancelSession() {
    if (timerInterval) clearInterval(timerInterval);
    void releaseWakeLock();
    if (bgAudio) {
      bgAudio.pause();
      bgAudio.currentTime = 0;
      bgAudio = null;
    }
    isRunning = false;
    isPaused = false;
    completed = false;
    timeLeft = durationMinutes * 60;
    elapsedSeconds = 0;
  }

  onMount(() => {
    try {
      const savedTrack = localStorage.getItem("ya_meditation_track");
      if (savedTrack && tracks.some((t) => t.id === savedTrack)) {
        selectedTrackId = savedTrack;
      }
      const savedDur = Number(localStorage.getItem("ya_meditation_duration"));
      if (durationPresets.includes(savedDur)) {
        durationMinutes = savedDur;
        timeLeft = savedDur * 60;
      }
    } catch {}
    bellAudio = new Audio("/bell.mp3");
    bellAudio.load();
    document.addEventListener("visibilitychange", handleVisibilityChange);
  });

  onDestroy(() => {
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
    stopPreview();
    if (timerInterval) clearInterval(timerInterval);
    void releaseWakeLock();
    if (bgAudio) {
      bgAudio.pause();
      bgAudio = null;
    }
    if (bellAudio) {
      bellAudio.pause();
      bellAudio = null;
    }
  });
</script>

<svelte:head>
  <title>จับเวลา · นั่งสมาธิ แม่ญา</title>
</svelte:head>

{#if !isRunning && !completed}
  <!-- SETUP VIEW -->
  <div class="space-y-5" in:fade={{ duration: 200 }}>
    <section class="zen-card p-6 space-y-5">
      <div class="text-center space-y-1">
        <h1 class="text-2xl font-semibold text-slate">พร้อมนั่งสมาธิแล้วหรือยังคะ</h1>
        <p class="text-sm text-muted-foreground">เลือกเวลาและเสียงประกอบที่สบายใจ แล้วเริ่มได้เลย</p>
      </div>

      <!-- Duration Selection -->
      <div class="space-y-2.5">
        <p class="text-sm font-semibold text-slate">ระยะเวลา (นาที)</p>
        <div class="grid grid-cols-4 gap-2">
          {#each durationPresets as mins}
            <button
              type="button"
              on:click={() => chooseDuration(mins)}
              class="min-h-12 rounded-2xl text-base font-semibold border transition-all active:scale-95 cursor-pointer {!isUnlimited && durationMinutes === mins
                ? 'bg-sage text-white border-sage shadow-sm'
                : 'bg-cream text-slate border-border hover:border-sage/50'}"
            >
              {mins}
            </button>
          {/each}
          <button
            type="button"
            on:click={() => (isUnlimited = true)}
            class="col-span-2 min-h-12 rounded-2xl text-base font-semibold border transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer {isUnlimited
              ? 'bg-sage text-white border-sage shadow-sm'
              : 'bg-cream text-slate border-border hover:border-sage/50'}"
          >
            <InfinityIcon class="w-4 h-4" />
            <span>ไม่จำกัดเวลา</span>
          </button>
        </div>
      </div>

      <!-- Ambient Track Selection -->
      <div class="space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <p class="text-sm font-semibold text-slate">เสียงประกอบ</p>
          <div class="flex items-center gap-2 text-xs text-muted-foreground">
            <Volume2 class="w-4 h-4 text-sage" />
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              bind:value={volume}
              aria-label="ระดับเสียงเพลงประกอบ"
              class="w-24 accent-sage"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {#each tracks as track (track.id)}
            {@const active = selectedTrackId === track.id}
            {@const previewing = previewTrackId === track.id}
            <div
              class="flex items-center justify-between gap-2 p-3 rounded-2xl border transition-all {active
                ? 'bg-sage-soft border-sage/50'
                : 'bg-cream/60 border-border hover:border-sage/30'}"
            >
              <button
                type="button"
                on:click={() => chooseTrack(track.id)}
                class="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
              >
                <div
                  class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 {active
                    ? 'bg-sage text-white'
                    : 'bg-white border border-border text-sage'}"
                >
                  {#if track.icon === "mute"}
                    <VolumeX class="w-5 h-5" />
                  {:else if track.icon === "peace"}
                    <Sparkles class="w-5 h-5" />
                  {:else if track.icon === "lotus"}
                    <Flower2 class="w-5 h-5" />
                  {:else if track.icon === "dawn"}
                    <Sun class="w-5 h-5" />
                  {:else if track.icon === "bowls"}
                    <Bell class="w-5 h-5" />
                  {:else if track.icon === "night"}
                    <Moon class="w-5 h-5" />
                  {:else if track.icon === "rain"}
                    <CloudRain class="w-5 h-5" />
                  {:else if track.icon === "ocean"}
                    <Waves class="w-5 h-5" />
                  {:else if track.icon === "forest"}
                    <Trees class="w-5 h-5" />
                  {:else}
                    <Music class="w-5 h-5" />
                  {/if}
                </div>
                <div class="min-w-0">
                  <p class="font-semibold text-sm text-slate truncate">{track.name}</p>
                  <p class="text-xs text-muted-foreground truncate">{track.subtitle}</p>
                </div>
              </button>

              {#if track.file}
                <button
                  type="button"
                  on:click={() => togglePreview(track)}
                  aria-label="ทดลองฟัง {track.name}"
                  class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 border transition-colors cursor-pointer {previewing
                    ? 'bg-sage text-white border-sage'
                    : 'bg-white text-sage border-border hover:border-sage/50'}"
                >
                  {#if previewing}
                    <Square class="w-3.5 h-3.5 fill-current" />
                  {:else}
                    <Play class="w-3.5 h-3.5 fill-current ml-0.5" />
                  {/if}
                </button>
              {/if}
            </div>
          {/each}
        </div>
      </div>

      <!-- Start CTA -->
      <button
        type="button"
        on:click={startSession}
        class="w-full min-h-14 rounded-full bg-sage hover:bg-sage/92 text-white font-display font-medium text-xl flex items-center justify-center gap-2.5 shadow-[0_10px_24px_-8px_rgba(62,107,76,0.55)] active:scale-[0.98] transition-all cursor-pointer"
      >
        <Play class="w-5 h-5 fill-current" />
        <span>
          {isUnlimited ? "เริ่มนั่งสมาธิ" : `เริ่มนั่งสมาธิ ${durationMinutes} นาที`}
        </span>
      </button>
    </section>
  </div>
{:else if isRunning}
  <!-- ACTIVE DISTRACTION-FREE ZEN TIMER -->
  <section class="zen-card p-7 sm:p-10 text-center space-y-8" in:fade={{ duration: 260 }}>
    <div class="space-y-1">
      <p class="text-sm font-medium text-sage">
        {isPaused ? "พักชั่วคราว" : "กำลังนั่งสมาธิอย่างสงบ"}
      </p>
      <p class="text-xs text-muted-foreground">
        เสียงประกอบ: {selectedTrack.name} · เปิดจอค้างไว้ให้อัตโนมัติ
      </p>
    </div>

    <!-- Zen Circular Ring -->
    <div class="relative mx-auto w-64 h-64 flex items-center justify-center">
      <svg class="w-full h-full -rotate-90" viewBox="0 0 256 256" aria-hidden="true">
        <circle
          cx="128"
          cy="128"
          r={RING_R}
          fill="none"
          stroke="#ECE7DC"
          stroke-width="10"
        />
        <circle
          cx="128"
          cy="128"
          r={RING_R}
          fill="none"
          stroke="#3E6B4C"
          stroke-width="10"
          stroke-linecap="round"
          stroke-dasharray={RING_C}
          stroke-dashoffset={ringOffset}
          style="transition: stroke-dashoffset 220ms linear;"
        />
      </svg>
      <div class="absolute inset-0 flex flex-col items-center justify-center">
        <span class="font-display text-5xl sm:text-6xl font-medium tracking-tight text-slate tabular-nums">
          {formatClock(isUnlimited ? elapsedSeconds : timeLeft)}
        </span>
        <span class="mt-2 text-xs text-muted-foreground">
          {isUnlimited ? "เวลาที่ผ่านไป" : `เป้าหมาย ${durationMinutes} นาที`}
        </span>
      </div>
    </div>

    <!-- Sound Mute + Volume -->
    {#if selectedTrack.file}
      <div class="flex items-center justify-center gap-3 max-w-xs mx-auto">
        <button
          type="button"
          on:click={() => (muted = !muted)}
          aria-label={muted ? "เปิดเสียง" : "ปิดเสียง"}
          class="w-10 h-10 rounded-full border border-border bg-cream flex items-center justify-center text-sage cursor-pointer"
        >
          {#if muted}
            <VolumeX class="w-5 h-5" />
          {:else}
            <Volume2 class="w-5 h-5" />
          {/if}
        </button>
        <input
          type="range"
          min="0.05"
          max="1"
          step="0.05"
          bind:value={volume}
          on:input={() => (muted = false)}
          aria-label="ความดังเสียง"
          class="flex-1 accent-sage"
        />
      </div>
    {/if}

    <!-- Controls -->
    <div class="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
      {#if isPaused}
        <button
          type="button"
          on:click={resumeSession}
          class="w-full sm:w-auto min-h-13 px-8 rounded-full bg-sage text-white font-display font-medium text-lg flex items-center justify-center gap-2 shadow-md active:scale-95 cursor-pointer"
        >
          <Play class="w-5 h-5 fill-current" />
          <span>นั่งต่อ</span>
        </button>
      {:else}
        <button
          type="button"
          on:click={pauseSession}
          class="w-full sm:w-auto min-h-13 px-8 rounded-full bg-sage-soft text-sage border border-sage/30 font-display font-medium text-lg flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
        >
          <Pause class="w-5 h-5" />
          <span>พักไว้ก่อน</span>
        </button>
      {/if}

      <button
        type="button"
        on:click={() => finishSession(true)}
        class="w-full sm:w-auto min-h-13 px-7 rounded-full bg-white text-slate border border-border hover:border-sage/40 font-display font-medium text-base flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
      >
        <Check class="w-5 h-5 text-sage" />
        <span>จบและบันทึก</span>
      </button>
    </div>

    <button
      type="button"
      on:click={cancelSession}
      class="text-sm text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
    >
      ยกเลิกรอบนี้
    </button>
  </section>
{:else}
  <!-- COMPLETED — 1-TAP DIRECT SAVE -->
  <section class="zen-card p-7 sm:p-9 text-center space-y-6" in:fade={{ duration: 260 }}>
    <div class="mx-auto w-16 h-16 rounded-full bg-sage-soft text-sage flex items-center justify-center">
      <Check class="w-8 h-8 stroke-[2.5]" />
    </div>

    <div class="space-y-1.5">
      <h1 class="text-2xl sm:text-3xl font-semibold text-slate">สาธุค่ะ ครบเรียบร้อยแล้ว</h1>
      <p class="text-base text-muted-foreground">
        รอบนี้แม่ญานั่งสมาธิได้ <strong class="text-sage font-semibold">{completedMinutes} นาที</strong>
      </p>
    </div>

    <form
      method="POST"
      action="/log"
      use:enhance={() => {
        saving = true;
        return async ({ update }) => {
          await update();
          saving = false;
        };
      }}
      class="space-y-4 text-left max-w-md mx-auto"
    >
      <input type="hidden" name="duration" value={completedMinutes} />
      <input type="hidden" name="type" value="Breath" />

      <div>
        <label for="finish-note" class="block text-sm font-medium text-slate mb-1.5">
          บันทึกความรู้สึกสั้นๆ (ไม่บังคับ)
        </label>
        <textarea
          id="finish-note"
          name="notes"
          rows="2"
          bind:value={note}
          placeholder="เช่น วันนี้ใจสงบ สบายใจดี…"
          class="w-full rounded-2xl border border-border bg-cream/60 px-4 py-3 text-base text-slate focus:bg-white focus:border-sage focus:outline-none focus:ring-2 focus:ring-sage/15 resize-none"
        ></textarea>
      </div>

      <button
        type="submit"
        disabled={saving}
        class="w-full min-h-14 rounded-full bg-sage hover:bg-sage/92 disabled:opacity-60 text-white font-display font-medium text-lg flex items-center justify-center gap-2 shadow-md active:scale-[0.98] cursor-pointer"
      >
        <Check class="w-5 h-5" />
        <span>{saving ? "กำลังบันทึก…" : `บันทึก ${completedMinutes} นาที`}</span>
      </button>
    </form>

    <button
      type="button"
      on:click={cancelSession}
      class="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-sage cursor-pointer"
    >
      <RotateCcw class="w-4 h-4" />
      <span>กลับไปตั้งเวลาใหม่</span>
    </button>
  </section>
{/if}
