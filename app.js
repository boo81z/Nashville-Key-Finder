const pitchNames = {
  flats: ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"],
  sharps: ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"],
};

const scaleSteps = [0, 2, 4, 5, 7, 9, 11];
const degrees = [
  { label: "I", quality: "major", weight: 4 },
  { label: "ii", quality: "minor", weight: 2 },
  { label: "iii", quality: "minor", weight: 1 },
  { label: "IV", quality: "major", weight: 4 },
  { label: "V", quality: "major", weight: 4 },
  { label: "vi", quality: "minor", weight: 3 },
  { label: "vii", quality: "dim", weight: 0 },
];

const keys = [
  { name: "C", root: 0, spelling: "flats" },
  { name: "Db", root: 1, spelling: "flats" },
  { name: "D", root: 2, spelling: "sharps" },
  { name: "Eb", root: 3, spelling: "flats" },
  { name: "E", root: 4, spelling: "sharps" },
  { name: "F", root: 5, spelling: "flats" },
  { name: "F#", root: 6, spelling: "sharps" },
  { name: "G", root: 7, spelling: "sharps" },
  { name: "Ab", root: 8, spelling: "flats" },
  { name: "A", root: 9, spelling: "sharps" },
  { name: "Bb", root: 10, spelling: "flats" },
  { name: "B", root: 11, spelling: "sharps" },
];

let noteMode = "flats";
let enteredNotes = [];

const noteButtons = document.querySelector("#noteButtons");
const sequence = document.querySelector("#sequence");
const candidateGrid = document.querySelector("#candidateGrid");
const candidateCount = document.querySelector("#candidateCount");
const confidenceText = document.querySelector("#confidenceText");
const undoButton = document.querySelector("#undoButton");
const resetButton = document.querySelector("#resetButton");
const flatMode = document.querySelector("#flatMode");
const sharpMode = document.querySelector("#sharpMode");
const referenceTable = document.querySelector("#referenceTable");

function noteName(pc, spelling = noteMode) {
  return pitchNames[spelling][pc % 12];
}

function scaleForKey(key) {
  return scaleSteps.map((step, index) => {
    const pc = (key.root + step) % 12;
    return {
      pc,
      name: noteName(pc, key.spelling),
      degree: degrees[index],
    };
  });
}

function candidates() {
  return keys
    .map((key) => {
      const scale = scaleForKey(key);
      const matches = enteredNotes.map((note) => scale.find((item) => item.pc === note.pc)).filter(Boolean);
      const allNotesFit = matches.length === enteredNotes.length;
      const score = matches.reduce((sum, match) => sum + match.degree.weight, 0);
      return { key, scale, matches, score, allNotesFit };
    })
    .filter((candidate) => candidate.allNotesFit)
    .sort((a, b) => b.score - a.score || a.key.root - b.key.root);
}

function renderNoteButtons() {
  noteButtons.innerHTML = "";
  pitchNames[noteMode].forEach((name, pc) => {
    const button = document.createElement("button");
    button.className = "note-button";
    button.type = "button";
    button.textContent = name;
    button.addEventListener("click", () => {
      enteredNotes.push({ pc, name });
      render();
    });
    noteButtons.append(button);
  });
}

function renderSequence() {
  sequence.innerHTML = "";
  if (!enteredNotes.length) {
    const placeholder = document.createElement("span");
    placeholder.className = "placeholder";
    placeholder.textContent = "Tap notes as you hear them.";
    sequence.append(placeholder);
    undoButton.disabled = true;
    return;
  }

  enteredNotes.forEach((note) => {
    const pill = document.createElement("span");
    pill.className = "pill";
    pill.textContent = note.name;
    sequence.append(pill);
  });
  undoButton.disabled = false;
}

function renderCandidates() {
  const currentCandidates = candidates();
  candidateGrid.innerHTML = "";
  candidateCount.textContent = currentCandidates.length;

  if (!enteredNotes.length) {
    confidenceText.textContent = "Start with the first bass note.";
  } else if (!currentCandidates.length) {
    confidenceText.textContent = "That set sits outside one major-key row.";
  } else if (currentCandidates.length === 1) {
    confidenceText.textContent = "Strong signal. Try one more note to confirm it.";
  } else if (currentCandidates.length <= 3) {
    confidenceText.textContent = "Very close. A I, IV, V, or vi bass note may settle it.";
  } else {
    confidenceText.textContent = "Keep adding bass notes to narrow the field.";
  }

  if (!currentCandidates.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No major-key Nashville row contains that full set. Check for a passing bass note, borrowed chord, key change, or a note spelling mistake.";
    candidateGrid.append(empty);
    return;
  }

  currentCandidates.forEach((candidate, index) => {
    const card = document.createElement("article");
    card.className = `candidate-card${index === 0 && enteredNotes.length ? " best" : ""}`;

    const title = document.createElement("div");
    title.className = "candidate-title";
    title.innerHTML = `<span class="key-name">${candidate.key.name}</span><span class="score">${candidate.score} pts</span>`;

    const list = document.createElement("div");
    list.className = "degree-list";
    if (enteredNotes.length) {
      candidate.matches.forEach((match) => {
        const chip = document.createElement("span");
        chip.className = "degree-chip";
        chip.textContent = `${match.name} = ${match.degree.label} ${match.degree.quality}`;
        list.append(chip);
      });
    } else {
      scaleForKey(candidate.key).forEach((item) => {
        const chip = document.createElement("span");
        chip.className = "degree-chip";
        chip.textContent = `${item.degree.label} ${item.name}`;
        list.append(chip);
      });
    }

    card.append(title, list);
    candidateGrid.append(card);
  });
}

function renderReference() {
  referenceTable.innerHTML = "";
  ["Key", ...degrees.map((degree) => degree.label)].forEach((heading) => {
    const cell = document.createElement("div");
    cell.className = "cell header";
    cell.textContent = heading;
    referenceTable.append(cell);
  });

  const heard = new Set(enteredNotes.map((note) => note.pc));
  keys.forEach((key) => {
    const keyCell = document.createElement("div");
    keyCell.className = "cell key";
    keyCell.textContent = key.name;
    referenceTable.append(keyCell);

    scaleForKey(key).forEach((item) => {
      const cell = document.createElement("div");
      cell.className = `cell${heard.has(item.pc) ? " match" : ""}`;
      const suffix = item.degree.quality === "minor" ? "m" : item.degree.quality === "dim" ? "dim" : "";
      cell.textContent = `${item.name}${suffix}`;
      referenceTable.append(cell);
    });
  });
}

function setMode(mode) {
  noteMode = mode;
  flatMode.classList.toggle("active", mode === "flats");
  sharpMode.classList.toggle("active", mode === "sharps");
  renderNoteButtons();
}

function render() {
  renderSequence();
  renderCandidates();
  renderReference();
}

undoButton.addEventListener("click", () => {
  enteredNotes.pop();
  render();
});

resetButton.addEventListener("click", () => {
  enteredNotes = [];
  render();
});

flatMode.addEventListener("click", () => setMode("flats"));
sharpMode.addEventListener("click", () => setMode("sharps"));

renderNoteButtons();
render();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  });
}
