<script>
  let email = "";
  let password = "";
  let displayName = "";
  let error = "";

  async function handleSubmit() {
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password, displayName }),
      headers: { "Content-Type": "application/json" },
    });
    const data = await res.json();
    if (res.ok) {
      window.location.href = "/";
    } else {
      error = data.error;
    }
  }
</script>

<div class="max-w-md mx-auto py-12">
  <div class="text-center mb-8">
    <div class="text-6xl mb-4">🌱</div>
    <h1 class="text-3xl font-bold text-sage">Begin Your Journey</h1>
    <p class="text-slate/60">Plant your seed today</p>
  </div>

  <form
    on:submit|preventDefault={handleSubmit}
    class="bg-white p-8 rounded-2xl shadow-sm border border-earth/10 space-y-6"
  >
    {#if error}
      <div class="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center">
        {error}
      </div>
    {/if}

    <div class="space-y-2">
      <label class="block text-sm font-medium text-slate">
        Display Name
        <input
          type="text"
          bind:value={displayName}
          placeholder="e.g. Zen Master"
          class="w-full mt-1 rounded-lg border-slate/20 focus:border-sage focus:ring-sage"
        />
      </label>
    </div>

    <div class="space-y-2">
      <label class="block text-sm font-medium text-slate">
        Email
        <input
          type="email"
          bind:value={email}
          required
          class="w-full mt-1 rounded-lg border-slate/20 focus:border-sage focus:ring-sage"
        />
      </label>
    </div>

    <div class="space-y-2">
      <label class="block text-sm font-medium text-slate">
        Password
        <input
          type="password"
          bind:value={password}
          required
          class="w-full mt-1 rounded-lg border-slate/20 focus:border-sage focus:ring-sage"
        />
      </label>
    </div>

    <button
      type="submit"
      class="w-full bg-sage hover:bg-sage/90 text-white font-bold py-3 rounded-xl shadow-md transition-transform active:scale-95"
    >
      Sign Up
    </button>
  </form>

  <p class="text-center mt-6 text-slate/60">
    Already have a tree? <a
      href="/login"
      class="text-sage font-semibold hover:underline">Log in</a
    >
  </p>
</div>
