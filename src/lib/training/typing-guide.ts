/** The typing guide: one tip per step, each with a short task to type before moving on. */
export interface TypingStep {
  title: string;
  /** The one line under the title. */
  line: string;
  rounds: string[];
  /** Blur the keyboard, so the task is typed without looking (the finger name still lights up). */
  hideKeyboard?: boolean;
  /** Wrong keys stay until deleted with Backspace. */
  mustFix?: boolean;
  /** Hide the row of finger names. */
  noFingers?: boolean;
  /** A picture shown above the task. */
  figure?: "posture";
}

export const TYPING_STEPS: TypingStep[] = [
  {
    title: "Start from home",
    line: "Left fingers on A S D F, right fingers on J K L ;. Feel for the bumps on F and J. Type each lit key.",
    rounds: ["asdf", "jkl;", "asdf jkl;"],
  },
  {
    title: "Same finger, same key",
    line: "Each finger reaches up and down its own colour, then comes home. Follow the lit key.",
    rounds: ["fgf jhj", "ded kik", "sws lol", "fvf jmj", "the sad dog"],
  },
  {
    title: "Eyes on the screen",
    line: "The keyboard is hidden. Keep your eyes on the words; the finger to use still lights up below.",
    rounds: ["sea", "has a lid", "all the fish"],
    hideKeyboard: true,
  },
  {
    title: "Accuracy first",
    line: "A wrong letter stays orange until you delete it with Backspace. Go steady: fixing costs more than slowing down.",
    rounds: ["slow is smooth", "smooth is fast"],
    mustFix: true,
    noFingers: true,
  },
  {
    title: "Sit relaxed",
    line: "Shoulders loose, forearms level, wrists floating straight. Set yourself up like the left picture, then type ready.",
    rounds: ["ready"],
    noFingers: true,
    figure: "posture",
  },
];
