<script lang="ts">
  import { enhance } from "$app/forms";
  import { ArrowLeft, ChevronLeft, ChevronRight, Trash2 } from "@lucide/svelte";
  import type { PageData } from "./$types";

  export let data: PageData;

  function formatDate(val: Date | string | null) {
    if (!val) return "-";
    return new Date(val).toLocaleDateString("th-TH", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function formatTime(val: Date | string | null) {
    if (!val) return "";
    return (
      new Date(val).toLocaleTimeString("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
      }) + " น."
    );
  }
</script>

<svelte:head>
  <title>ประวัติทั้งหมด · นั่งสมาธิ แม่ญา</title>
</svelte:head>

<section class="zen-card p-5 sm:p-6 space-y-5">
  <div class="flex items-center justify-between gap-2">
    <div>
      <h1 class="text-2xl font-semibold text-slate">ประวัติการนั่งสมาธิ</h1>
      <p class="text-sm text-muted-foreground">
        สะสมทั้งหมด {data.totalSessions.toLocaleString("th-TH")} ครั้ง
      </p>
    </div>
    <a
      href="/"
      class="inline-flex items-center gap-1 text-sm font-medium text-sage hover:underline shrink-0"
    >
      <ArrowLeft class="w-4 h-4" />
      <span>กลับ</span>
    </a>
  </div>

  {#if data.sessions.length === 0}
    <p class="text-center text-muted-foreground py-8">ยังไม่มีรายการ</p>
  {:else}
    <ul class="divide-y divide-border/70">
      {#each data.sessions as s (s.id)}
        <li class="py-3.5 flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-baseline gap-2.5">
              <span class="font-display font-semibold text-lg text-sage">
                {s.durationMinutes} นาที
              </span>
              <span class="text-xs text-muted-foreground">
                {formatDate(s.completedAt)} · {formatTime(s.completedAt)}
              </span>
            </div>
            {#if s.notes}
              <p class="text-sm text-slate/80 mt-1">{s.notes}</p>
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

    {#if data.page > 0 || data.hasMore}
      <div class="pt-3 flex items-center justify-between gap-2 border-t border-border/70">
        {#if data.page > 0}
          <a
            href={data.page === 1 ? "/history" : `/history?page=${data.page - 1}`}
            class="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-border bg-white text-sm font-medium text-slate hover:border-sage"
          >
            <ChevronLeft class="w-4 h-4" />
            <span>ก่อนหน้า</span>
          </a>
        {:else}
          <div></div>
        {/if}

        <span class="text-xs text-muted-foreground">หน้า {data.page + 1}</span>

        {#if data.hasMore}
          <a
            href={`/history?page=${data.page + 1}`}
            class="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-border bg-white text-sm font-medium text-slate hover:border-sage"
          >
            <span>ถัดไป</span>
            <ChevronRight class="w-4 h-4" />
          </a>
        {:else}
          <div></div>
        {/if}
      </div>
    {/if}
  {/if}
</section>
