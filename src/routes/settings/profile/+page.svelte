<script lang="ts">
  import { fade } from "svelte/transition";
  import { ArrowLeft, Bell, LogOut, Target, User } from "@lucide/svelte";

  export let data;

  let loading = false;
  let message = "";
  let messageType: "success" | "error" = "success";
  let previewUrl: string | null = data.profile.avatarUrl;

  let dailyGoalMinutes = Number(data.profile.dailyGoalMinutes || 10);
  let goalSaving = false;
  let goalMessage = "";
  let goalMessageType: "success" | "error" = "success";
  const goalPresets = [5, 10, 15, 20, 30];

  function handleFileChange(e: Event) {
    const input = e.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      previewUrl = URL.createObjectURL(input.files[0]);
    }
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    loading = true;
    message = "";
    const formData = new FormData(e.target as HTMLFormElement);

    try {
      const res = await fetch("/api/settings/profile", {
        method: "POST",
        body: formData,
      });
      const result = await res.json();
      if (res.ok) {
        message = "บันทึกโปรไฟล์เรียบร้อยแล้วค่ะ";
        messageType = "success";
        if (result.avatarUrl) previewUrl = result.avatarUrl;
      } else {
        message = result.error || "บันทึกไม่สำเร็จ ลองใหม่อีกครั้งนะ";
        messageType = "error";
      }
    } catch {
      message = "เชื่อมต่อไม่ได้ ลองใหม่อีกครั้งนะ";
      messageType = "error";
    } finally {
      loading = false;
    }
  }

  async function saveGoal() {
    const minutes = Math.round(Number(dailyGoalMinutes));
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 120) {
      goalMessage = "กรุณาระบุเป้าหมายระหว่าง 1 ถึง 120 นาที";
      goalMessageType = "error";
      return;
    }
    goalSaving = true;
    goalMessage = "";
    try {
      const res = await fetch("/api/settings/goal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dailyGoalMinutes: minutes }),
      });
      if (res.ok) {
        dailyGoalMinutes = minutes;
        goalMessage = `ตั้งเป้าหมายวันละ ${minutes} นาทีเรียบร้อยแล้วค่ะ`;
        goalMessageType = "success";
      } else {
        const err = await res.json().catch(() => ({}));
        goalMessage = err.error || "บันทึกเป้าหมายไม่สำเร็จ";
        goalMessageType = "error";
      }
    } catch {
      goalMessage = "เชื่อมต่อไม่ได้ ลองใหม่อีกครั้งนะ";
      goalMessageType = "error";
    } finally {
      goalSaving = false;
    }
  }

  async function logout() {
    if (!confirm("ต้องการออกจากระบบใช่ไหมคะ?")) return;
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }
</script>

<svelte:head>
  <title>ตั้งค่า · นั่งสมาธิ แม่ญา</title>
</svelte:head>

