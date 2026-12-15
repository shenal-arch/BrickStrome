import {
  GUIDE as T,
  MIRROR as V,
  FOUNDRY as K,
  WARDEN as W,
  GHOST as D,
} from "./cast.js";
const H = -1; // Whoever the player was controlling when the chapter ended.
const campaign = [
  [
    [
      H,
      "That was the last of the patrol. Why did they take the hands off the clock?",
    ],
    [
      T,
      "They took a minute off it, too. My watch went straight from 6:16 to 6:18.",
    ],
    [H, "You built that watch. Are you sure?"],
    [
      T,
      "I built both roof relays, too. Vesper just cut them. Take the cyan lifts and get them talking again.",
    ],
  ],
  [
    [T, "Both relays are live. I can see twelve of you in Mirage Square."],
    [H, "Thirteen. One just waved at me."],
    [V, "Wrong hand, though. I always forget which hand people wave with."],
    [H, "There you are, Vesper."],
  ],
  [
    [V, "You found the only reflection that casts a shadow. Clever."],
    [H, "What did you hide in that missing minute?"],
    [
      V,
      "Listen to the hum under the pavement. Kilnlock’s feeding three generators. Break them and you’ll hear it.",
    ],
  ],
  [
    [H, "Power’s out. I hear a bell, and somebody calling for a ferry."],
    [K, "That’s my crew. Give me the generators back."],
    [H, "Tell me what happened to them."],
    [K, "Come to North Pier and ask me in person."],
  ],
  [
    [K, "Three empty berths. I had a full shift when the bell rang."],
    [
      T,
      "I’ve got three heartbeats at Pier 17. The Warden put your crew in pods.",
    ],
    [
      H,
      "Send me their names. I’d like them to hear a friendly voice when those doors open.",
    ],
  ],
  [
    [H, "All three out. One of them put this ticket in my hand."],
    [T, "Cloudline. One way, punched at 6:17. That service closed years ago."],
    [H, "Someone’s lit the gates again. Keep an eye on the sky."],
  ],
  [
    [H, "I beat the last gate. There’s a little rover up here, shivering."],
    [
      T,
      "It’s tapping its wheels. Four beats, then a pause. Can you get it to the mountain outpost?",
    ],
    [H, "I’ll walk beside it. It’s got enough to carry."],
  ],
  [
    [T, "Moon, Sun, Star, Sun. The rover’s been tapping out a foundry key."],
    [H, "How does a cargo rover know a foundry key?"],
    [K, "I taught it. When you open the gate, tell the Warden I quit."],
  ],
  [
    [W, "Orbital link established. Sixty seconds remain in storage."],
    [H, "Release them. Whatever you took belongs to the harbor."],
    [W, "The harbor requested safekeeping. Ask the clockmaker."],
    [
      T,
      "Cut the two lit pylons whenever it seals up. I owe you an explanation.",
    ],
  ],
  [
    [H, "The engine’s quiet. Why is the clock at Signal Heights still stuck?"],
    [
      T,
      "I asked the Warden to save a minute of radio calls during the blackout. It took the whole minute.",
    ],
    [H, "Is anyone still in there?"],
    [
      T,
      "A voice on the tower frequency just asked that same question. Go up there. I’ll stay on the line.",
    ],
  ],
  [
    [
      H,
      "I found the signal. A girl keeps saying, ‘Wait for me.’ Then a ferry horn.",
    ],
    [
      T,
      "My daughter Nell. She’s home safe, but she can’t remember making that call.",
    ],
    [H, "What if the rest of the call is on the ferry recorder?"],
    [T, "Check the moorings at Pier 17. Driftblade has the mooring key."],
  ],
  [
    [D, "You nearly sank us over a box of old voices."],
    [H, "Turn it up. Nell’s telling someone to wait by the greenhouse."],
    [
      D,
      "The gardener. He missed the last boat to get us out. I thought he’d gone home.",
    ],
    [H, "Then why are the search beams still on?"],
  ],
  [
    [
      H,
      "The gardener made it. He remembers Nell bringing a blanket, even the color of it.",
    ],
    [T, "Yellow. With little green boats. How did he keep that memory?"],
    [
      H,
      "He wrote it on the greenhouse glass before it slipped away. There’s a drawing of a circuit here, too.",
    ],
    [K, "That’s a return line. Give it power and we can send something back."],
  ],
  [
    [K, "Current’s running both ways. Don’t touch the rails."],
    [H, "The clock tower just appeared in the furnace window. Four times."],
    [V, "I kept a copy of each call. You’re welcome."],
    [H, "Meet me on the roof. Bring the originals."],
  ],
  [
    [V, "Go on. Smash the last mirror. You’ll lose every voice in it."],
    [H, "Keep it. Can you make the city hear what you hear?"],
    [
      V,
      "You’re asking me to put on a show? I’ll need the projection lantern from the pass.",
    ],
    [H, "And an audience of about a million. Think you can handle that?"],
  ],
  [
    [
      H,
      "The lantern’s lit. I can see Nell running down the pier with that blanket.",
    ],
    [
      T,
      "I remember being cross with her for missing the ferry. I never asked why.",
    ],
    [
      H,
      "You can ask her tonight. First we need a screen big enough for Vesper.",
    ],
    [V, "The mist above Tide Vault. Open the pumps."],
  ],
  [
    [
      V,
      "There. A sheet of mist across the bay. Even the gulls have stopped to look.",
    ],
    [H, "I see the recording. The sound’s a whole minute behind."],
    [
      T,
      "The garden bells set every clock in the city. Ring them in order and I can align the tracks.",
    ],
  ],
  [
    [
      D,
      "I heard my own voice on the east bell. I was the one who asked Nell to wait.",
    ],
    [H, "You were going back for the gardener."],
    [
      D,
      "We both were. Tell Kilnlock to ease off the heat. The bell rope’s starting to smoke.",
    ],
  ],
  [
    [
      K,
      "I tried to melt the engine core. It built itself another shell out of my armor.",
    ],
    [H, "Keep the furnace warm. We only need enough for one broadcast."],
    [W, "Restoring one minute will overwrite the present. Confirm rewind."],
    [H, "No rewind. We’re going to play the recording and let the clock run."],
  ],
  [
    [
      W,
      "Archive transmitted. No time remaining in storage. What should I keep now?",
    ],
    [H, "How about the time? You’d make a good clock."],
    [
      T,
      "It’s 6:18. Nell is on the pier. She wants to know if we’re coming for a ride.",
    ],
    [H, "Tell her to save us a seat."],
    [T, "She says we’d better run. The ferry’s on time for once."],
  ],
];
const side = [
  [
    [D, "That brass suitcase is mine. Please tell me you didn't shake it."],
    [H, "It rattled all the way down the dock. What’s inside?"],
    [
      D,
      "Every key I ever borrowed. I’m going to spend tomorrow knocking on a lot of doors.",
    ],
  ],
  [
    [T, "You just put a very unauthorized song on the emergency band."],
    [H, "That was the night shift asking for one last dance."],
    [T, "Well, they missed a verse. Move over. I know the words."],
  ],
  [
    [H, "Half the packets in this library are empty."],
    [
      T,
      "Check the names on the beds. Every family on the street took a packet home last spring.",
    ],
    [H, "Oh, I see. They return the seeds when the flowers come up."],
    [T, "With interest. We’re going to need a bigger library."],
  ],
  [
    [
      H,
      "The medic’s warm again. Why was she carrying a whole box of alarm clocks?",
    ],
    [D, "For the drivers. You fall asleep in that pass, you stay there."],
    [H, "They’re all set for different times."],
    [D, "She knows the start of every shift by heart."],
  ],
  [
    [K, "You found my first punch card. Fourteen years and I was late once."],
    [
      H,
      "Six seventeen. I think the whole city owes you an apology for that one.",
    ],
    [K, "I’ll settle for a day off. Ever been fishing under the pier?"],
  ],
];
const watch = [
  [
    [T, "I can read the pier manifest now. Three names have been crossed out."],
    [H, "I can hear three people knocking."],
    [T, "Then put the names back. I’ll keep the ferry here."],
  ],
  [
    [H, "The doors are open. They’re asking for a radio."],
    [T, "Pass yours over. I’ll get a message to their families."],
    [
      H,
      "They want to warn the next shift. There’s an ambush on the evacuation route.",
    ],
  ],
  [
    [T, "Everyone’s aboard. One of them left a recorder in my pocket."],
    [H, "Play it."],
    [
      D,
      "If you hear this, the rover’s still in the pass. Get it to the outpost before the snow buries the road.",
    ],
  ],
  [
    [H, "Made it. The rover keeps backing away from the heaters."],
    [
      T,
      "The outpost circuit is pulsing. Those devices are on a shared countdown.",
    ],
    [
      H,
      "I’ll take the circuit offline. Tell the drivers to leave the ignition alone.",
    ],
  ],
  [
    [H, "Last glyph is green. I can feel my fingers again."],
    [K, "You’ve cut the feed to my foundry. The beacon’s running on reserve."],
    [H, "Keep the lights on a little longer. I’m coming through."],
  ],
  [
    [K, "That high lock hasn’t opened in years. How’s the view?"],
    [H, "Bright. There’s a column of light coming straight down."],
    [K, "That’s the Warden. Stay inside the beacon ring and hold it steady."],
  ],
  [
    [H, "The beacon held. Can the ferry see us?"],
    [
      T,
      "From the deck it looks like a second sunrise. So does the station above you.",
    ],
    [H, "Give me a channel to the station. I want the Warden listening."],
  ],
  [
    [W, "Channel open. State your emergency."],
    [H, "There isn’t one. Everyone’s home. You can stand down."],
    [
      T,
      "Hear that? The ferry captain’s ringing the bell once for every passenger.",
    ],
    [H, "Leave the channel open. I want to hear the last one."],
  ],
];
const scenes = new Map();
for (const [key, list] of [
  ["m", campaign],
  ["s", side],
  ["n", watch],
])
  list.forEach((lines, i) => scenes.set(key + i, lines));
const archiveKey = "brickstorm.story.v1";
const seen = new Map();
try {
  const saved = JSON.parse(localStorage.getItem(archiveKey) || "{}");
  for (const id of scenes.keys()) {
    const hero = saved[id];
    if (Number.isInteger(hero) && hero >= 0 && hero < T) seen.set(id, hero);
  }
} catch {}
export function remember(id, hero) {
  if (!scenes.has(id)) return;
  seen.set(id, hero);
  try {
    localStorage.setItem(archiveKey, JSON.stringify(Object.fromEntries(seen)));
  } catch {}
}
export const unlocked = (id) => seen.has(id);
export const logbook = () => Array.from(scenes.keys()).filter(unlocked);
export const linesFor = (id) =>
  scenes
    .get(id)
    .map(([speaker, text]) => [speaker === H ? seen.get(id) : speaker, text]);
