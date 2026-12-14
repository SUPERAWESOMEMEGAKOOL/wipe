import type { Skill } from "@/lib/drills/types";

/**
 * Training guides: short tips for getting better at each skill Wipe tests. The same for everyone (v1).
 * Only well-known techniques, with the source named where there is one. No claims about the brain.
 */
export interface Lesson {
  title: string;
  /** Paragraphs. */
  body: string[];
  /** A worked example, one line each (shown in a grey block). */
  example?: string[];
  /** Where the technique comes from, as a short citation. */
  source?: string;
}

export interface SkillGuide {
  skill: Skill;
  /** One line under the skill's name on the front page box. */
  teaser: string;
  lessons: Lesson[];
}

export const GUIDES: Record<Skill, SkillGuide> = {
  thinking: {
    skill: "thinking",
    teaser: "How to read a pattern puzzle",
    lessons: [
      {
        title: "One feature at a time",
        body: [
          "Each puzzle hides a few rules, and every rule is about one feature: shape, number, colour, size or position.",
          "Take one feature and follow it along the top row, then down a column. Once you've found its rule, move on to the next feature. Trying to see the whole picture at once is the usual way to get lost.",
        ],
        source: "Carpenter, Just & Shell (1990), What one intelligence test measures",
      },
      {
        title: "Picture the answer before you look",
        body: [
          "Work out what the missing tile should look like before you look at the options. Then look for that tile.",
          "If you go to the options first, the near-misses pull you towards them. People who build the answer first tend to score higher.",
        ],
        source: "Vigneau, Caissie & Bors (2006), Intelligence",
      },
      {
        title: "Rule out, then choose",
        body: [
          "If you're stuck, use the rules you have found to cross out options. An option that breaks even one rule can't be the answer.",
          "Two options left? Look again at the one feature where they differ.",
        ],
      },
      {
        title: "Mind the clock",
        body: [
          "You have 30 seconds a puzzle. If nothing is clicking after about 20, eliminate what you can and pick. A blank scores the same as a wrong answer.",
        ],
      },
    ],
  },

  reaction: {
    skill: "reaction",
    teaser: "Get ready, then let the colour move you",
    lessons: [
      {
        title: "Be ready before the change",
        body: [
          "Rest your finger lightly on the key, mouse button or screen, so pressing is the only movement left. Lifting your hand first costs time.",
          "Sit comfortably and keep your eyes on the middle of the screen.",
        ],
      },
      {
        title: "React, don't guess",
        body: [
          "The wait before the screen changes is random, so guessing the moment doesn't work. Early presses, and presses under 100 ms, don't count: the try is repeated, and too many start the test again.",
          "Stay relaxed and let the colour change set you off.",
        ],
      },
      {
        title: "Warm up and test in good conditions",
        body: [
          "Your first try or two is often slower, so don't judge a test by its first press.",
          "Tiredness and distractions slow everyone down. Choose a time when you're alert.",
        ],
      },
      {
        title: "Same device, same setup",
        body: [
          "Screens, mice and keyboards each add their own delay, often tens of milliseconds. Compare your scores on the same device, so the only difference is you.",
        ],
      },
    ],
  },

  memory: {
    skill: "memory",
    teaser: "Remember more by grouping",
    lessons: [
      {
        title: "Chunk it",
        body: [
          "Most people can hold about four separate things in mind at once. The trick is to make each \"thing\" bigger.",
          "Break the sequence into groups of three or four and remember each group as one piece.",
        ],
        example: ["9 separate taps → 3 groups of 3", "\"top row left to right\" is 1 chunk, not 3 taps"],
        source: "Miller (1956); Cowan (2001), Behavioral and Brain Sciences",
      },
      {
        title: "See the shape",
        body: [
          "Picture the path the lit tiles draw: a line, a corner, a zigzag, a triangle. Shapes are easier to keep than a list of positions.",
          "Each round is a new sequence, so build the shape fresh each time.",
        ],
      },
      {
        title: "Give the tiles names",
        body: [
          "Number the tiles in your head, 1 to 9 like a phone keypad, and say the sequence to yourself as it plays: \"1, 5, 9, 6\".",
          "Now you're remembering it twice, as a picture and as words, so if one slips the other can carry you.",
        ],
      },
      {
        title: "For long sequences: the memory palace",
        body: [
          "Picture a route you know well, like your home from the front door to the kitchen. Place each item at a spot along the way, then walk the route to recall them.",
          "It takes practice to get fast, but it's the method memory champions use.",
        ],
        source: "Dresler et al. (2017), Neuron",
      },
    ],
  },

  arithmetic: {
    skill: "arithmetic",
    teaser: "Shortcuts for faster sums",
    lessons: [
      {
        title: "Add from the left, and make tens",
        body: [
          "Add the tens first, then the ones. It's how you'd say the answer anyway.",
          "When the ones are close to 10, round up and take back.",
        ],
        example: ["47 + 38 → 70 + 15 = 85", "47 + 38 → 47 + 40 − 2 = 85"],
      },
      {
        title: "Subtract by counting up",
        body: ["Instead of taking away, count from the smaller number up to the bigger one."],
        example: ["92 − 57 → 57 + 3 = 60, + 32 = 92 → 3 + 32 = 35"],
      },
      {
        title: "Split to multiply",
        body: [
          "Split the bigger number into tens and ones, multiply each part, and add.",
          "Times 9 is times 10 minus one lot. Times 5 is half of times 10.",
        ],
        example: ["14 × 7 → 10 × 7 + 4 × 7 = 70 + 28 = 98", "36 × 9 → 360 − 36 = 324", "48 × 5 → 480 ÷ 2 = 240"],
      },
      {
        title: "Know the tables cold",
        body: [
          "Every multiplication and division in the test uses a number from 2 to 12. If 7 × 8 = 56 comes back instantly, every problem built on it gets quicker.",
          "Division is the same table backwards: for 84 ÷ 7, ask \"7 times what is 84?\"",
        ],
      },
      {
        title: "Type and go",
        body: [
          "A correct answer moves on by itself, so there's no need to press Enter. Keep your hand on the number keys and your eyes on the next problem.",
        ],
      },
    ],
  },

  language: {
    skill: "language",
    teaser: "Find words faster",
    lessons: [
      {
        title: "Go through the second letter",
        body: [
          "Don't wait for words to come to you: go and get them. With the letter S, work through sa-, se-, si-, so-, su-, then the blends sh-, st-, sp-, str-.",
        ],
        example: ["sa: sand, salt, safe", "sh: ship, shoe, shelf", "st: stone, star, stop"],
      },
      {
        title: "Cluster, then switch",
        body: [
          "Words come in small groups that sound alike, like the second-letter groups above or rhymes (sand, stand, strand). Use a group up, then switch to a new one.",
          "Switching often is what goes with higher scores. When you've had nothing for a few seconds, switch.",
        ],
        source: "Troyer, Moscovitch & Winocur (1997), Neuropsychology",
      },
      {
        title: "Go for new roots",
        body: [
          "Forms of one word count once: walk, walks and walked are one word. Move on to a new word rather than another form of the last one.",
        ],
      },
      {
        title: "Short words count too",
        body: ["A three-letter word scores the same as a long one, and it's quicker to type. Don't skip the easy ones."],
      },
    ],
  },

  typing: {
    skill: "typing",
    teaser: "Better form for faster typing",
    lessons: [
      {
        title: "Start from home",
        body: [
          "Rest your left fingers on A S D F and your right on J K L ;, thumbs on the space bar. The small bumps on F and J let you find them without looking.",
          "Each finger looks after its own column of keys and comes back home after each press.",
        ],
      },
      {
        title: "Same finger, same key",
        body: [
          "You don't need textbook touch typing to be fast, but you do need consistency. Fast typists press each key with the same finger every time, so their hands learn it.",
        ],
        source: "Feit, Weir & Oulasvirta (2016), How We Type, CHI",
      },
      {
        title: "Eyes on the screen",
        body: [
          "Every glance down breaks your rhythm and hides the next word. Keep your eyes on the text and read a word ahead while you type.",
          "If you can't yet type without looking, practise slowly until you can. It's slower at first, then faster.",
        ],
      },
      {
        title: "Accuracy first, then speed",
        body: [
          "Fixing a mistake costs more than typing a bit slower. Aim for a steady rhythm with almost no errors. Your speed will rise on its own.",
        ],
      },
      {
        title: "Sit relaxed",
        body: [
          "Sit up, shoulders loose, forearms about level with the keyboard, wrists floating rather than bent or resting hard. Tension slows your fingers and tires them sooner.",
        ],
      },
    ],
  },

};

/** True for one of the six skills (and nothing inherited from Object, like "toString"). */
export function isSkill(s: string): s is Skill {
  return Object.prototype.hasOwnProperty.call(GUIDES, s);
}
