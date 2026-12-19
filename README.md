# Golden Set Gaps

An AI feature can pass every test and still fail in front of users, because nobody wrote the test that mattered. This shows what your eval set doesn't cover, and which cases to write next.

[Try it](https://lakshmiprasanna93.github.io/golden-set-gaps/)

## What goes in

- What people ask your AI, with each intent's share of traffic and how bad a wrong answer would be
- The cases you already have, by intent and by kind: typical, edge or adversarial
- How many cases you want in total

## What comes out

- **Coverage:** how much of the plan you've written. Extra cases where you already had enough don't count.
- **A grid** of every intent and kind, with the empty boxes outlined
- **The next ten cases to write**, most urgent first
- **What a perfect score still hides.** If 10 cases out of 10 pass, the real failure rate could still be as high as 26%.

## How the plan is worked out

Each intent gets cases in proportion to the square root of its traffic, multiplied by risk (low 1, medium 2, high 4), with a minimum of five. Half are typical, 30% edge and 20% adversarial.

The hidden failure figure is the 95% upper limit when every case passes: 1 − 0.05^(1/n).

## Choices I made

- **Square root of traffic, not plain traffic.** Otherwise the most common question takes nearly the whole set, and it's usually the easiest.
- **Risk counts for more than volume.** "Delete my account" is 3% of the sample traffic and near the top of the list.
- **Ten cases at a time.** A list of 75 gaps gets ignored. Ten is an afternoon.

## What it can't do

It counts cases. It can't tell whether they're good ones. The mix and the risk weights are sensible starting points, not standards. The sample data is made up.

## Run it

Open `index.html`. For the 9 tests, with Node 18 or later:

```bash
node --test
```

## What I'd add next

- Reading a real eval file and counting cases by tag
- Tracking coverage from one release to the next
