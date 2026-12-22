// Add a greeting for a friend: node tools/friend.mjs <username> "What the cat says" [mood]
// Only a scrambled form of the username is stored. Then run tools/words.mjs so the voice knows any new words.
import { readFileSync, writeFileSync } from 'node:fs';
import { friendKey } from '../site/js/friends.js';
const [user, line, mood = 'brilliant'] = process.argv.slice(2), f = new URL('../site/data/friends.json', import.meta.url);
if (!user || !line) { console.error('Usage: node tools/friend.mjs <username> "What the cat says" [mood]'); process.exit(1); }
const all = JSON.parse(readFileSync(f)); const key = await friendKey(user); all[key] = { ...all[key], line, mood }; writeFileSync(f, JSON.stringify(all, null, 1)); console.log(`Saved. ${Object.keys(all).length} friend(s).`);
