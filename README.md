# Golden Set Gaps

Shows what your AI eval set doesn't cover, and which cases to write next.

[Try it](https://lakshmiprasanna93.github.io/golden-set-gaps/) · [Check a whole release](https://lakshmiprasanna93.github.io/golden-set-gaps/release.html)

## Contents

[Executive summary](#executive-summary) · [Problem and target user](#problem-and-target-user) · [My role](#my-role) · [Product decisions](#product-decisions) · [Evidence and results](#evidence-and-results) · [Limitations](#limitations) · [Next decision](#next-decision) · [Technical documentation](#technical-documentation)

## Executive summary

An AI feature can pass every test and still fail in front of users, because nobody wrote the test that mattered. Golden Set Gaps takes what people ask your AI and the cases you already have, and gives you:

- **Coverage:** how much of the plan you've written. Extra cases where you already had enough don't count.
- **A grid** of every intent and kind, with the empty boxes outlined
- **The next ten cases to write**, most urgent first
- **What a perfect score still hides.** If 10 cases out of 10 pass, the real failure rate could still be as high as 26%.

### Release Check: from a prompt change to a release call

A coverage score alone doesn't say whether to ship. The [Release Check](release.html) page connects this tool to [Prompt Diff](https://github.com/LakshmiPrasanna93/prompt-diff), [Handoff Point](https://github.com/LakshmiPrasanna93/handoff-point) and your eval results, and makes one call: **don't release**, **not enough evidence**, or **ready to release**.

| Step | What it takes from the others | What holds a release |
|---|---|---|
| 1. Prompt change | Eval cases tied to each changed rule | A risky rule change with no test and no reason, or one that fails its test |
| 2. Test coverage | Case counts, read from the eval results | A high-risk request that isn't tested in full, a request with no cases, or under 80% of planned cases |
| 3. Eval results | The handoff point, to see which wrong answers a customer would get | Any high-risk wrong answer reaching a customer, under 90% right, or doing worse than the old prompt |
| 4. Handoff and cost | Confidence and outcome from the eval results | An agent that costs more than people, or a high-risk mistake that only just went to a person |

It ends with a release record you can copy: the findings, what's left to do, the marks used, and a line for who decided.

## Problem and target user

**Who:** the people who own an AI feature's eval set and decide which cases to write next.

**The problem:** a pass rate only says how the feature did on the cases someone wrote. It says nothing about the intents, edge cases and attacks that have no case at all, and a small set that passes 100% can still hide a high real failure rate.

## My role

| | |
|---|---|
| **My contribution** | I chose the problem and the product direction, and decided what shipped. |
| **Development** | AI-assisted, under my direction. |
| **AI in the product** | **None.** It plans test cases for AI features, using a formula. |
| **Evidence and docs** | 29 tests, on made-up sample data. No PRD, and not tried on a real eval set yet. |

## Product decisions

- **Square root of traffic, not plain traffic.** Otherwise the most common question takes nearly the whole set, and it's usually the easiest.
- **Risk counts for more than volume.** "Delete my account" is 3% of the sample traffic and near the top of the list.
- **Ten cases at a time.** A list of 75 gaps gets ignored. Ten is an afternoon.

For Release Check:

- **"Not enough evidence" is its own answer.** A failed test needs a fix, and a missing test needs a test. A single score would hide which one you have.
- **Wrong answers count when a customer would see them.** A mistake the agent was unsure about goes to a person, so the call depends on the handoff being switched on, and says so.
- **Results belong to one prompt.** Each prompt gets a short code, and results from another version can't pass or fail this one.
- **You can accept an untested change, but not a failing one.** The reason goes in the release record.

## Evidence and results

All 29 tests pass: 9 for Golden Set Gaps and 20 for Release Check. It runs on made-up sample data and has not yet been tried on a real eval set or with users.

## Limitations

- It counts cases. It can't tell whether they're good ones.
- The mix and the risk weights are sensible starting points, not standards.
- The sample data is made up.
- Release Check picks the cheapest handoff point from the same results it then judges, so on a small set it can look better than it is. Confirm it on fresh cases.
- It uses one price for every wrong answer, and one run per case. AI answers vary, so a single new failure may be chance.
- You tie a case to a rule by hand, and it can't tell whether the case tests that rule well.

## Next decision

**Try Release Check on a real eval run.** It can now read an eval file and count the cases, so the open question is whether its call matches what a careful team would decide.

After that:
- Running the check automatically when a prompt changes
- Tracking coverage from one release to the next

## Technical documentation

### What goes in

- What people ask your AI, with each intent's share of traffic and how bad a wrong answer would be
- The cases you already have, by intent and by kind: typical, edge or adversarial
- How many cases you want in total

### How the plan is worked out

Each intent gets cases in proportion to the square root of its traffic, multiplied by risk (low 1, medium 2, high 4), with a minimum of five. Half are typical, 30% edge and 20% adversarial.

The hidden failure figure is the 95% upper limit when every case passes: 1 − 0.05^(1/n).

### Eval results file

A CSV with a header, in any column order:

```
# prompt: 30a83605
id,intent,kind,result,confidence,before,rule
refund-edge-1,Refund request,edge,pass,0.91,pass,the order number before discussing
```

`id`, `intent`, `kind` and `result` are required. `confidence` is how sure the agent was, `before` is the old prompt's result, and `rule` is a phrase of two or more words copied from the one prompt rule the case tests. The first line is the new prompt's code, which the page shows you.

`prompt-diff.js` and `handoff.js` are unchanged copies of `engine.js` from [Prompt Diff](https://github.com/LakshmiPrasanna93/prompt-diff) and [Handoff Point](https://github.com/LakshmiPrasanna93/handoff-point). Copy them again if either one changes.

### Run it

Open `index.html` or `release.html`. For the 29 tests, with Node 18 or later:

```bash
node --test
```
