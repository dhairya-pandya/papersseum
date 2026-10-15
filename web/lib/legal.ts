// Draft legal copy. The organisers must replace every {{placeholder}} below
// before launch; they are listed in the PR description.
export const LEGAL = {
  organiser: "{{organiser}}",
  contact: "{{contact}}",
  jurisdiction: "{{jurisdiction}}",
  updated: "15 October 2026",
};

export type LegalSection = { heading: string; body: string[] };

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