<div class="space-y-5">
  <!-- Daily Goal Card -->
  <section class="zen-card p-6 space-y-4">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <Target class="w-5 h-5 text-sage" />
        <h1 class="text-xl font-semibold text-slate">เป้าหมายต่อวัน</h1>
      </div>
      <a href="/" class="inline-flex items-center gap-1 text-sm font-medium text-sage hover:underline">
        <ArrowLeft class="w-4 h-4" />
        <span>กลับ</span>
      </a>
    </div>
    <p class="text-sm text-muted-foreground">
      ตั้งจำนวนนาทีที่ตั้งใจนั่งสมาธิต่อวัน (ซิงก์ไปแสดงบนหน้าแดชบอร์ดแม่ญาด้วย)
    </p>

    {#if goalMessage}
      <div
        transition:fade
        class="p-3.5 rounded-2xl text-sm {goalMessageType === 'success'
          ? 'bg-sage-soft text-sage border border-sage/25'
          : 'bg-red-50 text-red-700 border border-red-200'}"
      >
        {goalMessage}
      </div>
    {/if}

    <div class="grid grid-cols-5 gap-2">
      {#each goalPresets as preset}
        <button
          type="button"
          on:click={() => (dailyGoalMinutes = preset)}
          class="min-h-12 rounded-2xl text-base font-semibold border transition-all active:scale-95 cursor-pointer {dailyGoalMinutes === preset
            ? 'bg-sage text-white border-sage shadow-sm'
            : 'bg-cream text-slate border-border hover:border-sage/50'}"
        >
          {preset}
        </button>
      {/each}
    </div>

    <div class="flex items-center gap-3">
      <div class="flex items-baseline gap-2 flex-1 bg-cream border border-border rounded-2xl px-4 py-2.5">
        <input
          id="dailyGoal"
          type="number"
          inputmode="numeric"
          min="1"
          max="120"
          bind:value={dailyGoalMinutes}
          class="w-full text-xl font-display font-semibold text-sage bg-transparent focus:outline-none"
        />
        <span class="text-sm text-muted-foreground shrink-0">นาที / วัน</span>
      </div>
      <button
        type="button"
        on:click={saveGoal}
        disabled={goalSaving}
        class="min-h-12 px-6 rounded-full bg-sage text-white text-base font-medium shadow-sm hover:bg-sage/92 active:scale-95 disabled:opacity-50 cursor-pointer"
      >
        {goalSaving ? "กำลังบันทึก…" : "บันทึกเป้า"}
      </button>
    </div>
  </section>

  <!-- Telegram Sync Info -->
  <section class="zen-card p-6 space-y-2.5">
    <div class="flex items-center gap-2">
      <Bell class="w-5 h-5 text-sage" />
      <h2 class="text-xl font-semibold text-slate">แจ้งเตือนผ่าน Telegram แม่ญา</h2>
    </div>
    <p class="text-sm text-muted-foreground leading-relaxed">
      ระบบจะส่งข้อความเตือนเบาๆ ผ่านบอท <strong class="text-slate">@anunya_hermes_bot</strong> ทุกวันเวลา <strong class="text-slate">19:30 น.</strong> เฉพาะวันที่ยังไม่ได้นั่งสมาธิ (ถ้านั่งแล้วจะไม่ส่งรบกวน)
    </p>
    <p class="text-sm text-sage bg-sage-soft rounded-2xl px-4 py-3">
      แม่ญาสามารถพิมพ์บอกใน Telegram ได้เลย เช่น <strong>“นั่งสมาธิ 15 นาที”</strong> ข้อมูลจะบันทึกขึ้นที่นี่และบนแดชบอร์ดให้อัตโนมัติ
    </p>
  </section>

  <!-- Profile Card -->
  <section class="zen-card p-6 space-y-5">
    <div class="flex items-center gap-2">
      <User class="w-5 h-5 text-sage" />
      <h2 class="text-xl font-semibold text-slate">โปรไฟล์</h2>
    </div>

    {#if message}
      <div
        transition:fade
        class="p-3.5 rounded-2xl text-sm {messageType === 'success'
          ? 'bg-sage-soft text-sage border border-sage/25'
          : 'bg-red-50 text-red-700 border border-red-200'}"
      >
        {message}
      </div>
    {/if}

    <form on:submit={handleSubmit} class="space-y-5">
      <div class="flex flex-col items-center space-y-3">
        <div class="w-24 h-24 rounded-full overflow-hidden bg-cream border-4 border-white shadow-md">
          {#if previewUrl}
            <img src={previewUrl} alt="รูปโปรไฟล์" class="w-full h-full object-cover" />
          {:else}
            <div class="w-full h-full flex items-center justify-center text-sage text-2xl font-display font-semibold">
              ญ
            </div>
          {/if}
        </div>
        <label class="text-sm font-medium text-sage hover:underline cursor-pointer">
          แตะเพื่อเปลี่ยนรูปโปรไฟล์
          <input
            type="file"
            name="avatar"
            accept="image/*"
            class="hidden"
            on:change={handleFileChange}
          />
        </label>
      </div>

      <div>
        <label for="displayName" class="block text-sm font-semibold text-slate mb-1.5">
          ชื่อที่แสดง
        </label>
        <input
          type="text"
          id="displayName"
          name="displayName"
          value={data.profile.displayName || ""}
          class="w-full px-4 py-3 text-base rounded-2xl border border-border bg-cream/60 focus:bg-white focus:border-sage focus:outline-none focus:ring-2 focus:ring-sage/15"
          placeholder="เช่น แม่ญา"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        class="w-full min-h-12 py-3 px-4 bg-sage text-white rounded-full text-base font-medium shadow-sm hover:bg-sage/92 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
      >
        {loading ? "กำลังบันทึก…" : "บันทึกโปรไฟล์"}
      </button>
    </form>
  </section>

  <!-- Safe Logout at Bottom -->
  <div class="pt-2 text-center">
    <button
      type="button"
      on:click={logout}
      class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-red-50 transition-colors cursor-pointer"
    >
      <LogOut class="w-4 h-4" />
      <span>ออกจากระบบ</span>
    </button>
  </div>
</div>
