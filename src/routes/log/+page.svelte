<script lang="ts">
  import { enhance } from "$app/forms";
  import { page } from "$app/stores";
  import { ArrowLeft, Check, Minus, Plus } from "@lucide/svelte";

  $: durationParam = $page.url.searchParams.get("duration");
  let duration = 10;
  let loading = false;

  $: if (durationParam && Number(durationParam) > 0) {
    duration = Number(durationParam);
  }

  const durationPresets = [5, 10, 15, 20, 30, 45, 60];

  function stepDuration(delta: number) {
    duration = Math.min(600, Math.max(1, (Number(duration) || 10) + delta));
  }
</script>

<svelte:head>
  <title>บันทึกเร็ว · นั่งสมาธิ แม่ญา</title>
</svelte:head>

<section class="zen-card p-6 sm:p-7 space-y-6">
  <div class="flex items-center justify-between gap-2">
    <div>
      <h1 class="text-2xl font-semibold text-slate">บันทึกการนั่งสมาธิ</h1>
      <p class="text-sm text-muted-foreground">เลือกจำนวนนาทีที่นั่งแล้วกดบันทึกได้เลย</p>
    </div>
    <a
      href="/"
      class="inline-flex items-center gap-1 text-sm font-medium text-sage hover:underline shrink-0"
    >
      <ArrowLeft class="w-4 h-4" />
      <span>กลับ</span>
    </a>
  </div>

  <form
    method="POST"
    use:enhance={() => {
      loading = true;
      return async ({ update }) => {
        await update();
        loading = false;
      };
    }}
    class="space-y-6"
  >
    <input type="hidden" name="type" value="Breath" />

    <div class="space-y-3">
      <label class="block text-sm font-semibold text-slate" for="duration">
        ระยะเวลา (นาที)
      </label>
      <div class="grid grid-cols-4 sm:grid-cols-7 gap-2">
        {#each durationPresets as preset}
          <button
            type="button"
            on:click={() => (duration = preset)}
            class="min-h-12 rounded-2xl text-base font-semibold border transition-all active:scale-95 cursor-pointer {duration === preset
              ? 'bg-sage text-white border-sage shadow-sm'
              : 'bg-cream text-slate border-border hover:border-sage/50'}"
          >
            {preset}
          </button>
        {/each}
      </div>

      <div class="flex items-center justify-center gap-3 pt-2">
        <button
          type="button"
          on:click={() => stepDuration(-5)}
          aria-label="ลด 5 นาที"
          class="min-h-12 min-w-12 px-4 rounded-2xl bg-cream border border-border text-slate hover:border-sage/50 flex items-center justify-center active:scale-95 cursor-pointer"
        >
          <Minus class="w-4 h-4 mr-0.5" />
          <span class="font-semibold">5</span>
        </button>

        <div class="flex items-baseline gap-2 bg-cream border border-border rounded-2xl px-5 py-2.5">
          <input
            id="duration"
            type="number"
            inputmode="numeric"
            min="1"
            max="600"
            bind:value={duration}
            name="duration"
            class="w-20 text-center font-display text-3xl font-semibold text-sage bg-transparent focus:outline-none tabular-nums"
          />
          <span class="text-base text-muted-foreground">นาที</span>
        </div>

        <button
          type="button"
          on:click={() => stepDuration(5)}
          aria-label="เพิ่ม 5 นาที"
          class="min-h-12 min-w-12 px-4 rounded-2xl bg-cream border border-border text-slate hover:border-sage/50 flex items-center justify-center active:scale-95 cursor-pointer"
        >
          <Plus class="w-4 h-4 mr-0.5" />
          <span class="font-semibold">5</span>
        </button>
      </div>
    </div>

    <div>
      <label for="notes" class="block text-sm font-semibold text-slate mb-1.5">
        บันทึกสั้นๆ (ไม่บังคับ)
      </label>
      <textarea
        id="notes"
        name="notes"
        rows="3"
        placeholder="เช่น นั่งก่อนนอน จิตใจสงบสบายดี…"
        class="w-full rounded-2xl border border-border bg-cream/60 px-4 py-3 text-base text-slate focus:bg-white focus:border-sage focus:outline-none focus:ring-2 focus:ring-sage/15 resize-none"
      ></textarea>
    </div>

    <button
      type="submit"
      disabled={loading}
      class="w-full min-h-14 rounded-full bg-sage hover:bg-sage/92 disabled:opacity-60 text-white font-display font-medium text-lg flex items-center justify-center gap-2 shadow-md active:scale-[0.98] cursor-pointer"
    >
      <Check class="w-5 h-5" />
      <span>{loading ? "กำลังบันทึก…" : `บันทึก ${duration} นาที`}</span>
    </button>
  </form>
</section>
