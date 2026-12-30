// ../game/rules.mjs
import { createHash, randomInt } from "node:crypto";

// ../game/limits.mjs
var ROUNDS = 6;
var ROUND_MS = 25e3;
var POINT_BONUSES = /* @__PURE__ */ new Map([[0, "Core"], [10, "Deep cut"], [25, "Rare"], [50, "Exceptional"]]);

// ../game/rules.mjs
var ORIGIN_DAY = Date.UTC(2026, 11, 11);
var DAY_MS = 864e5;
var roleLabels = { "personal name": "Personal name", "film title": "Film title", "character name": "Character name", "hero codename": "Hero codename", performer: "Performer\u2019s name" };
var heights = [0, 190, 420, 740, 1130, 1600, 2200];
var landmarks = ["Street level", "Rooftops", "Clock tower", "Cloud line", "Upper sky", "Night horizon", "Orbital high point"];
function normalize(value) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/\b(?:doctor|mister|junior)\b/gu, (word) => ({ doctor: "dr", mister: "mr", junior: "jr" })[word]).replace(/\b(?:jr|sr)\b/gu, "").replace(/^the\b/u, "").replace(/[^\p{L}\p{N}]/gu, "");
}
function similar(a, b) {
  if (a.length < 7 || b.length < 7 || a[0] !== b[0] || a.replace(/\D/gu, "") !== b.replace(/\D/gu, "") || Math.abs(a.length - b.length) > 1) return false;
  const i = [...a].findIndex((letter, pos) => letter !== b[pos]);
  if (i < 0) return Math.abs(a.length - b.length) === 1;
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1) || a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  const [shorter, longer] = a.length < b.length ? [a, b] : [b, a];
  return shorter.slice(i) === longer.slice(i + 1);
}
function evaluate(question, input, confirmation = "") {
  const key = normalize(input);
  if (!key) return { kind: "empty" };
  const choices = question.answers.map((item) => ({ item, keys: [item.label, ...item.aliases].map(normalize) }));
  const exact = choices.filter(({ keys }) => keys.includes(key));
  if (exact.length === 1) return { kind: "correct", answer: exact[0].item };
  if (exact.length > 1) return { kind: "ambiguous" };
  const guesses = choices.filter(({ keys }) => keys.some((alias) => similar(key, alias)));
  if (guesses.length !== 1) return { kind: guesses.length ? "ambiguous" : "unknown" };
  if (confirmation === key) return { kind: "correct", answer: guesses[0].item };
  return { kind: "confirm", key, label: guesses[0].item.label };
}
function shuffle(items, pick) {
  const shuffled = items.slice();
  for (let last = shuffled.length - 1; last > 0; last--) {
    const next = pick(last + 1);
    [shuffled[last], shuffled[next]] = [shuffled[next], shuffled[last]];
  }
  return shuffled;
}
function seed(text) {
  let state = createHash("sha256").update(text).digest().readUInt32LE() || 1;
  return (n) => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) % n;
  };
}
function utcDate(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}
var datedDC = {
  "2026-12-31": [
    [
      1,
      "the-dark-knight",
      "Name the clown criminal, the district attorney or the police lieutenant in The Dark Knight.",
      "The Joker",
      1
    ],
    [
      3,
      "superman-1978",
      "In Superman (1978), name the reporter played by Margot Kidder, the villain played by Gene Hackman or Superman\u2019s birth father.",
      "Lois",
      1
    ],
    [
      5,
      "wonder-woman",
      "In Wonder Woman (2017), name the American pilot, Diana\u2019s aunt or the British politician hiding a god\u2019s identity.",
      "Trevor",
      1
    ]
  ],
  "2026-12-30": [
    [
      1,
      "batman-1989",
      "Who directed Batman (1989) or played Batman or the Joker?",
      "credits"
    ],
    [
      4,
      "the-dark-knight-rises",
      "In The Dark Knight Rises, who directed or played Bruce Wayne or Bane?",
      "credits"
    ],
    [
      3,
      "man-of-steel",
      "Who directed Man of Steel (2013) or played Clark Kent or Lois Lane?",
      "credits"
    ]
  ],
  "2026-12-29": [
    [
      2,
      "the-batman",
      "Who directed The Batman (2022) or played Bruce Wayne or Selina Kyle?",
      "credits"
    ],
    [
      1,
      "batman-returns",
      "Name the director of Batman Returns or the performer behind Batman or Catwoman.",
      "credits"
    ],
    [
      4,
      "shazam",
      "Who directed Shazam! (2019) or played teenage Billy Batson or Freddy Freeman?",
      "credits"
    ]
  ],
  "2026-12-28": [
    [
      5,
      "birds-of-prey",
      "Who directed Birds of Prey (2020) or played Harley Quinn or Cassandra Cain?",
      "credits"
    ],
    [
      1,
      "aquaman",
      "Name the director of Aquaman (2018) or the performer playing Arthur Curry or Mera.",
      "credits"
    ],
    [
      3,
      "batman-begins",
      "In Batman Begins, who directed or played Bruce Wayne or Henri Ducard?",
      "credits"
    ]
  ],
  "2026-12-27": [
    [
      3,
      "the-dark-knight",
      "Name the director of The Dark Knight or the performer playing Batman or the Joker.",
      "credits"
    ],
    [
      5,
      "wonder-woman",
      "Who directed Wonder Woman (2017) or played Diana or Steve Trevor?",
      "credits"
    ],
    [
      4,
      "superman-1978",
      "In Superman (1978), give the director or the actor behind Clark Kent or Lois Lane.",
      "credits"
    ]
  ],
  "2026-12-26": [
    [
      2,
      "the-batman",
      "In The Batman (2022), give the civilian name of Batman, the Riddler or the police lieutenant who works with Batman.",
      "Batman"
    ],
    [
      1,
      "the-dark-knight-rises",
      "In The Dark Knight Rises, name the masked mercenary, the cat burglar or the woman who poses as a Wayne Enterprises board member. Use her boardroom name.",
      "Bane",
      1
    ],
    [
      3,
      "batman-1989",
      "In Batman (1989), give the name of the Joker before his fall, the photographer or the Wayne family butler.",
      "Joker",
      1
    ]
  ],
  "2026-12-25": [
    [
      1,
      "wonder-woman",
      "In Wonder Woman (2017), name the Amazon who leaves the island, her warrior aunt or the British official who is secretly Ares.",
      "Wonder Woman"
    ],
    [
      5,
      "birds-of-prey",
      "In Birds of Prey, give the identity of the former Joker ally, Huntress or Black Mask.",
      "Harley Quinn"
    ],
    [
      2,
      "the-dark-knight",
      "Name Batman, the district attorney or the police lieutenant who work together in The Dark Knight.",
      "Batman"
    ]
  ],
  "2026-12-24": [
    [
      1,
      "batman-begins",
      "Who is the man behind Batman, his childhood friend Rachel or the psychiatrist behind Scarecrow in Batman Begins?",
      "Batman"
    ],
    [
      2,
      "superman-1978",
      "In Superman (1978), give the name of the hero on Earth, his Kryptonian father or his criminal rival Lex.",
      "Superman"
    ],
    [
      4,
      "shazam",
      "Name the teenager who becomes Shazam, his wizard benefactor or the villain Dr Sivana in Shazam!",
      "Shazam"
    ]
  ],
  "2026-12-23": [
    [
      2,
      "man-of-steel",
      "Name the Kryptonian raised by the Kents, his birth father or the general who hunts him in Man of Steel.",
      "Kal-El"
    ],
    [
      0,
      "batman-returns",
      "Which Batman Returns character is Catwoman, the Penguin or the tycoon who employs Selina?",
      "Catwoman"
    ],
    [
      1,
      "aquaman",
      "In Aquaman (2018), name the queen of Atlantis who leaves for the surface or one of her two sons.",
      "Aquaman"
    ]
  ]
};
function withDC(deck, date, bank, revision) {
  if (revision !== "dc-2026-12-16-b") return deck;
  for (const [slot, film, prompt, hero, lead] of datedDC[date] ?? []) {
    if (hero === "credits") {
      const cast2 = bank.find((q) => q.id === film + "-lead-cast");
      const crew = bank.find((q) => q.id === film + "-crew");
      const answers2 = [...cast2.answers, crew.answers[0]].map((a, i) => ({ ...a, bonus: [0, 25, 50][i] }));
      deck[slot] = { ...cast2, id: "dc-" + date + "-" + slot, prompt, answers: answers2, stillId: cast2.id };
      continue;
    }
    const plot = bank.find((q) => q.id === film + "-plot");
    const context = bank.find((q) => q.id === film + "-context");
    const cast = [plot.answers[lead ?? (film === "batman-returns" ? 1 : 0)], ...context.answers];
    const answers = cast.map((a, i) => ({
      ...a,
      aliases: [.../* @__PURE__ */ new Set([...a.aliases, ...!i ? [hero] : film === "batman-returns" && i === 1 ? ["Penguin", "The Penguin"] : []])],
      bonus: [0, 25, 50][i]
    }));
    deck[slot] = { ...plot, id: "dc-" + date + "-" + slot, prompt, answers, stillId: plot.id };
  }
  return deck;
}
var datedCasts = {
  "2026-12-31": [
    [
      1,
      "guardians-of-the-galaxy-volume-3-featured-cast",
      [
        1,
        2,
        3
      ],
      "In Guardians of the Galaxy Vol. 3, who voices Rocket or plays the High Evolutionary or Adam Warlock?"
    ],
    [
      4,
      "spider-man-no-way-home-featured-cast",
      [
        0,
        1,
        3
      ],
      "In Spider-Man: No Way Home, who plays Peter from the MCU, MJ or Norman Osborn?"
    ],
    [
      3,
      "ant-man-and-the-wasp-quantumania-featured-cast",
      [
        0,
        1,
        2
      ],
      "In Ant-Man and the Wasp: Quantumania, who plays Scott Lang, Cassie Lang or Janet van Dyne?"
    ]
  ],
  "2026-12-30": [
    [
      3,
      "iron-man-3-featured-cast",
      [
        1,
        2,
        3
      ],
      "In Iron Man 3, who plays Pepper Potts, Aldrich Killian or Trevor Slattery?"
    ],
    [
      1,
      "guardians-of-the-galaxy-vol-2-featured-cast",
      [
        1,
        2,
        3
      ],
      "Who plays Yondu, Ego or Nebula in Guardians of the Galaxy Vol. 2?"
    ],
    [
      2,
      "avengers-endgame-featured-cast",
      [
        0,
        1,
        3
      ],
      "Who plays Tony Stark, Steve Rogers or Natasha Romanoff in Avengers: Endgame?"
    ]
  ],
  "2026-12-29": [
    [
      4,
      "thor-ragnarok-featured-cast",
      [
        1,
        2,
        3
      ],
      "In Thor: Ragnarok, who plays Bruce Banner, Valkyrie or Hela?"
    ],
    [
      5,
      "avengers-infinity-war-featured-cast",
      [
        1,
        2,
        3
      ],
      "In Avengers: Infinity War, who appears as Doctor Strange, Thanos or Gamora?"
    ],
    [
      2,
      "ant-man-featured-cast",
      [
        0,
        1,
        2
      ],
      "Who plays Scott Lang, Hank Pym or Hope van Dyne in the first Ant-Man film?"
    ]
  ],
  "2026-12-28": [
    [
      1,
      "captain-marvel-featured-cast",
      [
        0,
        2,
        3
      ],
      "In Captain Marvel, who plays Carol Danvers, Talos or Maria Rambeau?"
    ],
    [
      3,
      "doctor-strange-featured-cast",
      [
        0,
        1,
        3
      ],
      "In Doctor Strange, give the actor playing Stephen Strange, Mordo or Kaecilius."
    ],
    [
      5,
      "spider-man-homecoming-featured-cast",
      [
        0,
        1,
        2
      ],
      "In Spider-Man: Homecoming, who plays Peter Parker, Adrian Toomes or Ned Leeds?"
    ]
  ],
  "2026-12-27": [
    [
      5,
      "thor-featured-cast",
      [
        0,
        2,
        3
      ],
      "Who plays the two princes or their father Odin in Thor (2011)?"
    ],
    [
      1,
      "iron-man-featured-cast",
      [
        0,
        1,
        2
      ],
      "In Iron Man (2008), name the actor playing Tony Stark, Pepper Potts or Obadiah Stane."
    ],
    [
      2,
      "captain-america-civil-war-featured-cast",
      [
        0,
        2,
        3
      ],
      "In Captain America: Civil War, who plays Steve Rogers, T\u2019Challa or Helmut Zemo?"
    ]
  ],
  "2026-12-26": [
    [
      1,
      "avengers-age-of-ultron-featured-cast",
      [
        0,
        1,
        3
      ],
      "Who plays Tony Stark, Bruce Banner or the voice of Ultron in Avengers: Age of Ultron?"
    ],
    [
      5,
      "black-panther-featured-cast",
      [
        0,
        1,
        2
      ],
      "Which performer plays T\u2019Challa, Killmonger or Shuri in Black Panther (2018)?"
    ],
    [
      2,
      "shang-chi-and-the-legend-of-the-ten-rings-featured-cast",
      [
        0,
        1,
        2
      ],
      "In the Ten Rings film, name the actor behind Shang-Chi, Katy or Xialing."
    ]
  ],
  "2026-12-25": [
    [
      2,
      "doctor-strange-featured-cast",
      [
        0,
        1,
        3
      ],
      "In the 2016 Doctor Strange film, who plays Stephen, Mordo or Kaecilius?"
    ],
    [
      3,
      "black-widow-featured-cast",
      [
        1,
        2,
        3
      ],
      "In Black Widow, who brings Yelena, Alexei or Melina to the screen?"
    ],
    [
      4,
      "guardians-of-the-galaxy-featured-cast",
      [
        0,
        1,
        2
      ],
      "Which actor first played Star-Lord, Gamora or Drax in Guardians of the Galaxy?"
    ]
  ],
  "2026-12-24": [
    [
      3,
      "eternals-featured-cast",
      [
        0,
        1,
        2
      ],
      "Who plays Sersi, Ikaris or Kingo in Eternals?"
    ],
    [
      1,
      "ant-man-and-the-wasp-featured-cast",
      [
        0,
        1,
        2
      ],
      "In Ant-Man and the Wasp, who plays Scott, Hope or Janet?"
    ],
    [
      2,
      "thor-love-and-thunder-featured-cast",
      [
        0,
        2,
        3
      ],
      "Name the actor playing Thor, Gorr or Valkyrie in Love and Thunder."
    ]
  ],
  "2026-12-23": [
    [
      1,
      "captain-america-the-winter-soldier-featured-cast",
      [
        1,
        2,
        3
      ],
      "Name the actor behind the Winter Soldier, Falcon or Alexander Pierce in the second Captain America film."
    ],
    [
      4,
      "thor-the-dark-world-featured-cast",
      [
        1,
        2,
        3
      ],
      "Who plays the astrophysicist Jane Foster, Loki or the Dark Elf Malekith in Thor: The Dark World?"
    ],
    [
      2,
      "doctor-strange-in-the-multiverse-of-madness-featured-cast",
      [
        0,
        2,
        3
      ],
      "Which performer plays a portal user in Multiverse of Madness? Choose Stephen Strange, America Chavez or Wong."
    ]
  ],
  "2026-12-22": [
    [0, "guardians-of-the-galaxy-featured-cast", [0, 2, 3], "Who played Star-Lord, Drax or Ronan in the first Guardians of the Galaxy film?"],
    [1, "captain-marvel-featured-cast", [1, 2, 3], "Name the actor behind Fury, Talos or pilot Maria Rambeau in Captain Marvel (2019)."],
    [2, "iron-man-2-featured-cast", [1, 2, 3], "In Iron Man 2, who played War Machine, Black Widow or Whiplash?"]
  ]
};
function withDatedCasts(deck, date, bank, revision, rolling) {
  if (rolling) return withDC(deck, date, bank, revision);
  if (revision !== "2026-12-11-b") return deck;
  for (const [slot, stillId, indices, prompt] of datedCasts[date] ?? []) {
    const base = bank.find((q) => q.id === stillId);
    if (!base) throw Error("Missing film " + stillId);
    const answers = indices.map((n, i) => ({ ...base.answers[n], bonus: [0, 25, 50][i] }));
    deck[slot] = { ...base, id: "cast-" + date + "-" + slot, stillId, prompt, answers };
  }
  return deck;
}
function createCatalog(lanes, revision, { rolling = false } = {}) {
  const days = lanes[0].length;
  const bank = lanes.flat();
  const slots = Array.from({ length: days }, (_, i) => i);
  function deckFor(slot, rotation) {
    return lanes.map((lane, i) => lane[rotation[(slot + 5 * i) % days]]);
  }
  function scheduled(date) {
    const day = Math.floor((Date.parse(date + "T00:00:00Z") - ORIGIN_DAY) / DAY_MS);
    if (!Number.isFinite(day)) throw new Error("Invalid flight date");
    const cycle = Math.floor(day / days);
    const slot = (day % days + days) % days;
    const rotation = rolling ? slots : shuffle(slots, seed("rotation-v1:" + cycle));
    return withDatedCasts(shuffle(deckFor(slot, rotation), seed(date + ":" + revision)), date, bank, revision, rolling);
  }
  function dailyDeck(date) {
    const deck = scheduled(date);
    if (date === "2026-12-31" && revision === "2026-12-11-b") {
      const corrections = { "0": "black-panther-wakanda-forever-support-character", "2": "iron-man-2--iron-man-3" };
      for (const [slot, id] of Object.entries(corrections)) deck[slot] = bank.find((q) => q.id === id) ?? deck[slot];
    }
    if (date === "2026-12-30" && revision === "2026-12-11-b") {
      const corrections = { "0": "what-if-s1e6-rescue", "4": "ant-man-and-the-wasp-quantumania-support-character", "5": "thor-ragnarok--thor-love-and-thunder" };
      for (const [slot, id] of Object.entries(corrections)) deck[slot] = bank.find((q) => q.id === id) ?? deck[slot];
    }
    if (date === "2026-12-29" && revision === "2026-12-11-b") {
      const corrections = { "1": "iron-man-2-plot" };
      for (const [slot, id] of Object.entries(corrections)) deck[slot] = bank.find((q) => q.id === id) ?? deck[slot];
    }
    if (date === "2026-12-28" && revision === "2026-12-11-b") {
      const corrections = { "0": "guardians-of-the-galaxy-vol-2-lead-cast", "2": "iron-man-lead-cast" };
      for (const [slot, id] of Object.entries(corrections)) deck[slot] = bank.find((q) => q.id === id) ?? deck[slot];
    }
    if (date === "2026-12-27" && revision === "2026-12-11-b") {
      const corrections = { "0": "ant-man-and-the-wasp-quantumania-plot", "3": "eternals-lead-cast", "4": "the-avengers--avengers-infinity-war" };
      for (const [slot, id] of Object.entries(corrections)) deck[slot] = bank.find((q) => q.id === id) ?? deck[slot];
    }
    if (date === "2026-12-26") {
      const corrections = { "2026-12-11-b": { "0": "thor-plot", "3": "guardians-of-the-galaxy-vol-2-support-character" } }[revision] ?? {};
      for (const [slot, id] of Object.entries(corrections)) deck[slot] = bank.find((q) => q.id === id) ?? deck[slot];
    }
    return deck;
  }
  function practiceDeck(player = "", index = 0, now) {
    const deck = basePractice(player, index);
    if (now == null) return deck;
    const today = utcDate(now);
    const expired = Object.keys(rolling ? datedDC : datedCasts).sort().filter((date) => date < today);
    const options = expired.flatMap((date) => scheduled(date).filter((q) => !bank.includes(q) && (q.artId || q.stillId)));
    const shift = seed(revision + ":position:" + player)(days);
    const available = rolling ? options.filter((q, i) => (i + shift) % days === index % days) : options;
    if (!available.length) return deck;
    const pick = seed(revision + ":archive:" + player + ":" + index);
    for (const item of shuffle(available, pick)) {
      const answers = new Set(item.answers.map((a) => a.label));
      const conflicts = deck.flatMap((q, i) => (q.artId ?? q.stillId ?? q.id) === (item.artId ?? item.stillId) || q.answers.some((a) => answers.has(a.label)) ? [i] : []);
      if (conflicts.length > 1) continue;
      deck[conflicts[0] ?? pick(deck.length)] = item;
      break;
    }
    return deck;
  }
  function basePractice(player = "", index = 0) {
    if (!rolling) return shuffle(bank, randomInt).slice(0, ROUNDS);
    const order = shuffle(slots, seed("practice-v1:" + player));
    return shuffle(deckFor(order[index % days], slots), seed(player + ":" + index));
  }
  function startFlight(id, mode, now, deck = mode === "daily" ? dailyDeck(utcDate(now)) : practiceDeck("", 0, now)) {
    return {
      id,
      mode,
      date: utcDate(now),
      revision,
      deck,
      phase: "question",
      index: 0,
      history: [],
      started: now,
      deadline: mode === "daily" ? now + ROUND_MS : null,
      pending: ""
    };
  }
  return { questions: bank.length, days, revision, dailyDeck, practiceDeck, startFlight, rolling };
}
function altitude(score) {
  const phase = Math.min(6, Math.floor(score / 100));
  const next = heights[phase + 1] ?? heights[phase];
  return { metres: Math.round(heights[phase] + (next - heights[phase]) * (score % 100 / 100)), landmark: landmarks[phase], phase };
}
function publicQuestion(question) {
  const { id, scope, prompt, kind } = question;
  return { id, scope, prompt, kind: roleLabels[kind] };
}
function finish(flight, status, typed = "", correct = null) {
  const question = flight.deck[flight.index];
  const { label, why, source } = correct ?? question.answers[0];
  flight.history.push({
    question: publicQuestion(question),
    status,
    typed,
    answer: { label, why, source },
    reference: question.answers.map(({ label: label2, why: why2, source: source2 }) => ({ label: label2, why: why2, source: source2 })),
    points: correct ? 50 + correct.bonus : 0,
    band: correct ? POINT_BONUSES.get(correct.bonus) : null
  });
  flight.pending = "";
  flight.phase = "reveal";
}
function expire(flight, now) {
  if (flight.phase === "question" && flight.deadline !== null && now >= flight.deadline) finish(flight, "timeout");
}
function transition(flight, request, now) {
  expire(flight, now);
  const { round, action } = request;
  if (round !== flight.index) return null;
  if (action === "next" && flight.phase === "reveal") {
    if (flight.index + 1 === flight.deck.length) {
      flight.phase = "result";
    } else {
      flight.index++;
      flight.deadline = flight.mode === "daily" ? now + ROUND_MS : null;
      flight.phase = "question";
    }
    return null;
  }
  if (flight.phase !== "question") return null;
  if (action === "skip") {
    finish(flight, "skipped");
    return null;
  }
  if (action !== "answer") return null;
  const input = typeof request.input === "string" ? request.input.trim().slice(0, 90) : "";
  const verdict = evaluate(flight.deck[round], input, request.confirm ? flight.pending : "");
  flight.pending = verdict.kind === "confirm" ? verdict.key : "";
  if (verdict.kind === "correct") {
    finish(flight, "correct", input, verdict.answer);
    return null;
  }
  return { kind: verdict.kind, suggestion: verdict.label };
}
function viewFlight(flight, now, questionStills) {
  expire(flight, now);
  const { id, phase, mode, date, index, history, revision } = flight;
  const score = history.reduce((total, row) => total + row.points, 0);
  const active = flight.deck[index];
  const question = phase === "question" ? publicQuestion(active) : null;
  if (question && questionStills) {
    question.stills = questionStills(active, false);
    if (!question.stills.length && questionStills(active, true).length) question.stillsPending = true;
  }
  const review = questionStills ? history.map((row, round) => ({
    ...row,
    question: { ...row.question, stills: questionStills(flight.deck[round], true) }
  })) : history;
  return {
    id,
    phase,
    mode,
    date,
    index,
    revision,
    score,
    height: altitude(score),
    history: review,
    total: flight.deck.length,
    duration: ROUND_MS,
    question,
    remaining: phase === "question" && flight.deadline !== null ? flight.deadline - now : null
  };
}

