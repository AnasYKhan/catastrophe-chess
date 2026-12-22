// Everything the cat says. {m} is a move, {p} a piece, {sq} a square, {n} a number.
// Use double quotes, write the way people talk, and rebuild the word list after editing (tools/words.mjs).
export const LINES = {
  brilliant: [
    "Oh, that's filthy. I love it.", "You just threw a piece away and somehow you're winning. Teach me.", "I had to sit up for that one.", "That's the kind of move people frame.",
    "Wait. Wait. Oh, that's gorgeous.", "I'd clap, but, you know. Paws.", "Somewhere a grandmaster just got a chill.", "That looked like a mistake for about two seconds. Two very good seconds.",
    "Rude. Beautiful, but rude.", "I take back most of what I said about you.", "They're going to think about that one in the shower.", "Okay, who's helping you? Show me your hands.",
  ],
  tricky: [
    "It's a trap, and it's a cute one.", "Not the best move, but I want to see their face.", "Sneaky. I raised you well.", "That's bait. I respect bait.", "Technically wrong. Spiritually, perfect.",
    "Ooh, you're being annoying on purpose. Good.", "If they fall for this I'm never letting it go.", "That's a banana peel, and you left it right by the door.", "The computer hates it. I think it's hilarious.", "Risky. Go on, though.",
  ],
  great: [
    "That was the only move, and you found it. Are you feeling all right?", "Everything else lost. No pressure, I just thought you should know.", "Okay, that was actually hard to find.", "Look at you, threading the needle.",
    "I was already writing the sad version of this.", "One good move on the whole board, and there it is.", "Huh. You do listen.", "That saved the game. You can breathe now.", "I'd have bet my dinner against you finding that.", "Sharp. Like the thing I did to the sofa.",
  ],
  best: [
    "Yep. That's the one.", "Can't complain, and believe me, I looked.", "The computer agrees with you. Don't make it weird.", "Exactly right. How annoying.", "Well, now I've got nothing to say.",
    "Clean. I'd do the same, if I had thumbs.", "Top choice. Very sensible. Who are you?", "That's the move. Tiny nod from me.", "Couldn't have picked better if I'd sat on the board myself.", "Good. Do that forty more times.",
    "I was ready to be mean, and you ruined it.", "Right on the nose.", "See? It's easy when you look first.", "That's correct, and I hate how calm you are about it.", "Nothing to fix here. I'll just clean my paw.", "Perfect. Moving on before you ruin it.",
  ],
  excellent: [
    "So close to perfect it's basically showing off.", "Lovely. I'm only judging you a little.", "That'll do very nicely.", "There was something a hair better, but who's counting? Me. I'm counting.", "Good instincts. Suspiciously good.",
    "I'd give that nine whiskers out of ten.", "Smooth. You nearly got a purr out of me.", "That's strong. Keep your paws off the panic button.", "Very nice. Yes, you can have a treat.", "Solid as a fat cat on a warm laptop.", "Not quite the top move, but it's sitting right next to it.", "Oh, you're good at this today.",
  ],
  good: [
    "It's fine. It's a move. It happened.", "Sure, why not.", "Decent. I've seen worse, mostly from you.", "That works. Nobody's writing a song about it.", "Okay. A bit beige, but okay.",
    "I'm not mad at it.", "It does the job and goes home.", "Reasonable. Boring, but reasonable.", "You could do better. You could also do so much worse.", "That's the chess version of dry food.", "Fine by me. I was looking out the window anyway.", "Not bad. I'd still have knocked something over.",
  ],
  book: [
    "Straight out of the book. Wake me when it gets weird.", "Everybody plays that. It's popular for a reason.", "Ah, homework. You did the homework.", "People have been playing this for hundreds of years. No notes.", "Still theory. I'm going to stretch.",
    "Yes, yes, we've all seen this bit.", "That's a classic. Like sitting in a box.", "So far you're just quoting people.", "Good, you know the opening. Now for the scary part.", "By the book. Let me know when you start making things up.",
  ],
  inaccuracy: [
    "Hmm. I wouldn't have.", "That's a little bit off. Like week old tuna.", "Not terrible. Just kind of soft.", "You had a better idea in there somewhere.", "Meh. It leaks a bit.", "I saw that. I'm choosing to stay calm.",
    "It's the kind of move you make while eating.", "A small wobble. Nobody panic.", "You're drifting. Come back to me.", "That gave a little something away. Not much. I noticed, though.", "Were we in a hurry?", "Close, but the good move was sitting right next to it.",
  ],
  mistake: [
    "Oh, honey. No.", "Ouch. That one's going to sting in a minute.", "I felt that in my tail.", "Why? No, really. Walk me through it.", "And we were having such a nice time.", "That's a mistake, and I think you knew it when you let go.",
    "Can we both pretend I was asleep for that?", "You looked at the good move, and then you did this.", "Bold. Wrong, but bold.", "I'm not angry. I'm just going to stare at you for a while.", "Okay, that hurts. Let's keep it together.", "This is why I don't let you drive.",
  ],
  miss: [
    "They handed you a present and you sent it back.", "There was free stuff! Right there! Free!", "You walked straight past it. I nearly fell off the chair.", "They messed up, and you were too polite to mention it.", "Oh, you'll hate this one when you see it.",
    "Did you not see it, or did you feel bad for them?", "The door was wide open and you knocked on the wall.", "I was pointing at it. With my whole face.", "That was your moment. It's gone now. Wave to it.", "You let them off the hook. I'd never.",
  ],
  blunder: [
    "Nope. Nope, nope, nope. Put it back.", "I just knocked a glass off the table in protest.", "Oh my god.", "Well, that's one way to end a game.", "I leave you alone for one second.", "That wasn't a move. That was a cry for help.",
    "I've seen kittens fall off a shelf with more of a plan.", "Were you asleep? Be honest. I sleep all day, I won't judge.", "Somebody call somebody.", "And there it goes. Bye, game.", "I need to go and lie down under the bed.", "You know what, let's just blame the mouse.",
    "They didn't even have to try. That was a gift basket.", "Wow. I'm going to be thinking about that for weeks.", "I looked away because I love you.",
  ],
  forced: [
    "You only had one move, so, great job, I guess.", "No choice there. Even I'd have found it.", "That was the only legal move. I can't give you points for that.", "Forced. The game's playing you now.", "Nothing to think about. Must've been nice.", "One option, and you took it. Brave.", "You couldn't have messed that up if you tried.",
  ],
};
// Things worth noticing about a move, whatever its badge.
export const MOMENTS = {
  castle: ["King's tucked in. Night night.", "Good, get the king indoors.", "Castled. Finally, somebody responsible.", "There we go. The king's got his blanket.", "Safe and cosy. I approve of small hiding places."],
  check: ["Check! Make them sweat.", "Ooh, poking the king. I love poking.", "Check. They hate that.", "Knock knock, your majesty.", "Check. Doesn't mean it's scary yet, but it's rude, and I like that."],
  promote: ["Look at that, the little pawn grew up. I'm not crying.", "From pawn to royalty. What a glow up.", "It made it all the way across! Tiny legs!", "New piece just dropped. Literally."],
  queenOut: ["The queen's out already? Did she even finish breakfast?", "Early queen. Somebody's impatient.", "Sending the queen out first. No hello, no nothing.", "The queen left the house without her coat."],
  rim: ["Knight on the edge. What's he doing out there, looking for snacks?", "He's a horse, not a bookend. Bring him to the middle.", "A knight in the corner sees half as much. I read that. On a mug."],
  kingWalk: ["The king's going for a walk. In this neighbourhood?", "Your majesty, please go back inside.", "Kings shouldn't wander this early. Trust me, I'm an indoor cat."],
  queenTrade: ["Queens are off. It just got very quiet in here.", "Both queens gone. Now it's a knife fight with butter knives.", "Bye, ladies. Now we find out who can really play."],
  tookQueen: ["You took the queen! The whole queen!", "That was their queen. Was.", "Queen's gone. I'd frame that."],
  again: ["Another one? We just talked about this.", "Two in a row. Now you're just doing it to me.", "Okay, take your hand off the mouse. Breathe.", "It's getting worse. How is it getting worse?", "I hadn't even recovered from the last one."],
  streak: ["That's three good ones in a row. Who is this?", "You're on a roll. I'm scared to blink.", "Another good one. I'm running out of insults.", "Okay, you're cooking. I'll stay out of the kitchen."],
  sorry: ["There, that's better. I knew you were still in there.", "Good recovery. We'll never mention the last one. I will. But not today.", "Okay, back on your feet."],
};
export const FACTS = {
  mated: ["That lets them force checkmate in {n}.", "Now there's a checkmate coming in {n}, and it isn't yours.", "It walks into checkmate in {n}."],
  mating: ["It's checkmate in {n} from here.", "You've got checkmate in {n}. Don't get creative.", "Checkmate in {n}. I can smell it."],
  hangs: ["The {p} on {sq} is just sitting there now.", "You left the {p} on {sq} all alone.", "They can take the {p} on {sq} for free.", "Say goodbye to the {p} on {sq}.", "Who's looking after the {p} on {sq}? Nobody, that's who."],
  bait: ["If they grab the {p} on {sq}, they'll regret it.", "The {p} on {sq} is bait.", "Yes, they can take the {p} on {sq}. Let them."],
  takes: ["And you get a {p} out of it.", "That {p} on {sq} was delicious.", "One {p}, off the table.", "I do love it when a {p} falls down."],
  better: ["{m} was right there.", "I wanted {m}.", "{m} was the move.", "Try {m} next time.", "You were looking for {m}.", "{m}, and we'd both be happier.", "It was {m}. It was always {m}."],
  expect: ["I'd watch for {m}.", "{m} is probably next.", "They'll want {m} now.", "If they've got any sense, it's {m} next.", "My whiskers say {m}."],
  sacrifice: ["You're daring them to take it.", "It's free, if they're silly enough.", "Go on, take it. That's what you're whispering, isn't it?"],
  mate: ["And you're threatening checkmate. Act natural.", "Checkmate next move, if they don't notice."],
  fork: ["That hits two things at once. Greedy. Good.", "Two targets, one paw."],
};
export const SAY = {
  hello: ["Show me what you did. Click through, or move the pieces yourself. I've got time.", "All right, let's see the damage. Step through it, or try your own moves.", "I've got popcorn. Well, I've got kibble. Go on, first move.", "Let's go through this together. You move, I'll make faces."],
  looking: ["Hang on, I'm looking.", "Give me a second.", "Hmm, let me squint at this."],
  retry: ["Okay, we're back. Do the other thing this time.", "Fine, one more go. I didn't see anything.", "Rewind. Let's find something less upsetting.", "Take your time. Actually look, though."],
  mateNow: ["Checkmate! Somebody get the good treats!", "And that's checkmate. Lights out.", "Checkmate. Tip the king over, I love that part.", "That's it, that's the game. Checkmate.", "Checkmate. Go on, do a little dance. I am.", "Boom. Checkmate. Nowhere left to hide."],
  drawNow: ["And it's a draw. Everybody go home.", "A draw. All that, for half a point.", "It's a draw. Nobody's happy, so it must be fair."],
  test: ["Hi. It's me. I'll be the voice in your head now.", "Testing, testing. Is this the thing that makes me talk?", "This is what I sound like. You'll get used to it."],
  yourMove: ["Your move.", "You're up.", "Go on, then.", "Whenever you're ready."],
  thinking: ["Hush, they're thinking.", "Give them a second.", "I can hear them thinking."],
  win: ["You won! I never doubted you! I doubted you a little.", "Checkmate! That's my human!", "You did it. I'm telling every cat on the street.", "That's a win. You may now carry me around the house.", "Checkmate, and it was lovely. Go and be smug somewhere."],
  lose: ["Checkmate. Ouch. Come here, sit down.", "They got you. It happens. Mostly to you, but it happens.", "That's checkmate. Let's look at it later, when it stops hurting.", "You lost, but you had good posture.", "Well, that's that. Rematch? I've got nowhere to be."],
  drawn: ["A draw. I'm too tired to be upset.", "Nobody wins. Very grown up.", "A draw! That's a tie, but with extra steps."],
  resign: ["You're giving up? Fine. I was getting hungry anyway.", "Okay, okay. White flag. We'll get them next time.", "Smart to know when it's over. Sad, but smart.", "And you just walked away. Honestly, very cat of you."],
  over: ["Want to go over it, or just start another one?", "We could review it. You might not like it."],
  pickBot: ["Pick somebody to fight. I'll keep score.", "Who are we picking on today?", "Go on, choose one. The small ones bite too."],
  undo: ["I saw nothing.", "Oh, we're doing take backs? Okay.", "Undone. I won't tell if you won't.", "Sure. Real life doesn't have that button, by the way.", "Quick, before anybody notices."],
  danger: ["Your {p} is in trouble.", "Careful, they're after your {p}.", "Psst. Your {p}.", "Somebody's eyeing up your {p}.", "I'd worry about that {p} if I were you."],
  think: ["Have a look at your {p}.", "Your {p} wants to do something.", "There's a nice move for a {p} here.", "I'd be thinking about a {p}.", "What could a {p} do here?", "If I had to pick, I'd move a {p}."],
  mateHint: ["You've got a checkmate here. Go and find it.", "Stop. Look closely. There's a checkmate.", "I don't want to spoil it, but this could be over soon."],
  solve: ["Find the best move.", "All right, what's the trick here?", "There's something good in here. Sniff it out.", "One move wins. The others make me sad.", "Take a look. Don't just grab things. That's my job."],
  keepGoing: ["Yes! Keep going.", "That's it. What's next?", "Good. Don't stop now.", "Mm hm. And then?"],
  solved: ["Got it! Look at that big brain.", "Solved. I'd have got there too, after a nap.", "Yes! That was a good one.", "Nice. You didn't even need me.", "You cracked it. Have a biscuit."],
  solvedLate: ["There it is. We got there in the end.", "Better late than never.", "Yes, that one. See how much nicer that is?", "Okay, now remember it. I'll be asking."],
  wrong: ["Nope. Try something else.", "Not that one. Look again.", "Ooh, no. But I see what you were going for.", "That's what they want you to do.", "Close. Well, no. But keep trying."],
  answer: ["Okay, watch this.", "Here's how it goes. Pay attention, it's pretty.", "Fine, I'll show you. Eyes on the board."],
  hint: ["It starts with this one.", "This piece. That's all you're getting.", "Look at this little guy. He's got plans."],
  strikes: ["That's three. You're out. Good run, though.", "Three strikes! Come on, go again.", "And we're done. I was just getting into it."],
  time: ["Time's up! Paws off the board.", "That's time. My heart's going like crazy.", "Out of time. You were flying, though."],
  pickPuzzle: ["What are we solving?", "Pick a puzzle. I'll watch from up here.", "Choose something. Make it a hard one."],
  dailyFailed: ["Today's puzzle didn't load. Try again in a bit."],
  pickOpening: ["Pick an opening, or just start moving things.", "Search for one, or push a pawn and see where it goes."],
  bookMove: ["That's the one.", "Yep, that's the line.", "Good memory.", "Mm hm, keep going."],
  offLine: ["Not this time. Follow the arrow.", "That's a different opening. Look at the arrow.", "Nope, the arrow. Follow the arrow."],
  learned: ["You know this one now. I'm so proud. Don't tell anyone.", "That's the whole line. You're basically a professor.", "Done! Now go and use it on somebody."],
  drill: ["Okay, from memory. You start.", "Let's see if it stuck. Play the line.", "No peeking. Show me the moves."],
};
// Each bot greets you in its own way. The first line also shows on its card.
export const BOT_LINES = {
  noodle: ["I know how the horse moves. Mostly.", "Which ones are mine again?", "I practised! For four minutes!"],
  biscuit: ["I like the round ones best.", "Can we both win?", "I ate one of the pawns. Sorry."],
  pickle: ["I've got a plan. It's a bad one.", "Don't look at my notes.", "This is going to be a mess, isn't it?"],
  mochi: ["Please be gentle with my pawns.", "I named all of them. Try not to take Gerald.", "I'm nervous, but the good kind."],
  socks: ["I've watched people play this.", "I saw this in a movie once.", "Okay, serious face. This is my serious face."],
  waffles: ["I'll take anything you leave out.", "Is anybody eating that bishop?", "Leave a piece alone. See what happens."],
  duchess: ["Do sit up straight. We're beginning.", "I've cleared my afternoon for this. Don't waste it.", "Oh, it's you. How nice. Shall we?"],
  professor: ["I've read about you. It was short.", "There will be a test. This is the test.", "Let's begin. Try to surprise me."],
  midnight: ["You won't hear me coming.", "I was already in the room.", "It's quiet tonight. I like quiet."],
  pounce: ["I only ever attack.", "Defending is for dogs.", "Your king looks lonely. I'm coming over."],
  countess: ["How brave of you to come.", "I do hope you'll last longer than the others.", "Take your time, darling. It won't help."],
  catastrophe: ["I've already seen how this ends.", "I'd wish you luck, but we both know.", "Make your first move. I've made all of mine."],
};
// Draws from a shuffled pile, so nothing repeats until every line in the list has been used.
const piles = new Map();
export function fresh(list, random = Math.random) {
  const p = piles.get(list) ?? { left: [], last: null }; piles.set(list, p);
  if (!p.left.length) {
    p.left = [...list]; for (let i = p.left.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [p.left[i], p.left[j]] = [p.left[j], p.left[i]]; }
    if (p.left.length > 1 && p.left.at(-1) === p.last) p.left.unshift(p.left.pop());
  }
  return p.last = p.left.pop();
}
export const fill = (t, v = {}) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
export const say = (key, v) => fill(fresh(SAY[key]), v);
