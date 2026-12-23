import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { profiles } from '$lib/server/schema';
import { eq } from 'drizzle-orm';
import { saveUpload } from '$lib/server/storage';
import { validateImageUpload } from '$lib/server/upload';

const MAX_DISPLAY_NAME_LENGTH = 50;
const MAX_BIO_LENGTH = 500;

export async function POST({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const formData = await request.formData();
        const displayName = ((formData.get('displayName') as string) || '').trim();
        const bio = ((formData.get('bio') as string) || '').trim();
        const avatarFile = formData.get('avatar') as File | null;

        if (displayName.length > MAX_DISPLAY_NAME_LENGTH) {
            return json({ error: `Display name must be ${MAX_DISPLAY_NAME_LENGTH} characters or fewer` }, { status: 400 });
        }
        if (bio.length > MAX_BIO_LENGTH) {
            return json({ error: `Bio must be ${MAX_BIO_LENGTH} characters or fewer` }, { status: 400 });
        }

        const updateData: Record<string, string> = {};
        if (displayName) updateData.displayName = displayName;
        if (bio) updateData.bio = bio;

        if (avatarFile && avatarFile.size > 0) {
            const { buffer, ext } = await validateImageUpload(avatarFile);
            const fileName = `${locals.user.id}-${Date.now()}.${ext}`;
            updateData.avatarUrl = await saveUpload('avatars', fileName, buffer);
        }

        await db.update(profiles)
            .set(updateData)
            .where(eq(profiles.userId, locals.user.id));

        return json({ success: true, avatarUrl: updateData.avatarUrl });
    } catch (e) {
        console.error('Profile update error:', e);
        const message = e instanceof Error ? e.message : 'Failed to update profile';
        return json({ error: message }, { status: 500 });
    }
}