// ../game/api.mjs
var UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u;
var feedbackKinds = /* @__PURE__ */ new Set(["missing", "alias", "scope", "source", "experience"]);
var HttpError = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
function json(value, status = 200) {
  return Response.json(value, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" }
  });
}
async function parseBody(request, origin) {
  if (!/^application\/json(?:;|$)/iu.test(request.headers.get("content-type") ?? "")) {
    throw new HttpError(415, "Expected JSON.");
  }
  const sender = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site" || sender && sender !== origin) {
    throw new HttpError(403, "Use the game page to send this request.");
  }
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  if (reader) {
    try {
      for (; ; ) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > 4096) {
          void reader.cancel().catch(() => {
          });
          throw new HttpError(413, "This request is too long.");
        }
        text += decoder.decode(value, { stream: true });
      }
      text += decoder.decode();
    } finally {
      reader.releaseLock();
    }
  }
  try {
    const data = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
    return data;
  } catch {
    throw new HttpError(400, "This request could not be read.");
  }
}
function trim(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function uuid(value) {
  return typeof value === "string" && UUID.test(value);
}
function feedbackSource(value) {
  if (!value) return "";
  const url = /^https?:\/\/[^/\\\s][^\\\s]*$/iu.test(value) && URL.parse(value);
  if (!url?.hostname || url.username || url.password) {
    throw new HttpError(400, "Use a full web link beginning with https:// or http://.");
  }
  return value;
}
function createGameApi({ store, loadCatalog: loadCatalog2, clock = Date.now, loadQuestionStills: loadQuestionStills2 = () => void 0 }) {
  async function requireFlight(id, now) {
    const record = await store.getFlight(id, now);
    if (!record) throw new HttpError(404, "This flight has expired. Start a new flight from the lobby.");
    return record;
  }
  async function play(id, now, action) {
    const questionStills = await loadQuestionStills2();
    for (let attempt = 0; attempt < 5; attempt++) {
      const { flight: previous, version } = await requireFlight(id, now);
      const flight = structuredClone(previous);
      const notice = action ? transition(flight, action, now) : null;
      const view = viewFlight(flight, now, questionStills);
      const changed = flight.index !== previous.index || flight.phase !== previous.phase || flight.pending !== previous.pending;
      if (!changed || await store.updateFlight(flight, version)) return action ? { ...view, notice } : view;
    }
    throw new HttpError(503, "The flight is busy. Please try again.");
  }
  async function feedback(id, payload, now) {
    const { flight } = await requireFlight(id, now);
    const { round, category } = payload;
    const note = trim(payload.note, 600);
    const source = typeof payload.source === "string" ? payload.source.trim() : "";
    const played = Number.isInteger(round) ? flight.history[round] : null;
    const flightReport = round === null && flight.phase === "result" && category === "experience";
    if (!flightReport && !played || !feedbackKinds.has(category) || !note) {
      throw new HttpError(400, "Choose a feedback category and describe the issue.");
    }
    if (source.length > 260) throw new HttpError(400, "The source link is too long.");
    const entry = {
      receipt: crypto.randomUUID(),
      status: "received",
      flight: id,
      round,
      category,
      note,
      source: feedbackSource(source),
      questionId: played?.question.id ?? null,
      revision: flight.revision,
      result: played?.status ?? "result",
      guess: played?.typed ?? "",
      receivedAt: new Date(now).toISOString()
    };
    const saved = await store.addFeedback(entry);
    return json({ receipt: saved.receipt, status: saved.status }, entry.receipt === saved.receipt ? 201 : 200);
  }
  return async (request, pathname) => {
    try {
      const url = new URL(request.url);
      const { method } = request;
      if (pathname === "/api/info" && method === "GET") {
        const now2 = clock();
        const { questions, days, revision } = await loadCatalog2();
        return json({ date: utcDate(now2), questions, days, revision });
      }
      if (pathname === "/api/start" && method === "POST") {
        const { player, mode } = await parseBody(request, url.origin);
        if (!uuid(player) || !["daily", "practice"].includes(mode)) {
          throw new HttpError(400, "Choose a flight mode to continue.");
        }
        const now2 = clock();
        let id2 = mode === "daily" ? await store.findDaily(player, utcDate(now2)) : null;
        if (!id2) {
          const catalog = await loadCatalog2();
          if (mode === "practice" && catalog.rolling) {
            for (let attempt = 0; attempt < 5 && !id2; attempt++) {
              const practiceIndex = await store.nextPracticeIndex(player);
              const deck = catalog.practiceDeck(player, practiceIndex, now2);
              const flight = { ...catalog.startFlight(crypto.randomUUID(), mode, now2, deck), player, practiceIndex };
              id2 = await store.createFlight(flight);
            }
          } else {
            const flight = { ...catalog.startFlight(crypto.randomUUID(), mode, now2), player };
            id2 = await store.createFlight(flight);
          }
        }
        if (!id2) throw new HttpError(503, "The flight is busy. Please try again.");
        return json(await play(id2, now2));
      }
      const match = /^\/api\/flight\/([0-9a-f-]+)(?:\/(action|feedback))?$/u.exec(pathname);
      if (!match || !uuid(match[1])) throw new HttpError(404, "This game request was not found.");
      const [, id, op] = match;
      if (method === "GET" && !op) return json(await play(id, clock()));
      if (method === "GET" && op === "feedback") {
        await requireFlight(id, clock());
        const receipt = url.searchParams.get("receipt");
        const entry = uuid(receipt) ? await store.getFeedback(id, receipt) : null;
        if (!entry) throw new HttpError(404, "This feedback receipt was not found for this flight.");
        return json(entry);
      }
      if (method !== "POST") throw new HttpError(405, "This action requires POST.");
      const payload = await parseBody(request, url.origin);
      const now = clock();
      if (op === "feedback") return await feedback(id, payload, now);
      if (op === "action") {
        if (!["answer", "skip", "next", "timeout"].includes(payload.action) || !Number.isInteger(payload.round) || payload.action === "answer" && (typeof payload.input !== "string" || payload.input.length > 90)) {
          throw new HttpError(400, "This round action could not be read.");
        }
        return json(await play(id, now, payload));
      }
      throw new HttpError(404, "This game request was not found.");
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status);
      console.error("Marvelillion game request failed:", error.message);
      return json({ error: "The game could not save this action. Please try again." }, 503);
    }
  };
}

