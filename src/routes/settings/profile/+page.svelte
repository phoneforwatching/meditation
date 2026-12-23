<script lang="ts">
    import { fade } from "svelte/transition";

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

        const form = e.target as HTMLFormElement;
        const formData = new FormData(form);

        try {
            const res = await fetch("/api/settings/profile", {
                method: "POST",
                body: formData,
            });
            const result = await res.json();

            if (res.ok) {
                message = "บันทึกโปรไฟล์เรียบร้อยแล้วค่ะ";
                messageType = "success";
                if (result.avatarUrl) {
                    previewUrl = result.avatarUrl;
                }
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
</script>

<svelte:head>
    <title>ตั้งค่า · นั่งสมาธิ แม่ญา</title>
</svelte:head>

<div class="min-h-screen bg-cream py-6 px-2 sm:px-4 space-y-5 max-w-lg mx-auto">
    <!-- Daily Goal Card -->
    <section class="bg-white rounded-3xl shadow-sm border border-sage/20 p-6 space-y-4">
        <div class="flex items-center justify-between gap-2">
            <h1 class="text-2xl font-semibold text-sage">🎯 เป้าหมายต่อวัน</h1>
            <a href="/" class="text-sm font-medium text-sage hover:underline">← กลับหน้าแรก</a>
        </div>
        <p class="text-base text-slate/70">
            เลือกจำนวนนาทีที่อยากนั่งสมาธิต่อวัน (ซิงก์ไปแสดงบนหน้าแดชบอร์ดแม่ญาด้วย)
        </p>

        {#if goalMessage}
            <div
                transition:fade
                class="p-3.5 rounded-2xl text-base {goalMessageType === 'success'
                    ? 'bg-green-50 text-green-700 border border-green-200'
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
                    class="min-h-12 rounded-xl text-base font-semibold border transition-all active:scale-95 {dailyGoalMinutes === preset
                        ? 'bg-sage text-white border-sage shadow-sm'
                        : 'bg-cream/60 text-slate border-earth/25 hover:border-sage'}"
                >
                    {preset}
                </button>
            {/each}
        </div>

        <div class="flex items-center gap-3">
            <div class="flex items-baseline gap-2 flex-1 bg-cream/60 border border-earth/25 rounded-xl px-4 py-2.5">
                <input
                    id="dailyGoal"
                    type="number"
                    inputmode="numeric"
                    min="1"
                    max="120"
                    bind:value={dailyGoalMinutes}
                    class="w-full text-xl font-bold text-sage bg-transparent focus:outline-none"
                />
                <span class="text-base text-slate/70 shrink-0">นาที / วัน</span>
            </div>
            <button
                type="button"
                on:click={saveGoal}
                disabled={goalSaving}
                class="min-h-12 px-6 rounded-xl bg-sage text-white text-base font-semibold shadow-sm hover:bg-sage/90 active:scale-95 disabled:opacity-50"
            >
                {goalSaving ? "กำลังบันทึก…" : "บันทึกเป้า"}
            </button>
        </div>
    </section>

    <!-- Telegram Reminder Info Card -->
    <section class="bg-white rounded-3xl shadow-sm border border-sage/20 p-6 space-y-2.5">
        <h2 class="text-xl font-semibold text-slate">🔔 แจ้งเตือนผ่าน Telegram แม่ญา</h2>
        <p class="text-base text-slate/75 leading-relaxed">
            ระบบจะส่งข้อความเตือนเบาๆ ผ่านบอท <strong>@anunya_hermes_bot</strong> ทุกวันเวลา <strong>19:30 น.</strong> เฉพาะวันที่ยังไม่ได้นั่งสมาธิ (ถ้านั่งแล้วจะไม่ส่งรบกวน)
        </p>
        <p class="text-sm text-sage/90 bg-sage/10 rounded-2xl px-4 py-3">
            💡 แม่ญาสามารถพิมพ์บอกใน Telegram ได้เลย เช่น <strong>“นั่งสมาธิ 15 นาที”</strong> ข้อมูลจะบันทึกขึ้นที่นี่และบนแดชบอร์ดให้อัตโนมัติ
        </p>
    </section>

    <!-- Profile Card -->
    <section class="bg-white rounded-3xl shadow-sm border border-earth/20 p-6 space-y-5">
        <h2 class="text-xl font-semibold text-slate">👤 ตั้งค่าโปรไฟล์</h2>

        {#if message}
            <div
                transition:fade
                class="p-3.5 rounded-2xl text-base {messageType === 'success'
                    ? 'bg-green-50 text-green-700 border border-green-200'
                    : 'bg-red-50 text-red-700 border border-red-200'}"
            >
                {message}
            </div>
        {/if}

        <form on:submit={handleSubmit} class="space-y-5">
            <!-- Avatar Upload -->
            <div class="flex flex-col items-center space-y-3">
                <div
                    class="relative w-28 h-28 rounded-full overflow-hidden bg-cream ring-4 ring-sage/15 shadow-md group"
                >
                    {#if previewUrl}
                        <img
                            src={previewUrl}
                            alt="รูปโปรไฟล์"
                            class="w-full h-full object-cover"
                        />
                    {:else}
                        <div class="w-full h-full flex items-center justify-center text-4xl">
                            👤
                        </div>
                    {/if}

                    <label
                        class="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                        <span class="text-white text-sm font-medium">เปลี่ยนรูป</span>
                        <input
                            type="file"
                            name="avatar"
                            accept="image/*"
                            class="hidden"
                            on:change={handleFileChange}
                        />
                    </label>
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

            <!-- Display Name -->
            <div>
                <label
                    for="displayName"
                    class="block text-base font-medium text-slate mb-1.5"
                >
                    ชื่อที่แสดง
                </label>
                <input
                    type="text"
                    id="displayName"
                    name="displayName"
                    value={data.profile.displayName || ""}
                    class="w-full px-4 py-3 text-base rounded-xl border border-earth/30 bg-cream/40 focus:bg-white focus:ring-2 focus:ring-sage focus:border-sage outline-none transition-all"
                    placeholder="เช่น แม่ญา"
                />
            </div>

            <!-- Bio -->
            <div>
                <label
                    for="bio"
                    class="block text-base font-medium text-slate mb-1.5"
                >
                    บันทึกสั้นๆ เกี่ยวกับตัวฉัน
                </label>
                <textarea
                    id="bio"
                    name="bio"
                    rows="3"
                    class="w-full px-4 py-3 text-base rounded-xl border border-earth/30 bg-cream/40 focus:bg-white focus:ring-2 focus:ring-sage focus:border-sage outline-none transition-all resize-none"
                    placeholder="ตั้งใจฝึกสมาธิให้ใจสงบทุกวัน…"
                >{data.profile.bio || ""}</textarea>
            </div>

            <button
                type="submit"
                disabled={loading}
                class="w-full min-h-12 py-3 px-4 bg-sage text-white rounded-full text-lg font-medium shadow-md hover:bg-sage/90 active:scale-[0.98] transition-all disabled:opacity-50"
            >
                {loading ? "กำลังบันทึก…" : "บันทึกโปรไฟล์"}
            </button>
        </form>
    </section>
</div>
