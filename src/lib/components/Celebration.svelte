<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { fade, scale } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { t, locale } from "$lib/i18n";
  import { getTreeStage, getTreeStageById } from "$lib/tree";
  import { ACHIEVEMENTS } from "$lib/achievements";
  import { vibrate, HAPTIC_PATTERNS } from "$lib/haptics";

  // Milestone payload. Built by the dashboard from the post-log redirect's
  // query params (server-side detection in log/+page.server.ts).
  export let milestones: {
    leveledUp: boolean;
    fromStageId?: string;
    toStageId?: string;
    toSymbol?: string;
    unlockedIds: string[];
  };

  let prefersReducedMotion = false;
  let phase = 0; // 0 entrance → 1 level-up → 2 badges → 3 done
  let exiting = false;
  let timers: Array<ReturnType<typeof setTimeout>> = [];

  function clearTimers() {
    for (const tm of timers) clearTimeout(tm);
    timers = [];
  }

  function badgeDef(id: string) {
    return ACHIEVEMENTS.find((b) => b.id === id);
  }

  // Resolve the new tree stage's localized name + artwork (used for the level-up card).
  $: newStage = getTreeStageById(milestones.toStageId);
  $: newStageName =
    milestones.toStageId
      ? $t(`tree.${milestones.toStageId}.name`)
      : "";

  // Particle field — only rendered when motion is allowed. The count + spread
  // are tuned to read as a calm bloom, not confetti.
  $: particles = prefersReducedMotion
    ? []
    : Array.from({ length: 14 }).map((_, i) => ({
        id: i,
        x: 50 + (Math.random() * 60 - 30),
        y: 50 + (Math.random() * 30 - 5),
        delay: Math.random() * 600,
        duration: 2600 + Math.random() * 1400,
        size: 4 + Math.random() * 6,
      }));

  function dismiss() {
    if (exiting) return;
    clearTimers();
    vibrate(HAPTIC_PATTERNS.TAP);
    exiting = true;
    timers.push(
      setTimeout(() => {
        const cb = onDismiss;
        if (typeof cb === "function") cb();
      }, 420),
    );
  }

  export let onDismiss: () => void = () => {};

  onMount(() => {
    prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Reduced-motion users get the celebration collapsed into a single
    // gentle text card — no sequenced phases.
    if (prefersReducedMotion) {
      vibrate(HAPTIC_PATTERNS.SUCCESS);
      timers.push(setTimeout(dismiss, 2600));
      return;
    }

    vibrate(HAPTIC_PATTERNS.SUCCESS);

    if (milestones.leveledUp) {
      timers.push(setTimeout(() => (phase = 1), 520));
    }
    if (milestones.unlockedIds.length > 0) {
      // Badges enter after the tree morph (or right after entrance if no
      // level-up happened).
      const start = milestones.leveledUp ? 2200 : 700;
      timers.push(setTimeout(() => (phase = 2), start));
    }

    // Auto-dismiss. Long enough to feel celebratory, short enough to not drag.
    const total =
      4200 + (milestones.leveledUp ? 800 : 0) + milestones.unlockedIds.length * 350;
    timers.push(setTimeout(dismiss, total));
  });

  onDestroy(clearTimers);

  function onKeydown(e: KeyboardEvent) {
    if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
      e.preventDefault();
      dismiss();
    }
  }
</script>

<div
  class="celebration"
  class:celebration--exit={exiting}
  class:celebration--calm={prefersReducedMotion}
  role="button"
  tabindex="0"
  aria-label={$t("celebration.tapToContinue")}
  on:click={dismiss}
  on:keydown={onKeydown}
  transition:fade={{ duration: exiting ? 400 : 280 }}
