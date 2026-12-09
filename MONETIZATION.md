# Papersseum: sponsors and monetization

Research date: 16 Oct 2026. Sources gathered with Exa. Figures marked (unverified) could not be confirmed.

## The short version

1. **Entry fees with cash prizes are illegal now.** India's Promotion and Regulation of Online Gaming Act 2025 has been in force since 1 May 2026. It bans any online game where players pay to enter and play for money, "irrespective of whether such game is based on skill, chance, or both". Penalties run up to 3 years and Rs 1 crore. Paid in-game coins that link to rewards also count as stakes. Keep entry free and have sponsors pay for prizes. ([Act text](https://www.meity.gov.in/static/uploads/2025/10/8a7f103cefc68ed8aaa2ebc9a2ed7c13.pdf), [PIB](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2254606&lang=2&reg=3))
2. **The buyers are quant and trading firms, and they pay for hiring.** Battlecode, Cambridge Battlecode, Terminal and Halite are all funded by HRT, Jane Street, Citadel, Two Sigma and similar firms. Their sponsorship is a recruiting budget, not a marketing one.
3. **Your best asset is that every match can be replayed.** Each match is deterministic from its seed and action log, so a ranking is an auditable record of who builds good agents under a time limit. A resume list alone cannot show that. Lead every pitch with it.
4. **Over time, private seasons are the best business.** You already restrict sign-up by email domain, so selling branded ladders to other colleges, clubs and companies needs little new code.

## Part 1: Sponsors

### What comparable competitions do

| Competition | Who pays | What they get | Prizes |
|---|---|---|---|
| MIT Battlecode | HRT, Jump, Jane Street, Citadel. Tiers from $500 (startup) up to $25k (Platinum) | Resume book at the lowest tier. Finalist meetings, a named award and a talk slot at the higher tiers | $20k+ |
| Cambridge Battlecode 2026 | HRT (Platinum). Citadel, G-Research, Jane Street, QRT (Gold). **Anthropic** (Bronze) | Finalists get a trip to HRT's offices | GBP 15k |
| Terminal (Correlation One) | Citadel | Candidates already screened by application and an assessment | about $15k per regional event, including India |
| Halite (Two Sigma) | Two Sigma, run in-house | Beating the house bot could replace a coding test, and top tiers skipped a first-round interview | (unverified) |
| Coder One / Bomberland | MongoDB, GitLab and others | Branding and a Twitch finale | AUD 5-10k |
| Russian AI Cup | VK / Mail.ru | Employer brand | 1M RUB |

