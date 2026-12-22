// Greetings for friends, matched on this device from the username they type. Nothing is recorded or sent.
export const friendKey = async (user) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`catastrophe:${user.trim().toLowerCase()}`)))].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
// The special effect for a game, if either player has one.
export const findEffect = async (players, list) => { for (const p of players) { const f = p && list[await friendKey(p)]; if (f?.effect) return f.effect; } return null; };
export const findFriend = async (user, list) => (user ? list[await friendKey(user)] ?? null : null);
