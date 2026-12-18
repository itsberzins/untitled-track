// The built-in Supabase email contains the hashed one-time token in its "token" parameter.
export function readSignInLink(value: string, projectUrl: string): string {
    let link: URL;
    try {
        link = new URL(value.trim());
    } catch {
        throw new Error('Paste the complete sign-in link from your email.');
    }
    const token = link.searchParams.get('token');
    if (link.origin !== new URL(projectUrl).origin ||
        link.pathname !== '/auth/v1/verify' || link.username || link.password ||
        link.searchParams.get('type') !== 'magiclink' || !token) {
        throw new Error('Copy the sign-in link from the latest email and paste it here.');
    }
    return token;
}
