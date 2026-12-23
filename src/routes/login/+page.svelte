<script lang="ts">
  import { onMount } from "svelte";
  import { ArrowLeft, Lock } from "@lucide/svelte";

  let password = "";
  let error = "";
  let loading = false;

  onMount(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("error")) {
      error = "ลิงก์หมดอายุแล้ว กรุณาใส่รหัสผ่านเพื่อเข้าสู่ระบบ";
    }
  });

  async function handleSubmit() {
    if (!password || loading) return;
    loading = true;
    error = "";
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ password }),
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (res.ok) {
        window.location.href = "/";
      } else {
        error = data.error || "รหัสผ่านไม่ถูกต้อง ลองใหม่อีกครั้งนะ";
      }
    } catch {
      error = "เชื่อมต่อไม่ได้ ลองใหม่อีกครั้งนะ";
    } finally {
      loading = false;
    }
  }
</script>

<svelte:head>
  <title>เข้าสู่ระบบ · นั่งสมาธิ แม่ญา</title>
</svelte:head>

<div class="min-h-[85dvh] flex items-center justify-center px-2">
  <div class="w-full max-w-md zen-card p-8 text-center space-y-6">
    <div class="space-y-3">
      <div class="mx-auto w-24 h-24 rounded-full overflow-hidden bg-cream border-4 border-white shadow-md">
        <img
          src="/images/ranks/crystal.webp"
          alt="นั่งสมาธิ แม่ญา"
          class="w-full h-full object-cover"
        />
      </div>
      <div>
        <h1 class="text-3xl font-semibold text-slate">นั่งสมาธิ แม่ญา</h1>
        <p class="text-sm text-muted-foreground mt-1 leading-relaxed">
          ใช้รหัสผ่านเดียวกับหน้าแดชบอร์ดแม่ญา<br />
          ใส่ครั้งเดียว เครื่องนี้จะจำไว้ให้ 1 ปี
        </p>
      </div>
    </div>

    <form on:submit|preventDefault={handleSubmit} class="space-y-4 text-left">
      {#if error}
        <div
          role="alert"
          class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm text-center"
        >
          {error}
        </div>
      {/if}

      <div class="space-y-1.5">
        <label for="password" class="block text-sm font-semibold text-slate">
          รหัสผ่าน
        </label>
        <div class="relative">
          <Lock class="w-4 h-4 text-muted-foreground absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            id="password"
            type="password"
            bind:value={password}
            autocomplete="current-password"
            required
            placeholder="ใส่รหัสผ่าน"
            class="w-full pl-11 pr-4 py-3.5 text-lg tracking-wider rounded-2xl border border-border bg-cream/60 text-slate focus:bg-white focus:border-sage focus:outline-none focus:ring-4 focus:ring-sage/12 transition-all"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        class="w-full min-h-14 bg-sage hover:bg-sage/92 disabled:opacity-60 text-white font-display font-medium text-lg rounded-full shadow-md active:scale-[0.98] transition-all cursor-pointer"
      >
        {loading ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่พื้นที่สงบ"}
      </button>
    </form>

    <div class="pt-3 border-t border-border/70">
      <a
        href="https://ya.johnsornjeeb.com"
        class="inline-flex items-center gap-1.5 text-sm font-medium text-sage hover:underline"
      >
        <ArrowLeft class="w-4 h-4" />
        <span>กลับหน้าแดชบอร์ดแม่ญา</span>
      </a>
    </div>
  </div>
</div>