>
  <!-- Soft radial bloom backdrop -->
  <div class="celebration__bloom"></div>

  {#if !prefersReducedMotion}
    <!-- Expanding ripple rings (staggered) -->
    {#each [0, 1, 2] as ring}
      <span
        class="celebration__ring"
        style="animation-delay: {ring * 320}ms"
      ></span>
    {/each}

    <!-- Drifting particle bloom -->
    {#each particles as p}
      <span
        class="celebration__particle"
        style="
          --x: {p.x}%;
          --y: {p.y}%;
          --particle-duration: {p.duration}ms;
          width: {p.size}px;
          height: {p.size}px;
          animation-delay: {p.delay}ms;
        "
      ></span>
    {/each}
  {/if}

  <!-- role=status on the inner card so screen readers announce the
       celebration content while the outer wrapper remains a dismiss button. -->
  <div class="celebration__card" role="status" aria-live="polite">
    {#if milestones.leveledUp}
      <div class="celebration__stage" in:scale={{ duration: 520, start: 0.8, easing: cubicOut }}>
        <!-- Old → new symbol crossfade. The from-symbol fades/scales out while
             the new one rises in, reading as a gentle morph. -->
        <div class="celebration__symbol-wrap">
          {#if newStage?.image}
            <img
              src={newStage.image}
              alt={newStageName}
              class="celebration__artwork celebration__symbol--in"
            />
          {:else}
            <span class="celebration__symbol celebration__symbol--in">
              {milestones.toSymbol ?? getTreeStage(0).symbol}
            </span>
          {/if}
        </div>
        <p class="celebration__eyebrow">{$t("celebration.levelUp")}</p>
        <p class="celebration__stage-name">{newStageName}</p>
      </div>
    {/if}

    {#if milestones.unlockedIds.length > 0 && phase >= 2}
      <div class="celebration__badges">
        <p class="celebration__eyebrow celebration__eyebrow--badge">
          {milestones.unlockedIds.length > 1
            ? $t("celebration.newBadges")
            : $t("celebration.newBadge")}
        </p>
        <div class="celebration__badge-row">
          {#each milestones.unlockedIds as id, i}
            {@const def = badgeDef(id)}
            {#if def}
              <div
                class="celebration__badge"
                in:scale={{ duration: 420, start: 0.6, delay: i * 110, easing: cubicOut }}
              >
                <span class="celebration__badge-icon">{def.icon}</span>
                <span class="celebration__badge-name">
                  {$t(`badges.${id}.name`)}
                </span>
              </div>
            {/if}
          {/each}
        </div>
      </div>
    {/if}

    <p class="celebration__hint">{$t("celebration.tapToContinue")}</p>
  </div>
</div>

<style>
  .celebration {
    position: fixed;
    inset: 0;
    z-index: 200;
    display: grid;
    place-items: center;
    padding: 1.5rem;
    cursor: pointer;
    overflow: hidden;
    background:
      radial-gradient(120% 120% at 50% 45%,
        oklch(0.505 0.1 145 / 18%) 0%,
        oklch(0.976 0.004 90 / 88%) 60%,
        oklch(0.976 0.004 90 / 96%) 100%);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    transition: opacity 400ms ease, transform 420ms cubic-bezier(0.19, 1, 0.22, 1);
  }

  .celebration--exit {
    opacity: 0;
    transform: scale(1.04);
  }

  .celebration__bloom {
    position: absolute;
    inset: -20%;
    background: radial-gradient(circle at 50% 45%,
      oklch(0.505 0.1 145 / 22%) 0%,
      oklch(0.82 0.08 50 / 14%) 35%,
      transparent 65%);
    filter: blur(28px);
    animation: celebration-bloom 3.6s ease-in-out infinite;
  }

  @keyframes celebration-bloom {
    0%, 100% { opacity: 0.55; transform: scale(1); }
    50% { opacity: 0.9; transform: scale(1.08); }
  }

  /* Expanding ripple rings centered behind the card */
  .celebration__ring {
    position: absolute;
    top: 45%;
    left: 50%;
    width: 12rem;
    height: 12rem;
    margin: -6rem 0 0 -6rem;
    border-radius: 999px;
    border: 1.5px solid oklch(0.505 0.1 145 / 35%);
    opacity: 0;
    animation: celebration-ring 2.6s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    pointer-events: none;
  }

  @keyframes celebration-ring {
    0% { transform: scale(0.4); opacity: 0; }
    25% { opacity: 0.7; }
    100% { transform: scale(2.6); opacity: 0; }
  }

  /* Soft particles drifting outward + up, then fading */
  .celebration__particle {
    position: absolute;
    top: 45%;
    left: 50%;
    border-radius: 999px;
    background: radial-gradient(circle,
      oklch(0.82 0.08 50 / 90%) 0%,
      oklch(0.505 0.1 145 / 70%) 60%,
      transparent 100%);
    box-shadow: 0 0 12px oklch(0.505 0.1 145 / 45%);
    opacity: 0;
    animation: celebration-particle 3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    animation-duration: var(--particle-duration, 3s);
    pointer-events: none;
  }

  @keyframes celebration-particle {
    0% {
      transform: translate(-50%, -50%) scale(0.4);
      opacity: 0;
    }
    20% { opacity: 0.85; }
    100% {
      transform: translate(calc(var(--x, 50%) - 50vw), calc(var(--y, 50%) - 60vh)) scale(1.1);
      opacity: 0;
    }
  }

  .celebration__card {
    position: relative;
    width: min(92vw, 28rem);
    padding: 2.4rem 1.8rem 1.6rem;
    border-radius: 2rem;
    text-align: center;
    background: linear-gradient(150deg,
      oklch(1 0 0 / 78%) 0%,
      oklch(0.976 0.004 90 / 68%) 100%);
    border: 1px solid oklch(1 0 0 / 60%);
    box-shadow:
      0 28px 60px oklch(0.505 0.1 145 / 18%),
      0 10px 22px oklch(0 0 0 / 6%);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
  }

  .celebration__stage {
    margin-bottom: 1.4rem;
  }

  .celebration__symbol-wrap {
    position: relative;
    height: 9.5rem;
    display: grid;
    place-items: center;
    margin-bottom: 0.8rem;
  }

  .celebration__artwork {
    width: 9rem;
    height: 9rem;
    border-radius: 999px;
    object-fit: cover;
    border: 3px solid rgba(255, 255, 255, 0.9);
    box-shadow: 0 12px 30px oklch(0.505 0.1 145 / 28%);
  }

  .celebration__symbol {
    font-size: 5.5rem;
    line-height: 1;
    filter: drop-shadow(0 8px 22px oklch(0.505 0.1 145 / 30%));
  }

  .celebration__symbol--in {
    animation: celebration-symbol-in 900ms cubic-bezier(0.2, 0.86, 0.31, 1) both;
  }

  @keyframes celebration-symbol-in {
    0% { transform: translateY(14px) scale(0.7); opacity: 0; }
    60% { opacity: 1; }
    100% { transform: translateY(0) scale(1); opacity: 1; }
  }

  .celebration__eyebrow {
    margin: 0;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: oklch(0.505 0.1 145);
  }

  .celebration__eyebrow--badge {
    margin-bottom: 0.9rem;
  }

  .celebration__stage-name {
    margin: 0.35rem 0 0;
    font-size: 1.5rem;
    font-weight: 800;
    color: oklch(0.295 0.042 247);
    animation: celebration-rise 700ms cubic-bezier(0.16, 1, 0.3, 1) 140ms both;
  }

  @keyframes celebration-rise {
    from { transform: translateY(10px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }

  .celebration__badges {
    border-top: 1px solid oklch(0.73 0.06 65 / 22%);
    padding-top: 1.3rem;
  }

  .celebration__badge-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
    justify-content: center;
  }

  .celebration__badge {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
    width: 5.2rem;
    padding: 0.7rem 0.4rem;
    border-radius: 1rem;
    background: linear-gradient(150deg,
      oklch(0.505 0.1 145 / 12%) 0%,
      oklch(0.82 0.08 50 / 14%) 100%);
    border: 1px solid oklch(0.505 0.1 145 / 22%);
    box-shadow: 0 4px 14px oklch(0.505 0.1 145 / 12%);
  }

  .celebration__badge-icon {
    font-size: 1.6rem;
    line-height: 1;
  }

  .celebration__badge-name {
    font-size: 0.7rem;
    font-weight: 700;
    color: oklch(0.295 0.042 247);
    text-align: center;
    line-height: 1.15;
  }

  .celebration__hint {
    margin: 1.5rem 0 0;
    font-size: 0.66rem;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: oklch(0.295 0.042 247 / 42%);
    animation: pulse-soft 2.2s ease-in-out infinite;
  }

  /* Reduced motion: a single calm text card, no rings/particles */
  .celebration--calm .celebration__bloom,
  .celebration--calm .celebration__ring,
  .celebration--calm .celebration__particle {
    display: none;
  }

  .celebration--calm {
    background: oklch(0.976 0.004 90 / 94%);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
  }

  @keyframes pulse-soft {
    0%, 100% { opacity: 0.4; }
    50% { opacity: 0.85; }
  }

  @media (prefers-reduced-motion: reduce) {
    .celebration__symbol--in,
    .celebration__stage-name,
    .celebration__hint {
      animation: none;
    }
  }
</style>
