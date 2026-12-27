// What Mr. Praktisk can say. Short, jovial and informal, as the original asked of its model.
// Every pool has at least two lines, so that he never says the same one twice running.

export const GREETINGS = {
  young: ['Hey there!', 'Yo, weather buddy!', 'Heads up, champ!', 'Hiya!'],
  teen: ['Hey!', 'Alright, listen up!', 'Good to see you!', 'What’s up!'],
  student: ['Hi there!', 'Morning, scholar!', 'Hello, friend!', 'Right then!'],
  adult: ['Hello there!', 'Good day to you!', 'Well, hello!', 'Greetings, neighbour!'],
}

export const TIPS = {
  young: [
    'Stuff an extra pair of socks in your school bag.',
    'Charge your phone before you head out, and tell someone where you’re going.',
    'Gym class? Bring dry clothes for after.',
    'A reflector on your jacket beats looking cool in the dark.',
    'Pack a snack. Weather is easier on a full stomach.',
  ],
  teen: [
    'Sneakers look great, but dry feet feel better.',
    'Hood up at the bus stop, nobody’s judging.',
    'Bring a layer for later; the walk home feels colder.',
    'Clip on a reflector. Drivers are not mind readers.',
    'Plans with friends? Agree on an indoor backup.',
  ],
  student: [
    'Bring a layer for the lecture hall too. It has its own climate.',
    'A thermos beats buying coffee, and your wallet agrees.',
    'Deadline day? The weather won’t mind if you stay in.',
    'Spare socks in the backpack: cheap insurance.',
    'Leave five minutes early and stroll instead of sprinting.',
  ],
  adult: [
    'Give yourself a few extra minutes on the commute.',
    'Good day to check that the gutters are clear.',
    'Keep a spare layer in the car or by the door.',
    'Your knees will thank you for sensible shoes.',
    'Fill the thermos before you go. You’ve earned it.',
  ],
}

// Instead of the tips when it is dangerous out.
export const SAFETY = [
  'Tell someone where you are, and keep your phone charged.',
  'Check on a neighbour if you can do it safely.',
  'If a trip can wait, let it wait.',
]

export const WEATHER = {
  storm: [
    'It’s properly stormy in {place}. Stay indoors if you can, and keep away from the sea and tall trees.',
    'The wind means business today. Bring the loose stuff inside and save the outing for another day.',
    'Storm weather! Best spot is indoors, away from the windows, with something warm to drink.',
  ],
  thunder: [
    'Thunder is about. Head indoors when you hear it, and stay well away from water and lone trees.',
    'Lightning weather! Indoors is the smart place. Wait half an hour after the last rumble.',
  ],
  ice: [
    'It’s slippery out there. Walk like a penguin, use spikes, and leave the bike at home.',
    'Ice alert! Short steps, hands out of pockets and no hurrying. Pride heals slower than you’d think.',
    'Black ice may be hiding. Wear shoes with grip and take the gritted route.',
  ],
  heavyrain: [
    'It’s bucketing down! Full rain gear, and never wade or drive into flood water.',
    'Proper downpour. Waterproof everything, and keep well back from swollen streams.',
  ],
  rain: [
    'Rain is in the mix, {temp} degrees. An umbrella or a good hood will save the day.',
    'Wet one in {place}. Waterproof jacket on, and your hair will forgive you.',
    'Drip, drip! Bring rain gear and avoid the puddles with ambitions.',
  ],
  snow: [
    'Snow at {temp} degrees! Warm boots, mittens and a little extra time.',
    'It’s snowing in {place}. Pretty, but brush off before you come inside.',
    'Fresh flakes! Layer up, and let the plough go first.',
  ],
  freezing: [
    'Brr, {temp} degrees. Wool closest to the skin, then more wool, then a windproof shell.',
    'It’s seriously cold. Cover ears, nose and fingers, and don’t stay out too long.',
    'Cold enough to make your eyelashes stick. Hat, scarf, mittens. All of them!',
  ],
  cold: [
    '{temp} degrees: hat and gloves territory.',
    'Chilly in {place}. A warm jacket and dry socks do wonders.',
    'Nippy air today. Zip up, and you’ll be fine.',
  ],
  cool: [
    'A fresh {temp} degrees. Sweater plus jacket is the winning combo.',
    'Cool but friendly. Layers are your best mate.',
    'Not cold, not warm. Bring something you can take off.',
  ],
  mild: [
    'A pleasant {temp} degrees in {place}. A light jacket will do.',
    'Mild and agreeable. Excellent weather for being outside.',
    'Comfortable out there. Even my cardigan is relaxed.',
  ],
  warm: [
    '{temp} degrees! Sunscreen on, water bottle in hand.',
    'Lovely and warm. Find some shade now and then.',
    'T-shirt weather! Drink water before you get thirsty.',
  ],
  hot: [
    'Scorcher at {temp} degrees! Shade, water and sunscreen, and no dogs left in cars.',
    'Properly hot. Take it easy in the middle of the day and keep drinking water.',
  ],
}