// ../game/question-stills.mjs
var filmRoundTypes = /* @__PURE__ */ new Set(["lead-cast", "support-character", "plot", "featured-cast", "context", "crew"]);
function parseQuestionStills(text) {
  const entries = /* @__PURE__ */ new Map();
  for (const line of text.trim().split(/\r?\n/u)) {
    if (!line || line.startsWith("#")) continue;
    const [id, mode, provider, credit, source, src, alt] = line.split("|");
    const [timing, ...roundTypes] = (mode ?? "").split(":");
    if (!id || entries.has(id) || !["play", "reveal"].includes(timing) || !provider || !credit || !alt || !roundTypes.every((type) => filmRoundTypes.has(type)) || !source?.startsWith("https://") || !src?.startsWith("https://")) {
      throw new Error("Invalid question still entry: " + id);
    }
    entries.set(id, { timing, roundTypes, provider, credit, source, src, alt });
  }
  return (question, revealed) => {
    if (question.stillId) question = { ...question, id: question.stillId };
    const titleIds = question.id.replace(/-(?:lead-cast|support-character|plot|featured-cast|context|crew)$/u, "").split("--");
    const scoped = entries.get(question.id);
    const available = (scoped && (revealed || scoped.timing === "play") ? [scoped] : titleIds.map((id) => entries.get(id))).filter(Boolean);
    if (revealed) return available.map(({ timing, roundTypes, ...still }) => still);
    if (titleIds.length > 1) return [];
    return available.filter(({ timing, roundTypes }) => timing === "play" && (!roundTypes.length || roundTypes.some((type) => question.id.endsWith("-" + type)))).map(({ src, credit, alt }) => ({ src, credit, alt }));
  };
}

