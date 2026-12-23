<script lang="ts">
  import { onMount } from "svelte";

  let password = "";
  let error = "";
  let loading = false;

  onMount(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlError = urlParams.get("error");
    if (urlError) {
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
  <title>นั่งสมาธิ แม่ญา</title>
</svelte:head>

<div class="min-h-[78dvh] flex items-center justify-center py-8 px-2">
  <div class="w-full max-w-md">
    <div class="bg-white/95 rounded-3xl p-8 shadow-md border border-sage/20 text-center space-y-6">
      <div class="space-y-2">
        <div class="mx-auto w-20 h-20 rounded-2xl bg-sage/10 flex items-center justify-center shadow-inner">
          <img src="/icon-192.png" alt="นั่งสมาธิ แม่ญา" class="w-14 h-14 object-contain rounded-xl" />
        </div>
        <h1 class="text-3xl font-semibold text-sage pt-1">นั่งสมาธิ แม่ญา</h1>
        <p class="text-base text-slate/70 leading-relaxed">
          ใช้รหัสเดียวกับหน้าแดชบอร์ดแม่ญา<br />
          ใส่ครั้งเดียว เครื่องนี้จะจำไว้ให้
        </p>
      </div>

      <form on:submit|preventDefault={handleSubmit} class="space-y-5 text-left">
        {#if error}
          <div
            role="alert"
            class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-base text-center"
          >
            {error}
          </div>
        {/if}

        <div class="space-y-2">
          <label for="password" class="block text-lg font-medium text-slate">
            รหัสผ่าน
          </label>
          <input
            id="password"
            type="password"
            bind:value={password}
            autocomplete="current-password"
            required
            autofocus
            placeholder="ใส่รหัสผ่าน"
            class="w-full px-4 py-3.5 text-xl tracking-wider rounded-2xl border-2 border-sage/30 bg-cream/60 text-slate focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15 transition-all"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          class="w-full min-h-14 bg-sage hover:bg-sage/90 disabled:opacity-60 text-white text-xl font-medium py-3.5 rounded-full shadow-md transition-transform active:scale-[0.98] cursor-pointer"
        >
          {loading ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่พื้นที่สงบ"}
        </button>
      </form>

      <div class="pt-2 border-t border-earth/15">
        <a
          href="https://ya.johnsornjeeb.com"
          class="inline-flex items-center gap-2 text-base font-medium text-sage hover:underline py-2"
        >
          ← กลับหน้าแดชบอร์ดแม่ญา
        </a>
      </div>
    </div>
  </div>
</div>