Sources: [Battlecode brochure](https://www.scribd.com/document/1026753183/Battlecode-Sponsorship-Brochure-2026-w-Startup), [Cambridge Battlecode](https://codeforces.com/blog/entry/157287), [Correlation One](https://www.correlation-one.com/blog/india-terminal-competition-september-2022), [Halite recruiting rules](https://github.com/HaliteChallenge/Halite-II/blob/master/website/learn-programming-challenge/contest-rules/two-sigma-recruiting.md), [Coder One](https://www.coderone.dev/).

Patterns worth copying:
- Offer a cheap tier that is only the resume book, so a small firm can say yes on the first email.
- Name a round or award after the sponsor. It costs you nothing.
- Copy the Halite hook: "beat our house bot and skip the online assessment" is an offer a firm can actually use.
- Prizes can be small. Contests run on $1-5k in prizes.

### Indian price ranges

- Small single events at IIIT Allahabad (IEEE student branch): Gold Rs 35K+, Silver Rs 25K+, Bronze Rs 15K+ ([brochure](https://ieeesb.iiita.ac.in/sponsors.pdf))
- NIT fests: title sponsor Rs 2-5L ([OJASS](https://sponsor.ojass.org/), [NiT Fiesta](https://nit.ac.in/nitfiesta/sponsorship/))
- Estimate for one Papersseum season at IIITDM, based on the above (unverified): **Rs 25K to 1.5L total.**

Proposed tiers:

| Tier | Price | What the sponsor gets |
|---|---|---|
| Title | Rs 75K-1.5L | Name on the season, a named final, interviews with the top 10, full leaderboard and replay access, a talk slot |
| Prize | Rs 40-75K | Pays a prize, gets a named award, interviews with the top 10 |
| Resume book | Rs 15-25K | Opt-in list of participants with ratings and replay links |
| Community (in-kind) | credits, swag | Logo, plus a mention in /learn |

### Who to approach, in order

1. **IICPC, as a partner.** It already runs QuantFest with Jane Street and Optiver as co-title sponsors, Tower as Platinum, and HRT and IMC. Pitch Papersseum as its bot or ML track, which gets you to firms that would not answer a single college. It is IIT-centric, so go in through faculty. Contact: iicpc.india@gmail.com. ([IICPC sponsors](https://iicpc.com/sponsors), [Tower at QuantFest](https://tower-research.com/building-the-future-of-quantitative-talent-tower-at-iicpc-quantfest-2025/))
2. **Tower Research.** It already adds ML challenges to campus events and hires from them. Ask for a cash prize plus finalist interviews.
3. **Graviton, Quadeye, AlphaGrep, Squarepoint, DE Shaw India.** Mid-size firms where Rs 50K-1.5L is a normal amount to spend on hiring. Use the T&P cell's recruiter contacts for warm introductions.
4. **Your own T&P cell's recruiter list.** These companies already hire from IIITDM, so the hiring offer lands with them most easily.
5. **AI labs and AI tools companies.** Anthropic sponsoring Cambridge Battlecode in 2026 shows labs now spend here. Pitch them the LLM-arena angle (see Part 2).
6. **Modal for Academics.** GPU credits for people training their bots. In-kind. ([modal.com/academics](https://modal.com/academics))
7. **Weights & Biases.** Free for academics. In-kind, as a community partner for training logs. ([wandb.ai/site/research](https://wandb.ai/site/research/))
8. **GitHub Campus Experts.** Training and event support. Applications open each July. ([docs](https://docs.github.com/en/education/about-github-education/use-github-at-your-educational-institution/applying-to-be-a-github-campus-expert))
9. **MLH Member Event.** Swag and a community manager. It is built for hackathons, so it may not fit a ladder. ([mlh.com](https://www.mlh.com/event-membership))
10. **Unstop, GfG, Coding Ninjas, HackerEarth.** Usually promotion and certificates rather than cash (unverified).

How to make the approach, from MLH's sponsorship guide ([MLH guide](https://guide.mlh.com/general-information/getting-sponsorship/the-5-step-mlh-sponsorship-process)):
- Email the campus recruiting or DevRel lead, not a generic inbox.
- Send no links or attachments in the first email.
- Follow up up to three times, one to two weeks apart.
- Ask what they spent on campus events last year before you name a price.

## Part 2: Revenue beyond sponsors

| Option | Evidence | Fit | First step |
|---|---|---|---|
| **Private seasons (white-label)** | EvalAI charges $125-850/month per hosted challenge and is dropping code-upload challenges, the format you do best ([pricing](https://evalai.readthedocs.io/en/latest/01-getting-started/pricing.html)). Kaggle Community hosting is free but has no live bot ladder. | High | Make `season.allowed_email_domain` a per-tenant setting. Run one free pilot with a friendly college, then charge Rs 10-25K per season (unverified price). |
| **Course kit** | Battlecode is MIT course 6.9610, worth 6 units of credit ([battlecode.org](https://battlecode.org/about.html)). | Medium-high | Package /learn with a private ladder as an RL or game-AI lab kit, and pilot it with one faculty member at IIITDM. |
| **LLM agent arena** | Kaggle Game Arena (with Google DeepMind) ranks frontier models on games by Elo and invites outside games at kaggle-benchmarks@google.com ([FAQ](http://www.kaggle.com/game-arena-faq)). | Medium, mostly PR | Write a thin LLM wrapper, run 4-6 models, publish the leaderboard and replays, and send it to Kaggle and to AI lab eval teams. This is your best way to reach AI-lab sponsors. |
| **Hiring product** | CodinGame for Work starts around $349/month, and HackerRank charges $165-449/month ([comparison](https://www.hiretruffle.com/compare/hackerearth-vs-hackerrank)). | Medium | Add an opt-in recruiter view: verified rating, replay links, CSV export. This is also what the resume book tier delivers. |
| **Bot Forge cosmetics** | Generals.io earned about $1K/month from ads and a supporter tier ([Changelog](https://podscripts.co/podcasts/the-changelog-software-development-open-source/creating-and-selling-multiplayer-online-games-interview)). Students rarely pay. | Low | Only direct purchases (Rs 49-99). No in-game currency, nothing tied to prizes. |
| **Entry-fee tournaments** | Banned under the 2025 Act. | Not allowed | Don't build it. |

## Recommended sequence

1. **Run season one free, sponsored by one firm.** Track participants, uploads, active bots per round and matches played. These numbers are the pitch, and you do not have them yet.
2. **Build the recruiter view (rating, replays, opt-in CSV).** It is the deliverable for every hiring-focused tier, so build it before you pitch.
3. **Write a one-page prospectus with the four tiers above.** Send it to the T&P recruiters and Tower first, and to IICPC in parallel.
4. **Open sign-up to a second college.** The domain lock caps the talent pool. Firms pay more as the pool grows, and it pilots private seasons at the same time.
5. **Ship the LLM arena as a side project** once the core season is stable.