// ../game/cloudflare/store.mjs
function createD1Store(db, edition = "marvel") {
  const flights = edition === "dc" ? "dc_flights" : "game_flights";
  const feedback = edition === "dc" ? "dc_feedback" : "game_feedback";
  function findDaily(player, date) {
    return db.prepare(`SELECT id FROM ${flights} WHERE player = ? AND date = ? AND mode = 'daily'`).bind(player, date).first("id");
  }
  return {
    findDaily,
    async nextPracticeIndex(player) {
      const previous = await db.prepare(`
        SELECT MAX(json_extract(state, '$.practiceIndex')) AS practice_index FROM ${flights}
        WHERE player = ? AND mode = 'practice' AND json_extract(state, '$.practiceIndex') IS NOT NULL
      `).bind(player).first("practice_index");
      return previous === null ? 0 : previous + 1;
    },
    async createFlight(flight) {
      const result = await db.prepare(`
        INSERT INTO ${flights} (id, player, date, mode, started, state)
        VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
      `).bind(flight.id, flight.player, flight.date, flight.mode, flight.started, JSON.stringify(flight)).run();
      if (result.meta.changes) return flight.id;
      if (flight.practiceIndex !== void 0) return null;
      const id = flight.mode === "daily" ? await findDaily(flight.player, flight.date) : null;
      if (!id) throw new Error("Could not create the flight.");
      return id;
    },
    async getFlight(id, now) {
      const row = await db.prepare(`SELECT state, version FROM ${flights} WHERE id = ? AND started >= ?`).bind(id, now - 40 * 864e5).first();
      return row ? { flight: JSON.parse(row.state), version: row.version } : null;
    },
    async updateFlight(flight, version) {
      const result = await db.prepare(`UPDATE ${flights} SET state = ?, version = version + 1 WHERE id = ? AND version = ?`).bind(JSON.stringify(flight), flight.id, version).run();
      return result.meta.changes === 1;
    },
    getFeedback(id, receipt) {
      return db.prepare(`SELECT receipt, status, review_note AS note FROM ${feedback} WHERE receipt = ? AND flight = ?`).bind(receipt, id).first();
    },
    async addFeedback(entry) {
      const { receipt, flight, round, category, note, source, questionId, revision, result, guess, receivedAt } = entry;
      const roundKey = round ?? -1;
      const write = await db.prepare(`
        INSERT INTO ${feedback} (receipt, flight, round_key, category, note, source, question_id, revision, result, guess, received_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (flight, round_key, category, note, source) DO NOTHING
      `).bind(receipt, flight, roundKey, category, note, source, questionId, revision, result, guess, receivedAt).run();
      if (write.meta.changes) return entry;
      const existing = await db.prepare(`
        SELECT receipt, status FROM ${feedback} WHERE flight = ? AND round_key = ? AND category = ? AND note = ? AND source = ?
      `).bind(flight, roundKey, category, note, source).first();
      if (!existing) throw new Error("Could not recover the feedback receipt.");
      return existing;
    }
  };
}

