import { env } from '$env/dynamic/private';

export interface MeditationTelegramNotice {
    durationMinutes: number;
    todayMinutes: number;
    streakDays: number;
    dailyGoalMinutes: number;
}

/**
 * Sends a brief warm Thai confirmation to Ya's Telegram chat via
 * @anunya_hermes_bot when she logs a meditation session from the web app.
 * No-ops safely if TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is unset.
 */
export async function notifyYaMeditationLogged(notice: MeditationTelegramNotice): Promise<void> {
    const token = env.TELEGRAM_BOT_TOKEN?.trim();
    const chatId = env.TELEGRAM_CHAT_ID?.trim();
    if (!token || !chatId) return;

    const goalReached = notice.todayMinutes >= notice.dailyGoalMinutes;
    const streakPart =
        notice.streakDays > 0 ? ` · ต่อเนื่อง ${notice.streakDays} วัน` : '';
    const goalPart = goalReached ? ' ครบเป้าวันนี้แล้ว 🌿' : '';
    const text = `สาธุค่ะแม่ญา 🧘 บันทึกนั่งสมาธิ ${notice.durationMinutes} นาทีเรียบร้อย (วันนี้รวม ${notice.todayMinutes} นาที${streakPart})${goalPart}`;

    try {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text,
                disable_notification: false,
            }),
            signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) {
            console.error(`Telegram notify HTTP ${res.status}`);
        }
    } catch (e) {
        console.error('Telegram notify failed:', e);
    }
}
