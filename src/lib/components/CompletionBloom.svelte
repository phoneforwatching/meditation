<script lang="ts">
  import { onMount } from "svelte";
  import { scale } from "svelte/transition";
  import { cubicOut } from "svelte/easing";

  // The centered emoji shown at the heart of the bloom (e.g. ✨ on completion).
  export let emoji = "✨";
  // Optional headline rendered beneath the emoji.
  export let headline: string | null = null;

  let prefersReducedMotion = false;

  // Soft orbiting particles — fewer + slower than the celebration bloom, since
  // the completion screen is a quiet landing, not a milestone burst.
  $: particles = prefersReducedMotion
    ? []
    : Array.from({ length: 8 }).map((_, i) => ({
        id: i,
        angle: (i / 8) * Math.PI * 2,
        radius: 60 + Math.random() * 24,
        delay: Math.random() * 700,
        duration: 2800 + Math.random() * 1200,
        size: 3 + Math.random() * 4,
      }));

  onMount(() => {
    prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
  });
</script>

<div class="bloom" in:scale={{ duration: 520, start: 0.85, easing: cubicOut }}>
  <!-- Glow halo behind the emoji -->
  <div class="bloom__halo"></div>

  {#if !prefersReducedMotion}
    <!-- Expanding rings, staggered -->
    {#each [0, 1] as ring}
      <span
        class="bloom__ring"
        style="animation-delay: {ring * 420}ms"
      ></span>
    {/each}

    <!-- Orbiting particles -->
    {#each particles as p}
      <span
        class="bloom__particle"
        style="
          --angle: {p.angle}rad;
          --radius: {p.radius}px;
          --p-size: {p.size}px;
          animation-delay: {p.delay}ms;
          animation-duration: {p.duration}ms;
        "
      ></span>
    {/each}
  {/if}

  <div class="bloom__emoji">{emoji}</div>
  {#if headline}
    <p class="bloom__headline">{headline}</p>
  {/if}
</div>

<style>
  .bloom {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 12rem;
    height: 12rem;
    margin: 0 auto;
  }

  .bloom__halo {
    position: absolute;
    inset: 12%;
    border-radius: 999px;
    background: radial-gradient(circle,
      oklch(0.505 0.1 145 / 22%) 0%,
      oklch(0.82 0.08 50 / 12%) 45%,
      transparent 70%);
    filter: blur(18px);
    animation: bloom-halo 3.4s ease-in-out infinite;
  }

  @keyframes bloom-halo {
    0%, 100% { transform: scale(0.95); opacity: 0.6; }
    50% { transform: scale(1.1); opacity: 0.95; }
  }

  .bloom__ring {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 5rem;
    height: 5rem;
    margin: -2.5rem 0 0 -2.5rem;
    border-radius: 999px;
    border: 1.5px solid oklch(0.505 0.1 145 / 30%);
    opacity: 0;
    animation: bloom-ring 3s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    pointer-events: none;
  }

  @keyframes bloom-ring {
    0% { transform: scale(0.5); opacity: 0; }
    25% { opacity: 0.6; }
    100% { transform: scale(2.2); opacity: 0; }
  }

  .bloom__particle {
    position: absolute;
    top: 50%;
    left: 50%;
    width: var(--p-size, 4px);
    height: var(--p-size, 4px);
    margin-top: calc(var(--p-size, 4px) * -0.5);
    margin-left: calc(var(--p-size, 4px) * -0.5);
    border-radius: 999px;
    background: radial-gradient(circle,
      oklch(0.82 0.08 50 / 90%) 0%,
      oklch(0.505 0.1 145 / 70%) 60%,
      transparent 100%);
    box-shadow: 0 0 10px oklch(0.505 0.1 145 / 40%);
    opacity: 0;
    transform: translate(calc(cos(var(--angle)) * var(--radius, 60px)),
                          calc(sin(var(--angle)) * var(--radius, 60px)));
    animation: bloom-particle 3.4s cubic-bezier(0.16, 1, 0.3, 1) infinite;
    pointer-events: none;
  }

  @keyframes bloom-particle {
    0%, 100% { opacity: 0; transform: translate(calc(cos(var(--angle)) * var(--radius, 60px)), calc(sin(var(--angle)) * var(--radius, 60px))) scale(0.6); }
    40% { opacity: 0.85; transform: translate(calc(cos(var(--angle)) * (var(--radius, 60px) + 14px)), calc(sin(var(--angle)) * (var(--radius, 60px) + 14px))) scale(1); }
  }

  .bloom__emoji {
    position: relative;
    font-size: 4.5rem;
    line-height: 1;
    filter: drop-shadow(0 6px 18px oklch(0.505 0.1 145 / 28%));
    animation: bloom-breathe 3s ease-in-out infinite;
  }

  @keyframes bloom-breathe {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.08); }
  }

  .bloom__headline {
    position: relative;
    margin: 0.6rem 0 0;
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: oklch(0.505 0.1 145);
  }

  @media (prefers-reduced-motion: reduce) {
    .bloom__halo,
    .bloom__emoji {
      animation: none;
    }
  }
</style>
