import { redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';

export function load() {
    if (env.ALLOW_SIGNUP === 'false') {
        throw redirect(302, '/login');
    }
    return {};
}
