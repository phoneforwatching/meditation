<script lang="ts">
  import { getTreeStage, TREE_STAGES } from "$lib/tree";
  import { t } from "$lib/i18n";
  import {
    Award,
    Check,
    Clock,
    Flame,
    Lock,
    Sparkles,
    Star,
  } from "@lucide/svelte";
  import type { PageData } from "./$types";

  export let data: PageData;

  let rankFilter: "unlocked" | "upcoming" | "all" = "unlocked";

  $: stage = getTreeStage(data.totalMinutes);
  $: nextStage = getTreeStage(stage.maxMinutes + 1);
  $: isMaxStage = stage.maxMinutes === Infinity;
  $: currentLevel = Math.max(1, TREE_STAGES.findIndex((s) => s.id === stage.id) + 1);
  $: stagePct = isMaxStage
    ? 100
    : Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((data.totalMinutes - stage.minMinutes) /
              (stage.maxMinutes - stage.minMinutes + 1)) *
              100,
          ),
        ),
      );

  $: rankEntries = TREE_STAGES.map((s, idx) => {
    const level = idx + 1;
    const unlocked = data.totalMinutes >= s.minMinutes;
    const isCurrent = s.id === stage.id;
    const prevMin = idx > 0 ? TREE_STAGES[idx - 1].minMinutes : 0;
    const span = Math.max(1, s.minMinutes - prevMin);
    const progress = unlocked
      ? 100
      : Math.max(0, Math.min(99, Math.round(((data.totalMinutes - prevMin) / span) * 100)));
    return {
      ...s,
      level,
      unlocked,
      isCurrent,
      unlockedDate: data.rankUnlockedAt[s.id] || null,
      remainingMinutes: Math.max(0, s.minMinutes - data.totalMinutes),
      progress,
    };
  });

  $: unlockedRanks = rankEntries.filter((r) => r.unlocked).reverse();
  $: upcomingRanks = rankEntries.filter((r) => !r.unlocked);
  $: visibleRanks =
    rankFilter === "unlocked"
      ? unlockedRanks
      : rankFilter === "upcoming"
        ? upcomingRanks
        : rankEntries;
  $: rankPct = Math.round((unlockedRanks.length / TREE_STAGES.length) * 100);
  $: unlockedBadgesCount = data.achievements.filter((a) => a.achieved).length;

  function formatThaiMinutes(mins: number) {
    if (mins < 60) return `${mins} นาที`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h.toLocaleString("th-TH")} ชม. ${m} น.` : `${h.toLocaleString("th-TH")} ชม.`;
  }

  function formatThaiDate(iso: string | null) {
    if (!iso) return "";
    return new Date(`${iso}T12:00:00+07:00`).toLocaleDateString("th-TH", {
      day: "numeric",
      month: "short",
      year: "2-digit",
    });
  }
</script>

<svelte:head>
  <title>ความภูมิใจ · นั่งสมาธิ แม่ญา</title>
</svelte:head>

<div class="space-y-5">
  <!-- Lifetime Pride Hero -->
  <section class="zen-card p-6 sm:p-7 space-y-6">
    <div class="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
      <div class="relative shrink-0">
        <div class="w-36 h-36 sm:w-40 sm:h-40 rounded-full overflow-hidden bg-cream border-4 border-white shadow-[0_10px_28px_-10px_rgba(62,107,76,0.3)]">
          {#if stage.image}
            <img src={stage.image} alt={stage.name} class="w-full h-full object-cover" />
          {:else}
            <div class="w-full h-full flex items-center justify-center text-5xl">{stage.symbol}</div>
          {/if}
        </div>
        <span class="absolute -bottom-2 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-sage text-white text-xs font-semibold shadow-sm whitespace-nowrap">
          Lv.{currentLevel} / {TREE_STAGES.length}
        </span>
      </div>

      <div class="flex-1 min-w-0 space-y-2">
        <p class="text-xs font-semibold uppercase tracking-wider text-gold">ระดับปัจจุบันของแม่ญา</p>
        <h1 class="text-2xl sm:text-3xl font-semibold text-slate leading-tight">{stage.name}</h1>
        <p class="text-sm text-muted-foreground">{stage.description}</p>

        {#if !isMaxStage}
          <div class="pt-2 space-y-1.5">
            <div class="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>สู่ {nextStage.name}</span>
              <span class="text-sage font-semibold">{stagePct}%</span>
            </div>
            <div class="h-2 rounded-full bg-sage/12 overflow-hidden">
              <div class="h-full rounded-full bg-sage" style="width: {stagePct}%"></div>
            </div>
            <p class="text-xs text-muted-foreground">
              อีก {formatThaiMinutes(stage.maxMinutes + 1 - data.totalMinutes)} จะเลื่อนเป็น Lv.{currentLevel + 1}
            </p>
          </div>
        {/if}
      </div>
    </div>

    <!-- 3 Lifetime Pride Numbers -->
    <div class="grid grid-cols-3 gap-2.5 sm:gap-3 pt-2 border-t border-border/70">
      <div class="rounded-2xl bg-cream p-3.5 text-center">
        <Clock class="w-4 h-4 text-sage mx-auto mb-1" />
        <p class="font-display text-lg sm:text-xl font-semibold text-slate leading-tight">
          {formatThaiMinutes(data.totalMinutes)}
        </p>
        <p class="text-xs text-muted-foreground mt-0.5">เวลาสะสม</p>
      </div>
      <div class="rounded-2xl bg-cream p-3.5 text-center">
        <Sparkles class="w-4 h-4 text-sage mx-auto mb-1" />
        <p class="font-display text-lg sm:text-xl font-semibold text-slate leading-tight">
          {data.totalSessions.toLocaleString("th-TH")} ครั้ง
        </p>
        <p class="text-xs text-muted-foreground mt-0.5">ทำสมาธิรวม</p>
      </div>
      <div class="rounded-2xl bg-gold-soft border border-gold/20 p-3.5 text-center">
        <Flame class="w-4 h-4 text-gold mx-auto mb-1" />
        <p class="font-display text-lg sm:text-xl font-semibold text-amber-900 leading-tight">
          {data.bestStreak} วัน
        </p>
        <p class="text-xs text-amber-800/80 mt-0.5">ต่อเนื่องสูงสุด</p>
      </div>
    </div>
  </section>

  <!-- Rank Achievements Showcase -->
  <section class="space-y-4">
    <div class="zen-card p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-semibold text-slate">เส้นทางระดับต้นไม้</h2>
          <p class="text-sm text-muted-foreground">
            ผ่านมาแล้ว {unlockedRanks.length} จาก {TREE_STAGES.length} ระดับ ({rankPct}%)
          </p>
        </div>

        <div class="flex flex-wrap gap-1.5">
          <button
            type="button"
            on:click={() => (rankFilter = "unlocked")}
            class="min-h-10 px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors cursor-pointer {rankFilter === 'unlocked'
              ? 'bg-sage text-white border-sage'
              : 'bg-cream text-slate/75 border-border hover:border-sage/50'}"
          >
            ผ่านแล้ว ({unlockedRanks.length})
          </button>
          <button
            type="button"
            on:click={() => (rankFilter = "upcoming")}
            class="min-h-10 px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors cursor-pointer {rankFilter === 'upcoming'
              ? 'bg-sage text-white border-sage'
              : 'bg-cream text-slate/75 border-border hover:border-sage/50'}"
          >
            ถัดไป ({upcomingRanks.length})
          </button>
          <button
            type="button"
            on:click={() => (rankFilter = "all")}
            class="min-h-10 px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors cursor-pointer {rankFilter === 'all'
              ? 'bg-sage text-white border-sage'
              : 'bg-cream text-slate/75 border-border hover:border-sage/50'}"
          >
            ทั้งหมด ({TREE_STAGES.length})
          </button>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {#each visibleRanks as r (r.id)}
        <article
          class="zen-card p-3.5 flex flex-col justify-between transition-all {r.isCurrent
            ? 'ring-2 ring-sage bg-sage-soft/40'
            : r.unlocked
              ? ''
              : 'opacity-80'}"
        >
          <div>
            <div class="flex items-center justify-between gap-1 mb-2.5">
              <span
                class="px-2 py-0.5 rounded-full text-xs font-semibold {r.isCurrent
                  ? 'bg-sage text-white'
                  : r.unlocked
                    ? 'bg-sage-soft text-sage'
                    : 'bg-muted text-muted-foreground'}"
              >
                Lv.{r.level}
              </span>
              {#if r.isCurrent}
                <span class="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-800">
                  <Star class="w-3.5 h-3.5 fill-gold text-gold" />
                  ปัจจุบัน
                </span>
              {:else if r.unlocked}
                <Check class="w-4 h-4 text-sage" />
              {:else}
                <Lock class="w-3.5 h-3.5 text-muted-foreground/70" />
              {/if}
            </div>

            <div class="mx-auto w-28 h-28 rounded-2xl overflow-hidden bg-cream border border-border/60 flex items-center justify-center mb-3">
              {#if r.image}
                <img
                  src={r.image}
                  alt={r.name}
                  loading="lazy"
                  class="w-full h-full object-cover {r.unlocked ? '' : 'grayscale-[45%] opacity-80'}"
                />
              {:else}
                <span class="text-4xl">{r.symbol}</span>
              {/if}
            </div>

            <h3 class="font-semibold text-slate text-sm sm:text-base text-center leading-snug">
              {r.name}
            </h3>
          </div>

          <div class="mt-2.5 pt-2 border-t border-border/70 text-center">
            {#if r.unlocked}
              <p class="text-xs font-semibold text-sage">
                {r.unlockedDate ? `ผ่านเมื่อ ${formatThaiDate(r.unlockedDate)}` : "ปลดล็อกแล้ว"}
              </p>
              <p class="text-xs text-muted-foreground">
                {r.minMinutes.toLocaleString("th-TH")}+ นาที
              </p>
            {:else}
              <p class="text-xs font-semibold text-amber-800">
                อีก {formatThaiMinutes(r.remainingMinutes)}
              </p>
              <div class="mt-1.5 h-1.5 rounded-full bg-sage/12 overflow-hidden">
                <div class="h-full bg-sage rounded-full" style="width: {r.progress}%"></div>
              </div>
            {/if}
          </div>
        </article>
      {/each}
    </div>
  </section>

  <!-- Milestone Badges -->
  <section class="zen-card p-5 sm:p-6 space-y-4">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <Award class="w-5 h-5 text-gold" />
        <h2 class="text-xl font-semibold text-slate">ตราความสำเร็จ</h2>
      </div>
      <span class="text-sm font-semibold text-sage">
        {unlockedBadgesCount} / {data.achievements.length}
      </span>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
      {#each data.achievements as badge (badge.id)}
        <div
          class="rounded-2xl p-3.5 border transition-colors {badge.achieved
            ? 'bg-cream border-sage/25'
            : 'bg-cream/40 border-border opacity-65'}"
        >
          <div class="flex items-center justify-between mb-2">
            <div
              class="w-9 h-9 rounded-xl flex items-center justify-center {badge.achieved
                ? 'bg-sage text-white'
                : 'bg-white border border-border text-muted-foreground'}"
            >
              {#if badge.type === "streak"}
                <Flame class="w-4 h-4" />
              {:else if badge.type === "time"}
                <Clock class="w-4 h-4" />
              {:else}
                <Award class="w-4 h-4" />
              {/if}
            </div>
            {#if badge.achieved}
              <Check class="w-4 h-4 text-sage" />
            {:else}
              <span class="text-xs font-medium text-muted-foreground">
                {Math.round(badge.progress * 100)}%
              </span>
            {/if}
          </div>
          <p class="font-semibold text-sm text-slate">{$t(`badges.${badge.id}.name`)}</p>
          <p class="text-xs text-muted-foreground mt-0.5">{$t(`badges.${badge.id}.desc`)}</p>
        </div>
      {/each}
    </div>
  </section>
</div>
