<script lang="ts">
  import "../app.css";
  import { page } from "$app/stores";
  import {
    ArrowLeft,
    Award,
    Home,
    Settings,
    Timer,
  } from "@lucide/svelte";

  $: pathname = $page.url.pathname;
  $: isLoginPage = pathname === "/login";
  $: isTimerPage = pathname === "/timer";
</script>

<div class="min-h-[100dvh] bg-cream text-slate flex flex-col">
  {#if !isLoginPage}
    <header class="sticky top-0 z-30 bg-cream/90 backdrop-blur-md border-b border-border/80">
      <div class="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
        <a
          href="https://ya.johnsornjeeb.com"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-sage-soft text-sage hover:bg-sage/15 transition-colors"
        >
          <ArrowLeft class="w-4 h-4" />
          <span>แดชบอร์ดแม่ญา</span>
        </a>

        <a
          href="/"
          class="font-display font-medium text-base text-slate/90 tracking-tight truncate"
        >
          นั่งสมาธิ แม่ญา
        </a>

        {#if $page.data.user}
          <a
            href="/settings/profile"
            aria-label="ตั้งค่า"
            class="inline-flex items-center justify-center w-9 h-9 rounded-full border border-border bg-white text-slate/75 hover:text-sage hover:border-sage/40 transition-colors {pathname.startsWith('/settings') ? 'text-sage border-sage/50 bg-sage-soft' : ''}"
          >
            <Settings class="w-4 h-4" />
          </a>
        {:else}
          <div class="w-9"></div>
        {/if}
      </div>
    </header>
  {/if}

  <main
    class="flex-1 w-full max-w-2xl mx-auto px-4 pt-5 {isLoginPage
      ? 'pb-8'
      : 'pb-[calc(6rem+env(safe-area-inset-bottom))]'}"
  >
    {#key pathname}
      <div class="animate-fade-in">
        <slot />
      </div>
    {/key}
  </main>

  {#if $page.data.user && !isLoginPage}
    <nav
      aria-label="เมนูหลัก"
      class="fixed bottom-0 inset-x-0 z-40 pb-[max(0.75rem,env(safe-area-inset-bottom))] px-4 pointer-events-none"
    >
      <div
        class="pointer-events-auto max-w-md mx-auto bg-white/95 backdrop-blur-lg border border-border rounded-full shadow-[0_8px_30px_-8px_rgba(37,48,43,0.18)] p-1.5 grid grid-cols-3 gap-1"
      >
        <a
          href="/"
          class="flex items-center justify-center gap-2 py-2.5 px-3 rounded-full text-sm font-medium transition-all {pathname === '/' || pathname === '/history' || pathname === '/log'
            ? 'bg-sage text-white shadow-sm'
            : 'text-muted-foreground hover:text-slate hover:bg-muted/70'}"
        >
          <Home class="w-4 h-4 shrink-0" />
          <span>วันนี้</span>
        </a>

        <a
          href="/timer"
          class="flex items-center justify-center gap-2 py-2.5 px-3 rounded-full text-sm font-medium transition-all {isTimerPage
            ? 'bg-sage text-white shadow-sm'
            : 'text-muted-foreground hover:text-slate hover:bg-muted/70'}"
        >
          <Timer class="w-4 h-4 shrink-0" />
          <span>จับเวลา</span>
        </a>

        <a
          href="/pride"
          class="flex items-center justify-center gap-2 py-2.5 px-3 rounded-full text-sm font-medium transition-all {pathname === '/pride'
            ? 'bg-sage text-white shadow-sm'
            : 'text-muted-foreground hover:text-slate hover:bg-muted/70'}"
        >
          <Award class="w-4 h-4 shrink-0" />
          <span>ความภูมิใจ</span>
        </a>
      </div>
    </nav>
  {/if}
</div>
