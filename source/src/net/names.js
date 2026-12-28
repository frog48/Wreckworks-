// What a username may be. The game uses this to say what is wrong while somebody types; the server uses the same file to decide.
export const NAME_MIN = 3, NAME_MAX = 16;
/** the administrators. Each signs in with a key that only the server's own settings hold, under the name in `env` */
export const ADMINS = [{ id: 'frog', name: 'frog', env: 'FROG_KEY' }, { id: 'keeli', name: 'Keeli', env: 'KEELI_KEY' }];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g' };
/** two names that look the same to a person count as one: case, separators, and 0/O or 1/l/I make no difference */
export const nameKey = s => String(s).toLowerCase().replace(/[_-]/g, '').replace(/0/g, 'o').replace(/[1l]/g, 'i');
const read = s => String(s).toLowerCase().replace(/[_-]/g, '').replace(/[0-9]/g, c => LEET[c] ?? c), bare = s => String(s).toLowerCase().replace(/[^a-z]/g, '');
const RUDE = /f+u+c+k|f+u+k+e*r|s+h+i+t(?!ak|ake)|n+i+g+(?:e+r|a|g)|f+a+g+(?:o+t|s?$)|c+u+n+t|r+e+t+a+r+d|n+a+z+i|h+i+t+l+e+r|(?<![gdt]|sc|t)r+a+p+(?:e(?!z)|ist)|p+e+n+i+s|v+a+g+i+n|b+i+t+c+h|w+h+o+r+e|s+l+u+t(?!s?ky)|p+u+s+s+y|a+s+s+h+o+l|d+i+c+k(?!en|ins)|(?<!pea|han|bab|hay|gam|shuttle)c+o+c+k(?!tail|pit|er|atoo|roach)|(?<!s|to|r)p+e+d+o(?!m)|p+o+r+n|j+i+z+z|k+i+k+e|c+h+i+n+k|t+r+a+n+n+y|(?<!ra|rac|ty|co)c+o+o+n(?!ey)|k+k+k|m+o+l+e+s+t|w+a+n+k|t+w+a+t|b+o+o+b|d+i+l+d+o|h+e+i+l|k+y+s$|r+a+c+i+s+t/;
/** words that would make somebody look like the people who run the game */
const POWER = /admin|administrator|moderator|^mods?$|^gm$|gamemaster|developer|^dev(?:team)?$|^staff|staff$|official|wreckworks|^owner$|gameowner|^system$|^server$|^support$|helpdesk|anthropic/;
const PLAIN = /^(?:you|me|player|driver|guest|computer|anonymous|nobody|everyone|everybody|unknown|null|undefined|none|bot)$/;
/** frog, and names dressed up to pass for him. Froggy, bullfrog and frogger are ordinary names */
const FROG = /^(?:the|real|its?|iam|im|mr|sir|true|og|only|not|a|x+|z+|i+)*f+r+o+[gq]+(?:s|dev|real|og|yt|tv|hd|x+|z+|i+|alt|main|two|jr)*$/;
/** Keeli the same way. Kelly, Keely and Keeley are ordinary names */
const KEELI = /^(?:the|real|its?|iam|im|ms|miss|mrs|true|og|only|not|a|x+|z+)*k+e{2,}l+i+(?:s|dev|real|og|yt|tv|hd|x+|z+|alt|main|two|jr)*$/, KEELK = /^(?:the|reai|its?|iam|im|ms|miss|mrs|true|og|oniy|not|a|x+|z+)*ke{2,}i{2,}(?:s|dev|reai|og|yt|tv|hd|x+|z+|ait|main|two|jr)*$/;
export const TEXT = {
  short: `Use at least ${NAME_MIN} characters.`, long: `Use ${NAME_MAX} characters or fewer.`, chars: 'Use letters, numbers, _ and - only.', letter: 'Use at least one letter.', edge: 'Start and end with a letter or number.', rude: 'That name is not allowed. Pick something everybody can read.', power: 'That name could be mistaken for somebody who runs the game. Pick a different one.', frog: 'That username is reserved. Pick a different one.', plain: 'Pick a name that is your own.',
  taken: 'That username is unavailable. Somebody else has it, or one that looks the same.', slow: 'Too many tries. Wait a minute and try again.', key: 'That is not the right key.', nokey: 'The admin key has not been set up on the server yet.', fixed: 'An admin account keeps its name.', none: 'Pick a username first.', code: 'No username has that recovery code.', down: 'The game server is not answering. Check your internet connection and try again.', bad: 'That did not work. Try again.',
};
/** null when the name is fine, otherwise the reason (a key of TEXT) */
export function badName(s) {
  if (typeof s !== 'string') return 'short'; if (/[^A-Za-z0-9_-]/.test(s)) return 'chars'; if (s.length < NAME_MIN) return 'short'; if (s.length > NAME_MAX) return 'long'; if (!/[A-Za-z]/.test(s)) return 'letter'; if (/^[_-]|[_-]$/.test(s)) return 'edge';
  const k = read(s), b = bare(s), i = nameKey(s); if (FROG.test(k) || FROG.test(b) || FROG.test(k.replace(/i/g, '')) || KEELI.test(k) || KEELI.test(b) || KEELK.test(i)) return 'frog'; if (RUDE.test(k) || RUDE.test(b)) return 'rude'; if (POWER.test(k) || POWER.test(b) || POWER.test(i)) return 'power'; if (PLAIN.test(b)) return 'plain'; return null;
}
