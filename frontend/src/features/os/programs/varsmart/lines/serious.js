// Written with care rather than wit: what he says when the weather can hurt somebody,
// and the few lines that hold the others together.

export const SERIOUS = {
  storm: [
    'There is a storm in {place}. Stay indoors if you can.',
    'The wind is dangerous right now: branches come down and loose things fly.',
    'This is storm weather, and no errand is worth it.',
    'The wind means business. Keep away from the shore, tall trees and scaffolding.',
  ],
  blizzard: [
    'Snow and hard wind together, and it is easy to lose your way in that.',
    'It is a blizzard in {place}. You can hardly see, and roads may close.',
    'Snow is blowing sideways, and visibility comes and goes. Stay put if you can.',
    'Drifting snow and strong wind: this is weather to watch from a window.',
  ],
  thunder: [
    'There is thunder about. Indoors is the place to be.',
    'Thunder and lightning in {place}. Stay away from water, open ground and lone trees.',
    'If you can hear the thunder, the lightning can reach you.',
    'It is thundering. Cars and houses are safe; hilltops and boats are not.',
  ],
  ice: [
    'It is slippery out there. Water on the ground is freezing to ice.',
    'Mind your step in {place}: there may be ice you cannot see.',
    'Icy ground today, and it gives no warning before it takes your feet.',
    'There is ice about, on roads and pavements alike.',
  ],
  deadlycold: [
    'It is dangerously cold. Bare skin can be frostbitten within minutes.',
    'The cold in {place} is no joke now. Keep trips short.',
    'This is cold that does harm. Look out for numb fingers, ears and noses.',
    'It is {temp} degrees and feels no warmer. Stay in the warm if you can.',
  ],
  deadlyheat: [
    'The heat is dangerous now, and most of all for the old and the very young.',
    'It is {temp} degrees in {place}. Stay in the shade or somewhere cool.',
    'This is heat that makes people ill. Take everything slowly.',
    'It is far too hot for hard work or exercise outdoors.',
  ],
  downpour: [
    'The rain is pouring down, and water can rise fast.',
    'It is a downpour in {place}. Streams and underpasses may flood.',
    'This is a great deal of rain at once, more than the drains care for.',
    'Heavy rain is falling, and there will be standing water on the roads.',
  ],
}

export const CARE = {
  storm: ['Bring in or tie down what can blow away, and keep your phone charged.', 'If you must go out, stay clear of trees and scaffolding.', 'Let the trip wait until the wind has dropped.'],
  blizzard: ['If you must drive, bring warm clothes, water and a charged phone.', 'Tell somebody where you are going, or better, do not go.', 'Check that the roads are open before you leave.'],
  thunder: ['Wait half an hour after the last rumble before you go out again.', 'Get out of the water if you are swimming, and off the hilltops.', 'Go inside or sit in a car until it has passed.'],
  ice: ['Take short steps, wear spikes or shoes with grip, and allow extra time.', 'Slow down, keep your distance on the road, and leave the bicycle.', 'Choose the gritted way, even if it is longer.'],
  deadlycold: ['Cover all your skin, wear wool in layers, and come in often.', 'Look in on a neighbour who may be cold, and keep pets inside.', 'Never set out alone, and keep your phone warm in an inner pocket.'],
  deadlyheat: ['Drink water before you are thirsty, and never leave children or animals in a car.', 'Close the curtains on the sunny side, and look in on somebody who lives alone.', 'Feeling dizzy or sick? Get into the shade, cool down and call for help if it does not pass.'],
  downpour: ['Never walk or drive through flood water; it is deeper than it looks.', 'Keep away from streams, and move what stands on the cellar floor.', 'Slow down on the road, and leave good room to the car in front.'],
}

/** Kinds of weather too particular to have been in the others. */
export const MORE = {
  windysnow: [
    'Snow and wind together, so the flakes are travelling rather than falling.',
    'It’s {temp} degrees, and the snow is arriving from the side.',
    'The snow in {place} has been given a push, and it shows.',
    'Snow on a brisk wind, finding its way into everything.',
    'The wind is moving the snow about as if it could not decide where to put it.',
  ],
  cloudynight: [
    'Dark and cloudy, with nothing to see up there.',
    'It’s {temp} degrees under a dark lid of cloud.',
    'Cloud has taken over up there, and shut the curtains behind it.',
    'Dark, dry and overcast in {place}, without any fuss.',
    'Cloud above, dark all round, and {temp} degrees in between.',
    'The dark has pulled the clouds up like a blanket.',
  ],
}

export const COMING = {
  thunderLater: ['Thunder is likely {when}, so be indoors by then.', 'There may be thunder {when}. Plan to be under a roof.', 'Listen for thunder {when}, and go inside when you hear it.'],
  stormLater: ['The wind rises to storm strength {when}, so be home before that.', 'A storm is coming {when}. Tie things down while it is calm.', 'It will blow dangerously hard {when}; get your errands done first.'],
  sleetStarts: ['Sleet sets in {when}, which is nobody’s favourite.', 'Expect sleet {when}, neither one thing nor the other.', 'A wet mix of rain and snow arrives {when}.'],
}

export const WARNING_NOW = [
  'Note that there is a {level} warning for {title}.',
  'And there is a {level} warning out for {title}, so do read it.',
  'The meteorologists have sent out a {level} warning for {title}.',
]
export const WARNING_COMING = [
  'Take note: a {level} warning for {title} applies {when}.',
  'There is a {level} warning for {title} {when}.',
  'The meteorologists warn of {title} {when}, at {level} level.',
]

export const POLAR = ['The sun does not come up at all these days, so light a lamp or three.', 'It is the dark season here, and the sun is on leave.']
export const MIDNIGHT = ['The sun never sets here just now, so remember to go to bed.', 'It is light all night here, and the curtains are working overtime.']
