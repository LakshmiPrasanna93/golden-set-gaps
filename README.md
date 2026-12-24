# Golden Set Gaps

Shows what your AI eval set doesn't cover, and which cases to write next.

[Try it](https://lakshmiprasanna93.github.io/golden-set-gaps/)

## Contents

[Executive summary](#executive-summary) · [Problem and target user](#problem-and-target-user) · [My role](#my-role) · [Product decisions](#product-decisions) · [Evidence and results](#evidence-and-results) · [Limitations](#limitations) · [Next decision](#next-decision) · [Technical documentation](#technical-documentation)

## Executive summary

An AI feature can pass every test and still fail in front of users, because nobody wrote the test that mattered. Golden Set Gaps takes what people ask your AI and the cases you already have, and gives you:

- **Coverage:** how much of the plan you've written. Extra cases where you already had enough don't count.
- **A grid** of every intent and kind, with the empty boxes outlined
- **The next ten cases to write**, most urgent first
- **What a perfect score still hides.** If 10 cases out of 10 pass, the real failure rate could still be as high as 26%.

## Problem and target user

**Who:** the people who own an AI feature's eval set and decide which cases to write next.

**The problem:** a pass rate only says how the feature did on the cases someone wrote. It says nothing about the intents, edge cases and attacks that have no case at all, and a small set that passes 100% can still hide a high real failure rate.

## My role

| | |
|---|---|
| **My contribution** | I chose the problem and the product direction, and decided what shipped. |
| **Development** | AI-assisted, under my direction. |
| **AI in the product** | **None.** It plans test cases for AI features, using a formula. |
| **Evidence and docs** | 9 tests, on made-up sample data. No PRD, and not tried on a real eval set yet. |

## Product decisions

- **Square root of traffic, not plain traffic.** Otherwise the most common question takes nearly the whole set, and it's usually the easiest.
- **Risk counts for more than volume.** "Delete my account" is 3% of the sample traffic and near the top of the list.
- **Ten cases at a time.** A list of 75 gaps gets ignored. Ten is an afternoon.

## Evidence and results

All 9 tests pass. It runs on made-up sample data and has not yet been tried on a real eval set or with users.

## Limitations

- It counts cases. It can't tell whether they're good ones.
- The mix and the risk weights are sensible starting points, not standards.
- The sample data is made up.

## Next decision

**Read a real eval file and count cases by tag.** Today intents and cases are typed or pasted in as text, which is the main thing stopping it being used on a real eval set.

After that:
- Tracking coverage from one release to the next

## Technical documentation

### What goes in

- What people ask your AI, with each intent's share of traffic and how bad a wrong answer would be
- The cases you already have, by intent and by kind: typical, edge or adversarial
- How many cases you want in total

### How the plan is worked out

Each intent gets cases in proportion to the square root of its traffic, multiplied by risk (low 1, medium 2, high 4), with a minimum of five. Half are typical, 30% edge and 20% adversarial.

The hidden failure figure is the 95% upper limit when every case passes: 1 − 0.05^(1/n).

### Run it

Open `index.html`. For the 9 tests, with Node 18 or later:

```bash
node --test
```
