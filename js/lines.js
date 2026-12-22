// Everything the cat says. {m} is a move, {p} {a} {b} pieces, {sq} a square, {n} a number, {w} what is won or lost.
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
  // What went wrong. {m} is the reply that punishes it, {w} is what it costs.
  mated: ["That lets them force checkmate in {n}, starting with {m}.", "Now there's a checkmate coming in {n}, and it isn't yours. It starts with {m}.", "It walks into checkmate in {n}. Watch {m}."],
  mated1: ["And now {m} is checkmate. Next move. Just like that.", "They've got checkmate right now. {m}.", "That walks straight into {m}. Checkmate."],
  badCapture: ["You can't keep it, though. {m} takes right back.", "Looks free, isn't free. {m} takes back and you're behind.", "That was guarded. {m}, and it costs more than you won."],
  walkedInto: ["{m} just takes it.", "You put the {a} where they can grab it. {m}.", "That square's covered. {m} wins the {a}."],
  unguarded: ["That {p} was guarding the {a} on {sq}. Now {m} takes it.", "The {a} on {sq} needed that {p}. {m} picks it up.", "You moved the bodyguard. {m} takes the {a} on {sq}."],
  ignored: ["Your {a} on {sq} was already under attack, and it still is. {m} takes it.", "You forgot about the {a} on {sq}. They won't. {m}.", "The {a} on {sq} was asking for help. {m} takes it."],
  hangs: ["The {a} on {sq} is just sitting there now. {m} takes it.", "Now {m} wins the {a}.", "Who's looking after the {a} on {sq}? Nobody, that's who. {m}."],
  allows_fork: ["Now {m} forks your {a} and your {b}.", "{m} hits the {a} and the {b} at the same time. You only get to save one.", "It lets in {m}, and that's a fork. {a} and {b}, both at once."],
  allows_skewer: ["{m} skewers you. The {a} has to move, and the {b} is behind it.", "Now {m} lines up your {a} and your {b}."],
  allows_pin: ["{m} pins your {a} to the {b}, and it can't move.", "After {m} your {a} is stuck in front of the {b}."],
  allows_discovered: ["{m} steps aside and their {p} hits your {a}.", "There's a {p} hiding behind that. {m} opens it up on your {a}."],
  allows_discoveredCheck: ["{m} is a check from the piece behind it. Those hurt.", "{m} opens up a check, and the piece that moved gets a free turn."],
  allows_trap: ["{m} traps your {a}. It's got nowhere to go.", "After {m} your {a} can't get out."],
  allows_mateThreat: ["{m} threatens checkmate, and you'd have to drop everything.", "Then {m}, and suddenly you're the one running."],
  loses: ["It costs you {w} after {m}.", "{m}, and a few moves later you're down {w}.", "They get {w} out of this, starting with {m}."],
  passive: ["It lets them take over with {m}.", "{m} is really annoying now.", "Now they get to play {m}, and it stings."],
  // The better move, and what it would have done.
  better: ["{m} was right there.", "I wanted {m}.", "{m} was the move.", "You were looking for {m}.", "It was {m}. It was always {m}."],
  b_checkmate: ["{m} was checkmate. Actual checkmate.", "You had {m}, and that's checkmate. I need a minute."],
  b_mating: ["{m} forces checkmate in {n}.", "{m} was checkmate in {n}."],
  b_fork: ["{m} forks the {a} and the {b}.", "I wanted {m}, hitting the {a} and the {b} together."],
  b_skewer: ["{m} skewers the {a}, and you win the {b} behind it.", "{m} lines up the {a} and the {b}."],
  b_pin: ["{m} pins the {a} to the {b}.", "{m} would've stuck that {a} to the {b}."],
  b_discovered: ["{m} opens up your {p} on their {a}.", "{m} steps out of the way and your {p} hits the {a}."],
  b_discoveredCheck: ["{m} opens a check from behind. So mean. So good."],
  b_free: ["{m} just takes the {a}. For free.", "There was a free {a} on {sq}. {m}."],
  b_goodTrade: ["{m} gives a {p} and gets a {a}. That's shopping."],
  b_mateThreat: ["{m} threatens checkmate and keeps them busy."],
  b_trap: ["{m} traps the {a}. It can't get out.", "{m}, and that {a} is never going home."],
  b_save: ["{m} looks after the {a} that was in trouble.", "{m} saves your {a}."],
  b_attack: ["{m} goes after the {a} on {sq}.", "{m} bothers the {a} on {sq}, and they'd have to deal with it."],
  b_castle: ["{m} gets the king safe first.", "You could've just tucked the king in with {m}."],
  b_develop: ["{m} brings another piece out.", "{m} gets that {p} off the bench."],
  b_centre: ["{m} grabs some of the middle.", "{m} fights for the centre."],
  b_wins: ["{m} wins {w} by force.", "{m} picks up {w} in a few moves."],
  // What a good move does.
  g_mating: ["It's checkmate in {n} from here.", "You've got checkmate in {n}. Don't get creative.", "Checkmate in {n}. I can smell it."],
  g_fork: ["That's a fork. The {a} and the {b}, both at once.", "You're hitting the {a} and the {b}. They can only save one."],
  g_skewer: ["That skewers the {a}, and the {b} is right behind it."],
  g_pin: ["Now their {a} is pinned to the {b}.", "That {a} can't move without losing the {b}. Lovely pin."],
  g_discovered: ["You opened up the {p} behind it, and now the {a} is in trouble."],
  g_discoveredCheck: ["A check from the piece behind. Sneaky."],
  g_free: ["Free {a}. Thank you very much.", "Nobody was guarding that {a}.", "One {a}, on the house."],
  g_goodTrade: ["A {p} for a {a}. I'll take that deal every time.", "You gave a {p} and got a {a}. Bargain."],
  g_mateThreat: ["And you're threatening {m}. That's checkmate.", "If they fall asleep, {m} is checkmate."],
  g_trap: ["That {a} has nowhere to go now.", "You've trapped the {a} on {sq}."],
  g_save: ["Good, the {a} was in trouble.", "And you noticed they were after your {a}."],
  g_attack: ["Now the {a} on {sq} has to do something.", "That puts a bit of pressure on the {a} on {sq}."],
  g_trade: ["Swapping pieces. Fair enough."],
  g_passed: ["That pawn's got nobody in front of it. Run, little guy.", "Passed pawn. I'd be nervous if I were them."],
  g_develop: ["Another {p} out of bed.", "Good, everybody gets to play."],
  g_centre: ["You get a nice bit of the middle.", "The middle of the board. Best spot on the sofa."],
  g_openFile: ["That rook's got a clear view now.", "A rook on an open file is a happy rook."],
  g_kingActive: ["In an endgame the king's allowed out. Good.", "Yes, bring the king. He's strong now."],
  g_wins: ["That wins {w}.", "You're coming out of this with {w}."],
  bait: ["If they grab the {a} on {sq}, they'll regret it.", "The {a} on {sq} is bait.", "Yes, they can take the {a} on {sq}. Let them."],
  expect: ["I'd watch for {m}.", "{m} is probably next.", "They'll want {m} now.", "My whiskers say {m}."],
  sacrifice: ["You're daring them to take it.", "It's free, if they're silly enough.", "Go on, take it. That's what you're whispering, isn't it?"],
  mate: ["And you're threatening checkmate. Act natural.", "Checkmate next move, if they don't notice."],
  fork: ["That hits two things at once. Greedy. Good.", "Two targets, one paw."],
};
// The coach during a game: what they're up to, and a nudge that doesn't give the move away.
export const COACH = {
  t_mate: ["Careful. They're threatening checkmate with {m}.", "Stop everything. {m} is coming, and it leads to checkmate."],
  t_take: ["They're after your {a} on {sq}.", "Your {a} on {sq} is in trouble. {m} takes it.", "Psst. Your {a} on {sq}. They want it.", "If you do nothing, {m} takes the {a}."],
  t_fork: ["Watch out for {m}. It would fork your {a} and your {b}.", "They'd love to play {m} and hit two things at once."],
  t_win: ["They've got an idea with {m}. It could cost you {w}.", "Something's cooking over there. Look at {m}."],
  n_checkmate: ["You've got checkmate this move. Find it.", "Stop. Look closely. It's checkmate."],
  n_mating: ["There's a forced checkmate here. Look at every check.", "You can finish this. Start with something forcing."],
  n_fork: ["One of your pieces can attack two things at once.", "I smell a fork."],
  n_skewer: ["Two of their pieces are lined up. That's never an accident.", "Look for a straight line through something big."],
  n_pin: ["You can pin something here.", "One of their pieces is standing in front of something better."],
  n_discovered: ["Something of yours is hiding behind something else. Open the door.", "What happens if a piece just steps aside?"],
  n_discoveredCheck: ["There's a check hiding behind one of your pieces."],
  n_free: ["Something of theirs isn't guarded. Take a look.", "There's a snack on the board.", "Free stuff! Look around."],
  n_goodTrade: ["You can swap something small for something big."],
  n_mateThreat: ["You can threaten checkmate here. Make them panic.", "Their king looks lonely. Go and say hello."],
  n_trap: ["One of their pieces is running out of squares.", "You can catch something that can't get away."],
  n_save: ["Something of yours needs saving first.", "Before anything clever, look after your own stuff."],
  n_attack: ["Can you bother one of their pieces with a normal move?", "Look for a move that comes with a threat."],
  n_trade: ["A swap would be fine here.", "Trading pieces suits you."],
  n_castle: ["Your king would love to be indoors.", "Is it time to castle? I think it's time to castle."],
  n_promote: ["You've got a pawn that's nearly famous."],
  n_passed: ["That pawn of yours wants to run."],
  n_develop: ["Somebody's still in bed. Wake up a new piece.", "Bring out something that hasn't moved yet."],
  n_centre: ["Who owns the middle right now? It should be you.", "The centre looks a bit empty."],
  n_openFile: ["Your rooks look bored. Find them an open road."],
  n_kingActive: ["It's an endgame. Your king's allowed to help."],
  n_quiet: ["Nothing's on fire. Improve your worst piece.", "Quiet position. Which of your pieces is doing the least?", "No tricks here. Just make something a little better.", "Take a breath. What do they want? Then what do you want?"],
  piece: ["I'd use the {p} on {sq}.", "It's a job for the {p} on {sq}.", "Look at the {p} on {sq}."],
  show: ["Fine. {m}.", "It's {m}. You were close. Probably.", "Here. {m}. Don't tell anyone I helped."],
  stop: ["Want that one back?", "You can take it back. I'll look away.", "Want another go at it?"],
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
  record: ["New record! Look at those eyes.", "That's your best one yet. I'm telling people."],
  train: ["Practice makes you slightly less embarrassing.", "Pick a drill. I'll hold the stopwatch.", "Nobody likes training. Everybody likes winning."],
  learnAsk: ["You slipped here. What should you have played?", "Same spot, second chance. Find something better.", "This is where it went wrong. Fix it.", "Okay, detective. What was the right move?"],
  learnDone: ["All fixed. Now try not to need this next time.", "That's every mistake. You look taller.", "Done. See? You knew all along. Mostly."],
  noMistakes: ["Nothing to fix. I'm a little bit annoyed."],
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
// What a bot says during the game: it took something, lost something, gave or got a check, is winning, is losing, won, or lost.
export const CHAT = {
  noodle: { took: ["I got one! What does it do?", "Mine now. I'm going to call it Steve.", "Oops. Was that allowed?"], lost: ["Hey, I was using that.", "Bye, little guy.", "It's fine. I've got more. I think."], check: ["Check! I read about that!", "Is that check? I think that's check!"], checked: ["Why's everybody looking at my king?", "He's just standing there!"], ahead: ["Wait, am I winning? Don't tell me. Tell me.", "I don't know what I'm doing, and it's working!"], behind: ["This is a lot of empty squares.", "Can I borrow a queen?"], won: ["I won? I won! I need to call my mum!"], beat: ["Good game! Can I have a snack now?"] },
  biscuit: { took: ["Nom.", "I'm sorry! It was right there.", "Thank you for sharing."], lost: ["Aw. He was my favourite.", "That's okay. We can share."], check: ["Excuse me. Check. Sorry.", "Your king looks nice today. Check."], checked: ["Oh no, please be nice to him.", "Eek."], ahead: ["I think I'm doing well. Are you okay?", "Do you want one of mine back?"], behind: ["You're really good at this.", "I'm having fun anyway."], won: ["Did I win? We can both have a medal."], beat: ["Yay, you did it! I helped!"] },
  pickle: { took: ["Ha! All part of the plan. It isn't, but still.", "I can't believe that worked.", "And I'll have that."], lost: ["I meant to do that. I did not mean to do that.", "Okay, so the plan has a hole in it.", "Classic me."], check: ["Check! Step one of nine.", "Check! I've got no follow up."], checked: ["That wasn't in the plan.", "Okay, new plan. Run."], ahead: ["I'm winning? Something's wrong.", "Nobody touch anything."], behind: ["This is fine. The room's a bit warm.", "In hindsight, no."], won: ["The plan worked! I've never seen the end of one before!"], beat: ["Yeah, that sounds about right."] },
  mochi: { took: ["Ooh. Sorry. But also, yes.", "I've been practising that.", "Got you."], lost: ["Not Gerald!", "Oh. Okay. Deep breaths.", "I saw it just as I let go."], check: ["Check. Was that too loud?", "Check! My paws are shaking."], checked: ["Eep. Okay. I can fix this.", "That's a bit close."], ahead: ["I think this is going well. I'm scared to say it.", "Don't get excited, Mochi."], behind: ["I'm learning a lot. Mostly about losing.", "It isn't over yet, right?"], won: ["I did it! I can't feel my tail!"], beat: ["You were lovely. Can we go again?"] },
  socks: { took: ["Just like in the movie.", "I'll have that, thanks.", "Boom. That's the serious face working."], lost: ["That didn't happen in the movie.", "Okay, that one's on me.", "Fine. I've got a sequel planned."], check: ["Check. Cue the music.", "Check. Dramatic pause."], checked: ["Plot twist.", "Didn't see that in the trailer."], ahead: ["This is the part where the hero wins.", "I'm feeling pretty good about this one."], behind: ["Every hero has a sad bit in the middle.", "Time for the comeback scene."], won: ["Roll the credits."], beat: ["Huh. So I was the villain."] },
  waffles: { took: ["Don't mind if I do.", "Delicious. Any more?", "You weren't going to finish that, were you?"], lost: ["I was saving that for later.", "Hey! That was my lunch.", "Now I'm hungry and sad."], check: ["Check. Is the king edible?", "Check, please. Get it?"], checked: ["Somebody's in my kitchen.", "Not while I'm eating."], ahead: ["I'm stuffed, and I'm still going.", "This is a buffet."], behind: ["The fridge is looking pretty empty.", "I should've had breakfast."], won: ["And that's dessert."], beat: ["You ate everything. I respect that."] },
  duchess: { took: ["I'll have that taken away.", "You left it lying about, darling.", "How careless of you."], lost: ["I never liked that one anyway.", "Well. That was rude.", "Do put it down gently."], check: ["Check. Mind your manners.", "Your king is slouching. Check."], checked: ["I beg your pardon?", "One does not simply poke the king."], ahead: ["It's going rather well, isn't it? For me.", "You may resign whenever it suits you."], behind: ["I'm not losing. I'm being generous.", "Somebody open a window."], won: ["A lovely afternoon. We must do it again."], beat: ["Hmm. I shall have a word with my staff."] },
  professor: { took: ["As expected.", "Page forty two. Free pieces.", "That will be on the test."], lost: ["Interesting. I'll make a note of that.", "Hmm. A gap in the reading.", "I assigned that piece too early."], check: ["Check. Show your working.", "Check. You have one minute."], checked: ["A fair question.", "Let me consult my notes."], ahead: ["The numbers are on my side.", "You've stopped taking notes, I see."], behind: ["I may have to grade myself on this one.", "This wasn't in the book."], won: ["Class dismissed."], beat: ["Full marks. I'm as surprised as anyone."] },
  midnight: { took: ["You didn't see me, did you?", "One less.", "It was dark. You were slow."], lost: ["A shadow. Nothing more.", "Take it. I have others.", "Hm. Good eyes."], check: ["Behind you.", "Check. I've been here a while."], checked: ["So you can see in the dark.", "Bold."], ahead: ["The lights are going out.", "It's getting late for you."], behind: ["I've waited out longer nights.", "Don't get comfortable."], won: ["Good night."], beat: ["Morning already. Well played."] },
  pounce: { took: ["Ha! Got it!", "Too slow!", "And I'm not even warmed up."], lost: ["Who needs it? Charge!", "A small price for glory.", "Fine! Fewer pieces, more speed."], check: ["Check! Run!", "I can hear your king squeaking. Check!"], checked: ["You dare attack me?", "Finally, a fight!"], ahead: ["There's no stopping this!", "I can see the end from here!"], behind: ["I've got you right where I want you. Near me.", "Retreat? What's that?"], won: ["Victory! Somebody ring a bell!"], beat: ["What a fight! Again! Right now!"] },
  countess: { took: ["Oh, was that important?", "You really should lock your doors.", "One by one, darling."], lost: ["You've got teeth. How charming.", "Enjoy it. It's the last one.", "I let you have that."], check: ["Knock knock, darling. Check.", "Check. Don't get up."], checked: ["How forward of you.", "Careful. I bite."], ahead: ["The others lasted a little longer.", "You're doing so well. It's almost sad."], behind: ["You've been practising. I can smell it.", "How unusual. I'm awake."], won: ["Do leave your name at the door. For my collection."], beat: ["Well. I'll remember you. I remember everyone."] },
  catastrophe: { took: ["I took that eleven moves ago. You're only seeing it now.", "Yes. That one was always mine.", "Did you think it was safe?"], lost: ["Keep it. You'll need something to hold.", "That's what I wanted you to do.", "How sweet. You think that helps."], check: ["Check. It doesn't matter where you go.", "Check. We've been here before."], checked: ["Cute.", "I felt a breeze."], ahead: ["You can stop at any time. You won't, though.", "I'm being gentle. This is gentle."], behind: ["Hm. Hold still. I want to look at you.", "That isn't how this goes."], won: ["As I said. Same time tomorrow?"], beat: ["No. That's not. Do it again. Slowly."] },
};
export const CHAT_LINES = Object.fromEntries(Object.entries(CHAT).flatMap(([b, o]) => Object.entries(o).map(([k, l]) => [`${b}_${k}`, l])));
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
export const fill = (t, v = {}) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '').replace(/(^|[.!?] )([a-z])(?=[a-z]{2,} )/g, (_, a, b) => a + b.toUpperCase());
export const say = (key, v) => fill(fresh(SAY[key]), v);
export const coach = (key, v) => fill(fresh(COACH[key]), v);
