export const WORDS = [
  ["a", "A"],
  ["always", "Always"],
  ["and", "&"],
  ["and2", "&"],
  ["are", "Are"],
  ["b", "B"],
  ["be", "Be"],
  ["beautifulpride", "Beautiful"],
  ["beautiful", "Beautiful"],
  ["believe", "Believe"],
  ["better", "Better"],
  ["c", "C"],
  ["can", "Can"],
  ["change", "Change"],
  ["chi", "Chi"],
  ["do", "Do"],
  ["equality", "Equality"],
  ["everyday", "Every Day"],
  ["everything", "Everything"],
  ["fast", "Fast"],
  ["fight", "Fight"],
  ["for", "For"],
  ["forever", "Forever"],
  ["fun", "Fun"],
  ["give", "Give"],
  ["go", "Go"],
  ["good", "Good"],
  ["hello", "Hello"],
  ["in", "In"],
  ["is", "Is"],
  ["it", "It"],
  ["joy", "Joy"],
  ["justice", "Justice"],
  ["kindness", "Kindness"],
  ["la", "LA"],
  ["lets", "Let's"],
  ["live", "Live"],
  ["loud", "Loud"],
  ["lovepride", "Love"],
  ["love", "Love"],
  ["luck", "Luck"],
  ["make", "Make"],
  ["me", "Me"],
  ["more", "More"],
  ["new", "New"],
  ["now", "Now"],
  ["nyc", "NYC"],
  ["ok", "OK"],
  ["our", "Our"],
  ["own", "Own"],
  ["play", "Play"],
  ["play2", "Play"],
  ["play3", "Play"],
  ["power", "Power"],
  ["resist", "Resist"],
  ["so", "So"],
  ["something", "Something"],
  ["start", "Start"],
  ["strong", "Strong"],
  ["the", "The"],
  ["time", "Time"],
  ["to", "To"],
  ["today", "Today"],
  ["trust", "Trust"],
  ["we", "We"],
  ["well", "Well"],
  ["will", "Will"],
  ["win", "Win"],
  ["work", "Work"],
  ["yeah", "Yeah"],
  ["yes", "Yes"],
  ["you", "You"],
  ["your", "Your"]
];
export const LABEL = Object.fromEntries(WORDS);

const list = s => s.trim().split(/\s*\n\s*|\s*,\s*/).map(p => p.trim().split(/\s+/));

// Every phrase here is one the autoplay may show, so each must read as something a person would say.
// Visitors can make any other.
export const PAIRS = list(`
  make believe, make love, make time, make change, make something, make it
  good luck, good work, good fun, good time, for good, for love, for fun, for you
  do good, do better, do more, do it, do something, do justice
  be you, be good, be better, be beautiful, be strong, be loud, be well, be love, be more
  always love, always believe, always beautiful
  live loud, live well, live fast, live forever, live more
  love always, love more, love forever, love you, love me, love it, love loud, love nyc, love la, love chi
  play loud, play more, play well, play everyday, play time, power play, in love, so in love
  start now, start something, start today, start strong
  give love, give joy, give more, give kindness, give time, give everything
  trust love, trust you, trust me, trust kindness
  resist now, resist always, resist everyday
  more love, more joy, more fun, more kindness, more power, more time, more play, more justice
  so good, so beautiful, so loud, so fun, so strong, so you
  hello you, hello beautiful, hello love, hello nyc, hello la, hello chi
  you can, you will, you win, we can, we will, we win, we believe, we resist
  our time, our power, your power, own it, believe it, work it, change it, win it, live it
  change everything, forever love, forever strong, yes and
  equality now, equality forever, justice now, justice forever, kindness always, kindness everyday, joy everyday
  go time, go now, go play, ok go, lets go, lets play
  something good, something new, something beautiful
`).filter(p => p.every(w => w in LABEL));

export const PHRASES = list(`
  love is lovepride, love is everything, love is power, love is strong, love is forever, love is beautifulpride, everything is love, everything is beautiful
  kindness is everything, kindness is power, kindness is beautiful, time is everything, equality is everything, change is good, fun is good, work is play
  you are beautifulpride, you are so beautiful, you are everything, you are strong, you are love, you are good, you are so good, you are the change
  we are strong, we are beautiful, we are love, we are the change, our love is strong, our love is forever, your love is everything, your kindness is beautiful
  now is the time, the time is now, our time is now, your time is now
  time to play, time to change, time to win, time to resist, time to go, time for change, time for love, time for fun, a time to love, a time for change, a time for justice
  make time for love, make time for joy, make time for fun, make time for you, make time to play
  yes we can, yeah we can, yeah you can, yes we will, yes you can, yes you will, yes it is, yes to love, yes to everything
  we can do it, you can do it, we can do better, we can change everything, you can change everything, we can win, we will win, you will win, we will resist, believe you can
  everything will be ok, it will be ok, we will be ok, it is ok, you are ok
  are you in, are you ok, are you in love, can you believe it, you better believe it, you better work, do you believe, do you believe in love, do you trust me, do you love me, is it love, can we play
  go for it, go for the win, go fight win, go be you, go do good, go do something, go make something, good to go, for the win, play to win, win the fight, the good fight
  work for it, fight for it, fight for love, fight for equality, fight for justice, work for change, something to fight for, something to believe in, something so strong
  live for today, live for love, live for now, live to love, live to play, live in the now, live and love, today we live, lets live for today
  do it for love, do it for fun, do it for you, play for fun, play for love, play it loud, fast and loud, strong and beautiful, work and play, play play2 play3, a b c
  you and me, you and me forever, love and2 kindness, love and joy, equality and2 justice, la and2 nyc
  now and forever, now and always, always and forever, forever and always, today and2 everyday, forever in love
  make it so, make it beautiful, make it better, make it fun, make it loud, make it new, make it good, make it work, make it in nyc, you can make it in nyc, so be it
  do it now, do it well, do it today, do it better, do more good, do everything in love, do justice love kindness, be well do good work
  lets do it, lets do good, lets make love, lets make believe, lets make change, lets make something beautiful, lets start something, lets change everything, lets go nyc, lets go la, lets go chi
  be the change, be more you, always be you, always be good, change for good, change for the better
  trust your power, own your power, own your time, believe in your power, the power is in you, believe in love, believe in you, believe in kindness, believe in change
  trust in love, in love we trust, in kindness we trust
  love will win, love will always win, kindness will win, justice will win, equality will win, fight the power, power to you, more power to you, good for you, good luck to you, hello to you
  start something new, start something good, start something beautiful, start something today
  make something new, make something good, make something beautiful, make something you love, do something you love, do something good, do something beautiful, do something new
  make today beautiful, make everyday beautiful, make your own luck, make your own fun, love your work, love the work you do, love everything you do
  give it time, give it everything, give me love, give me joy, give me more, give more love, give kindness everyday, more to love
  love you more, love you always, love you forever, love me do, love me always, you make it better, you make it fun, you make me better, you make everything better
`).filter(p => p.every(w => w in LABEL));

export const say = p => {
  const t = p.map(w => LABEL[w]).join(' ').toLowerCase()
    .replace(/\bnyc\b/g, 'NYC').replace(/\bla\b/g, 'LA').replace(/\bchi\b/g, 'CHI').replace(/\bok\b/g, 'OK').replace(/\ba b c\b/, 'A B C');
  return t.charAt(0).toUpperCase() + t.slice(1);
};