// ../game/cloudflare/worker.mjs
var partnerOrigins = [
  "https://noillirk.co",
  "https://farflungnoillirk.com",
  "https://kegillion.games",
  "https://kabloom.cc",
  "https://gdkrillion.online",
  "https://xmasillion.com",
  "https://fortillion.app"
];
var editions = {
  "/play": { key: "marvel", tables: "game", minimumDays: 30 },
  "/dc-krillion/play": { key: "dc", tables: "dc", minimumDays: 1 }
};
async function loadCatalog(db, edition) {
  const now = Date.now();
  if (edition.catalog && edition.catalogExpiresAt > now) return edition.catalog;
  const { results } = await db.prepare(`
    SELECT catalog.revision, catalog.lane, catalog.questions
    FROM ${edition.tables}_catalog catalog JOIN ${edition.tables}_release release ON release.revision = catalog.revision
    WHERE release.id = 1 ORDER BY catalog.lane
  `).all();
  if (results.length !== ROUNDS || results.some((row, index) => row.lane !== index)) {
    throw new Error("The game catalog has not been published.");
  }
  const lanes = results.map((row) => JSON.parse(row.questions));
  const days = lanes[0].length;
  if (days < edition.minimumDays || lanes.some((lane) => lane.length !== days)) throw new Error("Invalid question rotation.");
  edition.catalog = createCatalog(lanes, results[0].revision, { rolling: edition.key === "dc" });
  edition.catalogExpiresAt = now + 3e4;
  return edition.catalog;
}
async function loadQuestionStills(db, edition) {
  const now = Date.now();
  if (edition.stillsExpiresAt > now) return edition.stills;
  try {
    const row = await db.prepare(`SELECT source FROM ${edition.tables}_still_release WHERE id = 1`).first();
    edition.stills = row ? parseQuestionStills(row.source) : void 0;
  } catch (error) {
    console.error(`${edition.key} question stills could not load:`, error.message);
  }
  edition.stillsExpiresAt = now + 3e4;
  return edition.stills;
}
var worker_default = {
  async fetch(request, env) {
    const { pathname, searchParams } = new URL(request.url);
    const base = Object.keys(editions).find((path) => pathname.startsWith(path + "/api/"));
    if (base) {
      const edition = editions[base];
      const api = createGameApi({
        store: createD1Store(env.GAME_DB, edition.key),
        loadCatalog: () => loadCatalog(env.GAME_DB, edition),
        loadQuestionStills: () => loadQuestionStills(env.GAME_DB, edition)
      });
      return api(request, pathname.slice(base.length));
    }
    const partner = pathname === "/play/" && searchParams.get("embed") === "1" && searchParams.get("partner") === "1";
    const assetRequest = partner ? new Request(request) : request;
    if (partner) {
      assetRequest.headers.delete("If-None-Match");
      assetRequest.headers.delete("If-Modified-Since");
    }
    const response = await env.ASSETS.fetch(assetRequest);
    if (pathname !== "/play/" && pathname !== "/dc-krillion/play/" || !response.ok) return response;
    const headers = new Headers(response.headers);
    headers.set(
      "Content-Security-Policy",
      ["frame-ancestors", "'self'", ...partner ? partnerOrigins : []].join(" ")
    );
    if (partner) {
      headers.delete("X-Frame-Options");
      headers.set("Cache-Control", "no-store");
    }
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "no-referrer");
    return new Response(response.body, { status: response.status, headers });
  }
};
export {
  worker_default as default
};
