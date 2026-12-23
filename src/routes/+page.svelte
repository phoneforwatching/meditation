<script lang="ts">
  import { onMount } from "svelte";
  import { enhance } from "$app/forms";
  import { fade } from "svelte/transition";
  import { getTreeStage, TREE_STAGES } from "$lib/tree";
  import Celebration from "$lib/components/Celebration.svelte";
  import {
    Award,
    Calendar,
    Check,
    ChevronLeft,
    ChevronRight,
    Clock,
    Flame,
    Play,
    Plus,
    Trash2,
  } from "@lucide/svelte";
  import type { PageData } from "./$types";

  export let data: PageData;

  const TH_WEEKDAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

  $: stage = getTreeStage(data.totalMinutes);
  $: nextStage = getTreeStage(stage.maxMinutes + 1);
  $: isMaxStage = stage.maxMinutes === Infinity;
  $: level = Math.max(1, TREE_STAGES.findIndex((s) => s.id === stage.id) + 1);
  $: goalPct = Math.min(100, Math.round((data.todayMinutes / data.dailyGoalMinutes) * 100));
  $: goalDone = data.todayMinutes >= data.dailyGoalMinutes;
  $: remainingGoal = Math.max(0, data.dailyGoalMinutes - data.todayMinutes);
  $: activeDays7 = data.last7Days.filter((d) => d.minutes > 0).length;

  function formatThaiMinutes(mins: number) {
    if (mins < 60) return `${mins} นาที`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h} ชม. ${m} น.` : `${h} ชม.`;
  }

  function greeting() {
    const h = new Date().getHours();
    if (h < 12) return "อรุณสวัสดิ์";
    if (h < 17) return "สวัสดีตอนบ่าย";
    return "สวัสดีตอนเย็น";
  }

  function weekdayLabel(iso: string) {
    return TH_WEEKDAYS[new Date(`${iso}T12:00:00+07:00`).getDay()];
  }

  function formatSessionDateTime(val: Date | string | null) {
    if (!val) return "";
    const d = new Date(val);
    const date = d.toLocaleDateString("th-TH", { day: "numeric", month: "short" });
    const time = d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
    return `${date} · ${time} น.`;
  }

  // Monthly discipline calendar
  let viewDate = new Date(`${data.todayKey}T12:00:00+07:00`);
  function shiftMonth(delta: number) {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + delta, 1);
  }

  $: monthTitle = viewDate.toLocaleDateString("th-TH", { month: "long", year: "numeric" });
  $: isCurrentMonth =
    viewDate.getFullYear() === Number(data.todayKey.slice(0, 4)) &&
    viewDate.getMonth() + 1 === Number(data.todayKey.slice(5, 7));

  $: monthCells = (() => {
    const y = viewDate.getFullYear();
    const m = viewDate.getMonth();
    const firstDow = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells: Array<{ day: number; key: string; minutes: number; isToday: boolean } | null> = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      cells.push({
        day,
        key,
        minutes: data.dailyMinutes[key] || 0,
        isToday: key === data.todayKey,
      });
    }
    return cells;
  })();

  $: monthActiveCount = monthCells.filter((c) => c && c.minutes > 0).length;
  $: monthMinutesTotal = monthCells.reduce((acc, c) => acc + (c ? c.minutes : 0), 0);

  // Post-log feedback toast & level-up celebration
  let savedToastMinutes = 0;
  let showSavedToast = false;
  let celebrationMilestones: {
    leveledUp: boolean;
    fromStageId?: string;
    toStageId?: string;
    toSymbol?: string;
    unlockedIds: string[];
  } | null = null;

  onMount(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("logged") === "1") {
      savedToastMinutes = Math.max(0, Number(params.get("minutes") || 0));
      const leveledUp = params.get("leveledUp") === "1";
      const unlockedIds = (params.get("unlocked") || "").split(",").filter(Boolean);
      if (leveledUp || unlockedIds.length > 0) {
        celebrationMilestones = {
          leveledUp,
          fromStageId: params.get("fromStage") || undefined,
          toStageId: params.get("toStage") || undefined,
          toSymbol: params.get("toSymbol") || undefined,
          unlockedIds,
        };
      } else {
        showSavedToast = true;
        setTimeout(() => (showSavedToast = false), 3500);
      }
      window.history.replaceState({}, "", window.location.pathname);
    }
  });
</script>

<svelte:head>
  <title>วันนี้ · นั่งสมาธิ แม่ญา</title>
</svelte:head>

{#if celebrationMilestones}
  <Celebration
    milestones={celebrationMilestones}
    onDismiss={() => (celebrationMilestones = null)}
  />
{/if}

{#if showSavedToast}
  <div
    transition:fade={{ duration: 200 }}
    role="status"
    class="fixed top-16 inset-x-4 z-50 max-w-md mx-auto bg-sage text-white px-5 py-3.5 rounded-2xl shadow-xl flex items-center justify-center gap-2 text-base font-medium"
  >
    <Check class="w-5 h-5 shrink-0" />
    <span>บันทึกนั่งสมาธิ {savedToastMinutes} นาทีเรียบร้อย สาธุค่ะ</span>
  </div>
{/if}

<div class="space-y-5">
  <!-- Hero Sanctuary Card -->
  <section class="zen-card p-6 sm:p-7">
    <div class="flex items-center justify-between gap-3 mb-6">
      <div class="flex items-center gap-3.5 min-w-0">
        <div class="w-12 h-12 rounded-full overflow-hidden bg-sage-soft border-2 border-white shadow-sm shrink-0">
          {#if data.user?.avatarUrl}
            <img src={data.user.avatarUrl} alt="แม่ญา" class="w-full h-full object-cover" />
          {:else}
            <div class="w-full h-full flex items-center justify-center text-sage font-display font-semibold text-lg">
              ญ
            </div>
          {/if}
        </div>
        <div class="min-w-0">
          <p class="text-sm text-muted-foreground">{greeting()}</p>
          <h1 class="text-2xl font-semibold text-slate leading-tight truncate">
            {data.user?.displayName || "แม่ญา"}
          </h1>
        </div>
      </div>

      <a
        href="/pride"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gold-soft border border-gold/30 text-amber-900 text-sm font-semibold shrink-0 hover:bg-gold/20 transition-colors"
      >
        <Flame class="w-4 h-4 text-gold" />
        <span>{data.streak} วัน</span>
      </a>
    </div>

    <!-- Watercolor Rank Medallion -->
    <div class="flex flex-col items-center text-center">
      <a href="/pride" class="relative group block">
        <div class="w-52 h-52 sm:w-56 sm:h-56 rounded-full overflow-hidden bg-cream border-4 border-white shadow-[0_12px_32px_-12px_rgba(62,107,76,0.28)] transition-transform duration-500 group-hover:scale-[1.02]">
          {#if stage.image}
            <img
              src={stage.image}
              alt={stage.name}
              class="w-full h-full object-cover select-none"
            />
          {:else}
            <div class="w-full h-full flex items-center justify-center text-6xl">{stage.symbol}</div>
          {/if}
        </div>
        <span class="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-sage text-white text-xs font-semibold shadow-sm tracking-wide whitespace-nowrap">
          Lv.{level} · {stage.name}
        </span>
      </a>

      <p class="mt-5 text-sm text-muted-foreground max-w-sm">
        {stage.description}
      </p>
    </div>

    <!-- Today's Discipline Progress -->
    <div class="mt-6 p-4 rounded-2xl bg-cream border border-border/80">
      <div class="flex items-center justify-between gap-2 mb-2">
        <span class="text-sm font-semibold text-slate flex items-center gap-1.5">
          {#if goalDone}
            <Check class="w-4 h-4 text-sage" />
            <span>วันนี้ครบเป้าหมายแล้ว</span>
          {:else}
            <Clock class="w-4 h-4 text-sage" />
            <span>เป้าหมายวันนี้</span>
          {/if}
        </span>
        <span class="text-sm font-semibold text-sage">
          {data.todayMinutes} / {data.dailyGoalMinutes} นาที
        </span>
      </div>
      <div class="h-2.5 rounded-full bg-sage/12 overflow-hidden">
        <div
          class="h-full rounded-full bg-sage transition-all duration-700"
          style="width: {goalPct}%"
        ></div>
      </div>
      <p class="mt-2 text-xs text-muted-foreground">
        {#if goalDone}
          เก่งมากค่ะ รักษาวินัยได้ดีเยี่ยม 🌿
        {:else if data.todayMinutes > 0}
          อีก {remainingGoal} นาทีจะครบเป้าวันนี้
        {:else}
          ยังไม่ได้นั่งสมาธิวันนี้ เริ่มสัก {data.dailyGoalMinutes} นาทีให้ใจสงบกันนะคะ
        {/if}
      </p>
    </div>

    <!-- Primary Actions -->
    <div class="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
      <a
        href="/timer"
        class="min-h-14 rounded-full bg-sage hover:bg-sage/92 text-white font-display font-medium text-lg flex items-center justify-center gap-2.5 shadow-[0_8px_20px_-8px_rgba(62,107,76,0.55)] active:scale-[0.98] transition-all"
      >
        <Play class="w-5 h-5 fill-current" />
        <span>เริ่มนั่งสมาธิ</span>
      </a>
      <a
        href="/log"
        class="min-h-14 rounded-full bg-white hover:bg-sage-soft text-sage border-2 border-sage/25 font-display font-medium text-lg flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
      >
        <Plus class="w-5 h-5" />
        <span>บันทึกเร็ว</span>
      </a>
    </div>
  </section>

  <!-- 7-Day Discipline Strip -->
  <section class="zen-card p-5 sm:p-6">
    <div class="flex items-center justify-between gap-2 mb-4">
      <div>
        <h2 class="text-lg font-semibold text-slate">วินัย 7 วันที่ผ่านมา</h2>
        <p class="text-xs text-muted-foreground">ทำได้ {activeDays7} จาก 7 วัน</p>
      </div>
      {#if !isMaxStage}
        <a
          href="/pride"
          class="inline-flex items-center gap-1 text-xs font-semibold text-sage hover:underline"
        >
          <Award class="w-3.5 h-3.5" />
          <span>อีก {formatThaiMinutes(stage.maxMinutes + 1 - data.totalMinutes)} ถึง {nextStage.name}</span>
        </a>
      {/if}
    </div>

    <div class="grid grid-cols-7 gap-2">
      {#each data.last7Days as d}
        {@const done = d.minutes > 0}
        {@const isToday = d.date === data.todayKey}
        <div
          class="flex flex-col items-center py-2.5 px-1 rounded-2xl border transition-colors {done
            ? 'bg-sage-soft border-sage/30'
            : isToday
              ? 'bg-cream border-sage/50 border-dashed'
              : 'bg-cream/60 border-transparent'}"
        >
          <span class="text-xs font-medium {isToday ? 'text-sage font-semibold' : 'text-muted-foreground'}">
            {isToday ? "วันนี้" : weekdayLabel(d.date)}
          </span>
          <div
            class="my-2 w-8 h-8 rounded-full flex items-center justify-center {done
              ? 'bg-sage text-white'
              : 'bg-white border border-border text-muted-foreground/40'}"
          >
            {#if done}
              <Check class="w-4 h-4 stroke-[2.5]" />
            {:else}
              <span class="w-1.5 h-1.5 rounded-full bg-current"></span>
            {/if}
          </div>
          <span class="text-xs font-medium {done ? 'text-sage' : 'text-muted-foreground/60'}">
            {done ? `${d.minutes} น.` : "–"}
          </span>
        </div>
      {/each}
    </div>
  </section>

  <!-- Monthly Discipline Calendar -->
  <section class="zen-card p-5 sm:p-6">
    <div class="flex items-center justify-between gap-2 mb-4">
      <div class="flex items-center gap-2">
        <Calendar class="w-5 h-5 text-sage" />
        <div>
          <h2 class="text-lg font-semibold text-slate leading-tight">{monthTitle}</h2>
          <p class="text-xs text-muted-foreground">
            นั่งได้ {monthActiveCount} วัน · รวม {formatThaiMinutes(monthMinutesTotal)}
          </p>
        </div>
      </div>

      <div class="flex items-center gap-1">
        <button
          type="button"
          on:click={() => shiftMonth(-1)}
          aria-label="เดือนก่อนหน้า"
          class="w-9 h-9 rounded-full border border-border bg-white flex items-center justify-center text-slate hover:border-sage/40 cursor-pointer"
        >
          <ChevronLeft class="w-4 h-4" />
        </button>
        <button
          type="button"
          on:click={() => shiftMonth(1)}
          disabled={isCurrentMonth}
          aria-label="เดือนถัดไป"
          class="w-9 h-9 rounded-full border border-border bg-white flex items-center justify-center text-slate hover:border-sage/40 disabled:opacity-35 cursor-pointer"
        >
          <ChevronRight class="w-4 h-4" />
        </button>
      </div>
    </div>

    <div class="grid grid-cols-7 gap-1.5 text-center mb-1.5">
      {#each TH_WEEKDAYS as wd}
        <span class="text-xs font-medium text-muted-foreground py-1">{wd}</span>
      {/each}
    </div>

    <div class="grid grid-cols-7 gap-1.5">
      {#each monthCells as cell}
        {#if !cell}
          <div class="aspect-square"></div>
        {:else}
          {@const levelClass =
            cell.minutes >= 20
              ? "bg-sage text-white font-semibold"
              : cell.minutes >= 10
                ? "bg-sage/75 text-white font-semibold"
                : cell.minutes > 0
                  ? "bg-sage/30 text-slate font-semibold"
                  : "bg-cream text-muted-foreground"}
          <div
            title={cell.minutes > 0 ? `${cell.key}: ${cell.minutes} นาที` : cell.key}
            class="aspect-square rounded-xl flex flex-col items-center justify-center text-sm {levelClass} {cell.isToday
              ? 'ring-2 ring-gold ring-offset-1'
              : ''}"
          >
            <span>{cell.day}</span>
          </div>
        {/if}
      {/each}
    </div>
  </section>

  <!-- Recent Sessions -->
  <section class="zen-card p-5 sm:p-6">
    <div class="flex items-center justify-between gap-2 mb-4">
      <h2 class="text-lg font-semibold text-slate">บันทึกล่าสุด</h2>
      <a href="/history" class="text-sm font-medium text-sage hover:underline">
        ดูทั้งหมด ({data.totalSessions}) →
      </a>
    </div>

    {#if data.recentSessions.length === 0}
      <p class="text-sm text-muted-foreground text-center py-6">ยังไม่มีบันทึก</p>
    {:else}
      <ul class="divide-y divide-border/70">
        {#each data.recentSessions as s (s.id)}
          <li class="py-3 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="font-semibold text-slate text-base">
                {s.durationMinutes} นาที
              </p>
              <p class="text-xs text-muted-foreground">
                {formatSessionDateTime(s.completedAt)}
              </p>
              {#if s.notes}
                <p class="text-sm text-slate/75 mt-1 truncate">{s.notes}</p>
              {/if}
            </div>

            <form
              method="POST"
              action="?/delete"
              use:enhance={({ cancel }) => {
                if (!confirm("ต้องการลบบันทึกนี้ใช่ไหมคะ?")) cancel();
                return async ({ update }) => update();
              }}
            >
              <input type="hidden" name="id" value={s.id} />
              <button
                type="submit"
                aria-label="ลบบันทึก"
                class="w-9 h-9 rounded-full text-muted-foreground/60 hover:text-destructive hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Trash2 class="w-4 h-4" />
              </button>
            </form>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>
