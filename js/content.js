/* ==========================================================================
   EVERYTHING YOU WANT TO CHANGE LIVES IN THIS FILE.
   Edit the text between the quotes. Keep the quotes and commas.
   ========================================================================== */

export const CONTENT = {
  name: 'Aaliya',
  age: 18,

  // The site stays locked (showing a countdown) until this moment, in HER local time.
  // To preview before then, open the site with  ?preview  at the end of the link.
  unlockDate: '2026-12-24T00:00:00',

  // Colour theme: 'twilight' (night sky + pink), 'blush' (rose), 'aurora' (mint + violet).
  // Try them without editing: add ?preview&theme=blush to the link.
  theme: 'twilight',

  // Music: put an mp3 in an "assets" folder and write its path here, e.g. 'assets/song.mp3'.
  // It starts as soon as the site unlocks (or on her first tap, if the browser blocks autoplay) and loops.
  music: 'assets/music/aeroplane.mp3',

  invitation: {
    kicker: 'You are cordially invited',
    title: "Aaliya's 18th",
    line: 'A little celebration, made just for you',
    date: '24 · 12 · 2026',
    rsvp: 'Accept the invitation ♡',
  },

  // Captions shown under the star-particle shapes (name, "Happy 18th Birthday", heart).
  particleCaptions: [
    'for Aaliya, written in stars',
    'eighteen looks good on you',
    'a few thousand tiny stars, all for you',
  ],

  cake: {
    wishTitle: 'Make a wish oiiii',
    wishSub: 'Then blow out the candles. Really, blow into your phone.',
    doneTitle: 'Happy Birthday!',
    doneSub: 'I hope every single wish of yours comes true.',
  },

  // Each memory becomes a glowing star in the galaxy. Add as many as you like.
  // photo: 'assets/photos/memory1.jpg'  (or null for a placeholder)
  memories: [
    {
      title: 'An Unexpected Beginning, A Meaningful Connection',
      date: 'Where it all began',
      text: "It all began with a wedding invitation a little website you created, something I happened to come across and became curious about. What started as a question about a project slowly became conversations, laughter, little jokes, and a connection I never saw coming. It's fascinating how life introduces certain people through the most ordinary circumstances. Sometimes, all it takes is one question, one message, or one simple inquiry to open the door to a collection of memories you'll always want to keep.",
    },
    { title: 'The Conversations That Belonged to Midnight', date: 'Special Nights', text: "Somewhere between midnight and sunrise, we had our own little world. We would talk endlessly, blabber, and let our thoughts wander without a filter, as if the night had quietly taken away our ability to keep secrets. And then morning would arrive, bringing with it a strange little agreement neither of us remembered half the things we said. Perhaps that was the magic of our midnight calls. We just needed each other on the other end of the call." },
    { title: 'Yakkooow x Thambi',  text: "It started with two simple words, Akka and Thambi. She became my Akka, and I became her Thambi (a little tradition of our own). Somewhere along the way, those names became more than just the way we addressed each other. They became our language of affection, endless teasing, silly arguments, inside jokes, and countless moments of laughter. Funny how two little words can make two people feel so close.", photo: null },
    { title: 'Two Perspectives, One Beautiful Frame', text: "Perhaps it wasn't just a coincidence that two people who see the world through a camera lens found their way into each other's lives. Two photographic minds, each with a different perspective, yet sharing the same appreciation for the little details others often overlook. While the world sees moments passing by, we find beauty in freezing them. We notice the light, chase the perfect frame, and turn ordinary seconds into something worth remembering.", photo: null },
  ],

  // Polaroids in the 3D photo spiral. src: 'assets/photos/1.jpg' or null for a placeholder.
  photos: [
    { src: 'assets/photos/KAZ_8634.jpg', caption: 'Our first picture together!♡' },
    { src: "assets/photos/2.jpeg", caption: 'The picture I love till date' },
    { src: "assets/photos/3.jpeg", caption: 'Aiyooo azhaguuuuuuu' },
    { src: 'assets/photos/hand.jpeg', caption: 'Kaiiiiiiiiiiiiiiiiiii' },
    { src: 'assets/photos/Machakanni.jpeg', caption: 'My Machakanniiiiii' },
    { src: 'assets/photos/eyes.jpeg', caption: 'Andha kanna paathaaka, Love-uh thaana varaadha?' },
    { src: 'assets/photos/fav.jpeg', caption: 'That dayy!!!' },
    { src: 'assets/photos/ahem.jpeg', caption: 'Ahemmmmm' },
  ],

  reasonsTitle: 'Things I adore about you',
  reasons: [
    'The way you got close to me without even trying hard',
    'The way you make me feel prioritized and loved!',
    'The way you say "Poda Mairee"',
    'The way you mummble when I wake you up every morning',
    '"Sollanum nu thnoudhu, but vena"',
    '"Adeee, enakku onna pudikkum oiiii"',
    "You're you, and that's my favourite thing yakkowww. Keep shining!",
  ],

  // The letter, typed out after the gift opens. Each string is a paragraph.
  letter: {
    greeting: 'Dear Aaliya (Yakkowww),',
    body: [
      "I honestly don't know where to begin, because some people come into our lives so unexpectedly that we never really realise how important they are becoming until we look back at all the little moments we've shared.",
      "I don't know whether it was fate, coincidence, or simply one of those beautiful little surprises life has hidden somewhere along the way. But I'm genuinely glad our paths crossed.",
      "TBH naa yaarkoodayum ivalo close aanadhu illa and ivalo share pannadhu illa and I'm glad that you were the one to provide me that space where I can polambufy and rant evry shit.",
      "Happy birthday Yakkowwww. Hope this little corner of the internet makes you smile whenever you open it.",
    ],
    signoff: 'Endrum Ungal,',
    signature: 'Nitharshan',
  },

  finale: {
    title: 'Happy 18th Birthday',
    subtitle: 'Here’s to you, today and every day after.',
  },

  // Easter egg: tap the moon on the last screen this many times to reveal a secret message.
  secret: {
    taps: 5,
    title: 'you found it ✦',
    message: ' Lubbbb you soooo muchhh oiiii.',
  },

  // Optional: your own made-up words. They float softly across the last screen.
  ourWords: [],
};

export const THEMES = {
  twilight: { bg: '#07061a', bg2: '#1c1145', accent: '#ff7eb6', accent2: '#b79cff', gold: '#ffd59e', text: '#f7f0ff' },
  blush:    { bg: '#16070f', bg2: '#3d1430', accent: '#ff8fab', accent2: '#ffc2d6', gold: '#ffdcb0', text: '#fff3f6' },
  aurora:   { bg: '#030f16', bg2: '#0c2a3d', accent: '#6ff0c8', accent2: '#a99bff', gold: '#fff0a8', text: '#eefffb' },
};
