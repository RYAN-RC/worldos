// The first articles and the guarantees that enforce them, as code.
// CONSTITUTION.md and docs/guarantees.md must say the same thing; the test in
// test/constitution.test.ts fails if they drift apart.

export interface Article {
  n: number;
  bold: string;
  rest: string;
}

export const ARTICLES: readonly Article[] = [
  { n: 1, bold: "You own your node.", rest: "Anything you put in, you can take out and move to another host." },
  { n: 2, bold: "Off duty means off.", rest: "The search never reaches an ability that is off duty, and nobody is ranked down for going off duty or for saying no." },
  { n: 3, bold: "Every rule is public,", rest: "and every change is voted on with its simulation attached." },
  { n: 4, bold: "Every count is public,", rest: "and no person can be picked out of one." },
  { n: 5, bold: "Nobody profits from matching.", rest: "Fees are flat and cover costs, and any surplus goes back to members." },
  { n: 6, bold: "Unmet need is always visible,", rest: "and it rises to the next ring until it is met." },
  { n: 7, bold: "Nature has a seat.", rest: "Places and ecosystems are nodes, with guardians who answer for them." },
  { n: 8, bold: "Two lines bind every ring.", rest: "Nobody below the floor of needs, no ring over its share of the ceiling, and every ring reports where it stands on both." },
  { n: 9, bold: "Nobody is removed", rest: "without a reason, an appeal and a public count." },
  { n: 10, bold: "An agent acts only within limits its person set,", rest: "and the person can override it at any time." },
  { n: 11, bold: "No power is permanent.", rest: "Every power is a lease that ends unless renewed, and whoever granted it can shrink it or take it back at any moment. That includes the founders and the machines." },
  { n: 12, bold: "No score follows you.", rest: "Nobody is summed up in one number. What others attest about you is specific, yours to carry and dispute, and it fades with time. No history counts as zero, never as a minus." },
  { n: 13, bold: "The same pay for the same work, with every dollar shown.", rest: "A rate is one published rule, the same for everyone who does that work, or the price the worker posts. Every price shows its parts, and a tip belongs to whoever earned it." },
  { n: 14, bold: "Links belong to the people they join.", rest: "A directory can help others find you. It can never hold your customers, your record or your name." },
  { n: 15, bold: "Good enough, then take turns.", rest: "Nobody is ranked by how popular they are. Among everyone who can meet a need, the search asks whoever has waited longest, and anyone can still ask for someone by name." },
  { n: 16, bold: "Open calls, not inside tracks.", rest: "Anything the commons pays for or has too few of goes to the whole ring at once, and when more people qualify than there are places, the places are drawn by lot." },
  { n: 17, bold: "What compounds is shared.", rest: "Whoever grows on the commons gives part of that growth back as a stake held by everyone in the ring." },
  { n: 18, bold: "No lock-in.", rest: "Nobody can be made to list in only one place, or to charge more anywhere else." },
  { n: 19, bold: "Prices seek balance, not profit.", rest: "A price covers what the work costs and what the worker needs to live well, and no more. When there aren't enough people to meet a need, the pay for that work goes up to bring more people in, and all of the increase goes to the worker. The fee never moves. When there are more people than the need, the price falls back toward cost. Nobody pays more because they need it more, and the floor covers anyone who can't pay." },
];

export interface GuaranteeInfo {
  n: number;
  title: string;
  article: number;
}

export const GUARANTEES: readonly GuaranteeInfo[] = [
  { n: 1, title: "Signed or it didn't happen.", article: 10 },
  { n: 2, title: "Private by default.", article: 1 },
  { n: 3, title: "Off means off.", article: 2 },
  { n: 4, title: "Two signatures make a flow.", article: 13 },
  { n: 5, title: "Your id outlives your host.", article: 1 },
  { n: 6, title: "Export is complete.", article: 1 },
  { n: 7, title: "Withdrawal spreads.", article: 2 },
  { n: 8, title: "Counts never name.", article: 4 },
  { n: 9, title: "Rules are floors.", article: 8 },
  { n: 10, title: "History is append-only.", article: 3 },
  { n: 11, title: "No power is permanent.", article: 11 },
  { n: 12, title: "No score.", article: 12 },
  { n: 13, title: "Every price shows its parts.", article: 13 },
  { n: 14, title: "Balance, not profit.", article: 19 },
  { n: 15, title: "Bedrock holds.", article: 3 },
];

export function articleFor(guarantee: number): number {
  const g = GUARANTEES.find((x) => x.n === guarantee);
  if (!g) throw new Error(`no guarantee ${guarantee}`);
  return g.article;
}
