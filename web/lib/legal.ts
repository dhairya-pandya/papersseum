// Draft legal copy. The organisers must replace every {{placeholder}} below
// before launch; they are listed in the PR description.
export const LEGAL = {
  organiser: "{{organiser}}",
  contact: "{{contact}}",
  jurisdiction: "{{jurisdiction}}",
  updated: "15 October 2026",
};

export type LegalSection = { heading: string; body: string[] };

export const PRIVACY: LegalSection[] = [
  {
    heading: "What we store",
    body: [
      "When you sign in with Google we store your Google account email address and display name.",
      "When you upload a bot we store the Python file, its version history and the result of every check it went through.",
      "When your bot plays we store each match: the seed, the actions, the finishing order and the rating changes.",
    ],
  },
  {
    heading: "Who can see what",
    body: [
      "Bot names, ratings, match results and replays are public. Anyone can see them without signing in.",
      "Your uploaded code is private. Only the organisers and the match worker can read it, and you cannot download it back.",
      "Your email address is never shown on the site. The organisers can see it so they can contact you about the competition.",
    ],
  },
  {
    heading: "Email",
    body: [
      "Email notifications are off unless you turn them on in your settings. You can turn them off again at any time.",
      "Everything we would email you also appears in your inbox on the site.",
    ],
  },
  {
    heading: "How long we keep it",
    body: [
      "We keep your data until the organisers delete the season's data after the competition ends.",
      `To have your account and bots deleted sooner, write to ${LEGAL.contact}.`,
    ],
  },
  {
    heading: "Who runs this",
    body: [`Papersseum is run by ${LEGAL.organiser}. Questions about your data go to ${LEGAL.contact}.`],
  },
];

export const TERMS: LegalSection[] = [
  {
    heading: "Taking part",
    body: [
      "One account and one bot per person. Your bot must be your own work, or clearly credit what it builds on.",
      "Follow the rules in the competition guide. The organisers decide how to apply them, and their decision on rankings is final.",
    ],
  },
  {
    heading: "Your code",
    body: [
      "You keep the rights to the code you upload. You allow the organisers to store it and run it in matches for the length of the competition.",
      "Do not upload code that tries to escape the sandbox, reach the network, read other players' bots or disrupt matches. Doing so gets the bot banned.",
    ],
  },
  {
    heading: "The service",
    body: [
      "Papersseum is run by students, for free, on a small budget. Matches may pause, and results may be recomputed if a fault is found.",
      "The site is provided as it is, without any promise that it will always be available or free of errors.",
    ],
  },
  {
    heading: "Changes and contact",
    body: [
      "If these terms change, the date at the top of this page changes with them.",
      `These terms are governed by the law of ${LEGAL.jurisdiction}. Questions go to ${LEGAL.contact}.`,
    ],
  },
];
