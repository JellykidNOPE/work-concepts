(function () {
  "use strict";

  const DATA_KEY = "work-concepts.late-to-work.content.v1";
  const CONTENT_VERSION = 4;
  const DEFAULT_TRIVIA_SET_ID = "heart-model-default";
  const LEGACY_DEFAULT_SET_NAMES = new Set(["Day 1 Orientation + Call Center Basics"]);
  const AUDIO_KEY = "work-concepts.late-to-work.audio.v1";
  const CAR_OPTIONS = [
    { id: "red", name: "Brick Red", color: "#d95845", rgb: "217, 88, 69", src: "assets/team-cars/car-red.png" },
    { id: "blue", name: "Commuter Blue", color: "#2e6ea6", rgb: "46, 110, 166", src: "assets/team-cars/car-blue.png" },
    { id: "green", name: "Go Green", color: "#50a675", rgb: "80, 166, 117", src: "assets/team-cars/car-green.png" },
    { id: "purple", name: "Rush-Hour Purple", color: "#8a5bb7", rgb: "138, 91, 183", src: "assets/team-cars/car-purple.png" },
    { id: "yellow", name: "Mustard Yellow", color: "#d19b2a", rgb: "209, 155, 42", src: "assets/team-cars/car-yellow.png" },
    { id: "teal", name: "Turn-Signal Teal", color: "#268f8a", rgb: "38, 143, 138", src: "assets/team-cars/car-teal.png" }
  ];
  const TEAM_COLORS = CAR_OPTIONS.map((car) => car.color);
  const MAX_TEAMS = 4;
  const MIN_TEAMS = 2;
  const BOARD_BASE_WIDTH = 2250;
  const BOARD_BASE_HEIGHT = 1650;
  const BOARD_MIN_ZOOM = 0.12;
  const BOARD_MAX_ZOOM = 1.8;
  const BOARD_FOLLOW_MAX_ZOOM = 0.62;
  const BOARD_FOLLOW_MIN_WIDTH = 1180;
  const BOARD_FOLLOW_MIN_HEIGHT = 820;
  const BOARD_FOLLOW_PADDING_X = 360;
  const BOARD_FOLLOW_PADDING_Y = 280;
  const SETUP_DEFAULTS = {
    teamCount: 2,
    avatarIds: ["sleepy-samuel", "caffeinated-chloe", "last-minute-leo", "new-hire-nora"],
    colorIds: ["red", "blue", "green", "purple"],
    selectedSetIds: [],
    boardLength: "standard"
  };
  const AVATARS = [
    { id: "sleepy-samuel", name: "Sleepy Samuel", pronoun: "he", group: "Male" },
    { id: "last-minute-leo", name: "Last-Minute Leo", pronoun: "he", group: "Male" },
    { id: "caffeinated-chloe", name: "Caffeinated Chloe", pronoun: "she", group: "Female" },
    { id: "new-hire-nora", name: "New Hire Nora", pronoun: "she", group: "Female" },
    { id: "professional-pat", name: "Professional Pat", pronoun: "they", group: "Gender-neutral" },
    { id: "route-ready-riley", name: "Route-Ready Riley", pronoun: "they", group: "Gender-neutral" }
  ];
  const SPACE_ART = {
    neighborhood: [
      "dog-crossing",
      "neighbor-waving",
      "garbage-truck",
      "kid-bus-chase",
      "overflowing-mailbox",
      "sprinkler-surprise",
      "morning-jogger",
      "cat-on-car",
      "forgotten-lunchbox",
      "crossing-guard"
    ],
    coffeeRow: [
      "giant-coffee-cup",
      "coffee-spill",
      "drive-through-line",
      "busy-barista",
      "donut-box",
      "croissant-escape",
      "coffee-mascot",
      "outdoor-cafe",
      "stolen-bagel",
      "alarm-steam"
    ],
    downtown: [
      "construction-worker",
      "road-crew",
      "taxi-cutoff",
      "cyclist",
      "street-musician",
      "food-cart",
      "delivery-truck",
      "crosswalk-crowd",
      "traffic-officer",
      "broken-meter"
    ],
    officeDistrict: [
      "donut-coworker",
      "security-badge",
      "runaway-office-chair",
      "printer-storm",
      "coffee-machine",
      "reception-bell",
      "employee-sprint",
      "rolling-briefcase",
      "nine-am-calendar",
      "elevator-doors"
    ]
  };
  const SPACE_ART_FOLDERS = {
    neighborhood: "neighborhood",
    coffeeRow: "coffee-row",
    downtown: "downtown",
    officeDistrict: "office-district"
  };
  const state = {
    view: "home",
    data: loadContent(),
    setup: null,
    game: null,
    audio: loadAudioSettings(),
    ui: {
      revealAnswer: false,
      howToPlayOpen: false,
      settingsOpen: false,
      rollModalOpen: false,
      diceRollComplete: true,
      diceRollEndsAt: 0,
      cardRevealOpen: false,
      adminSavedAt: null,
      pendingChoice: null,
      adminTab: "trivia",
      selectedSetId: null,
      setupStep: "teams",
      manualSteps: 1,
      boardZoom: 1,
      mapOverviewActive: false,
      fitBoardOnRender: false,
      followBoardOnRender: false,
      centerBoardOnRender: false,
      resetBoardScrollOnRender: false,
      pendingBoardScroll: null,
      boardView: "3d",
      rollMovementActive: false,
      movingTeamIds: [],
      movingTeamDirections: {},
      clockSpotlight: false,
      spotlightClockMinutes: null,
      clockRolling: false,
      endModalOpen: false,
      questionTimerMenuOpen: false,
      questionTimerDuration: 0,
      questionTimerRemaining: 0,
      questionTimerRunning: false,
      questionTimerExpired: false
    }
  };
  const audioEngine = {
    context: null
  };
  const boardDrag = {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startScrollLeft: 0,
    startScrollTop: 0
  };
  const rollMovement = {
    startTimer: null,
    stepTimer: null
  };
  const cardMovement = {
    stepTimer: null,
    clockTimer: null
  };
  const diceRollAnimation = {
    faceTimer: null,
    stopTimer: null
  };
  const questionTimer = {
    interval: null,
    endsAt: 0
  };

  state.setup = loadSetupDefaults();
  state.ui.selectedSetId = state.data.triviaSets[0] ? state.data.triviaSets[0].id : null;
  if (state.setup.selectedSetIds.length === 0) {
    state.setup.selectedSetIds = state.data.triviaSets.slice(0, 1).map((set) => set.id);
  }

  function defaultContent() {
    return {
      version: CONTENT_VERSION,
      triviaSets: [
        {
          id: DEFAULT_TRIVIA_SET_ID,
          name: "HEART Model Customer Care",
          questions: [
            question("Hear: What is the primary goal of the 'Hear' step?", ["Immediately offer a solution", "Fully understand the customer's concern before responding", "Determine who caused the problem", "Explain company policy"], 1, "Hear the full concern before deciding how to respond."),
            question("Hear: A frustrated customer begins explaining a problem. What best demonstrates 'Hear'?", ["Putting them on hold to investigate immediately", "Interrupting once you know the solution", "Apologizing before they finish", "Listening fully and asking clarifying questions"], 3, "Active listening and useful clarifying questions create a complete understanding of the concern."),
            question("Empathize: What does 'Empathize' mean in the HEART model?", ["Acknowledging the customer's feelings and experience", "Agreeing with everything the customer says", "Explaining why the problem happened", "Giving the customer exactly what they request"], 0, "Empathy recognizes the customer's experience without requiring agreement with every statement."),
            question("Empathize: Which response best demonstrates empathy?", ["That's our policy.", "There's nothing I can do about that.", "I understand why that experience would be frustrating.", "You'll need to speak with someone else."], 2, "This response directly acknowledges how the experience may have affected the customer."),
            question("Apologize: What is the purpose of 'Apologize'?", ["End the conversation quickly", "Accept personal responsibility for everything that happened", "Admit that the company was wrong", "Sincerely acknowledge the negative experience and its impact"], 3, "A sincere apology acknowledges the impact of the experience without making unsupported admissions."),
            question("Apologize: Which is the strongest HEART-style apology?", ["I'm sorry you feel that way.", "I sincerely apologize for the frustration this experience has caused.", "Unfortunately, that wasn't my department.", "I apologize, but there's nothing we can do."], 1, "A strong apology is direct, sincere, and focused on the customer's experience."),
            question("Resolve: During 'Resolve,' what should you focus on?", ["Providing the best available solution, alternative, or next step", "Explaining everything that cannot be done", "Finding someone responsible for the problem", "Promising whatever the customer requests"], 0, "Resolve moves the interaction toward the best authorized solution or next step."),
            question("Resolve: You cannot provide the customer's requested solution. What best demonstrates 'Resolve'?", ["Repeat the policy until they accept it", "End the interaction because there is no solution", "Explain what you can do and offer the best available alternative", "Promise an exception without authorization"], 2, "A clear, available alternative keeps the conversation constructive and within your authority."),
            question("Thank: Why is 'Thank' an important final step?", ["It signals that the conversation needs to end", "It guarantees the customer is satisfied", "It prevents further questions", "It reinforces that the customer and their feedback are valued"], 3, "Thanking the customer shows that their time, trust, and feedback matter."),
            question("Thank: Which statement best demonstrates 'Thank'?", ["Thank you for bringing this to our attention and giving me the opportunity to help.", "Is there anything else?", "Okay, you're all set.", "Thanks for understanding our policy."], 0, "This closing thanks the customer for both the feedback and the opportunity to assist.")
          ]
        }
      ],
      positiveCards: [
        card("Hit every green light.", "Traffic opens up and the commute feels charmed.", 3),
        card("Found the perfect parking spot.", "No circling the lot today.", 2),
        card("Coffee was ready when you got there.", "A smooth morning boost.", 1),
        card("GPS found a shortcut.", "A quick detour saves time.", 2),
        card("Manager brought donuts.", "Morale rises before the first meeting.", 1)
      ],
      oopsCards: [
        card("Got pulled over.", "A short delay on the way in.", -2),
        card("Forgot your badge.", "Backtrack before the doors open.", -3),
        card("Coffee spilled everywhere.", "Cleanup costs precious minutes.", -1),
        card("Construction delay.", "One lane, many brake lights.", -2),
        card("Missed your exit.", "The scenic route was not the plan.", -2)
      ]
    };
  }

  function question(text, choices, correctIndex, explanation) {
    return { id: uid("q"), text, choices, correctIndex, explanation };
  }

  function card(title, description, movement) {
    return { id: uid("card"), title, description, movement };
  }

  function uid(prefix) {
    return `${prefix}-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
  }

  function normalizeQuestionRecord(item, index) {
    const source = item && typeof item === "object" ? item : {};
    const choices = Array.isArray(source.choices) ? source.choices.slice(0, 4) : [];
    while (choices.length < 4) choices.push(`Choice ${String.fromCharCode(65 + choices.length)}`);
    const correctIndex = Math.max(0, Math.min(3, Number.isFinite(Number(source.correctIndex)) ? Math.trunc(Number(source.correctIndex)) : 0));
    return {
      id: typeof source.id === "string" && source.id.trim() ? source.id : uid(`q${index + 1}`),
      text: typeof source.text === "string" && source.text.trim() ? source.text : `Review question ${index + 1}`,
      choices: choices.map((choice, choiceIndex) => {
        const value = typeof choice === "string" ? choice : String(choice ?? "");
        return value.trim() ? value : `Choice ${String.fromCharCode(65 + choiceIndex)}`;
      }),
      correctIndex,
      explanation: typeof source.explanation === "string" ? source.explanation : ""
    };
  }

  function normalizeContent(content) {
    const source = content && typeof content === "object" ? content : {};
    const triviaSets = Array.isArray(source.triviaSets) ? source.triviaSets : [];
    source.triviaSets = triviaSets.map((set, setIndex) => {
      const record = set && typeof set === "object" ? set : {};
      const questions = Array.isArray(record.questions) ? record.questions : [];
      return {
        id: typeof record.id === "string" && record.id.trim() ? record.id : uid(`set${setIndex + 1}`),
        name: typeof record.name === "string" && record.name.trim() ? record.name : `Review Deck ${setIndex + 1}`,
        questions: questions.map(normalizeQuestionRecord)
      };
    });
    source.positiveCards = Array.isArray(source.positiveCards) ? source.positiveCards : [];
    source.oopsCards = Array.isArray(source.oopsCards) ? source.oopsCards : [];
    source.version = CONTENT_VERSION;
    return source;
  }

  function loadContent() {
    const raw = localStorage.getItem(DATA_KEY);
    if (!raw) {
      const starter = defaultContent();
      localStorage.setItem(DATA_KEY, JSON.stringify(starter));
      return starter;
    }
    try {
      const parsed = JSON.parse(raw);
      if (!parsed.triviaSets || !parsed.positiveCards || !parsed.oopsCards) {
        throw new Error("Missing content libraries");
      }
      if (Number(parsed.version) < CONTENT_VERSION) {
        const starter = defaultContent();
        const savedSets = Array.isArray(parsed.triviaSets) ? parsed.triviaSets : [];
        const customSets = savedSets.filter((set) => {
          if (!set || typeof set !== "object") return false;
          return set.id !== DEFAULT_TRIVIA_SET_ID && !LEGACY_DEFAULT_SET_NAMES.has(set.name);
        });
        parsed.version = CONTENT_VERSION;
        parsed.triviaSets = [...starter.triviaSets, ...customSets];
        localStorage.setItem(DATA_KEY, JSON.stringify(parsed));
      }
      const normalized = normalizeContent(parsed);
      localStorage.setItem(DATA_KEY, JSON.stringify(normalized));
      return normalized;
    } catch (error) {
      console.warn("Could not load saved Late to Work content.", error);
      const starter = defaultContent();
      localStorage.setItem(DATA_KEY, JSON.stringify(starter));
      return starter;
    }
  }

  function saveContent() {
    localStorage.setItem(DATA_KEY, JSON.stringify(state.data));
  }

  function explicitSaveContent() {
    saveContent();
    state.ui.adminSavedAt = new Date();
    playSound("button");
  }

  function loadAudioSettings() {
    const defaults = {
      enabled: true,
      masterVolume: 70,
      buttons: true,
      dice: true,
      cars: true,
      cards: true,
      clock: true,
      celebration: true
    };
    try {
      const parsed = JSON.parse(localStorage.getItem(AUDIO_KEY) || "{}");
      return Object.assign(defaults, parsed);
    } catch (error) {
      return defaults;
    }
  }

  function saveAudioSettings() {
    localStorage.setItem(AUDIO_KEY, JSON.stringify(state.audio));
  }

  function loadSetupDefaults() {
    const setup = JSON.parse(JSON.stringify(SETUP_DEFAULTS));
    setup.avatarIds = Array.from({ length: MAX_TEAMS }, (_, index) => setup.avatarIds[index] || AVATARS[index % AVATARS.length].id);
    setup.colorIds = Array.from({ length: MAX_TEAMS }, (_, index) => setup.colorIds[index] || CAR_OPTIONS[index % CAR_OPTIONS.length].id);
    setup.teamCount = Math.max(MIN_TEAMS, Math.min(MAX_TEAMS, Number(setup.teamCount) || MIN_TEAMS));
    return setup;
  }

  function buildBoard(lengthKey) {
    const presets = {
      short: { spaces: 24 },
      standard: { spaces: 32 },
      long: { spaces: 40 }
    };
    const p = presets[lengthKey] || presets.standard;
    const nodes = [];
    const roadSegments = [];
    const routeSigns = [];

    function add(id, type, label, x, y, extra) {
      const node = Object.assign({ id, type, label, x, y }, extra || {});
      nodes.push(node);
      return node;
    }

    function addGridPath(prefix, count, points, type, label, extra) {
      const list = [];
      const lengths = [];
      let total = 0;
      for (let i = 0; i < points.length - 1; i += 1) {
        const length = Math.abs(points[i + 1].x - points[i].x) + Math.abs(points[i + 1].y - points[i].y);
        lengths.push(length);
        total += length;
      }

      for (let i = 1; i <= count; i += 1) {
        let target = (total * i) / (count + 1);
        let index = 0;
        while (index < lengths.length - 1 && target > lengths[index]) {
          target -= lengths[index];
          index += 1;
        }
        const a = points[index];
        const b = points[index + 1];
        const length = lengths[index] || 1;
        const local = target / length;
        const x = a.x + (b.x - a.x) * local;
        const y = a.y + (b.y - a.y) * local;
        list.push(add(`${prefix}-${i}`, type || "normal", label || "", x, y, extra));
      }
      return list;
    }

    const home = add("home", "home", "Home", 7, 82);
    const work = add("work", "work", "Work", 96, 10);

    const route = [
      home,
      { x: 18, y: 82 },
      { x: 18, y: 64 },
      { x: 34, y: 64 },
      { x: 34, y: 84 },
      { x: 51, y: 84 },
      { x: 51, y: 56 },
      { x: 66, y: 56 },
      { x: 66, y: 74 },
      { x: 86, y: 74 },
      { x: 86, y: 48 },
      { x: 74, y: 48 },
      { x: 74, y: 25 },
      { x: 91, y: 25 },
      { x: 91, y: 10 },
      work
    ];
    const main = addGridPath("main", p.spaces - 2, route, "normal", "");
    const base = [home, ...main, work].map((node) => node.id);
    roadSegments.push({ key: "main", kind: "main", points: route });

    return {
      nodes,
      roadSegments,
      routeSigns,
      base,
      nodeMap: Object.fromEntries(nodes.map((node) => [node.id, node])),
      paths: {
        main: base
      }
    };
  }

  function getTeamPath(game, team) {
    return game.board.paths.main;
  }

  function shuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function selectedQuestions() {
    const selected = new Set(state.setup.selectedSetIds);
    return state.data.triviaSets
      .filter((set) => selected.has(set.id))
      .flatMap((set) => (Array.isArray(set.questions) ? set.questions : []).map((q, index) => Object.assign({ setName: set.name }, normalizeQuestionRecord(q, index))));
  }

  function ensureAudioContext() {
    if (!state.audio.enabled) return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioEngine.context) audioEngine.context = new AudioContextClass();
    if (audioEngine.context.state === "suspended") {
      audioEngine.context.resume().catch(() => {});
    }
    return audioEngine.context;
  }

  function audioAllowed(category) {
    return state.audio.enabled && state.audio[category] !== false && Number(state.audio.masterVolume) > 0;
  }

  function playTone(ctx, start, frequency, duration, type, gainLevel, endFrequency) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const volume = (Number(state.audio.masterVolume) || 0) / 100;
    oscillator.type = type || "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, gainLevel * volume), start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  function playNoise(ctx, start, duration, gainLevel) {
    const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * duration)), ctx.sampleRate);
    const output = buffer.getChannelData(0);
    for (let i = 0; i < output.length; i += 1) {
      output[i] = (Math.random() * 2 - 1) * (1 - i / output.length);
    }
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const volume = (Number(state.audio.masterVolume) || 0) / 100;
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(900, start);
    filter.frequency.exponentialRampToValueAtTime(240, start + duration);
    gain.gain.setValueAtTime(gainLevel * volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(start);
    source.stop(start + duration);
  }

  function playSound(kind) {
    const category = {
      button: "buttons",
      dice: "dice",
      car: "cars",
      card: "cards",
      correct: "cards",
      incorrect: "cards",
      luck: "cards",
      oops: "cards",
      diceResult: "dice",
      clock: "clock",
      warning: "clock",
      arrive: "celebration",
      late: "celebration",
      success: "celebration",
      fail: "celebration"
    }[kind];
    if (!category || !audioAllowed(category)) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime + 0.01;
    if (kind === "button") {
      playTone(ctx, now, 420, 0.055, "square", 0.035, 560);
    } else if (kind === "dice") {
      playNoise(ctx, now, 0.52, 0.2);
      [0, 0.08, 0.16, 0.25, 0.35].forEach((offset, index) => playTone(ctx, now + offset, 220 + index * 82, 0.06, "triangle", 0.06));
    } else if (kind === "diceResult") {
      playTone(ctx, now, 520, 0.12, "square", 0.06, 780);
      playTone(ctx, now + 0.09, 1040, 0.14, "triangle", 0.045);
    } else if (kind === "car") {
      playTone(ctx, now, 76, 0.28, "sawtooth", 0.075, 138);
      playNoise(ctx, now + 0.02, 0.18, 0.045);
    } else if (kind === "card") {
      playTone(ctx, now, 320, 0.08, "triangle", 0.045, 720);
      playTone(ctx, now + 0.075, 620, 0.09, "square", 0.032, 380);
    } else if (kind === "luck" || kind === "correct") {
      playTone(ctx, now, 500, 0.1, "triangle", 0.055, 760);
      playTone(ctx, now + 0.09, 980, 0.16, "sine", 0.045);
    } else if (kind === "oops" || kind === "incorrect") {
      playTone(ctx, now, 180, 0.12, "sawtooth", 0.06, 130);
      playTone(ctx, now + 0.11, 120, 0.18, "square", 0.035);
    } else if (kind === "clock") {
      playTone(ctx, now, 660, 0.18, "sine", 0.06);
      playTone(ctx, now + 0.14, 880, 0.22, "sine", 0.045);
    } else if (kind === "warning") {
      playTone(ctx, now, 740, 0.13, "triangle", 0.045);
      playTone(ctx, now + 0.12, 520, 0.16, "sawtooth", 0.04);
      playNoise(ctx, now + 0.03, 0.12, 0.025);
    } else if (kind === "success" || kind === "arrive") {
      [523, 659, 784, 1046].forEach((frequency, index) => playTone(ctx, now + index * 0.09, frequency, 0.18, "triangle", 0.055));
    } else if (kind === "fail" || kind === "late") {
      [392, 330, 262].forEach((frequency, index) => playTone(ctx, now + index * 0.12, frequency, 0.2, "sine", 0.045));
    }
  }

  function startGame() {
    clearRollMovementTimers();
    clearCardMovementTimers();
    clearDiceRollAnimation();
    resetQuestionTimer();
    const teamCount = Math.max(MIN_TEAMS, Math.min(MAX_TEAMS, Number(state.setup.teamCount) || MIN_TEAMS));
    const teamEntries = Array.from({ length: teamCount }, (_, index) => {
      const avatarId = state.setup.avatarIds[index] || AVATARS[index % AVATARS.length].id;
      return {
        name: getAvatar(avatarId).name,
        index,
        avatarId,
        carId: state.setup.colorIds[index] || CAR_OPTIONS[index % CAR_OPTIONS.length].id
      };
    }).slice(0, MAX_TEAMS);
    const names = teamEntries.map((item) => item.name);
    const questions = selectedQuestions();
    if (names.length < 2) {
      alert("Add at least two teams.");
      return;
    }
    if (questions.length === 0) {
      alert("Select at least one trivia set with questions.");
      return;
    }

    const board = buildBoard(state.setup.boardLength);
    state.ui.boardZoom = BOARD_FOLLOW_MAX_ZOOM;
    state.ui.mapOverviewActive = false;
    state.ui.fitBoardOnRender = false;
    state.ui.followBoardOnRender = true;
    state.ui.centerBoardOnRender = false;
    state.game = {
      board,
      teams: teamEntries.map((item) => ({
        id: uid("team"),
        name: item.name,
        color: getCar(item.carId).color,
        carId: getCar(item.carId).id,
        avatarId: item.avatarId,
        position: "home",
        score: 0,
        finished: false
      })),
      currentTeamIndex: 0,
      clockMinutes: 7 * 60,
      questionBag: shuffle(questions),
      allQuestions: questions,
      currentQuestion: null,
      phase: "roll",
      answeredTeamIds: [],
      teamResponses: {},
      resolutionLog: [],
      pendingCardResolutions: [],
      pendingChoices: [],
      roundRolls: [],
      lastDice: null,
      lastCard: null,
      rollNonce: 0,
      cardNonce: 0,
      message: "Ready for the morning commute.",
      winnerId: null,
      late: false,
      continuePastNine: false,
      continueQuestions: false,
      warningCuePlayed: false,
      teamsTakenThisRound: []
    };
    state.ui.revealAnswer = false;
    state.ui.pendingChoice = null;
    state.ui.rollModalOpen = false;
    state.ui.diceRollComplete = true;
    state.ui.diceRollEndsAt = 0;
    state.ui.cardRevealOpen = false;
    state.ui.settingsOpen = false;
    state.ui.rollMovementActive = false;
    state.ui.movingTeamIds = [];
    state.ui.movingTeamDirections = {};
    state.ui.clockSpotlight = false;
    state.ui.spotlightClockMinutes = null;
    state.ui.clockRolling = false;
    state.ui.endModalOpen = false;
    state.view = "game";
    state.game.message = "Roll all teams to start the morning commute.";
    render();
  }

  function currentTeam() {
    if (!state.game) return null;
    return state.game.teams[state.game.currentTeamIndex];
  }

  function activeTeams() {
    return state.game ? state.game.teams.filter((team) => !team.finished) : [];
  }

  function reviewTeams() {
    return state.game ? state.game.teams : [];
  }

  function madeItTeams() {
    return state.game ? state.game.teams.filter((team) => team.finished) : [];
  }

  function missedItTeams() {
    return state.game ? state.game.teams.filter((team) => !team.finished) : [];
  }

  function showEndSummaryIfNeeded() {
    const game = state.game;
    if (!game || game.phase === "ended" || game.continuePastNine || game.continueQuestions) return false;
    const madeIt = madeItTeams();
    const missedIt = missedItTeams();
    const everyoneMadeIt = missedIt.length === 0;
    const timeExpired = game.clockMinutes > 9 * 60 && missedIt.length > 0;
    if (!everyoneMadeIt && !timeExpired) return false;

    game.phase = "ended";
    game.late = timeExpired;
    state.ui.rollModalOpen = false;
    state.ui.diceRollComplete = true;
    state.ui.diceRollEndsAt = 0;
    state.ui.cardRevealOpen = false;
    state.ui.pendingChoice = null;
    state.ui.rollMovementActive = false;
    state.ui.movingTeamIds = [];
    state.ui.movingTeamDirections = {};
    state.ui.endModalOpen = true;
    resetQuestionTimer();
    game.message = everyoneMadeIt
      ? "Everybody made it to Work on time!"
      : madeIt.length > 0
        ? `${madeIt.length} team${madeIt.length === 1 ? "" : "s"} made it to Work on time. Better luck next time to the rest.`
        : "Better luck next time. Nobody made it to Work before 9:00 AM.";
    playSound(everyoneMadeIt || madeIt.length > 0 ? "success" : "fail");
    return true;
  }

  function nextAnswerTeamIndex() {
    if (!state.game) return -1;
    return state.game.teams.findIndex((team) => !team.finished && !state.game.answeredTeamIds.includes(team.id));
  }

  function prepareNextQuestionTeam() {
    const game = state.game;
    if (!game || game.phase !== "answer" || state.ui.pendingChoice) return;
    const next = activeTeams()[0];
    if (next) game.currentTeamIndex = game.teams.findIndex((team) => team.id === next.id);
    drawQuestion();
    game.message = "Read the review question, reveal the answer, mark each team, then resolve responses.";
  }

  function finishAnswerRound(options) {
    const game = state.game;
    if (!game) return;
    if (game.continueQuestions) {
      game.phase = "answer";
      game.currentQuestion = null;
      game.answeredTeamIds = [];
      game.teamResponses = {};
      game.roundRolls = [];
      state.ui.fitBoardOnRender = false;
      state.ui.followBoardOnRender = true;
      drawQuestion();
      game.message = "Extra review question ready. Keep going until the lead is done.";
      return;
    }
    game.phase = "roll";
    game.currentQuestion = null;
    game.answeredTeamIds = [];
    game.teamResponses = {};
    game.roundRolls = [];
    game.clockMinutes += 15;
    if (game.clockMinutes >= 8 * 60 + 45 && !game.warningCuePlayed) {
      game.warningCuePlayed = true;
      playSound("warning");
    }
    state.ui.fitBoardOnRender = false;
    state.ui.followBoardOnRender = true;
    game.message = `Responses resolved. The clock advances to ${formatTime(game.clockMinutes)}.`;
    const nextActive = state.game.teams.findIndex((team) => !team.finished);
    if (nextActive >= 0) game.currentTeamIndex = nextActive;
    if (!options || !options.deferEndCheck) showEndSummaryIfNeeded();
  }

  function advanceClockAndFinishRound() {
    const game = state.game;
    if (!game) return;
    state.ui.clockSpotlight = true;
    state.ui.clockRolling = false;
    state.ui.spotlightClockMinutes = game.clockMinutes;
    render();
    cardMovement.clockTimer = window.setTimeout(() => {
      cardMovement.clockTimer = null;
      finishAnswerRound({ deferEndCheck: true });
      if (game.phase !== "ended") {
        game.message = "Cards resolved front to back. Roll all teams for the next commute leg.";
      }
      state.ui.spotlightClockMinutes = game.clockMinutes;
      state.ui.clockRolling = true;
      playSound("clock");
      render();
      cardMovement.clockTimer = window.setTimeout(() => {
        cardMovement.clockTimer = null;
        state.ui.clockRolling = false;
        render();
        cardMovement.clockTimer = window.setTimeout(() => {
          cardMovement.clockTimer = null;
          state.ui.clockSpotlight = false;
          state.ui.spotlightClockMinutes = null;
          showEndSummaryIfNeeded();
          render();
        }, 850);
      }, 1150);
    }, 900);
  }

  function completeCurrentQuestion() {
    resolveTeamResponses();
  }

  function teamProgress(team) {
    const path = getTeamPath(state.game, team);
    return Math.max(0, path.indexOf(team.position));
  }

  function rankedTeams() {
    if (!state.game) return [];
    return state.game.teams
      .slice()
      .sort((a, b) => {
        if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
        if (a.finished !== b.finished) return a.finished ? -1 : 1;
        return teamProgress(b) - teamProgress(a);
      });
  }

  function awardCardPoints(team, movement) {
    const value = Number(movement) || 0;
    if (!team || value === 0) return;
    team.score = (Number(team.score) || 0) + value;
  }

  function responseReadyTeams() {
    return reviewTeams().filter((team) => state.game.teamResponses[team.id]);
  }

  function allResponsesReady() {
    const teams = reviewTeams();
    return teams.length > 0 && responseReadyTeams().length === teams.length;
  }

  function setTeamResponse(teamId, response) {
    const game = state.game;
    if (!game || game.phase !== "answer") return;
    const team = game.teams.find((item) => item.id === teamId);
    if (!team) return;
    game.teamResponses[teamId] = response;
    game.message = `${responseReadyTeams().length}/${reviewTeams().length} team responses marked.`;
    playSound(response === "correct" ? "correct" : "incorrect");
  }

  function resolveTeamResponses() {
    const game = state.game;
    if (!game || game.phase !== "answer" || !game.currentQuestion || !allResponsesReady()) return;
    resetQuestionTimer();
    const ordered = reviewTeams()
      .slice()
      .sort((a, b) => teamProgress(b) - teamProgress(a));
    if (game.continueQuestions) {
      game.resolutionLog = ordered.map((team, index) => {
        const response = game.teamResponses[team.id];
        return {
          id: `${team.id}-review-${index}`,
          teamId: team.id,
          name: team.name,
          response,
          kind: response === "correct" ? "positive" : "safe",
          cardLabel: response === "correct" ? "Correct" : "Review",
          cardTitle: response === "correct" ? "Answered correctly" : "Answered incorrectly",
          description: "Extra review only. No car movement or card effect.",
          movement: 0,
          effectLabel: "No movement"
        };
      });
      game.answeredTeamIds = ordered.map((team) => team.id);
      game.teamResponses = {};
      state.ui.revealAnswer = false;
      state.ui.cardRevealOpen = false;
      state.ui.followBoardOnRender = true;
      drawQuestion();
      game.message = "Question logged. Next extra review question is ready.";
      playSound("card");
      return;
    }
    game.pendingCardResolutions = ordered.map((team, index) => {
      const response = game.teamResponses[team.id];
      const hasArrived = team.finished;
      const kind = response === "correct" ? "positive" : hasArrived ? "safe" : "oops";
      const cardItem = kind === "safe" ? null : assignCard(kind, team);
      const movement = hasArrived ? 0 : cardItem ? cardItem.movement : 0;
      const cardLabel = kind === "positive" ? "Luck" : kind === "safe" ? "No Penalty" : "Oops";
      return {
        id: `${team.id}-${game.cardNonce}-${index}`,
        teamId: team.id,
        name: team.name,
        response,
        kind,
        cardLabel,
        revealed: false,
        cardTitle: kind === "safe" ? "Already clocked in." : cardItem ? cardItem.title : "No card",
        description: kind === "safe"
          ? "They made it to Work on time, so the wrong answer still counts for review but does not move them back."
          : hasArrived
            ? `${cardItem ? cardItem.description : ""} They are already at Work, so no movement is needed.`
            : cardItem ? cardItem.description : "",
        movement,
        effectLabel: hasArrived ? "Already at Work" : `Move ${movement > 0 ? "+" : ""}${movement}`
      };
    });
    state.ui.cardRevealOpen = true;
    state.ui.followBoardOnRender = true;
    state.ui.resetBoardScrollOnRender = false;
    state.ui.pendingBoardScroll = null;
    game.message = "Cards assigned front to back. Reveal each card, then resolve movement.";
    playSound("card");
  }

  function assignCard(kind, team) {
    const game = state.game;
    const deck = kind === "positive" ? state.data.positiveCards : state.data.oopsCards;
    if (!game || !team || deck.length === 0) return null;
    const cardDrawn = deck[Math.floor(Math.random() * deck.length)];
    const movement = kind === "positive" ? Math.abs(Number(cardDrawn.movement) || 0) : -Math.abs(Number(cardDrawn.movement) || 0);
    game.cardNonce += 1;
    return Object.assign({ kind, movement }, cardDrawn);
  }

  function revealAssignedCard(id) {
    const game = state.game;
    if (!game) return;
    const item = game.pendingCardResolutions.find((card) => card.id === id);
    if (item && !item.revealed) {
      item.revealed = true;
      state.ui.followBoardOnRender = true;
      state.ui.resetBoardScrollOnRender = false;
      state.ui.pendingBoardScroll = null;
      playSound(item.kind === "positive" ? "luck" : item.kind === "safe" ? "card" : "oops");
    }
  }

  function revealAllAssignedCards() {
    const game = state.game;
    if (!game) return;
    const hiddenCards = game.pendingCardResolutions.filter((card) => !card.revealed);
    if (hiddenCards.length === 0) return;
    hiddenCards.forEach((card) => {
      card.revealed = true;
    });
    state.ui.followBoardOnRender = true;
    state.ui.resetBoardScrollOnRender = false;
    state.ui.pendingBoardScroll = null;
    playSound("card");
  }

  function allAssignedCardsRevealed() {
    const game = state.game;
    return !!game && game.pendingCardResolutions.length > 0 && game.pendingCardResolutions.every((card) => card.revealed);
  }

  function resolveAssignedCards() {
    const game = state.game;
    if (!game || !allAssignedCardsRevealed()) return;
    game.resolutionLog = [];
    const movementQueue = [];
    game.pendingCardResolutions.forEach((item) => {
      const team = game.teams.find((candidate) => candidate.id === item.teamId);
      if (!team) return;
      game.lastCard = {
        kind: item.kind,
        movement: item.movement,
        title: item.cardTitle,
        description: item.description
      };
      awardCardPoints(team, item.movement);
      item.scoreDelta = Number(item.movement) || 0;
      item.scoreTotal = Number(team.score) || 0;
      movementQueue.push({ teamId: team.id, movement: Number(item.movement) || 0, kind: item.kind });
      game.resolutionLog.push(item);
      if (!game.answeredTeamIds.includes(team.id)) game.answeredTeamIds.push(team.id);
    });
    game.pendingCardResolutions = [];
    state.ui.cardRevealOpen = false;
    state.ui.revealAnswer = false;
    game.currentQuestion = null;
    startCardMovementSequence(movementQueue);
  }

  function drawQuestion() {
    const game = state.game;
    if (!game) return;
    resetQuestionTimer();
    if (game.questionBag.length === 0) {
      game.questionBag = shuffle(game.allQuestions);
      game.message = "Question deck reshuffled after all selected questions were used.";
    }
    game.currentQuestion = game.questionBag.shift() || null;
    if (game.phase === "answer") {
      game.teamResponses = {};
    }
    state.ui.followBoardOnRender = true;
    state.ui.resetBoardScrollOnRender = false;
    state.ui.pendingBoardScroll = null;
    state.ui.revealAnswer = false;
  }

  function formatTime(minutes) {
    const hour24 = Math.floor(minutes / 60);
    const minute = minutes % 60;
    const suffix = hour24 >= 12 ? "PM" : "AM";
    const hour = ((hour24 + 11) % 12) + 1;
    return `${hour}:${String(minute).padStart(2, "0")} ${suffix}`;
  }

  function addRouteChoice(team, choiceId, remainingSteps, reason, message) {
    const pending = { teamId: team.id, choiceId, remainingSteps, reason };
    if (state.ui.pendingChoice) {
      state.game.pendingChoices.push(pending);
    } else {
      state.ui.pendingChoice = pending;
      state.game.message = message;
    }
  }

  function showNextRouteChoice() {
    const game = state.game;
    if (!game || state.ui.pendingChoice || game.pendingChoices.length === 0) return false;
    state.ui.pendingChoice = game.pendingChoices.shift();
    const team = game.teams.find((item) => item.id === state.ui.pendingChoice.teamId);
    if (team) {
      game.message = `${team.name} reached a route choice. Pick Freeway or Side Streets.`;
    }
    return true;
  }

  function moveTeam(team, steps, reason) {
    const game = state.game;
    if (!game || !team || steps === 0) return;
    if (steps > 0) {
      let remaining = steps;
      while (remaining > 0) {
        const node = game.board.nodeMap[team.position];
        if (node && node.type === "choice" && !team.routeChoices[node.choiceId]) {
          addRouteChoice(team, node.choiceId, remaining, reason, `${team.name} reached a route choice. Pick a route to keep moving.`);
          return;
        }
        const path = getTeamPath(game, team);
        const index = path.indexOf(team.position);
        if (index < 0 || index >= path.length - 1) break;
        team.position = path[index + 1];
        remaining -= 1;
        const arrivedNode = game.board.nodeMap[team.position];
        if (arrivedNode && arrivedNode.type === "work") {
          team.finished = true;
          team.finishedAt = game.clockMinutes;
          game.winnerId = game.winnerId || team.id;
          game.message = `${team.name} arrived at Work on time!`;
          playSound("arrive");
          break;
        }
        if (arrivedNode && arrivedNode.type === "choice" && !team.routeChoices[arrivedNode.choiceId]) {
          addRouteChoice(team, arrivedNode.choiceId, remaining, reason, `${team.name} landed on a route choice. Pick Freeway or Side Streets.`);
          return;
        }
      }
    } else {
      const path = getTeamPath(game, team);
      const index = path.indexOf(team.position);
      const nextIndex = Math.max(0, index + steps);
      team.position = path[nextIndex] || "home";
      game.message = `${team.name} moved back ${Math.abs(steps)} space${Math.abs(steps) === 1 ? "" : "s"}.`;
    }
  }

  function clearRollMovementTimers() {
    if (rollMovement.startTimer) window.clearTimeout(rollMovement.startTimer);
    if (rollMovement.stepTimer) window.clearTimeout(rollMovement.stepTimer);
    rollMovement.startTimer = null;
    rollMovement.stepTimer = null;
    state.ui.rollMovementActive = false;
    state.ui.movingTeamIds = [];
    state.ui.movingTeamDirections = {};
  }

  function clearCardMovementTimers() {
    if (cardMovement.stepTimer) window.clearTimeout(cardMovement.stepTimer);
    if (cardMovement.clockTimer) window.clearTimeout(cardMovement.clockTimer);
    cardMovement.stepTimer = null;
    cardMovement.clockTimer = null;
    state.ui.rollMovementActive = false;
    state.ui.movingTeamIds = [];
    state.ui.movingTeamDirections = {};
    state.ui.clockSpotlight = false;
    state.ui.spotlightClockMinutes = null;
    state.ui.clockRolling = false;
    state.ui.endModalOpen = false;
  }

  function clearDiceRollAnimation() {
    if (diceRollAnimation.faceTimer) window.clearInterval(diceRollAnimation.faceTimer);
    if (diceRollAnimation.stopTimer) window.clearTimeout(diceRollAnimation.stopTimer);
    diceRollAnimation.faceTimer = null;
    diceRollAnimation.stopTimer = null;
  }

  function startDiceRollAnimation() {
    clearDiceRollAnimation();
    if (!state.game || !state.ui.rollModalOpen || state.ui.diceRollComplete) return;
    const faces = Array.from(document.querySelectorAll(".board-roll-card .roll-die[data-final-roll]"));
    if (faces.length === 0) return;
    const valueClasses = [1, 2, 3, 4, 5, 6].map((value) => `value-${value}`);
    const lastValues = new Map();
    const showRandomFaces = () => {
      faces.forEach((face) => {
        let value = Math.floor(Math.random() * 6) + 1;
        while (value === lastValues.get(face)) value = Math.floor(Math.random() * 6) + 1;
        lastValues.set(face, value);
        face.classList.remove(...valueClasses);
        face.classList.add(`value-${value}`);
      });
    };
    showRandomFaces();
    diceRollAnimation.faceTimer = window.setInterval(showRandomFaces, 90);
    const remaining = Math.max(0, Number(state.ui.diceRollEndsAt) - Date.now());
    diceRollAnimation.stopTimer = window.setTimeout(() => {
      if (diceRollAnimation.faceTimer) window.clearInterval(diceRollAnimation.faceTimer);
      diceRollAnimation.faceTimer = null;
      diceRollAnimation.stopTimer = null;
      if (!state.ui.rollModalOpen) return;
      state.ui.diceRollComplete = true;
      state.ui.diceRollEndsAt = 0;
      render();
    }, remaining);
  }

  function clearQuestionTimerInterval() {
    if (questionTimer.interval) window.clearInterval(questionTimer.interval);
    questionTimer.interval = null;
    questionTimer.endsAt = 0;
  }

  function resetQuestionTimer() {
    clearQuestionTimerInterval();
    state.ui.questionTimerMenuOpen = false;
    state.ui.questionTimerDuration = 0;
    state.ui.questionTimerRemaining = 0;
    state.ui.questionTimerRunning = false;
    state.ui.questionTimerExpired = false;
  }

  function updateQuestionTimerDisplay() {
    const button = document.querySelector(".question-timer-button");
    if (!button) return;
    const remaining = Math.max(0, Number(state.ui.questionTimerRemaining) || 0);
    const duration = Math.max(0, Number(state.ui.questionTimerDuration) || 0);
    const value = button.querySelector(".question-timer-value");
    button.classList.toggle("running", state.ui.questionTimerRunning);
    button.classList.toggle("expired", state.ui.questionTimerExpired);
    button.style.setProperty("--timer-progress", `${duration ? (remaining / duration) * 360 : 0}deg`);
    button.setAttribute("aria-label", state.ui.questionTimerExpired
      ? "Question timer expired"
      : remaining > 0
        ? `Question timer: ${remaining} seconds remaining`
        : "Set question timer");
    if (value) value.textContent = state.ui.questionTimerExpired ? "Time" : remaining > 0 ? `${remaining}s` : "";
  }

  function tickQuestionTimer() {
    if (!state.ui.questionTimerRunning || !questionTimer.endsAt) return;
    const remaining = Math.max(0, Math.ceil((questionTimer.endsAt - Date.now()) / 1000));
    if (remaining === state.ui.questionTimerRemaining) return;
    state.ui.questionTimerRemaining = remaining;
    if (remaining === 0) {
      clearQuestionTimerInterval();
      state.ui.questionTimerRunning = false;
      state.ui.questionTimerExpired = true;
      playSound("warning");
    }
    updateQuestionTimerDisplay();
  }

  function startQuestionTimer(seconds) {
    const duration = Math.max(1, Number(seconds) || Number(state.ui.questionTimerDuration) || 0);
    clearQuestionTimerInterval();
    state.ui.questionTimerMenuOpen = false;
    state.ui.questionTimerDuration = duration;
    state.ui.questionTimerRemaining = duration;
    state.ui.questionTimerRunning = true;
    state.ui.questionTimerExpired = false;
    questionTimer.endsAt = Date.now() + duration * 1000;
    questionTimer.interval = window.setInterval(tickQuestionTimer, 200);
  }

  function selectQuestionTimer(seconds) {
    const duration = Math.max(1, Number(seconds) || 0);
    clearQuestionTimerInterval();
    state.ui.questionTimerDuration = duration;
    state.ui.questionTimerRemaining = duration;
    state.ui.questionTimerRunning = false;
    state.ui.questionTimerExpired = false;
    state.ui.questionTimerMenuOpen = true;
  }

  function pauseQuestionTimer() {
    if (!state.ui.questionTimerRunning) return;
    state.ui.questionTimerRemaining = Math.max(0, Math.ceil((questionTimer.endsAt - Date.now()) / 1000));
    clearQuestionTimerInterval();
    state.ui.questionTimerRunning = false;
    updateQuestionTimerDisplay();
  }

  function captureTeamPieceRects() {
    return Array.from(document.querySelectorAll(".team-piece")).reduce((rects, piece) => {
      if (!piece.dataset.team) return rects;
      const rect = piece.getBoundingClientRect();
      rects[piece.dataset.team] = { left: rect.left, top: rect.top };
      return rects;
    }, {});
  }

  function animateTeamPiecesFrom(previousRects) {
    if (!previousRects || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    window.requestAnimationFrame(() => {
      document.querySelectorAll(".team-piece").forEach((piece) => {
        const previous = previousRects[piece.dataset.team];
        if (!previous || !piece.animate) return;
        const rect = piece.getBoundingClientRect();
        const deltaX = previous.left - rect.left;
        const deltaY = previous.top - rect.top;
        if (Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1) return;
        piece.animate([
          { translate: `${deltaX}px ${deltaY}px` },
          { translate: "0 0" }
        ], {
          duration: 640,
          easing: "cubic-bezier(0.2, 0.8, 0.2, 1)"
        });
      });
    });
  }

  function startRoundRollMovement() {
    const game = state.game;
    if (!game || state.ui.rollMovementActive) return;
    state.ui.rollModalOpen = false;
    state.ui.rollMovementActive = true;
    state.ui.movingTeamIds = [];
    state.ui.movingTeamDirections = {};
    state.ui.fitBoardOnRender = false;
    state.ui.followBoardOnRender = true;
    game.message = "Drivers are lining up. Movement starts in a few seconds.";
    render();
    rollMovement.startTimer = window.setTimeout(() => {
      rollMovement.startTimer = null;
      animateRoundRollStep(1);
    }, 1000);
  }

  function animateRoundRollStep(stepNumber) {
    const game = state.game;
    if (!game || !state.ui.rollMovementActive) return;
    const previousRects = captureTeamPieceRects();
    const maxRoll = Math.max(0, ...game.roundRolls.map((item) => Number(item.roll) || 0));
    const movingIds = [];
    game.roundRolls.forEach((item) => {
      if ((Number(item.roll) || 0) < stepNumber) return;
      const team = game.teams.find((teamItem) => teamItem.id === item.teamId);
      if (!team || team.finished) return;
      movingIds.push(team.id);
      moveTeam(team, 1, "round-roll");
    });
    state.ui.movingTeamIds = movingIds;
    state.ui.movingTeamDirections = Object.fromEntries(movingIds.map((id) => [id, 1]));
    state.ui.followBoardOnRender = true;
    if (movingIds.length > 0) playSound("car");
    render();
    animateTeamPiecesFrom(previousRects);
    if (state.ui.pendingChoice) {
      clearRollMovementTimers();
      render();
      return;
    }
    if (stepNumber >= maxRoll) {
      rollMovement.stepTimer = window.setTimeout(() => {
        rollMovement.stepTimer = null;
        state.ui.rollMovementActive = false;
        state.ui.movingTeamIds = [];
        state.ui.movingTeamDirections = {};
        if (showEndSummaryIfNeeded()) {
          state.ui.fitBoardOnRender = false;
          state.ui.followBoardOnRender = true;
          render();
          return;
        }
        prepareNextQuestionTeam();
        state.ui.fitBoardOnRender = false;
        state.ui.followBoardOnRender = true;
        render();
      }, 700);
      return;
    }
    rollMovement.stepTimer = window.setTimeout(() => animateRoundRollStep(stepNumber + 1), 700);
  }

  function startCardMovementSequence(queue) {
    const game = state.game;
    if (!game) return;
    clearCardMovementTimers();
    const movementQueue = queue
      .map((item) => Object.assign({}, item, { remaining: Math.abs(Number(item.movement) || 0), direction: Number(item.movement) >= 0 ? 1 : -1 }))
      .filter((item) => item.remaining > 0);
    state.ui.rollMovementActive = movementQueue.length > 0;
    state.ui.movingTeamIds = [];
    state.ui.movingTeamDirections = {};
    state.ui.fitBoardOnRender = false;
    state.ui.followBoardOnRender = true;
    game.message = movementQueue.length > 0
      ? "Card effects are moving the cars."
      : "No card movement this round.";
    render();
    if (movementQueue.length === 0) {
      advanceClockAndFinishRound();
      return;
    }
    cardMovement.stepTimer = window.setTimeout(() => animateCardMovementStep(movementQueue), 350);
  }

  function animateCardMovementStep(queue) {
    const game = state.game;
    if (!game) return;
    const previousRects = captureTeamPieceRects();
    const movingIds = [];
    queue.forEach((item) => {
      if (item.remaining <= 0) return;
      const team = game.teams.find((candidate) => candidate.id === item.teamId);
      if (!team || team.finished) {
        item.remaining = 0;
        return;
      }
      movingIds.push(team.id);
      moveTeam(team, item.direction, item.kind);
      item.remaining -= 1;
    });
    state.ui.movingTeamIds = movingIds;
    state.ui.movingTeamDirections = Object.fromEntries(queue
      .filter((item) => movingIds.includes(item.teamId))
      .map((item) => [item.teamId, item.direction]));
    state.ui.followBoardOnRender = true;
    if (movingIds.length > 0) playSound("car");
    render();
    animateTeamPiecesFrom(previousRects);
    if (state.ui.pendingChoice) {
      clearCardMovementTimers();
      render();
      return;
    }
    if (queue.every((item) => item.remaining <= 0)) {
      cardMovement.stepTimer = window.setTimeout(() => {
        cardMovement.stepTimer = null;
        state.ui.rollMovementActive = false;
        state.ui.movingTeamIds = [];
        state.ui.movingTeamDirections = {};
        advanceClockAndFinishRound();
      }, 700);
      return;
    }
    cardMovement.stepTimer = window.setTimeout(() => animateCardMovementStep(queue), 700);
  }

  function drawCard(kind, team, options) {
    const game = state.game;
    const deck = kind === "positive" ? state.data.positiveCards : state.data.oopsCards;
    if (!game || !team || deck.length === 0) return;
    const cardDrawn = deck[Math.floor(Math.random() * deck.length)];
    const movement = kind === "positive" ? Math.abs(Number(cardDrawn.movement) || 0) : -Math.abs(Number(cardDrawn.movement) || 0);
    game.lastCard = Object.assign({ kind, movement }, cardDrawn);
    game.cardNonce += 1;
    if (!options || !options.silent) {
      game.message = `${team.name} drew "${cardDrawn.title}"`;
    }
    awardCardPoints(team, movement);
    moveTeam(team, movement, kind);
    return game.lastCard;
  }

  function rollAllTeams() {
    const game = state.game;
    if (!game || game.phase !== "roll" || state.ui.pendingChoice || game.late) return;
    clearRollMovementTimers();
    resetQuestionTimer();
    const teams = activeTeams();
    if (teams.length === 0) return;
    game.roundRolls = [];
    game.answeredTeamIds = [];
    game.teamResponses = {};
    game.resolutionLog = [];
    game.pendingChoices = [];
    state.ui.rollModalOpen = true;
    state.ui.diceRollComplete = false;
    state.ui.diceRollEndsAt = Date.now() + 1200;
    game.phase = "answer";
    teams.forEach((team) => {
      const roll = Math.floor(Math.random() * 6) + 1;
      game.roundRolls.push({ teamId: team.id, name: team.name, color: team.color, carId: team.carId, roll });
      game.lastDice = roll;
      game.rollNonce += 1;
    });
    game.currentQuestion = null;
    const summary = game.roundRolls.map((item) => `${item.name}: ${item.roll}`).join(", ");
    game.message = `All teams rolled. ${summary}. Start the review question when everyone has seen the results.`;
    playSound("dice");
    window.setTimeout(() => playSound("diceResult"), 1200);
  }

  function closeRollModal() {
    const game = state.game;
    if (!game || !state.ui.diceRollComplete) return;
    startRoundRollMovement();
  }

  function answerCorrect() {
    const game = state.game;
    const team = currentTeam();
    if (!game || !team || state.ui.pendingChoice) return;
    if (game.phase !== "answer" || !game.currentQuestion) return;
    game.message = `${team.name} answered correctly.`;
    if (!team.finished) {
      drawCard("positive", team);
    }
    completeCurrentQuestion();
    render();
  }

  function answerIncorrect() {
    const game = state.game;
    const team = currentTeam();
    if (!game || !team || state.ui.pendingChoice) return;
    if (game.phase !== "answer" || !game.currentQuestion) return;
    game.message = `${team.name} answered incorrectly.`;
    drawCard("oops", team);
    completeCurrentQuestion();
    render();
  }

  function chooseRoute(route) {
    const game = state.game;
    const pending = state.ui.pendingChoice;
    if (!game || !pending) return;
    const team = game.teams.find((item) => item.id === pending.teamId);
    if (!team) return;
    team.routeChoices[pending.choiceId] = route;
    const remaining = pending.remainingSteps;
    const reason = pending.reason;
    state.ui.pendingChoice = null;
    game.message = `${team.name} chose ${route === "freeway" ? "Freeway" : "Side Streets"}.`;
    if (remaining > 0) {
      moveTeam(team, remaining, reason);
    }
    if (!state.ui.pendingChoice) {
      showNextRouteChoice();
    }
    if (!state.ui.pendingChoice && game.phase === "answer" && !state.ui.rollModalOpen && !game.currentQuestion) {
      prepareNextQuestionTeam();
    }
    render();
  }

  function manualMove(direction) {
    const steps = Math.max(1, Math.min(12, Number(state.ui.manualSteps) || 1));
    moveTeam(currentTeam(), direction * steps, "manual");
    playSound("car");
    showEndSummaryIfNeeded();
    render();
  }

  function manualRoll() {
    const game = state.game;
    const team = currentTeam();
    if (!game || !team || state.ui.pendingChoice) return;
    const roll = Math.floor(Math.random() * 6) + 1;
    game.lastDice = roll;
    game.rollNonce += 1;
    game.message = `Manual roll: ${team.name} rolled a ${roll}.`;
    playSound("dice");
    moveTeam(team, roll, "manual");
    showEndSummaryIfNeeded();
    render();
  }

  function endTurn() {
    const game = state.game;
    if (!game || state.ui.pendingChoice) return;
    if (game.phase === "roll") {
      rollAllTeams();
    } else if (game.currentQuestion) {
      completeCurrentQuestion();
    } else {
      prepareNextQuestionTeam();
    }
    render();
  }

  function advanceToNextTeam() {
    const game = state.game;
    if (!game) return;
    const total = game.teams.length;
    for (let offset = 1; offset <= total; offset += 1) {
      const next = (game.currentTeamIndex + offset) % total;
      if (!game.teams[next].finished) {
        game.currentTeamIndex = next;
        return;
      }
    }
  }

  function resetGame() {
    if (confirm("Reset the current game and return to setup?")) {
      clearRollMovementTimers();
      clearCardMovementTimers();
      clearDiceRollAnimation();
      resetQuestionTimer();
      state.game = null;
      state.view = "setup";
      state.ui.setupStep = "teams";
      state.ui.pendingChoice = null;
      state.ui.rollModalOpen = false;
      state.ui.diceRollComplete = true;
      state.ui.diceRollEndsAt = 0;
      state.ui.endModalOpen = false;
      render();
    }
  }

  function continueAfterNine() {
    if (!state.game) return;
    state.game.continuePastNine = true;
    state.game.late = false;
    if (state.game.phase === "ended" && missedItTeams().length > 0) {
      state.game.phase = "roll";
    }
    state.ui.endModalOpen = false;
    state.game.message = "Continuing after 9:00 AM.";
    render();
  }

  function continueQuestionsAfterWin() {
    const game = state.game;
    if (!game) return;
    game.continueQuestions = true;
    game.phase = "answer";
    game.late = false;
    game.currentQuestion = null;
    game.answeredTeamIds = [];
    game.teamResponses = {};
    game.roundRolls = [];
    game.pendingCardResolutions = [];
    state.ui.endModalOpen = false;
    state.ui.cardRevealOpen = false;
    state.ui.rollModalOpen = false;
    state.ui.pendingChoice = null;
    state.ui.revealAnswer = false;
    state.ui.followBoardOnRender = true;
    drawQuestion();
    game.message = "Extra review mode. Keep asking questions without rolling or moving cars.";
    render();
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function boardFitRatio() {
    const wrap = document.querySelector(".map-wrap");
    if (!wrap) return BOARD_MIN_ZOOM;
    const fitBuffer = 18;
    return Math.min(wrap.clientWidth / BOARD_BASE_WIDTH, Math.max(0, wrap.clientHeight - fitBuffer) / BOARD_BASE_HEIGHT);
  }

  function triviaPanelOpen() {
    const game = state.game;
    return !!game && game.phase === "answer" && !!game.currentQuestion && !state.ui.rollModalOpen && !state.ui.cardRevealOpen;
  }

  function minimumSafeBoardZoom(board) {
    if (!board) return 1;
    const fitZoom = Math.floor(boardFitRatio() * 100) / 100;
    return clamp(fitZoom, BOARD_MIN_ZOOM, BOARD_MAX_ZOOM);
  }

  function fitBoardZoom() {
    const wrap = document.querySelector(".map-wrap");
    if (!wrap || !state.game) return minimumSafeBoardZoom(state.game.board);
    const fitAll = minimumSafeBoardZoom(state.game.board);
    return fitAll;
  }

  function teamFrameBounds() {
    const game = state.game;
    if (!game) return null;
    const points = game.teams
      .map((team) => game.board.nodeMap[team.position])
      .filter(Boolean)
      .map((node) => ({
        x: (node.x / 100) * BOARD_BASE_WIDTH,
        y: (node.y / 100) * BOARD_BASE_HEIGHT
      }));
    if (points.length === 0) return null;
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    return {
      minX,
      maxX,
      minY,
      maxY,
      width: maxX - minX,
      height: maxY - minY,
      centerX: (minX + maxX) / 2,
      centerY: (minY + maxY) / 2
    };
  }

  function followBoardZoom(bounds) {
    const wrap = document.querySelector(".map-wrap");
    if (!wrap || !state.game || !bounds) return state.ui.boardZoom;
    const frameWidth = Math.max(BOARD_FOLLOW_MIN_WIDTH, bounds.width + BOARD_FOLLOW_PADDING_X * 2);
    const frameHeight = Math.max(BOARD_FOLLOW_MIN_HEIGHT, bounds.height + BOARD_FOLLOW_PADDING_Y * 2);
    const fitAll = minimumSafeBoardZoom(state.game.board);
    const detailZoom = Math.min(wrap.clientWidth / frameWidth, wrap.clientHeight / frameHeight, BOARD_FOLLOW_MAX_ZOOM);
    const minZoom = Math.min(fitAll, BOARD_FOLLOW_MAX_ZOOM);
    return Math.round(clamp(detailZoom, minZoom, BOARD_FOLLOW_MAX_ZOOM) * 100) / 100;
  }

  function centerBoardOnBounds(bounds) {
    const wrap = document.querySelector(".map-wrap");
    if (!wrap || !bounds) return;
    const maxLeft = Math.max(0, wrap.scrollWidth - wrap.clientWidth);
    const maxTop = Math.max(0, wrap.scrollHeight - wrap.clientHeight);
    const centerX = bounds.centerX * state.ui.boardZoom;
    const centerY = bounds.centerY * state.ui.boardZoom;
    wrap.scrollLeft = clamp(centerX - wrap.clientWidth / 2, 0, maxLeft);
    wrap.scrollTop = clamp(centerY - wrap.clientHeight / 2, 0, maxTop);
  }

  function resetBoardScroll() {
    const wrap = document.querySelector(".map-wrap");
    state.ui.resetBoardScrollOnRender = false;
    state.ui.pendingBoardScroll = null;
    if (!wrap) return;
    wrap.scrollLeft = 0;
    wrap.scrollTop = 0;
  }

  function captureBoardScrollAnchor(event) {
    const wrap = document.querySelector(".map-wrap");
    if (!wrap) return null;
    const rect = wrap.getBoundingClientRect();
    const anchorX = event ? clamp(event.clientX - rect.left, 0, wrap.clientWidth) : wrap.clientWidth / 2;
    const anchorY = event ? clamp(event.clientY - rect.top, 0, wrap.clientHeight) : wrap.clientHeight / 2;
    const currentWidth = BOARD_BASE_WIDTH * state.ui.boardZoom;
    const currentHeight = BOARD_BASE_HEIGHT * state.ui.boardZoom;
    return {
      anchorX,
      anchorY,
      ratioX: currentWidth ? (wrap.scrollLeft + anchorX) / currentWidth : 0.5,
      ratioY: currentHeight ? (wrap.scrollTop + anchorY) / currentHeight : 0.5
    };
  }

  function restorePendingBoardScroll() {
    const pending = state.ui.pendingBoardScroll;
    const wrap = document.querySelector(".map-wrap");
    state.ui.pendingBoardScroll = null;
    if (!wrap || !pending) return;
    const nextWidth = BOARD_BASE_WIDTH * state.ui.boardZoom;
    const nextHeight = BOARD_BASE_HEIGHT * state.ui.boardZoom;
    const maxLeft = Math.max(0, wrap.scrollWidth - wrap.clientWidth);
    const maxTop = Math.max(0, wrap.scrollHeight - wrap.clientHeight);
    wrap.scrollLeft = clamp((pending.ratioX * nextWidth) - pending.anchorX, 0, maxLeft);
    wrap.scrollTop = clamp((pending.ratioY * nextHeight) - pending.anchorY, 0, maxTop);
  }

  function applyBoardFitZoom() {
    if (!state.game) return;
    const next = fitBoardZoom();
    state.ui.fitBoardOnRender = false;
    state.ui.followBoardOnRender = false;
    state.ui.resetBoardScrollOnRender = true;
    state.ui.pendingBoardScroll = null;
    if (Math.abs(state.ui.boardZoom - next) > 0.001) {
      state.ui.boardZoom = next;
      render();
    } else {
      resetBoardScroll();
    }
  }

  function applyBoardFollowFrame() {
    if (!state.game) return;
    const bounds = teamFrameBounds();
    const next = followBoardZoom(bounds);
    state.ui.followBoardOnRender = false;
    state.ui.fitBoardOnRender = false;
    state.ui.resetBoardScrollOnRender = false;
    state.ui.pendingBoardScroll = null;
    if (Math.abs(state.ui.boardZoom - next) > 0.001) {
      state.ui.boardZoom = next;
      state.ui.followBoardOnRender = true;
      render();
    } else {
      centerBoardOnBounds(bounds);
    }
  }

  function adjustBoardZoom(delta, event) {
    const next = Math.round((state.ui.boardZoom + delta) * 100) / 100;
    const safeZoom = state.game ? minimumSafeBoardZoom(state.game.board) : BOARD_MIN_ZOOM;
    const clampedZoom = clamp(next, safeZoom, BOARD_MAX_ZOOM);
    if (Math.abs(state.ui.boardZoom - clampedZoom) <= 0.001) return;
    state.ui.mapOverviewActive = false;
    state.ui.pendingBoardScroll = captureBoardScrollAnchor(event);
    state.ui.boardZoom = clampedZoom;
    render();
  }

  function h(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function getAvatar(id) {
    return AVATARS.find((avatar) => avatar.id === id) || AVATARS[0];
  }

  function getCar(id) {
    return CAR_OPTIONS.find((car) => car.id === id) || CAR_OPTIONS[0];
  }

  function renderCarIdentity(carId, pose, extraClass, label) {
    const car = getCar(carId);
    const src = `${car.src}?v=car-roster-2`;
    return `<span class="car-identity car-${h(car.id)} car-pose-${h(pose || "idle")} ${h(extraClass || "")}" style="--car-color:${car.color}; --car-glow-rgb:${car.rgb};" role="img" aria-label="${h(label || `${car.name} team car`)}"><img src="${h(src)}" alt="" aria-hidden="true"></span>`;
  }

  function mascotClass(avatarId, pose) {
    const avatar = getAvatar(avatarId);
    return `mascot-${avatar.id}-${pose || "idle"}`;
  }

  function urgencyLevel(minutes) {
    if (minutes >= 9 * 60) return "late";
    if (minutes >= 8 * 60 + 45) return "panic";
    if (minutes >= 8 * 60 + 30) return "nervous";
    if (minutes >= 8 * 60) return "alert";
    return "sleepy";
  }

  function currentMascotPose() {
    const game = state.game;
    if (!game) return "running";
    if (game.phase === "ended") return game.late ? "late" : "arrived";
    if (state.ui.rollMovementActive || state.ui.movingTeamIds.length) return "running";
    if (state.ui.cardRevealOpen) return "oops";
    if (game.phase === "answer" && state.ui.revealAnswer) return "worried";
    const urgency = urgencyLevel(game.clockMinutes);
    if (urgency === "late") return "late";
    if (urgency === "panic") return "running";
    if (urgency === "nervous" || urgency === "alert") return "worried";
    return "idle";
  }

  function urgencyCopy(minutes) {
    const level = urgencyLevel(minutes);
    if (level === "late") return "The clock won this round.";
    if (level === "panic") return "Shoes untied. Badge missing. Move.";
    if (level === "nervous") return "The 9:00 clock is getting loud.";
    if (level === "alert") return "Coffee is kicking in.";
    return "Still sleepy. Still possible.";
  }

  function currentMascotTeam() {
    const game = state.game;
    if (!game) return null;
    return currentTeam() || game.teams[0] || null;
  }

  function renderMascot(avatarId, pose, extraClass, label) {
    const avatar = getAvatar(avatarId);
    return `<i class="mascot ${h(extraClass || "")} team-model-${h(avatar.id)} ${h(mascotClass(avatarId, pose))}" role="img" aria-label="${h(label || "Late to Work commuter mascot")}"></i>`;
  }

  function render() {
    const urgency = state.game ? urgencyLevel(state.game.clockMinutes) : "lobby";
    document.getElementById("app").innerHTML = `
      <div class="app-shell urgency-${h(urgency)}">
        ${state.view === "home" ? "" : renderTopbar()}
        <main class="main ${state.view === "game" && state.game ? "game-main" : ""} ${state.view === "home" ? "home-main" : ""}">
          ${state.view === "home" ? renderHome() : ""}
          ${state.view === "game" && state.game ? renderGame() : ""}
          ${state.view === "setup" ? renderSetup() : ""}
          ${state.view === "admin" ? renderAdmin() : ""}
        </main>
        ${state.ui.howToPlayOpen ? renderHowToPlayModal() : ""}
        ${state.ui.settingsOpen ? renderSettingsModal() : ""}
        ${state.ui.cardRevealOpen ? renderCardRevealModal() : ""}
        ${state.ui.pendingChoice && !state.ui.rollModalOpen ? renderRouteModal() : ""}
        ${state.view === "game" && state.game && state.ui.endModalOpen ? renderEndGameModal() : ""}
        ${state.view === "game" && state.game && state.ui.clockSpotlight ? renderClockSpotlight() : ""}
      </div>
    `;
    requestAnimationFrame(() => {
      document.documentElement.scrollLeft = 0;
      document.body.scrollLeft = 0;
    });
    if (state.view === "game" && state.game && state.ui.mapOverviewActive) {
      requestAnimationFrame(applyBoardFitZoom);
    } else if (state.view === "game" && state.game && state.ui.fitBoardOnRender) {
      requestAnimationFrame(applyBoardFitZoom);
    } else if (state.view === "game" && state.game && state.ui.followBoardOnRender) {
      requestAnimationFrame(applyBoardFollowFrame);
    } else if (state.view === "game" && state.game && state.ui.resetBoardScrollOnRender) {
      requestAnimationFrame(resetBoardScroll);
    } else if (state.view === "game" && state.game && state.ui.pendingBoardScroll) {
      requestAnimationFrame(restorePendingBoardScroll);
    } else if (state.view === "game" && state.game && state.ui.centerBoardOnRender) {
      state.ui.centerBoardOnRender = false;
      requestAnimationFrame(centerCurrentTeamOnBoard);
    } else if (state.view === "game" && state.game) {
      requestAnimationFrame(applyBoardFollowFrame);
    }
    if (state.view === "game" && state.game && state.ui.rollModalOpen && !state.ui.diceRollComplete) {
      requestAnimationFrame(startDiceRollAnimation);
    }
  }

  function centerCurrentTeamOnBoard() {
    const wrap = document.querySelector(".map-wrap");
    const piece = document.querySelector(".team-piece.current");
    if (!wrap || !piece) return;
    const wrapRect = wrap.getBoundingClientRect();
    const pieceRect = piece.getBoundingClientRect();
    const left = pieceRect.left - wrapRect.left + wrap.scrollLeft + pieceRect.width / 2 - wrap.clientWidth / 2;
    const top = pieceRect.top - wrapRect.top + wrap.scrollTop + pieceRect.height / 2 - wrap.clientHeight / 2;
    wrap.scrollLeft = Math.max(0, left);
    wrap.scrollTop = Math.max(0, top);
  }

  function renderTopbar() {
    return `
      <header class="topbar">
        <button class="brand brand-home-button" data-action="home" aria-label="Return to home">
          <div class="brand-mark">9</div>
          <div>
            <h1><span class="brand-kicker">Don't Be</span> Late to Work</h1>
            <div class="small-note">Training Today. On Time Tomorrow.</div>
          </div>
        </button>
        <nav class="nav">
          <button class="nav-home" data-action="home" aria-label="Home" title="Home">Home</button>
          <button class="${state.view === "setup" ? "active" : ""}" data-action="view" data-view="setup">New Game</button>
          <button class="${state.view === "game" ? "active" : ""}" data-action="view" data-view="game" ${state.game ? "" : "disabled"}>Game</button>
          <button class="${state.view === "admin" ? "active" : ""}" data-action="view" data-view="admin">Admin</button>
          <button data-action="how">How to Play</button>
        </nav>
      </header>
    `;
  }

  function renderHome() {
    return `
      <section class="home-screen" aria-labelledby="home-title">
        <a class="jellykid-wordmark work-return" href="../../#training-development">← Work Concepts</a>
        <div class="home-road-scene" aria-hidden="true">
          <span class="home-road-line line-one"></span>
          <span class="home-road-line line-two"></span>
          ${renderCarIdentity("red", "running", "home-menu-car home-menu-car-red", "")}
          ${renderCarIdentity("blue", "running", "home-menu-car home-menu-car-blue", "")}
          ${renderCarIdentity("green", "running", "home-menu-car home-menu-car-green", "")}
        </div>
        <div class="home-logo-lockup">
          <span class="home-clock-logo"><b>8:57</b><i>AM</i></span>
          <h1 id="home-title"><small>Don't Be</small><span>Late to Work</span></h1>
          <p>Training Today. On Time Tomorrow.</p>
        </div>
        <div class="home-menu-actions" aria-label="Main menu">
          <button class="home-play-button" data-action="home-play">
            <span>Play</span><b aria-hidden="true">&#8594;</b>
          </button>
          ${state.game ? `<button class="home-menu-button continue" data-action="view" data-view="game">Continue Game</button>` : ""}
          <button class="home-menu-button" data-action="settings">Settings</button>
          <button class="home-menu-button" data-action="view" data-view="admin">Admin</button>
          <button class="home-menu-button" data-action="how">How to Play</button>
        </div>
        <p class="home-menu-footer">Answer together. Draw your commute luck. Beat the 9:00 clock.</p>
        <div class="work-creator"><a href="https://jellykidgames.com/" target="_blank" rel="noopener" aria-label="Jellykidgames (opens in a new tab)"><img src="../../assets/jellykidgames-logo.png" alt="" width="32" height="32"></a><span>Created by Jellykidgames<br>Nathan Hatfield</span></div>
      </section>
    `;
  }

  function renderClockSpotlight() {
    const minutes = state.ui.spotlightClockMinutes == null ? state.game.clockMinutes : state.ui.spotlightClockMinutes;
    const rollingClass = state.ui.clockRolling ? " rolling" : "";
    return `
      <div class="clock-spotlight${rollingClass}" aria-live="polite">
        <div class="clock spotlight-clock${rollingClass}"><span>Clock's Ticking</span><strong class="clock-roll-number">${formatTime(minutes)}</strong></div>
      </div>
    `;
  }

  function renderSetup() {
    const setupTeamCount = Math.max(MIN_TEAMS, Math.min(MAX_TEAMS, Number(state.setup.teamCount) || MIN_TEAMS));
    const setupStep = state.ui.setupStep === "decks" ? "decks" : "teams";
    const routeOptions = [
      ["short", "Short Commute", "Quick review run", "About 24 spaces"],
      ["standard", "Standard Commute", "Classic onboarding route", "About 32 spaces"],
      ["long", "Long Commute", "Full team challenge", "About 40 spaces"]
    ];
    const selectedQuestionCount = selectedQuestions().length;
    return `
      <section class="setup-wrap setup-wizard setup-step-${setupStep}">
        <header class="setup-flow-header">
          <button class="setup-home-button" data-action="home">Home</button>
          <div class="setup-flow-title">
            <span>Game Setup</span>
            <h2>${setupStep === "teams" ? "Team Selection" : "Review Decks"}</h2>
            <p>${setupStep === "teams" ? "Choose 2 to 4 cars and drivers for this commute." : "Choose the questions and commute length for this session."}</p>
          </div>
          <ol class="setup-progress" aria-label="Setup progress">
            <li class="complete"><b>1</b><span>Teams</span></li>
            <li class="${setupStep === "decks" ? "active" : ""}"><b>2</b><span>Review</span></li>
          </ol>
        </header>
        ${setupStep === "teams" ? `
          <div class="team-selection-stage">
            <div class="team-wizard-heading">
              <div>
                <span class="setup-eyebrow">The Garage</span>
                <h3>Build the commute roster</h3>
              </div>
              <div class="team-count-controls" aria-label="Team count controls">
                <button class="team-count-btn add" data-action="add-setup-team" title="Add team" aria-label="Add team" ${setupTeamCount >= MAX_TEAMS ? "disabled" : ""}><span aria-hidden="true">+</span></button>
                <span class="team-count-label">${setupTeamCount} teams</span>
                <button class="team-count-btn remove" data-action="remove-setup-team" title="Remove team" aria-label="Remove team" ${setupTeamCount <= MIN_TEAMS ? "disabled" : ""}><span aria-hidden="true">-</span></button>
              </div>
            </div>
            <div class="team-inputs team-garage wizard-team-garage">
              ${Array.from({ length: setupTeamCount }, (_, index) => {
                const selectedCar = getCar(state.setup.colorIds[index]);
                return `
                  <article class="garage-card" style="--team-color:${selectedCar.color}; --car-glow-rgb:${selectedCar.rgb};">
                    <span class="garage-team-number">Team ${index + 1}</span>
                    <span class="garage-avatar">${renderCarIdentity(selectedCar.id, "ready", "garage-car", `Team ${index + 1} ${selectedCar.name} car`)}</span>
                    <div class="garage-picks">
                      <label class="garage-field">
                        <span>Pick a Color</span>
                        <select data-action="setup-color" data-index="${index}" aria-label="Team ${index + 1} color">
                          ${CAR_OPTIONS.map((car) => {
                            const usedElsewhere = state.setup.colorIds.slice(0, setupTeamCount).some((id, otherIndex) => otherIndex !== index && id === car.id);
                            return `<option value="${h(car.id)}" ${selectedCar.id === car.id ? "selected" : ""} ${usedElsewhere ? "disabled" : ""}>${h(car.name)}</option>`;
                          }).join("")}
                        </select>
                      </label>
                      <label class="garage-field">
                        <span>Pick a Driver</span>
                        <select data-action="setup-avatar" data-index="${index}" aria-label="Team ${index + 1} driver">
                          ${AVATARS.map((avatar) => {
                            const usedElsewhere = state.setup.avatarIds.slice(0, setupTeamCount).some((id, otherIndex) => otherIndex !== index && id === avatar.id);
                            return `<option value="${h(avatar.id)}" ${state.setup.avatarIds[index] === avatar.id ? "selected" : ""} ${usedElsewhere ? "disabled" : ""}>${h(avatar.name)}</option>`;
                          }).join("")}
                        </select>
                      </label>
                    </div>
                  </article>
                `;
              }).join("")}
            </div>
            <footer class="setup-flow-actions">
              <button class="setup-secondary-button" data-action="home">Back to Home</button>
              <button class="btn-primary setup-next-button" data-action="setup-next">Choose Review Decks <span aria-hidden="true">&#8594;</span></button>
            </footer>
          </div>
        ` : `
          <div class="deck-selection-stage">
            <section class="deck-picker-panel" aria-labelledby="deck-picker-title">
              <div class="deck-picker-heading">
                <div>
                  <span class="setup-eyebrow">Question Library</span>
                  <h3 id="deck-picker-title">Choose one or more review decks</h3>
                </div>
                <strong>${state.setup.selectedSetIds.length} selected &middot; ${selectedQuestionCount} questions</strong>
              </div>
              <div class="deck-list wizard-deck-list">
                ${state.data.triviaSets.map((set) => `
                  <label class="deck-card wizard-deck-card ${state.setup.selectedSetIds.includes(set.id) ? "selected" : ""}">
                    <input type="checkbox" data-action="toggle-set" data-id="${set.id}" ${state.setup.selectedSetIds.includes(set.id) ? "checked" : ""}>
                    <span class="deck-check" aria-hidden="true"></span>
                    <span><strong>${h(set.name)}</strong><em>${set.questions.length} questions</em></span>
                  </label>
                `).join("")}
              </div>
              <button class="manage-decks-button" data-action="view" data-view="admin">Manage Review Decks</button>
            </section>
            <aside class="commute-picker-panel">
              <span class="setup-eyebrow">Board Length</span>
              <h3>Choose Your Commute</h3>
              <div class="route-select">
                ${routeOptions.map(([value, label, note, length]) => `
                  <label class="route-option ${state.setup.boardLength === value ? "selected" : ""}">
                    <input type="radio" name="board-length" value="${value}" data-action="board-length" ${state.setup.boardLength === value ? "checked" : ""}>
                    <span><strong>${label}</strong><em>${note}</em></span>
                    <b>${length}</b>
                  </label>
                `).join("")}
              </div>
              <div class="setup-ready-summary">
                <span>${setupTeamCount} teams</span>
                <span>${selectedQuestionCount} questions</span>
                <span>${h(state.setup.boardLength)} commute</span>
              </div>
            </aside>
            <footer class="setup-flow-actions deck-flow-actions">
              <button class="setup-secondary-button" data-action="setup-back">Back to Teams</button>
              <button class="btn-primary start-commute" data-action="start-game" ${selectedQuestionCount > 0 ? "" : "disabled"}>Start the Commute</button>
            </footer>
          </div>
        `}
      </section>
    `;
  }

  function renderGame() {
    const game = state.game;
    const triviaOpen = triviaPanelOpen();
    const overviewActive = state.ui.mapOverviewActive;
    return `
      <section class="game-layout ${triviaOpen ? "trivia-expanded" : "trivia-collapsed"} urgency-${h(urgencyLevel(game.clockMinutes))}">
        <div class="stage">
          ${game.late && !state.ui.endModalOpen ? `<div class="banner">Late! Some teams missed the 9:00 AM target. <button class="btn-small" data-action="continue-after-nine">Continue Anyway</button></div>` : ""}
          <div class="stage-header map-command-bar">
            <div class="stage-phase"><i aria-hidden="true"></i><span>${h(gameStatusText())}</span></div>
            <div class="board-tools" aria-label="Board zoom controls">
              <button class="btn-small" data-action="zoom-out" title="Zoom out">-</button>
              <button class="btn-small" data-action="zoom-reset" title="Reset zoom">${Math.round(state.ui.boardZoom * 100)}%</button>
              <button class="btn-small" data-action="zoom-in" title="Zoom in">+</button>
              <button class="btn-small view-toggle ${overviewActive ? "active" : ""}" data-action="map-overview" title="${overviewActive ? "Return to the teams" : "Show the full map"}" aria-pressed="${overviewActive ? "true" : "false"}">${overviewActive ? "Return" : "Map"}</button>
              <button class="btn-small" data-action="settings" title="Settings">Settings</button>
            </div>
          </div>
          <div class="drive-canvas-shell">
            ${renderRaceDashboard()}
            ${renderBoard()}
          </div>
          ${triviaOpen ? renderBoardResponseDock() : ""}
        </div>
        <aside class="side-panel" aria-label="Review challenge panel">
          <div class="trivia-rail">
            <span>Review</span>
          </div>
          <div class="side-panel-content">
            ${renderTrainerPanel()}
          </div>
        </aside>
      </section>
    `;
  }

  function gameStatusText() {
    const game = state.game;
    if (!game) return "";
    if (game.continueQuestions) return "Extra Review";
    if (game.phase === "ended") return missedItTeams().length === 0 ? "Everybody Made It" : "Commute Complete";
    if (state.ui.rollMovementActive) return "Cars Moving";
    if (game.winnerId) {
      const winner = game.teams.find((team) => team.id === game.winnerId);
      if (winner && missedItTeams().length > 0) return `${winner.name} Clocked In`;
    }
    return game.phase === "roll" ? "Ready to Roll" : "Team Challenge";
  }

  function renderDicePanel() {
    const game = state.game;
    const value = Number(game.lastDice) || 0;
    const reviewOnly = !!game.continueQuestions;
    const canRoll = !reviewOnly && game.phase === "roll" && !state.ui.pendingChoice && !game.late;
    return `
      <div class="dice-panel">
        <div class="dice-panel-copy">
          <span>Current Roll</span>
          <strong>${reviewOnly ? "Review Only" : canRoll ? "Ready" : "Locked"}</strong>
        </div>
        <div class="die-face value-${value || 1}" style="--roll-nonce:${game.rollNonce};" aria-label="${value ? `Rolled ${value}` : "No roll yet"}">
          ${[1, 2, 3, 4, 5, 6, 7].map((pip) => `<i class="pip pip-${pip}"></i>`).join("")}
        </div>
        <button class="btn-primary btn-small" data-action="roll-all" ${canRoll ? "" : "disabled"}>${reviewOnly ? "No Roll" : canRoll ? "Roll!" : "Pit Stop"}</button>
      </div>
    `;
  }

  function renderScoreCard() {
    const teams = rankedTeams();
    return `
      <div class="score-card" aria-label="Team scorecard">
        <div class="score-card-title">
          <span>Standings</span>
          <strong>Card points</strong>
        </div>
        <div class="score-list">
          ${teams.map((team, index) => `
            <div class="score-row ${team.finished ? "finished" : ""}" style="--team-color:${team.color};">
              <b>${index + 1}</b>
              <span>${h(team.name)}<small>${h(getCar(team.carId).name)}</small></span>
              <strong>${Number(team.score) || 0}</strong>
              ${team.finished ? `<em>Work</em>` : ""}
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderRaceDashboard() {
    const game = state.game;
    return `
      <aside class="race-dashboard" aria-label="Race dashboard">
        <div class="dashboard-clock clock">
          <span>Clock's Ticking</span>
          <strong>${formatTime(game.clockMinutes)}</strong>
        </div>
        <div class="dashboard-status">
          <span>Race Status</span>
          <strong>${h(gameStatusText())}</strong>
        </div>
        <div class="dashboard-divider" aria-hidden="true"></div>
        ${renderDicePanel()}
        <div class="dashboard-divider" aria-hidden="true"></div>
        ${renderScoreCard()}
      </aside>
    `;
  }

  function renderBoard() {
    const game = state.game;
    const team = currentTeam();
    const occupantColorsByPosition = game.teams.reduce((positions, team) => {
      const colors = positions.get(team.position) || [];
      colors.push(team.color);
      positions.set(team.position, colors);
      return positions;
    }, new Map());
    const polylines = game.board.roadSegments.map((segment) => {
      const points = segment.points.map((point) => `${point.x},${point.y}`).join(" ");
      const isSelected = segment.choiceId && team && team.routeChoices[segment.choiceId] === segment.route;
      const selectedClass = isSelected ? "selected-route" : "";
      return `<polyline class="route-line ${segment.kind} ${selectedClass}" points="${points}"></polyline><polyline class="route-dash ${segment.kind} ${selectedClass}" points="${points}"></polyline>`;
    }).join("");
    const spaces = game.board.nodes.map((node, index) => {
      const flavor = tileFlavor(node, index, game.board.nodes.length);
      const occupantColors = occupantColorsByPosition.get(node.id) || [];
      const occupiedClass = occupantColors.length ? "occupied-space" : "";
      const glowStyle = occupantColors.length ? `--space-glow:${tileGlow(occupantColors)};` : "";
      return `
      <div class="space ${node.type} ${node.routeName === "Freeway" ? "freeway-space" : ""} ${node.routeName === "Side Streets" ? "side-space" : ""} ${flavor.className} ${occupiedClass}" title="${h(flavor.title || flavor.label || "")}" style="left:${node.x}%; top:${node.y}%; ${glowStyle}">
        <span class="tile-number">${index + 1}</span>
        ${flavor.label ? `<strong>${h(flavor.label)}</strong>` : ""}
        ${node.label && node.type !== "normal" && node.type !== "route" ? `<div class="space-label">${h(node.label)}</div>` : ""}
      </div>
    `;
    }).join("");
    const routeSigns = game.board.routeSigns.map((sign) => `
      <div class="route-sign ${sign.kind}" style="left:${sign.x}%; top:${sign.y}%;">
        <em>Route Choice</em>
        <strong>${h(sign.label)}</strong>
        <span>${h(sign.note)} ${sign.kind === "freeway" ? "more risky" : "safer"}</span>
      </div>
    `).join("");
    const pieces = game.teams.map((team, index) => {
      const node = game.board.nodeMap[team.position] || game.board.nodeMap.home;
      const offsets = [[-34, -24], [34, -24], [-34, 24], [34, 24], [0, 0]];
      const offset = offsets[index] || [0, 0];
      const drivingClass = state.ui.movingTeamIds.includes(team.id) ? "driving" : "";
      const movementDirection = Number(state.ui.movingTeamDirections[team.id]) || 0;
      const directionClass = movementDirection < 0 ? "driving-backward" : movementDirection > 0 ? "driving-forward" : "";
      const car = getCar(team.carId);
      const carSrc = `${car.src}?v=car-roster-2`;
      return `<div class="team-piece team-car-${h(car.id)} ${team.id === currentTeam().id ? "current" : ""} ${drivingClass} ${directionClass}" data-team="${team.id}" title="${h(team.name)}" style="left:calc(${node.x}% + ${offset[0]}px); top:calc(${node.y}% + ${offset[1]}px); --team-color:${team.color}; --car-glow-rgb:${car.rgb};"><img class="team-car-neon" src="${carSrc}" alt="" aria-hidden="true"><img class="team-car-sprite" src="${carSrc}" alt="" aria-hidden="true"><span>${index + 1}</span></div>`;
    }).join("");
    return `
      <div class="map-wrap ${state.ui.boardView === "3d" ? "view-3d" : "view-2d"}">
        ${state.ui.rollModalOpen ? renderBoardRollOverlay() : ""}
        <div class="map-scale-frame" style="--board-zoom:${state.ui.boardZoom};">
          <div class="map-canvas">
            ${renderBoardScenery()}
            <svg class="road-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${polylines}</svg>
            ${renderRoadDetails()}
            ${routeSigns}
            ${spaces}
            ${pieces}
          </div>
        </div>
      </div>
    `;
  }

  function renderRoadDetails() {
    return `
      <div class="road-world-details" aria-hidden="true">
        <span class="crosswalk crosswalk-home"></span>
        <span class="crosswalk crosswalk-downtown"></span>
        <span class="street-arrow arrow-one">&#8594;</span>
        <span class="street-arrow arrow-two">&#8594;</span>
        <span class="street-light light-one"><i></i><i></i><i></i></span>
        <span class="street-sign sign-one">WORK &#8594;</span>
      </div>
    `;
  }

  function tileGlow(colors) {
    if (colors.length === 1) {
      return `0 0 0 12px ${hexToRgba(colors[0], 0.72)}, 0 0 38px 18px ${hexToRgba(colors[0], 0.88)}, 0 0 78px 30px ${hexToRgba(colors[0], 0.42)}`;
    }
    return colors.slice(0, MAX_TEAMS).flatMap((color, index) => {
      const ring = 8 + (index * 5);
      const spread = 15 + (index * 7);
      const blur = 34 + (index * 13);
      return [
        `0 0 0 ${ring}px ${hexToRgba(color, 0.54)}`,
        `0 0 ${blur}px ${spread}px ${hexToRgba(color, 0.76)}`
      ];
    }).join(", ");
  }

  function hexToRgba(hex, alpha) {
    const normalized = String(hex || "").replace("#", "");
    if (!/^[0-9a-f]{6}$/i.test(normalized)) return `rgba(242, 184, 75, ${alpha})`;
    const value = Number.parseInt(normalized, 16);
    const red = (value >> 16) & 255;
    const green = (value >> 8) & 255;
    const blue = value & 255;
    return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
  }

  function renderBoardRollOverlay() {
    const game = state.game;
    const rollComplete = state.ui.diceRollComplete;
    return `
      <div class="board-roll-overlay">
        <div class="board-roll-card ${rollComplete ? "roll-animation-complete" : ""}">
          <h2>Roll Results</h2>
          <div class="roll-grid board-roll-results">
            ${game.roundRolls.map((item, index) => `
              <div class="roll-team" style="--team-color:${item.color};">
                ${renderCarIdentity(item.carId, "idle", "team-mini-car", `${item.name} car`)}
                <strong>${h(item.name)}</strong>
                <div class="roll-die die-face value-${rollComplete ? item.roll : ((game.rollNonce + index * 2) % 6) + 1} ${rollComplete ? "rolled" : "rolling"}" ${rollComplete ? "" : `data-final-roll="${item.roll}"`} aria-label="${rollComplete ? `Rolled ${item.roll}` : `Rolling die for ${h(item.name)}`}">
                  ${[1, 2, 3, 4, 5, 6, 7].map((pip) => `<i class="pip pip-${pip}"></i>`).join("")}
                </div>
                <b class="roll-result-label" data-roll-result aria-live="polite">${rollComplete ? `Rolled ${item.roll}!` : "Rolling..."}</b>
              </div>
            `).join("")}
          </div>
          <div class="roll-next-note">
            <button class="btn-primary" data-action="close-roll-modal" ${rollComplete ? "" : "disabled"}>${rollComplete ? "Start Question" : "Rolling..."}</button>
          </div>
        </div>
      </div>
    `;
  }

  function tileFlavor(node, index, totalSpaces) {
    if (node.type === "home") return { className: "tile-home district-neighborhood", label: "Home", title: "Home", artClass: "art-landmark-home" };
    if (node.type === "work") return { className: "tile-work district-office", label: "Work", title: "Work", artClass: "art-landmark-work" };
    if (node.type === "choice") return { className: "tile-choice", label: "Choice", title: "Route Choice", artClass: "art-landmark-route-choice" };
    if (node.routeName === "Freeway") return { className: "tile-freeway", label: "Fwy" };
    if (node.routeName === "Side Streets") return { className: "tile-side", label: "Side" };
    const district = tileDistrict(index, totalSpaces);
    const files = SPACE_ART[district];
    const file = files[index % files.length];
    const folder = SPACE_ART_FOLDERS[district];
    return {
      className: `tile-illustrated district-${folder}`,
      label: "",
      title: titleFromSlug(file),
      artClass: `art-${file}`
    };
  }

  function tileDistrict(index, totalSpaces) {
    const ratio = index / Math.max(1, totalSpaces - 1);
    if (ratio < 0.3) return "neighborhood";
    if (ratio < 0.5) return "coffeeRow";
    if (ratio < 0.78) return "downtown";
    return "officeDistrict";
  }

  function titleFromSlug(slug) {
    return String(slug || "")
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }

  function renderBoardScenery() {
    const zones = [
      ["zone-neighborhood", "Neighborhood", 2, 55, 35, 39],
      ["zone-park", "Pocket Park", 28, 62, 29, 33],
      ["zone-downtown", "Downtown", 53, 47, 40, 33],
      ["zone-office", "Work District", 70, 3, 28, 31],
      ["zone-stripmall", "Coffee Row", 30, 36, 24, 16],
      ["zone-mall", "Mall", 60, 25, 18, 18]
    ];
    const landmarks = [
      ["home", "Home", 7, 71, "art-landmark-home"],
      ["coffee-row", "Coffee Row", 37, 42, "art-landmark-coffee-row-entrance"],
      ["downtown", "Downtown", 60, 35, "art-landmark-downtown-entrance"],
      ["office-district", "Office District", 78, 18, "art-landmark-office-district-entrance"],
      ["route-choice", "Route Choice", 38, 54, "art-landmark-route-choice"],
      ["work", "Work", 93, 15, "art-landmark-work"]
    ];
    return `
      <div class="map-scenery" aria-hidden="true">
        <div class="town-ambient">
          <i class="ambient-cloud cloud-one"></i>
          <i class="ambient-cloud cloud-two"></i>
          <i class="ambient-tree tree-one"></i>
          <i class="ambient-tree tree-two"></i>
          <i class="ambient-fountain"><b></b></i>
          <i class="ambient-coffee-steam"></i>
        </div>
        ${zones.map(([kind, label, x, y, width, height]) => `
          <div class="map-zone ${kind}" style="left:${x}%; top:${y}%; width:${width}%; height:${height}%;">
            <span>${label}</span>
          </div>
        `).join("")}
        ${landmarks.map(([kind, label, x, y, artClass]) => `
          <div class="landmark ${kind}" style="left:${x}%; top:${y}%;">
            <i class="landmark-art ${h(artClass)}"></i>
            <span>${label}</span>
          </div>
        `).join("")}
      </div>
    `;
  }

  function renderTrainerPanel() {
    const game = state.game;
    const q = game.currentQuestion;
    const disabled = game.phase !== "answer" ? "disabled" : "";
    const canResolve = game.phase === "answer" && q && allResponsesReady();
    const marked = responseReadyTeams().length;
    const active = reviewTeams().length;
    const mascotTeam = currentMascotTeam();
    const panelPose = q && state.ui.revealAnswer ? "worried" : game.phase === "answer" ? "ready" : "idle";
    const questionEmpty = game.phase === "roll"
      ? "Roll all teams to start the next commute leg."
      : "Read the shared question, reveal the answer, then mark each team below.";
    return `
      <div class="panel review-panel">
        <div class="panel-title-row">
          <h2>Morning Challenge</h2>
          <div class="panel-title-actions">
            ${q ? renderQuestionTimerControl() : ""}
            <button class="btn-small" data-action="settings">Settings</button>
          </div>
        </div>
        <div class="challenge-mascot">
          ${renderCarIdentity(mascotTeam ? mascotTeam.carId : "blue", panelPose, "panel-car", "Morning challenge team car")}
          <span>${game.phase === "answer" ? "Wake-up question incoming." : "Waiting on the roll."}</span>
        </div>
        ${renderRoundProgress()}
        ${renderResolutionLog()}
        <div class="question-box game-question-card">
          ${q ? `
            <div class="category-badge">${h(q.setName)}</div>
            <h3>${h(q.text)}</h3>
            <div class="choices">
              ${q.choices.map((choice, index) => `
                <div class="choice-line ${state.ui.revealAnswer && index === Number(q.correctIndex) ? "correct" : ""}">
                  <strong>${String.fromCharCode(65 + index)}.</strong>
                  <span>${h(choice)}</span>
                </div>
              `).join("")}
            </div>
            ${state.ui.revealAnswer ? `<div class="answer-reveal"><strong>Correct Answer</strong><span>${h(q.choices[q.correctIndex])}</span>${q.explanation ? `<p>${h(q.explanation)}</p>` : ""}</div>` : ""}
            ${renderTriviaActions(q, canResolve)}
            <p class="resolve-helper ${canResolve ? "ready" : ""}">${canResolve ? "All teams are marked. Lock in the round when ready." : `Mark each team Correct or Incorrect to resolve. ${marked} of ${active} teams marked.`}</p>
          ` : `<h3>No active question</h3><p class="muted">${h(questionEmpty)}</p>`}
        </div>
      </div>
    `;
  }

  function renderQuestionTimerControl() {
    const remaining = Math.max(0, Number(state.ui.questionTimerRemaining) || 0);
    const duration = Math.max(0, Number(state.ui.questionTimerDuration) || 0);
    const timerClass = state.ui.questionTimerExpired ? "expired" : state.ui.questionTimerRunning ? "running" : "";
    const timerText = state.ui.questionTimerExpired ? "Time" : remaining > 0 ? `${remaining}s` : "";
    const progress = duration ? (remaining / duration) * 360 : 0;
    const options = [15, 25, 30, 45, 60];
    const timerAction = state.ui.questionTimerRunning ? "timer-cancel" : "timer-toggle";
    const timerTitle = state.ui.questionTimerRunning ? "Cancel question timer" : "Question timer";
    const timerLabel = state.ui.questionTimerRunning
      ? `Cancel question timer with ${remaining} seconds remaining`
      : state.ui.questionTimerExpired
        ? "Question timer expired"
        : remaining > 0
          ? `Question timer set to ${remaining} seconds`
          : "Set question timer";
    return `
      <div class="question-timer-wrap">
        <button class="btn-small question-timer-button ${timerClass}" data-action="${timerAction}" title="${timerTitle}" aria-label="${timerLabel}" aria-expanded="${state.ui.questionTimerMenuOpen ? "true" : "false"}" style="--timer-progress:${progress}deg;">
          <span class="question-clock-icon" aria-hidden="true"><i></i></span>
          <span class="question-timer-value">${timerText}</span>
        </button>
        ${state.ui.questionTimerMenuOpen ? `
          <div class="question-timer-menu" role="menu" aria-label="Question timer duration">
            ${options.map((seconds) => `<button class="question-timer-option ${duration === seconds ? "selected" : ""}" data-action="timer-select" data-seconds="${seconds}" role="menuitem" aria-pressed="${duration === seconds ? "true" : "false"}">${seconds} sec</button>`).join("")}
            <button class="question-timer-start" data-action="timer-start" role="menuitem" ${duration > 0 ? "" : "disabled"}>Start</button>
          </div>
        ` : ""}
      </div>
    `;
  }

  function renderTriviaActions(q, canResolve) {
    const game = state.game;
    return `
      <div class="answer-actions">
        <button data-action="reveal" ${q ? "" : "disabled"}>Reveal Answer</button>
        <button data-action="skip-question" ${game.phase === "answer" ? "" : "disabled"}>New Question</button>
        <button class="btn-primary resolve-btn ${canResolve ? "ready" : ""}" data-action="resolve-responses" ${canResolve ? "" : "disabled"}>Lock In Results</button>
      </div>
    `;
  }

  function renderBoardResponseDock() {
    return `
      <div class="board-response-dock">
        ${renderResponseGrid()}
      </div>
    `;
  }

  function renderRoundProgress() {
    const game = state.game;
    const active = reviewTeams();
    return `
      <div class="round-progress">
        <span>${game.phase === "roll" ? "Roll Phase" : "Review Phase"}</span>
        <strong>${game.phase === "roll" ? "Roll all teams together" : `${responseReadyTeams().length} of ${active.length} teams marked`}</strong>
      </div>
    `;
  }

  function renderResolutionLog() {
    const game = state.game;
    if (!game.resolutionLog || game.resolutionLog.length === 0) return "";
    return `
      <div class="resolution-log">
        <span>Last card order</span>
        ${game.resolutionLog.map((item, index) => `
          <div>
            <strong>${index + 1}. ${h(item.name)}</strong>
            <em>${h(item.cardLabel || (item.response === "correct" ? "Luck" : "Oops"))}: ${h(item.cardTitle)} (${h(item.effectLabel || `Move ${item.movement > 0 ? "+" : ""}${item.movement}`)}${item.scoreDelta ? `, ${item.scoreDelta > 0 ? "+" : ""}${item.scoreDelta} pts` : ""})</em>
          </div>
        `).join("")}
      </div>
    `;
  }

  function renderResponseGrid() {
    const game = state.game;
    if (!game || game.phase !== "answer") return "";
    return `
      <div class="question-response-grid">
        ${reviewTeams().map((team, index) => {
          const response = game.teamResponses[team.id] || "";
          const nodeIndex = game.board.nodes.findIndex((node) => node.id === team.position);
          const node = game.board.nodeMap[team.position] || null;
          const spaceLabel = team.position === "home"
            ? "Home"
            : team.position === "work"
              ? "Work"
              : nodeIndex >= 0
                ? `Space ${nodeIndex + 1}`
                : h(node && node.label ? node.label : "Route");
          const status = response === "correct" ? "Correct" : response === "incorrect" ? "Incorrect" : "Needs mark";
          return `
            <div class="team-answer-card" style="--team-color:${team.color};">
              <strong>${index + 1}</strong>
              ${renderCarIdentity(team.carId, response === "correct" ? "correct" : response === "incorrect" ? "incorrect" : "worried", "response-car", `${team.name} response car`)}
              <span class="team-response-name">${h(team.name)}</span>
              <em>${h(spaceLabel)} · ${status}</em>
              <div class="answer-picks">
                <label class="answer-pick correct ${response === "correct" ? "selected" : ""}">
                  <i></i>
                  <input type="checkbox" data-action="team-response" data-team="${team.id}" data-response="correct" ${response === "correct" ? "checked" : ""}>
                  <span>Correct</span>
                </label>
                <label class="answer-pick incorrect ${response === "incorrect" ? "selected" : ""}">
                  <i></i>
                  <input type="checkbox" data-action="team-response" data-team="${team.id}" data-response="incorrect" ${response === "incorrect" ? "checked" : ""}>
                  <span>Incorrect</span>
                </label>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderAdmin() {
    return `
      <section class="admin-wrap">
        <div class="admin-tabs">
          <button class="${state.ui.adminTab === "trivia" ? "active" : ""}" data-action="admin-tab" data-tab="trivia">Trivia Sets</button>
          <button class="${state.ui.adminTab === "positive" ? "active" : ""}" data-action="admin-tab" data-tab="positive">Positive Cards</button>
          <button class="${state.ui.adminTab === "oops" ? "active" : ""}" data-action="admin-tab" data-tab="oops">Oops Cards</button>
        </div>
        ${state.ui.adminTab === "trivia" ? renderTriviaAdmin() : renderCardAdmin(state.ui.adminTab)}
      </section>
    `;
  }

  function renderTriviaAdmin() {
    const selected = state.data.triviaSets.find((set) => set.id === state.ui.selectedSetId) || state.data.triviaSets[0];
    if (selected && selected.id !== state.ui.selectedSetId) state.ui.selectedSetId = selected.id;
    return `
      <div class="editor-grid">
        <div class="editor-card">
          <h2>Saved Sets</h2>
          <div class="list-box" style="margin-top:0.75rem;">
            ${state.data.triviaSets.map((set) => `<button class="list-button ${selected && selected.id === set.id ? "active" : ""}" data-action="select-admin-set" data-id="${set.id}">${h(set.name)} (${set.questions.length})</button>`).join("")}
          </div>
          <div class="form-row" style="margin-top:0.75rem;">
            <button data-action="add-set">Add Set</button>
            <button data-action="delete-set" ${selected ? "" : "disabled"}>Delete Set</button>
          </div>
        </div>
        <div class="editor-card">
          ${selected ? `
            ${renderAdminSaveRow("Review Deck")}
            <label>Set Name
              <input value="${h(selected.name)}" data-action="set-name" data-id="${selected.id}">
            </label>
            <div style="margin:0.85rem 0;"><button data-action="add-question" data-id="${selected.id}">Add Question</button></div>
            ${selected.questions.map((q, qIndex) => renderQuestionEditor(selected, q, qIndex)).join("")}
          ` : "<h2>No trivia set selected</h2>"}
        </div>
      </div>
    `;
  }

  function renderQuestionEditor(set, q, qIndex) {
    return `
      <div class="question-editor">
        <label>Question
          <textarea data-action="question-text" data-set="${set.id}" data-q="${q.id}">${h(q.text)}</textarea>
        </label>
        <div class="four-choices">
          ${[0, 1, 2, 3].map((index) => `
            <label>Choice ${String.fromCharCode(65 + index)}
              <input value="${h(q.choices[index] || "")}" data-action="question-choice" data-set="${set.id}" data-q="${q.id}" data-index="${index}">
            </label>
          `).join("")}
        </div>
        <label>Correct Answer
          <select data-action="question-correct" data-set="${set.id}" data-q="${q.id}">
            ${[0, 1, 2, 3].map((index) => `<option value="${index}" ${Number(q.correctIndex) === index ? "selected" : ""}>${String.fromCharCode(65 + index)}</option>`).join("")}
          </select>
        </label>
        <label>Optional Explanation
          <textarea data-action="question-explanation" data-set="${set.id}" data-q="${q.id}">${h(q.explanation || "")}</textarea>
        </label>
        <button class="btn-small" data-action="delete-question" data-set="${set.id}" data-q="${q.id}">Delete Question ${qIndex + 1}</button>
      </div>
    `;
  }

  function renderAdminSaveRow(label) {
    const savedText = state.ui.adminSavedAt
      ? `Saved ${state.ui.adminSavedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
      : "Autosaved locally";
    return `
      <div class="admin-save-row">
        <div>
          <strong>${h(label)}</strong>
          <span>${h(savedText)}</span>
        </div>
        <button class="btn-primary" data-action="save-admin">Save</button>
      </div>
    `;
  }

  function renderCardAdmin(kind) {
    const isPositive = kind === "positive";
    const cards = isPositive ? state.data.positiveCards : state.data.oopsCards;
    return `
      <div class="editor-card">
        ${renderAdminSaveRow(isPositive ? "Luck Cards" : "Oops Cards")}
        <h2>${isPositive ? "Positive" : "Oops"} Card Library</h2>
        <p class="muted">Movement values are saved as numbers. Positive cards move forward; Oops cards move backward during play.</p>
        <button data-action="add-card" data-kind="${kind}">Add Card</button>
        <div class="card-grid" style="margin-top:0.85rem;">
          ${cards.map((cardItem) => `
            <div class="card-editor">
              <label>Title
                <input value="${h(cardItem.title)}" data-action="card-title" data-kind="${kind}" data-id="${cardItem.id}">
              </label>
              <label>Description
                <textarea data-action="card-description" data-kind="${kind}" data-id="${cardItem.id}">${h(cardItem.description)}</textarea>
              </label>
              <label>Movement Value
                <input type="number" min="1" max="3" value="${Math.abs(Number(cardItem.movement) || 1)}" data-action="card-movement" data-kind="${kind}" data-id="${cardItem.id}">
              </label>
              <button class="btn-small" data-action="delete-card" data-kind="${kind}" data-id="${cardItem.id}">Delete Card</button>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderHowToPlayModal() {
    return `
      <div class="modal-backdrop">
        <div class="modal-card how-card">
          <h2>How to Play</h2>
          <p>Teams are exhausted commuters trying to reach Work before 9:00 AM while collecting the most card points.</p>
          <div class="how-steps">
            <div>
              ${renderCarIdentity("red", "ready", "how-car", "Ready to roll car")}
              <strong>Roll Together</strong>
              <span>All active teams roll and move for the commute leg.</span>
            </div>
            <div>
              ${renderCarIdentity("blue", "worried", "how-car", "Question challenge car")}
              <strong>Answer the Morning Challenge</strong>
              <span>The trainer reveals the answer and marks each team.</span>
            </div>
            <div>
              ${renderCarIdentity("green", "luck", "how-car", "Luck card car")}
              <strong>Correct = Luck</strong>
              <span>Luck cards move you forward and add points.</span>
            </div>
            <div>
              ${renderCarIdentity("purple", "oops", "how-car", "Oops card car")}
              <strong>Incorrect = Oops</strong>
              <span>Oops cards slow you down and subtract points.</span>
            </div>
            <div>
              ${renderCarIdentity("yellow", "arrived", "how-car", "Arrived at work car")}
              <strong>Beat 9:00</strong>
              <span>Arrive on time, then compare card points for places.</span>
            </div>
          </div>
          <div class="modal-actions">
            <button class="btn-primary" data-action="close-how">Got It</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderRollModal() {
    const game = state.game;
    return `
      <div class="modal-backdrop roll-backdrop">
        <div class="modal-card roll-card">
          <h2>Teams Are Rolling</h2>
          <p class="muted">All active teams move together. Once the roll is set, each team must answer before the next group roll.</p>
          <div class="roll-grid">
            ${game.roundRolls.map((item, index) => `
              <div class="roll-team" style="--team-color:${item.color};">
                ${renderCarIdentity(item.carId, "idle", "team-mini-car", `${item.name} car`)}
                <strong>${h(item.name)}</strong>
                <div class="roll-die die-face value-${item.roll} rolled">
                  ${[1, 2, 3, 4, 5, 6, 7].map((pip) => `<i class="pip pip-${pip}"></i>`).join("")}
                </div>
                <b>${item.roll}</b>
              </div>
            `).join("")}
          </div>
          <div class="modal-actions">
            <button class="btn-primary" data-action="close-roll-modal">Review Question</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderSettingsModal() {
    const disabled = state.ui.pendingChoice ? "disabled" : "";
    const audio = state.audio;
    return `
      <div class="modal-backdrop">
        <div class="modal-card settings-card">
          <h2>Settings</h2>
          <div class="settings-grid">
            <section>
              <h3>Manual Overrides</h3>
              <div class="control-grid">
                <button data-action="manual-roll" ${disabled}>Manual Roll</button>
                <button data-action="draw-positive" ${disabled}>Draw Luck Card</button>
                <button data-action="draw-oops" ${disabled}>Draw Oops Card</button>
                <button data-action="end-turn" ${disabled}>Force Next Phase</button>
              </div>
              <div class="manual-grid" style="margin-top:0.75rem;">
                <label>Spaces
                  <input type="number" min="1" max="12" value="${state.ui.manualSteps}" data-action="manual-steps">
                </label>
                <button data-action="move-back" ${disabled}>Back</button>
                <button data-action="move-forward" ${disabled}>Forward</button>
                <button data-action="reset-game">Reset</button>
              </div>
            </section>
            <section>
              <h3>Audio</h3>
              <label class="audio-master">Master Volume
                <input type="range" min="0" max="100" value="${Number(audio.masterVolume) || 0}" data-action="audio-volume">
                <span>${Number(audio.masterVolume) || 0}%</span>
              </label>
              <div class="audio-toggle-list">
                ${[
                  ["enabled", "Sound Effects"],
                  ["buttons", "Button Clicks"],
                  ["dice", "Dice Rolls"],
                  ["cars", "Car Movement"],
                  ["cards", "Card Flips"],
                  ["clock", "Clock Chime"],
                  ["celebration", "End Prompts"]
                ].map(([key, label]) => `
                  <label class="audio-toggle">
                    <input type="checkbox" data-action="audio-toggle" data-key="${key}" ${audio[key] !== false ? "checked" : ""}>
                    <span>${label}</span>
                  </label>
                `).join("")}
              </div>
            </section>
          </div>
          <div class="modal-actions">
            <button class="btn-primary" data-action="close-settings">Close</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderCardRevealModal() {
    const game = state.game;
    return `
      <div class="modal-backdrop card-reveal-backdrop">
        <div class="modal-card card-reveal-modal">
          <h2>Commute Chaos!</h2>
          <p class="muted">Reveal each card in front-to-back order. Movement resolves only after every card has been revealed.</p>
          <div class="assigned-card-grid">
            ${game.pendingCardResolutions.map((item, index) => `
              <button class="assigned-card ${item.kind} ${item.revealed ? "revealed" : ""}" data-action="reveal-assigned-card" data-card="${item.id}" ${item.revealed ? "disabled" : ""}>
                <span class="card-order">${index + 1}</span>
                ${renderCarIdentity(game.teams.find((team) => team.id === item.teamId)?.carId || "red", item.kind === "positive" ? "luck" : "oops", "card-car", `${item.name} card car`)}
                <span class="card-team">${h(item.name)}</span>
                <div class="assigned-card-face">
                  <b>${h(item.cardLabel || (item.kind === "positive" ? "Luck" : "Oops"))}</b>
                  <strong>${item.revealed ? h(item.cardTitle) : "Face Down"}</strong>
                  <p>${item.revealed ? h(item.description) : "Click to reveal"}</p>
                  <em>${item.revealed ? h(item.effectLabel || `Move ${item.movement > 0 ? "+" : ""}${item.movement}`) : "?"}</em>
                </div>
              </button>
            `).join("")}
          </div>
          <div class="modal-actions">
            <button data-action="reveal-all-assigned-cards" ${allAssignedCardsRevealed() ? "disabled" : ""}>Flip All</button>
            <button class="btn-primary" data-action="resolve-assigned-cards" ${allAssignedCardsRevealed() ? "" : "disabled"}>Resolve</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderEndGameModal() {
    const game = state.game;
    const madeIt = madeItTeams();
    const missedIt = missedItTeams();
    const rankedMadeIt = madeIt.slice().sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
    const rankedMissedIt = missedIt.slice().sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0) || teamProgress(b) - teamProgress(a));
    const allMadeIt = missedIt.length === 0;
    const title = allMadeIt
      ? "Everybody made it!"
      : madeIt.length === 1
        ? `${madeIt[0].name} made it to Work on time!`
        : madeIt.length > 1
          ? `${madeIt.length} teams made it to Work on time!`
          : "Better luck next time";
    const lead = allMadeIt
      ? "The whole crew clocked in before the morning got away from them."
      : madeIt.length > 0
        ? "Celebrate the teams that arrived, then give the rest another run at the commute."
        : "The clock won this commute, but the next shift can start fresh.";
    const heroTeam = rankedMadeIt[0] || rankedMissedIt[0] || game.teams[0];
    return `
      <div class="modal-backdrop endgame-backdrop">
        <div class="modal-card endgame-card ${allMadeIt ? "all-made-it" : "some-missed"}">
          <div class="endgame-burst" aria-hidden="true"></div>
          <div class="endgame-mascot-wrap">
            ${renderCarIdentity(heroTeam ? heroTeam.carId : "red", missedIt.length === 0 || madeIt.length > 0 ? "arrived" : "late", "endgame-car", "End result car")}
            <strong>${missedIt.length === 0 || madeIt.length > 0 ? "Made It!" : "You're Late!"}</strong>
            <span>${missedIt.length === 0 || madeIt.length > 0 ? "Clocked In Just in Time!" : "The commute won this round."}</span>
          </div>
          <span class="endgame-kicker">${formatTime(game.clockMinutes)}</span>
          <h2>${h(title)}</h2>
          <p>${h(lead)}</p>
          <div class="endgame-results">
            ${madeIt.length > 0 ? `
              <section class="made-it-list">
                <h3>${allMadeIt ? "Final Places" : "On Time"}</h3>
                ${rankedMadeIt.map((team, index) => `
                  <div class="end-team-row" style="--team-color:${team.color};">
                    <b>${allMadeIt ? `${index + 1}. ` : ""}${h(team.name)}</b>
                    <span>${Number(team.score) || 0} pts - clocked in</span>
                  </div>
                `).join("")}
              </section>
            ` : ""}
            ${missedIt.length > 0 ? `
              <section class="missed-it-list">
                <h3>Better Luck Next Time</h3>
                ${rankedMissedIt.map((team) => `
                  <div class="end-team-row" style="--team-color:${team.color};">
                    <b>${h(team.name)}</b>
                    <span>${Number(team.score) || 0} pts - missed 9:00</span>
                  </div>
                `).join("")}
              </section>
            ` : ""}
          </div>
          <div class="modal-actions endgame-actions">
            ${missedIt.length > 0 ? `<button data-action="continue-after-nine">Keep Driving</button>` : ""}
            ${allMadeIt ? `<button data-action="continue-questions">Continue Questions</button>` : ""}
            <button data-action="reset-game">Back to Setup</button>
            <button class="btn-primary" data-action="play-again">Play Again</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderRouteModal() {
    const game = state.game;
    const pending = state.ui.pendingChoice;
    const team = game.teams.find((item) => item.id === pending.teamId);
    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2>${h(team.name)} reached a route choice</h2>
          <p class="muted">Choose a route for this team. The selection is saved for the rest of the commute.</p>
          <div class="route-choice-grid">
            <button class="route-card" data-action="choose-route" data-route="freeway">
              <strong>Freeway</strong>
              <span>Shorter route, more risky.</span>
            </button>
            <button class="route-card" data-action="choose-route" data-route="side">
              <strong>Side Streets</strong>
              <span>Longer route, safer.</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function findSet(id) {
    return state.data.triviaSets.find((set) => set.id === id);
  }

  function findQuestion(setId, qId) {
    const set = findSet(setId);
    return set ? set.questions.find((q) => q.id === qId) : null;
  }

  function cardDeck(kind) {
    return kind === "positive" ? state.data.positiveCards : state.data.oopsCards;
  }

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const action = target.dataset.action;
    if (target.matches("input, select, textarea")) return;
    playSound("button");

    if (action === "view") {
      if (target.dataset.view === "setup") state.ui.setupStep = "teams";
      state.view = target.dataset.view;
    } else if (action === "home") {
      state.view = "home";
    } else if (action === "home-play") {
      state.ui.setupStep = "teams";
      state.view = "setup";
    } else if (action === "setup-next") {
      state.ui.setupStep = "decks";
    } else if (action === "setup-back") {
      state.ui.setupStep = "teams";
    } else if (action === "how") {
      state.ui.howToPlayOpen = true;
    } else if (action === "close-how") {
      state.ui.howToPlayOpen = false;
    } else if (action === "settings") {
      state.ui.settingsOpen = true;
    } else if (action === "close-settings") {
      state.ui.settingsOpen = false;
    } else if (action === "roll-all") {
      rollAllTeams();
      render();
      return;
    } else if (action === "close-roll-modal") {
      closeRollModal();
      return;
    } else if (action === "start-game") {
      startGame();
      return;
    } else if (action === "add-setup-team") {
      state.setup.teamCount = Math.min(MAX_TEAMS, Math.max(MIN_TEAMS, Number(state.setup.teamCount) || MIN_TEAMS) + 1);
      render();
      return;
    } else if (action === "remove-setup-team") {
      state.setup.teamCount = Math.max(MIN_TEAMS, Math.min(MAX_TEAMS, Number(state.setup.teamCount) || MIN_TEAMS) - 1);
      render();
      return;
    } else if (action === "play-again") {
      startGame();
      return;
    } else if (action === "reveal") {
      pauseQuestionTimer();
      state.ui.revealAnswer = true;
    } else if (action === "timer-toggle") {
      state.ui.questionTimerMenuOpen = !state.ui.questionTimerMenuOpen;
    } else if (action === "timer-select") {
      selectQuestionTimer(target.dataset.seconds);
      render();
      return;
    } else if (action === "timer-start") {
      startQuestionTimer(state.ui.questionTimerDuration);
      render();
      return;
    } else if (action === "timer-cancel") {
      resetQuestionTimer();
      render();
      return;
    } else if (action === "skip-question") {
      if (state.game && state.game.phase === "answer" && !state.ui.pendingChoice) drawQuestion();
    } else if (action === "resolve-responses") {
      resolveTeamResponses();
      render();
      return;
    } else if (action === "reveal-assigned-card") {
      revealAssignedCard(target.dataset.card);
      render();
      return;
    } else if (action === "reveal-all-assigned-cards") {
      revealAllAssignedCards();
      render();
      return;
    } else if (action === "resolve-assigned-cards") {
      resolveAssignedCards();
      render();
      return;
    } else if (action === "team-response") {
      return;
    } else if (action === "correct") {
      answerCorrect();
      return;
    } else if (action === "incorrect") {
      answerIncorrect();
      return;
    } else if (action === "manual-roll") {
      manualRoll();
      return;
    } else if (action === "draw-positive") {
      drawCard("positive", currentTeam());
    } else if (action === "draw-oops") {
      drawCard("oops", currentTeam());
    } else if (action === "move-forward") {
      manualMove(1);
      return;
    } else if (action === "move-back") {
      manualMove(-1);
      return;
    } else if (action === "end-turn") {
      endTurn();
      return;
    } else if (action === "reset-game") {
      resetGame();
      return;
    } else if (action === "continue-after-nine") {
      continueAfterNine();
      return;
    } else if (action === "continue-questions") {
      continueQuestionsAfterWin();
      return;
    } else if (action === "zoom-in") {
      adjustBoardZoom(0.15);
      return;
    } else if (action === "zoom-out") {
      adjustBoardZoom(-0.15);
      return;
    } else if (action === "zoom-reset") {
      state.ui.mapOverviewActive = false;
      state.ui.fitBoardOnRender = false;
      state.ui.followBoardOnRender = true;
      state.ui.resetBoardScrollOnRender = false;
      state.ui.pendingBoardScroll = null;
      render();
      return;
    } else if (action === "map-overview") {
      state.ui.mapOverviewActive = !state.ui.mapOverviewActive;
      state.ui.fitBoardOnRender = state.ui.mapOverviewActive;
      state.ui.followBoardOnRender = !state.ui.mapOverviewActive;
      state.ui.resetBoardScrollOnRender = false;
      state.ui.pendingBoardScroll = null;
      render();
      return;
    } else if (action === "choose-route") {
      chooseRoute(target.dataset.route);
      return;
    } else if (action === "save-admin") {
      explicitSaveContent();
    } else if (action === "admin-tab") {
      state.ui.adminTab = target.dataset.tab;
    } else if (action === "select-admin-set") {
      state.ui.selectedSetId = target.dataset.id;
    } else if (action === "add-set") {
      const newSet = { id: uid("set"), name: "New Trivia Set", questions: [] };
      state.data.triviaSets.push(newSet);
      state.ui.selectedSetId = newSet.id;
      saveContent();
    } else if (action === "delete-set") {
      const id = state.ui.selectedSetId;
      if (id && confirm("Delete this trivia set?")) {
        state.data.triviaSets = state.data.triviaSets.filter((set) => set.id !== id);
        state.setup.selectedSetIds = state.setup.selectedSetIds.filter((setId) => setId !== id);
        state.ui.selectedSetId = state.data.triviaSets[0] ? state.data.triviaSets[0].id : null;
        saveContent();
      }
    } else if (action === "add-question") {
      const set = findSet(target.dataset.id);
      if (set) {
        set.questions.push(question("New question", ["Choice A", "Choice B", "Choice C", "Choice D"], 0, ""));
        saveContent();
      }
    } else if (action === "delete-question") {
      const set = findSet(target.dataset.set);
      if (set) {
        set.questions = set.questions.filter((q) => q.id !== target.dataset.q);
        saveContent();
      }
    } else if (action === "add-card") {
      cardDeck(target.dataset.kind).push(card("New card", "Describe what happened.", 1));
      saveContent();
    } else if (action === "delete-card") {
      const deck = cardDeck(target.dataset.kind);
      const index = deck.findIndex((item) => item.id === target.dataset.id);
      if (index >= 0) {
        deck.splice(index, 1);
        saveContent();
      }
    }
    render();
  });

  document.addEventListener("input", (event) => {
    const target = event.target;
    const action = target.dataset.action;
    if (!action) return;

    if (action === "manual-steps") {
      state.ui.manualSteps = target.value;
    } else if (action === "audio-volume") {
      state.audio.masterVolume = Math.max(0, Math.min(100, Number(target.value) || 0));
      saveAudioSettings();
      if (target.nextElementSibling) target.nextElementSibling.textContent = `${state.audio.masterVolume}%`;
    } else if (action === "set-name") {
      const set = findSet(target.dataset.id);
      if (set) {
        set.name = target.value;
        saveContent();
      }
    } else if (action === "question-text") {
      const q = findQuestion(target.dataset.set, target.dataset.q);
      if (q) {
        q.text = target.value;
        saveContent();
      }
    } else if (action === "question-choice") {
      const q = findQuestion(target.dataset.set, target.dataset.q);
      if (q) {
        q.choices[Number(target.dataset.index)] = target.value;
        saveContent();
      }
    } else if (action === "question-explanation") {
      const q = findQuestion(target.dataset.set, target.dataset.q);
      if (q) {
        q.explanation = target.value;
        saveContent();
      }
    } else if (action === "card-title") {
      const item = cardDeck(target.dataset.kind).find((cardItem) => cardItem.id === target.dataset.id);
      if (item) {
        item.title = target.value;
        saveContent();
      }
    } else if (action === "card-description") {
      const item = cardDeck(target.dataset.kind).find((cardItem) => cardItem.id === target.dataset.id);
      if (item) {
        item.description = target.value;
        saveContent();
      }
    } else if (action === "card-movement") {
      const item = cardDeck(target.dataset.kind).find((cardItem) => cardItem.id === target.dataset.id);
      if (item) {
        item.movement = Math.max(1, Math.min(3, Number(target.value) || 1));
        saveContent();
      }
    }
  });

  document.addEventListener("change", (event) => {
    const target = event.target;
    const action = target.dataset.action;
    if (!action) return;

    if (action === "toggle-set") {
      if (target.checked) {
        state.setup.selectedSetIds.push(target.dataset.id);
      } else {
        state.setup.selectedSetIds = state.setup.selectedSetIds.filter((id) => id !== target.dataset.id);
      }
      render();
    } else if (action === "team-response") {
      setTeamResponse(target.dataset.team, target.dataset.response);
      render();
    } else if (action === "board-length") {
      state.setup.boardLength = target.value;
      render();
    } else if (action === "setup-avatar") {
      state.setup.avatarIds[Number(target.dataset.index)] = target.value;
      render();
    } else if (action === "setup-color") {
      state.setup.colorIds[Number(target.dataset.index)] = target.value;
      render();
    } else if (action === "audio-toggle") {
      state.audio[target.dataset.key] = target.checked;
      saveAudioSettings();
      render();
    } else if (action === "question-correct") {
      const q = findQuestion(target.dataset.set, target.dataset.q);
      if (q) {
        q.correctIndex = Number(target.value);
        saveContent();
      }
    }
  });

  document.addEventListener("wheel", (event) => {
    if (!state.game || state.view !== "game") return;
    const board = event.target.closest(".map-wrap");
    if (!board) return;
    event.preventDefault();
    adjustBoardZoom(event.deltaY < 0 ? 0.1 : -0.1, event);
  }, { passive: false });

  document.addEventListener("pointerdown", (event) => {
    if (!state.game || state.view !== "game" || event.button !== 0) return;
    if (event.target.closest("button, input, select, textarea, label")) return;
    const board = event.target.closest(".map-wrap");
    if (!board) return;
    event.preventDefault();
    boardDrag.active = true;
    boardDrag.pointerId = event.pointerId;
    boardDrag.startX = event.clientX;
    boardDrag.startY = event.clientY;
    boardDrag.startScrollLeft = board.scrollLeft;
    boardDrag.startScrollTop = board.scrollTop;
    board.classList.add("dragging");
    if (board.setPointerCapture) {
      board.setPointerCapture(event.pointerId);
    }
  });

  document.addEventListener("pointermove", (event) => {
    if (!boardDrag.active) return;
    const board = document.querySelector(".map-wrap.dragging");
    if (!board) return;
    event.preventDefault();
    board.scrollLeft = boardDrag.startScrollLeft - (event.clientX - boardDrag.startX);
    board.scrollTop = boardDrag.startScrollTop - (event.clientY - boardDrag.startY);
  });

  document.addEventListener("pointerup", (event) => {
    if (!boardDrag.active || event.pointerId !== boardDrag.pointerId) return;
    const board = document.querySelector(".map-wrap.dragging");
    if (board) {
      board.classList.remove("dragging");
      if (board.releasePointerCapture) {
        board.releasePointerCapture(event.pointerId);
      }
    }
    boardDrag.active = false;
    boardDrag.pointerId = null;
  });

  document.addEventListener("pointercancel", () => {
    const board = document.querySelector(".map-wrap.dragging");
    if (board) board.classList.remove("dragging");
    boardDrag.active = false;
    boardDrag.pointerId = null;
  });

  render();
}());