export const EXTRAS = {
  windy: ['It’s breezy too, so hold on to your hat.', 'The wind bites a bit; something windproof helps.'],
  fog: ['Foggy as well: be visible and go gently.', 'Mind the fog; a reflector makes you easy to spot.'],
  dark: ['The sun is on winter holiday, so wear reflectors.', 'Polar night: light yourself up like a Christmas tree.'],
  midnight: ['And the sun never sets, so remember to sleep!', 'Midnight sun! Your curtains will be working overtime.'],
}

export const WARNING_LINES = [
  'Note the {level} warning: {title}.',
  'And mind the {level} warning about {title}.',
  'There’s a {level} warning out: {title}.',
]

// For warnings that have not begun yet.
export const COMING_LINES = [
  'Heads up: {level} warning for {title} {when}.',
  'A {level} warning about {title} kicks in {when}.',
  'Plan ahead: {title} expected {when}, {level} level.',
]

// `good` is for a day that suits the hobby, `poor` for one that does not; dangerous days have DANGER.
export const HOBBIES = [
  { match: /ski|snowboard/i, snow: true,
    good: ['Skiing conditions look promising. Wax up!', 'Good day for your skis. Bring hot chocolate.'],
    poor: ['No proper skiing weather, so wax and sharpen instead.', 'Let the skis rest today and dream of powder.'] },
  { match: /foot|soccer|handball|basket|volley|tennis|golf|disc/i,
    good: ['Grab the ball, {hobby} is on!', 'Fine day for {hobby}. Warm up first!'],
    poor: ['Take {hobby} indoors today, or settle for highlights.', 'Not ideal for {hobby}. Perhaps a hall?'] },
  { match: /run|jog|walk|hik|dog|trail|tur\b/i,
    good: ['Perfect for {hobby}. Off you trot!', 'Lace up: {hobby} will feel great today.'],
    poor: ['If {hobby} calls, keep it short, visible and close to home.', 'A shorter round of {hobby} will do today.'] },
  { match: /bik|cycl|skate|scoot|climb|roller/i, grip: true,
    good: ['Dry enough for {hobby}. Helmet on!', 'Go on, enjoy some {hobby}, helmet and all.'],
    poor: ['Find an indoor spot for {hobby} today.', 'Grip is doubtful, so {hobby} can wait.'] },
  { match: /fish|boat|sail|kayak|surf|swim|padd|div/i, water: true,
    good: ['Nice day for {hobby}. Wear the life jacket where it counts.', 'Fair conditions for {hobby}. Never go alone.'],
    poor: ['I’d stay ashore rather than try {hobby} today.', 'Save {hobby} for calmer, friendlier weather.'] },
  { match: /gam|read|book|draw|paint|music|guitar|piano|bak|cook|knit|danc|chess|film|movie|cod|program|lego|sew/i, indoor: true,
    good: ['{Hobby} can wait an hour; get some fresh air first!', 'Maybe take {hobby} outside for once?'],
    poor: ['A splendid day for {hobby} indoors.', 'No guilt: this is {hobby} weather.'] },
  { match: /./,
    good: ['Sounds like a day for {hobby}. Enjoy!', 'The weather won’t stop your {hobby} today.'],
    poor: ['Maybe an indoor version of {hobby} today?', 'Plan {hobby} with a backup indoors.'] },
]

export const DANGER = [
  '{Hobby} can wait until this has blown over. Stay safe inside.',
  'No {hobby} outdoors today, please. There will be other days.',
  'Park the {hobby} plans for now. Safety first!',
]
export const DANGER_INDOOR = ['A grand day for {hobby}, safely indoors.', 'Cosy up with some {hobby} while it passes.']

export const WEEK_OPENERS = {
  young: ['Week ahead, explorer!', 'Here’s your week!'],
  teen: ['Your week, sorted:', 'The week in a nutshell:'],
  student: ['Planning the week?', 'Your weekly briefing:'],
  adult: ['The week ahead:', 'For your calendar:'],
}
export const DAY_OPENERS = {
  young: ['Today’s plot:', 'Here’s the game plan:'],
  teen: ['Next 24 hours, quick version:', 'So here’s the deal:'],
  student: ['The short version:', 'Next 24 hours:'],
  adult: ['Over the next day:', 'Here is how it unfolds:'],
}
export const WEEK_HOBBY = ['Save {hobby} for {day}.', 'Pencil in {hobby} on {day}.']
export const WEEK_NO_HOBBY = ['Not much of a {hobby} week, I’m afraid.', '{Hobby} may have to wait; check again soon.']
