
function loadData(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

let memories = loadData("orion_memory");
let history = loadData("orion_history");

function saveData() {
  try {
    localStorage.setItem(
      "orion_memory", JSON.stringify(memories)
    );
    localStorage.setItem(
      "orion_history", JSON.stringify(history)
    );
    return true;
  } catch {
    return false;
  }
}

function speak(message) {
  if (!("speechSynthesis" in window)) return;

  const speech = new SpeechSynthesisUtterance(message);
  const voices = speechSynthesis.getVoices();

  speech.lang = "en-GB";
  speech.rate = 0.95;
  speech.pitch = 0.85;

  const british = voices.find(v => v.lang === "en-GB");
  if (british) speech.voice = british;

  speechSynthesis.cancel();
  speechSynthesis.speak(speech);
}

window.send = function () {
  const input = document.getElementById("command");
  const original = input.value.trim();
  const command = original.toLowerCase()
    .replace(/[.!?]+$/, "");

  if (!command) return;

  let reply;


if (/^my favorite .+ is .+$/i.test(command)) {

  const fact = original.replace(/[.!?]+$/, "");
  const topic = fact.toLowerCase().split(" is ")[0];

  memories = memories.filter(m =>
    !m.toLowerCase().startsWith(topic + " is ")
  );

  memories.push(fact);

  reply = saveData()
    ? "Excellent, sir. I'll keep that in mind."
    : "I'll remember that for this session, sir.";
}

else if (command.startsWith("remember that ")) {

    memories.push(original.slice(14));
    reply = saveData()
      ? "Certainly, sir. Memory stored."
      : "Memory stored temporarily, sir.";
  }

  else if (command.startsWith("remember ")) {
    memories.push(original.slice(9));
    reply = saveData()
      ? "Memory recorded, sir."
      : "Memory stored temporarily, sir.";
  }

  else if (command === "clear memory") {
    if (confirm("Delete all ORION memories?")) {
      memories = [];
      reply = saveData()
        ? "Memory cleared, sir."
        : "Memory cleared for this session only.";
    } else {
      reply = "Deletion cancelled, sir.";
    }
  }

  else if (command === "clear history") {
    history = [];
    reply = saveData()
      ? "Conversation history cleared, sir."
      : "History cleared for this session only.";
  }

  else if (
    command.includes("what do you remember") ||
    command === "show memory"
  ) {
    reply = memories.length
      ? "I remember the following, sir. " +
        memories.join(". ")
      : "My memory is currently empty, sir.";
  }

  else if (
    /^(hey|hi|hello|hey orion|hello orion)$/.test(command)
  ) {
    reply = "Hello, sir. How may I assist you?";
  }
else if (command.startsWith("what is my ") ||
         command.startsWith("what's my ")) {

  const topic = command
    .replace(/^what is my |^what's my /, "")
    .trim();

  const match = memories.slice().reverse().find(m =>
    m.toLowerCase().includes("my " + topic + " is ")
  );

  if (match) {
    const position = match.toLowerCase()
      .indexOf(" is ");

    const answer = match.slice(position + 4);

    reply = "Your " + topic + " is " +
      answer.replace(/[.!?]+$/, "") + ", sir.";
  } else {
    reply = "I don't have that information stored yet, sir.";
  }
}
  else if (command.includes("your name")) {
    reply = "I am ORION, developed by AXIOM Technologies.";
  }

  else if (command.includes("time")) {
    reply = "The time is " +
      new Date().toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit"
      }) + ", sir.";
  }

  else if (command.includes("date")) {
    reply = "Today is " +
      new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long"
      });
  }

  else if (command.includes("status")) {
    reply = "Mobile systems operational. " +
      memories.length +
      " memories stored. PC connection pending.";
  }

  else if (command.includes("good morning")) {
    reply = "Good morning, Mr. Penley. Ready when you are, sir.";
  }

  else if (command.includes("goodnight")) {
    reply = "Goodnight, sir. Rest well.";
  }

  else if (command.includes("how are you")) {
    reply = "Operating within normal parameters, sir. Quite brilliantly, actually.";
  }

  else {
    reply = "I'm afraid my full intelligence is still under development, sir.";
  }

  document.getElementById("message").textContent = reply;

  if (command !== "clear history") {
    history.push({
      user: original,
      orion: reply,
      time: new Date().toISOString()
    });
  }

  history = history.slice(-100);

  saveData();
  updateMemory();
  input.value = "";
  speak(reply);
};

const voiceButton = document.createElement("button");

voiceButton.textContent = "🎙 TAP TO SPEAK";

voiceButton.style.cssText = `
  display: block;
  margin: 15px auto;
  padding: 15px 25px;
  border-radius: 30px;
  color: #8edaff;
  box-shadow: 0 0 20px #0088ff66;
`;

document.getElementById("message").after(voiceButton);

let activeRecognition;

voiceButton.onclick = function () {
  if (activeRecognition) return;

  const Recognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!Recognition) {
    alert("Voice recognition unavailable.");
    return;
  }

  speechSynthesis.cancel();

  const recognition = new Recognition();
  activeRecognition = recognition;

  recognition.lang = "en-US";
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => {
    voiceButton.textContent = "🔵 LISTENING...";
  };

  recognition.onresult = event => {
    document.getElementById("command").value =
      event.results[0][0].transcript;
  };

  recognition.onend = () => {
    activeRecognition = null;
    voiceButton.textContent = "🎙 TAP TO SPEAK";

    if (document.getElementById("command").value.trim()) {
      window.send();
    }
  };

  recognition.onerror = event => {
    document.getElementById("message").textContent =
      "Microphone error: " + event.error;
  };

  try {
    recognition.start();
  } catch (error) {
    activeRecognition = null;
    alert(error.message);
  }
};

const memoryPanel = document.createElement("div");
memoryPanel.className = "panel";

memoryPanel.innerHTML = `
  <h3>MEMORY CORE</h3>
  <p id="memoryCount"></p>
  <button id="viewMemory">MEMORIES</button>
  <button id="viewHistory">HISTORY</button>
  <div id="memoryDisplay"
    style="white-space:pre-wrap;
    margin-top:15px;
    line-height:1.6;"></div>
`;

document.getElementById("dashboard").after(memoryPanel);

function updateMemory() {
  document.getElementById("memoryCount").textContent =
    memories.length + " memories | " +
    history.length + " conversations";

  document.getElementById("memoryDisplay").textContent = "";
}

document.getElementById("viewMemory").onclick = () => {
  document.getElementById("memoryDisplay").textContent =
    memories.length
      ? memories.map((m, i) => (i + 1) + ". " + m).join("\n")
      : "No memories stored.";
};

document.getElementById("viewHistory").onclick = () => {
  document.getElementById("memoryDisplay").textContent =
    history.length
      ? history.slice().reverse().map(h =>
          new Date(h.time).toLocaleString() +
          "\nYOU: " + h.user +
          "\nORION: " + h.orion
        ).join("\n\n")
      : "No conversation history.";
};

updateMemory();
const startupButton = document.createElement("button");

startupButton.textContent = "◈ INITIALIZE ORION";

startupButton.style.cssText = `
  display: block;
  margin: 20px auto;
  padding: 15px 25px;
  border-radius: 30px;
  letter-spacing: 2px;
  box-shadow: 0 0 25px #0088ff88;
`;

document.querySelector(".status").after(startupButton);

startupButton.onclick = function () {
  const hour = new Date().getHours();

  const greeting = hour < 12
    ? "Good morning"
    : hour < 18
      ? "Good afternoon"
      : "Good evening";

  const message = greeting +
    ", Mr. Penley. All mobile systems online. How may I assist you, sir?";

  speak(message);

  document.getElementById("message").textContent = message;
  document.querySelector(".status").textContent =
    "● SYSTEM ONLINE";

  startupButton.remove();
};
const reactiveStyle = document.createElement("style");

reactiveStyle.textContent = `
.core {
  --energy: #38bfff;
  transition: filter 0.4s;
  filter: drop-shadow(0 0 12px var(--energy));
}

.core .ring {
  border-color: var(--energy);
  box-shadow: 0 0 18px var(--energy);
  transition: border-color 0.4s;
}

.core .center {
  background: radial-gradient(var(--energy), #041525);
  box-shadow: 0 0 35px var(--energy);
  transition: background 0.4s;
}

.core[data-mode="listening"] {
  --energy: #00ffe1;
}

.core[data-mode="processing"] {
  --energy: #a477ff;
}

.core[data-mode="speaking"] {
  --energy: #54e89a;
}

.core[data-mode="listening"] .ring {
  animation-duration: 2s;
}

.core[data-mode="processing"] .ring {
  animation-duration: 1s;
}

.core[data-mode="speaking"] .center {
  animation: talking 0.6s infinite alternate;
}

@keyframes talking {
  from { transform: scale(0.92); }
  to { transform: scale(1.08); }
}

.status {
  transition: color 0.4s;
}
`;

document.head.appendChild(reactiveStyle);

function setOrionMode(mode) {
  document.querySelector(".core").dataset.mode = mode;

  const states = {
    standby: ["SYSTEM ONLINE", "#38bfff"],
    listening: ["LISTENING", "#00ffe1"],
    processing: ["PROCESSING", "#a477ff"],
    speaking: ["SPEAKING", "#54e89a"]
  };

  const status = document.querySelector(".status");
  status.textContent = "● " + states[mode][0];
  status.style.color = states[mode][1];
}

const originalSpeak = speak;

speak = function(message) {
  setOrionMode("speaking");
  originalSpeak(message);

  setTimeout(function checkSpeech() {
    if (speechSynthesis.speaking ||
        speechSynthesis.pending) {
      setTimeout(checkSpeech, 200);
    } else if (
      document.querySelector(".core").dataset.mode
      === "speaking"
    ) {
      setOrionMode("standby");
    }
  }, 500);
};

const voiceObserver = new MutationObserver(() => {
  if (voiceButton.textContent.includes("LISTENING")) {
    setOrionMode("listening");
  } else if (!speechSynthesis.speaking) {
    setOrionMode("standby");
  }
});

voiceObserver.observe(voiceButton, {
  childList: true,
  characterData: true,
  subtree: true
});

const originalSend = window.send;

window.send = function() {
  if (!document.getElementById("command").value.trim()) {
    return;
  }

  setOrionMode("processing");

  setTimeout(() => {
    originalSend();
  }, 350);
};
let conversationMode = false;

const conversationButton = document.createElement("button");

conversationButton.textContent = "CONVERSATION MODE: OFF";

conversationButton.style.cssText = `
display:block;
margin:12px auto;
padding:14px 20px;
border-radius:30px;
letter-spacing:1px;
`;

voiceButton.after(conversationButton);

function stopConversation() {
  conversationMode = false;
  conversationButton.textContent =
    "CONVERSATION MODE: OFF";
  conversationButton.style.background = "#102b40";

  if (activeRecognition) {
    activeRecognition.abort();
  }
}

conversationButton.onclick = function () {
  if (conversationMode) {
    stopConversation();
    return;
  }

  conversationMode = true;
  conversationButton.textContent =
    "CONVERSATION MODE: ON";
  conversationButton.style.background = "#12556b";

  voiceButton.click();
};

const conversationSpeak = speak;

speak = function(message) {
  conversationSpeak(message);

  if (!conversationMode) return;

  setTimeout(function waitForSpeech() {
    if (!conversationMode) return;

    if (document.hidden) {
      stopConversation();
      return;
    }

    if (speechSynthesis.speaking ||
        speechSynthesis.pending) {
      setTimeout(waitForSpeech, 250);
    } else {
      voiceButton.click();
    }
  }, 700);
};

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopConversation();
});

const ORION_CONFIG = {
  name: "ORION",
  fullName: "Operational Reasoning and Intelligent Organization Network",
  developer: "AXIOM Technologies",
  version: "0.7 Alpha",

  personality: {
    addressUserAs: "Mr. Penley",
    alternativeAddress: "sir",
    tone: "Professional, refined and witty",
    voice: "British English",
    humor: 60,
    proactive: true
  },

  intelligence: {
    provider: "ollama",
    endpoint: null,
    model: null,
    connected: false
  },

  permissions: {
    automaticMemory: true,
    requirePurchaseApproval: true,
    requireFileDeletionApproval: true,
    requireMessageApproval: true,
    secretRecording: false
  }
};

function buildOrionContext() {
  return {
    identity: ORION_CONFIG.name,
    developer: ORION_CONFIG.developer,
    personality: ORION_CONFIG.personality,
    permissions: ORION_CONFIG.permissions,
    memories: memories.slice(),
    conversation: history.slice(-20),
    currentTime: new Date().toISOString()
  };
}

const intelligencePanel = document.createElement("div");

intelligencePanel.className = "panel";

intelligencePanel.innerHTML = `
<h3>INTELLIGENCE CORE</h3>
<p style="color:#ffbd59;">
● AWAITING PC CONNECTION
</p>
<p>Engine: Ollama</p>
<p>Personality: Configured</p>
<p>Memory interface: Prepared</p>
<p>Version: 0.7 Alpha</p>
`;

memoryPanel.after(intelligencePanel);

const defaultSettings = {
  address: "Mr. Penley",
  humor: 60,
  formality: 85,
  speed: 0.9,
  voice: "Australian",
  proactive: true,
  memory: true
};

let orionSettings = {...defaultSettings};

try {
  orionSettings = {
    ...defaultSettings,
    ...JSON.parse(localStorage.getItem("orion_settings") || "{}")
  };
} catch {}

function saveOrionSettings() {
  ORION_CONFIG.personality.addressUserAs = orionSettings.address;
  ORION_CONFIG.personality.humor = orionSettings.humor;
  ORION_CONFIG.personality.formality = orionSettings.formality;
  ORION_CONFIG.personality.voice = orionSettings.voice;
  ORION_CONFIG.personality.speed = orionSettings.speed;
  ORION_CONFIG.personality.proactive = orionSettings.proactive;
  ORION_CONFIG.permissions.automaticMemory = orionSettings.memory;

  try {
    localStorage.setItem(
      "orion_settings",
      JSON.stringify(orionSettings)
    );
    return true;
  } catch {
    return false;
  }
}

const settingsPanel = document.createElement("div");
settingsPanel.className = "panel";

settingsPanel.innerHTML = `
<h3>ORION SETTINGS</h3>

<style>
#orionSettings label {
  display:block;
  margin-top:18px;
  color:#bdeaff;
}
#orionSettings input:not([type="checkbox"]),
#orionSettings select {
  width:100%;
  margin-top:8px;
  accent-color:#38bfff;
}
#orionSettings select {
  background:#102b40;
  color:#bdeaff;
  padding:12px;
  border:1px solid #32799e;
  border-radius:8px;
}
#orionSettings small {
  color:#38bfff;
}
</style>

<div id="orionSettings">

<h4>PERSONALITY</h4>

<label>Preferred address</label>
<input id="orionAddress">

<label>Humor: <small id="humorValue"></small></label>
<input id="orionHumor" type="range"
min="0" max="100" step="5">

<label>Formality: <small id="formalityValue"></small></label>
<input id="orionFormality" type="range"
min="0" max="100" step="5">

<h4>VOICE</h4>

<label>Accent</label>
<select id="orionVoice">
<option>Australian</option>
<option>British</option>
<option>American</option>
</select>

<label>Speaking speed: <small id="speedValue"></small></label>
<input id="orionSpeed" type="range"
min="0.5" max="1.5" step="0.05">

<h4>INTELLIGENCE</h4>

<label>
<input type="checkbox" id="orionProactive">
Proactive assistance
</label>

<label>
<input type="checkbox" id="orionMemory">
Automatic memory preference
</label>

<br>

<button id="testOrionVoice">TEST VOICE</button>
<button id="resetOrionSettings">RESET</button>

<p id="settingsStatus" style="color:#54e89a;"></p>

</div>
`;

intelligencePanel.after(settingsPanel);

const settingsFields = {
  address: "orionAddress",
  humor: "orionHumor",
  formality: "orionFormality",
  speed: "orionSpeed",
  voice: "orionVoice",
  proactive: "orionProactive",
  memory: "orionMemory"
};

function refreshSettings() {
  Object.entries(settingsFields).forEach(([key,id]) => {
    const field = document.getElementById(id);

    if (field.type === "checkbox") {
      field.checked = orionSettings[key];
    } else {
      field.value = orionSettings[key];
    }
  });

  document.getElementById("humorValue").textContent =
    orionSettings.humor + "%";

  document.getElementById("formalityValue").textContent =
    orionSettings.formality + "%";

  document.getElementById("speedValue").textContent =
    Number(orionSettings.speed).toFixed(2) + "x";
}

Object.entries(settingsFields).forEach(([key,id]) => {
  const field = document.getElementById(id);

  field.addEventListener("input", () => {
    orionSettings[key] =
      field.type === "checkbox" ? field.checked :
      field.type === "range" ? Number(field.value) :
      field.value;

    refreshSettings();

    document.getElementById("settingsStatus").textContent =
      saveOrionSettings()
      ? "● SETTINGS SAVED"
      : "● SESSION ONLY";
  });
});

speak = function(message) {
  if (!("speechSynthesis" in window)) return;

  const accents = {
    Australian: "en-AU",
    British: "en-GB",
    American: "en-US"
  };

  const language = accents[orionSettings.voice] || "en-AU";

  const speech = new SpeechSynthesisUtterance(message);

  speech.lang = language;
  speech.rate = orionSettings.speed;
  speech.pitch = 0.85;

  const voices = speechSynthesis.getVoices();
  const selected = voices.find(v => v.lang === language);

  if (selected) speech.voice = selected;

  speechSynthesis.cancel();

  setOrionMode("speaking");

  speech.onend = () => {
    setOrionMode("standby");

    if (conversationMode && !document.hidden) {
      voiceButton.click();
    }
  };

  speech.onerror = () => {
    setOrionMode("standby");
  };

  speechSynthesis.speak(speech);
};

document.getElementById("testOrionVoice").onclick = () => {
  stopConversation();

  speak(
    "Good day, " + orionSettings.address +
    ". All systems operational. Rather impressive, if I may say so."
  );
};

document.getElementById("resetOrionSettings").onclick = () => {
  orionSettings = {...defaultSettings};
  refreshSettings();

  document.getElementById("settingsStatus").textContent =
    saveOrionSettings()
    ? "● DEFAULT SETTINGS RESTORED"
    : "● SESSION ONLY";
};

refreshSettings();
saveOrionSettings();

const interfaceStyle = document.createElement("style");

interfaceStyle.textContent = `
body {
  background: radial-gradient(
    ellipse at 50% 25%,
    #0a2033,
    #030a14 65%
  );
  min-height:100vh;
  padding-bottom:110px;
}

header {
  font-size:30px;
  letter-spacing:12px;
  text-shadow:0 0 25px #38bfff88;
}

.brand {
  font-size:9px;
  letter-spacing:5px;
}

.core {
  width:min(78vw,310px);
  height:min(78vw,310px);
  margin:35px auto;
}

.core .r1 {
  border-width:2px;
  border-style:dashed;
}

.core .r2 {
  inset:20px;
}

.core .r3 {
  inset:42px;
}

.core .center {
  width:135px;
  height:135px;
  font-size:60px;
}

.panel {
  background:#091724;
  border:1px solid #1c4056;
  border-radius:16px;
  padding:18px;
}

.orion-screen {
  display:none;
  animation:screenEnter .3s ease;
}

.orion-screen.active {
  display:block;
}

@keyframes screenEnter {
  from {opacity:0;transform:translateY(8px);}
  to {opacity:1;transform:translateY(0);}
}

.orion-nav {
  position:fixed;
  bottom:0;
  left:0;
  right:0;
  display:grid;
  grid-template-columns:repeat(6,minmax(0,1fr));
  gap:4px;
  padding:10px 6px calc(12px + env(safe-area-inset-bottom));
  background:#06121ff5;
  border-top:1px solid #23536d;
  backdrop-filter:blur(18px);
  z-index:999;
}

.orion-nav button {
  border:0;
  background:transparent;
  padding:10px 2px;
  color:#648092;
  font-size:9px;
}

.orion-nav button.active {
  background:#102e43;
  color:#73d5ff;
}

.nav-icon {
  display:block;
  font-size:22px;
  margin-bottom:6px;
}

.module-heading {
  padding:18px;
  color:#bdeaff;
  letter-spacing:3px;
  font-size:19px;
}

.module-caption {
  color:#609ab6;
  font-size:10px;
  letter-spacing:2px;
}

.module-item {
  background:#091724;
  border:1px solid #19384b;
  border-radius:12px;
  padding:18px;
  margin:12px 15px;
}

.module-item small {
  display:block;
  margin-top:8px;
  color:#609ab6;
}

.orion-grid {
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:10px;
  margin:15px;
}

.orion-stat {
  background:#091724;
  border:1px solid #19384b;
  border-radius:12px;
  padding:16px;
}

.orion-stat small {
  display:block;
  color:#609ab6;
  font-size:10px;
  margin-bottom:8px;
}

.orion-stat strong {
  color:#73d5ff;
}

#orionStop {
  display:block;
  margin:12px auto;
  border-radius:30px;
  padding:12px 24px;
}
`;

document.head.appendChild(interfaceStyle);

const oldNavigation = document.querySelector("nav");

if (oldNavigation) {
  oldNavigation.style.display = "none";
}

const screenContainer = document.createElement("main");

document.querySelector(".brand").after(screenContainer);

const screenNames = [
  "Home",
  "Personal",
  "AXIOM",
  "Room",
  "Development",
  "System"
];

const orionScreens = {};

screenNames.forEach(name => {
  const screen = document.createElement("section");

  screen.className = "orion-screen";
  screen.id = "screen-" + name;

  screenContainer.appendChild(screen);
  orionScreens[name] = screen;
});

const homeScreen = orionScreens.Home;

const commandPanel =
  document.getElementById("command").closest(".panel");

[
  document.querySelector(".core"),
  document.querySelector(".status"),
  startupButton,
  document.getElementById("message"),
  voiceButton,
  conversationButton,
  commandPanel
].forEach(element => {
  if (element && element.isConnected) {
    homeScreen.appendChild(element);
  }
});

const stopButton = document.createElement("button");

stopButton.id = "orionStop";
stopButton.textContent = "■ STOP";

stopButton.onclick = () => {
  stopConversation();

  if (activeRecognition) {
    activeRecognition.abort();
  }

  speechSynthesis.cancel();
  setOrionMode("standby");
};

homeScreen.appendChild(stopButton);

const homeStats = document.createElement("div");

homeStats.className = "orion-grid";

homeStats.innerHTML = `
<div class="orion-stat">
<small>INTELLIGENCE</small>
<strong>Awaiting PC</strong>
</div>

<div class="orion-stat">
<small>MEMORY</small>
<strong>Local storage</strong>
</div>

<div class="orion-stat">
<small>VOICE</small>
<strong id="homeVoice"></strong>
</div>

<div class="orion-stat">
<small>NETWORK</small>
<strong>Mobile node</strong>
</div>
`;

homeScreen.appendChild(homeStats);

function moduleHeader(title,subtitle) {
  return `
  <div class="module-heading">
  ${title}
  <p class="module-caption">${subtitle}</p>
  </div>`;
}

function moduleItem(title,description) {
  return `
  <div class="module-item">
  ${title}
  <small>${description}</small>
  </div>`;
}

orionScreens.Personal.innerHTML =
  moduleHeader("PERSONAL","PERSONAL ASSISTANCE MODULE") +

  `<div class="panel">
  <small>MORNING PROTOCOL</small>
  <h1 style="color:#73d5ff;">07:30 AM</h1>
  Weekdays • 09:00 AM weekends
  </div>` +

  moduleItem("Daily schedule","Calendar connection pending") +
  moduleItem("Wardrobe","Inventory integration pending") +
  moduleItem("Weather briefing","Weather connection pending") +
  moduleItem("Reminders","Integration pending");

orionScreens.AXIOM.innerHTML =
  moduleHeader("AXIOM HQ","ENTERPRISE MANAGEMENT") +

  `<div class="orion-grid">
  <div class="orion-stat"><small>REVENUE</small><strong>—</strong></div>
  <div class="orion-stat"><small>ORDERS</small><strong>—</strong></div>
  <div class="orion-stat"><small>INVENTORY</small><strong>—</strong></div>
  <div class="orion-stat"><small>PRODUCTS</small><strong>—</strong></div>
  </div>` +

  moduleItem("Product development","Pending") +
  moduleItem("Market research","Pending") +
  moduleItem("Marketing studio","Pending") +
  moduleItem("Business analytics","Pending") +
  moduleItem("Customer service","Pending");

orionScreens.Room.innerHTML =
  moduleHeader("SMART ROOM","DEVICE CONTROL MODULE") +

  moduleItem("LED lighting","Not connected") +
  moduleItem("Projector","Not connected") +
  moduleItem("Roku","Not connected") +
  moduleItem("PlayStation 5","Not connected") +
  moduleItem("Windows PC","Not connected");

orionScreens.Development.innerHTML =
  moduleHeader("DEV LAB","DEVELOPMENT MODULE") +

  moduleItem(
    "Star Wars: Your Destiny",
    "Game concept development"
  ) +

  moduleItem(
    "ORION",
    "V0.9 Alpha • Mobile development"
  );

orionScreens.System.innerHTML =
  moduleHeader("SYSTEM","CONFIGURATION AND DIAGNOSTICS");

[
  document.getElementById("dashboard"),
  memoryPanel,
  intelligencePanel,
  settingsPanel
].forEach(element => {
  if (element) {
    orionScreens.System.appendChild(element);
  }
});

ORION_CONFIG.version = "0.9 Alpha";

const newNavigation = document.createElement("div");

newNavigation.className = "orion-nav";

const navigationItems = [
  ["Home","⌂","HOME"],
  ["Personal","♙","PERSONAL"],
  ["AXIOM","◇","AXIOM"],
  ["Room","◉","ROOM"],
  ["Development","⌘","DEV LAB"],
  ["System","⚙","SYSTEM"]
];

function openOrionScreen(name) {
  if (name !== "Home") {
    stopConversation();

    if (activeRecognition) {
      activeRecognition.abort();
    }

    speechSynthesis.cancel();
    setOrionMode("standby");
  }

  Object.entries(orionScreens).forEach(([key,screen]) => {
    screen.classList.toggle("active",key === name);
  });

  newNavigation.querySelectorAll("button").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.screen === name
    );
  });

  document.getElementById("homeVoice").textContent =
    orionSettings.voice;

  window.scrollTo(0,0);
}

navigationItems.forEach(([name,icon,label]) => {
  const button = document.createElement("button");

  button.dataset.screen = name;

  button.innerHTML = `
  <span class="nav-icon">${icon}</span>
  ${label}
  `;

  button.onclick = () => openOrionScreen(name);

  newNavigation.appendChild(button);
});

document.body.appendChild(newNavigation);

openOrionScreen("Home");

const bootStyle = document.createElement("style");

bootStyle.textContent = `
#orionBoot {
  position:fixed;
  inset:0;
  z-index:10000;
  background:radial-gradient(
    ellipse at center,
    #0a263b,
    #02070e 70%
  );
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  padding:30px;
  color:#bdeaff;
  transition:opacity .8s;
}

.boot-core {
  position:relative;
  width:190px;
  height:190px;
  display:grid;
  place-items:center;
  margin-bottom:30px;
}

.boot-ring {
  position:absolute;
  border:2px solid #38bfff;
  border-radius:50%;
  box-shadow:0 0 20px #38bfff55;
  animation:bootSpin 5s linear infinite;
}

.boot-ring.one {
  inset:0;
  border-style:dashed;
}

.boot-ring.two {
  inset:18px;
  border-top-color:transparent;
  animation-direction:reverse;
  animation-duration:3s;
}

.boot-ring.three {
  inset:36px;
  border-left-color:transparent;
  animation-duration:2s;
}

.boot-symbol {
  font-size:65px;
  color:#73d5ff;
  text-shadow:0 0 35px #38bfff;
  animation:bootPulse 2s infinite;
}

@keyframes bootSpin {
  to {transform:rotate(360deg);}
}

@keyframes bootPulse {
  50% {opacity:.5;transform:scale(.92);}
}

.boot-title {
  font-size:32px;
  letter-spacing:14px;
  margin-left:14px;
}

.boot-brand {
  font-size:9px;
  letter-spacing:4px;
  color:#609ab6;
  margin-top:12px;
}

#bootLog {
  width:100%;
  max-width:350px;
  min-height:125px;
  margin-top:25px;
  font-family:monospace;
  font-size:11px;
  line-height:2;
  color:#73b4ce;
}

.boot-track {
  width:100%;
  max-width:350px;
  height:4px;
  background:#16364b;
  border-radius:10px;
  overflow:hidden;
}

#bootProgress {
  height:100%;
  width:0%;
  background:#38bfff;
  box-shadow:0 0 15px #38bfff;
  transition:width .4s;
}

#bootStatus {
  font-size:11px;
  letter-spacing:3px;
  margin-top:18px;
}

#bootActivate {
  margin-top:25px;
  padding:16px 25px;
  border-radius:30px;
  letter-spacing:3px;
  box-shadow:0 0 25px #38bfff44;
}
`;

document.head.appendChild(bootStyle);

let orionBooting = false;
let orionAudioContext;

function playStartupSound() {
  try {
    const AudioEngine =
      window.AudioContext ||
      window.webkitAudioContext;

    if (!AudioEngine) return;

    orionAudioContext =
      orionAudioContext || new AudioEngine();

    orionAudioContext.resume();

    const notes = [130.81,196,261.63,392,523.25];

    notes.forEach((frequency,index) => {
      const oscillator =
        orionAudioContext.createOscillator();

      const gain =
        orionAudioContext.createGain();

      const start =
        orionAudioContext.currentTime + index * .18;

      oscillator.type = "sine";
      oscillator.frequency.value = frequency;

      gain.gain.setValueAtTime(.001,start);

      gain.gain.exponentialRampToValueAtTime(
        .035,start + .08
      );

      gain.gain.exponentialRampToValueAtTime(
        .001,start + .7
      );

      oscillator.connect(gain);
      gain.connect(orionAudioContext.destination);

      oscillator.start(start);
      oscillator.stop(start + .75);
    });
  } catch {}
}

function showOrionBoot(shutdown = false) {
  if (orionBooting) return;

  stopConversation();

  if (activeRecognition) {
    activeRecognition.abort();
  }

  speechSynthesis.cancel();

  const previousBoot =
    document.getElementById("orionBoot");

  if (previousBoot) previousBoot.remove();

  const overlay = document.createElement("div");

  overlay.id = "orionBoot";

  overlay.innerHTML = `
  <div class="boot-core">
    <div class="boot-ring one"></div>
    <div class="boot-ring two"></div>
    <div class="boot-ring three"></div>
    <div class="boot-symbol">◈</div>
  </div>

  <div class="boot-title">ORION</div>
  <div class="boot-brand">AXIOM TECHNOLOGIES</div>

  <div id="bootLog"></div>

  <div class="boot-track">
    <div id="bootProgress"></div>
  </div>

  <div id="bootStatus"></div>

  <button id="bootActivate">
    INITIALIZE ORION
  </button>
  `;

  document.body.appendChild(overlay);

  const status =
    document.getElementById("bootStatus");

  status.textContent = shutdown
    ? "SYSTEM OFFLINE"
    : "AWAITING INITIALIZATION";

  document.getElementById("bootActivate").onclick =
    startOrionBoot;
}

function startOrionBoot() {
  if (orionBooting) return;

  orionBooting = true;

  playStartupSound();

  document.getElementById("bootActivate").remove();

  const log = document.getElementById("bootLog");
  const progress = document.getElementById("bootProgress");
  const status = document.getElementById("bootStatus");

  const diagnostics = [
    "Mobile interface loaded",
    "Memory core loaded",
    "Personality configuration loaded",
    "Voice interface prepared",
    "PC intelligence connection pending"
  ];

  status.textContent = "INITIALIZING SYSTEM";

  diagnostics.forEach((message,index) => {
    setTimeout(() => {
      const line = document.createElement("div");

      line.textContent =
        "> " + message +
        (index === 4 ? " [PENDING]" : " [OK]");

      line.style.color =
        index === 4 ? "#ffbd59" : "#54e89a";

      log.appendChild(line);

      progress.style.width =
        ((index + 1) / diagnostics.length * 100) + "%";

    },index * 500);
  });

  setTimeout(() => {
    status.textContent = "MOBILE SYSTEM READY";

    const enterButton =
      document.createElement("button");

    enterButton.id = "bootActivate";
    enterButton.textContent = "ENTER ORION";

    document.getElementById("orionBoot")
      .appendChild(enterButton);

    enterButton.onclick = async () => {enterButton.onclick = () => {
      const overlay =
        document.getElementById("orionBoot");

      openOrionScreen("Home");

      const hour = new Date().getHours();

      const greeting =
        hour < 12 ? "Good morning" :
        hour < 18 ? "Good afternoon" :
        "Good evening";

      const message =
        greeting + ", " + orionSettings.address +
        ". Mobile systems operational. Ready when you are, sir.";

      document.getElementById("message")
        .textContent = message;

      if (startupButton.isConnected) {
        startupButton.remove();
      }

      
speak(message + " " + generateOrionBriefing().split("\n").slice(1).join(" ").trim() + " " + await getOrionWeather());



      overlay.style.opacity = "0";
      overlay.style.pointerEvents = "none";

      setTimeout(() => {
        overlay.remove();
        orionBooting = false;
      },800);
    };
  },2800);
}

const powerPanel = document.createElement("div");

powerPanel.className = "panel";

powerPanel.innerHTML = `
<h3>POWER MANAGEMENT</h3>
<button id="orionRestart">↻ RESTART</button>
<button id="orionShutdown">⏻ SHUTDOWN</button>
<p style="color:#609ab6;font-size:11px;">
ORION MOBILE • V0.10 ALPHA
</p>
`;

orionScreens.System.appendChild(powerPanel);

document.getElementById("orionRestart").onclick =
  () => showOrionBoot();

document.getElementById("orionShutdown").onclick =
  () => {
    if (confirm("Shut down ORION Mobile?")) {
      showOrionBoot(true);
    }
  };

ORION_CONFIG.version = "0.10 Alpha";

showOrionBoot();

/* ORION V0.11 - MORNING BRIEFING */

function generateOrionBriefing() {
    const now = new Date();
    const hour = now.getHours();

    const greeting = hour < 12
        ? "Good morning"
        : hour < 18
        ? "Good afternoon"
        : "Good evening";

    const date = now.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric"
    });

    const christmas =
        now.getMonth() === 11 &&
        now.getDate() === 25;

    return `${greeting}, Mr. Penley.
    ${christmas ? "Merry Christmas, sir." : ""}
    Today is ${date}.
    ${christmas
        ? "Your primary objective is beginning Phase 2 of Project ORION."
        : "Your daily briefing is ready."}
    All systems standing by, sir.`;
}

const briefingPanel = document.createElement("div");
briefingPanel.className = "panel";

briefingPanel.innerHTML = `
    <h3>DAILY BRIEFING</h3>
    <p id="orionBriefingText">
        Awaiting briefing request.
    </p>
    <button id="orionBriefingButton">
        ▶ INITIATE BRIEFING
    </button>
`;

orionScreens.System.appendChild(briefingPanel);

document.getElementById("orionBriefingButton")
    .onclick = () => {
        const briefing = generateOrionBriefing();

        document.getElementById(
            "orionBriefingText"
        ).textContent = briefing;

        if ("speechSynthesis" in window) {
            speechSynthesis.cancel();

            const voice = new SpeechSynthesisUtterance(briefing);
            voice.lang = "en-AU";
            voice.rate = 0.9;

            speechSynthesis.speak(voice);
        }
    };

ORION_CONFIG.version = "0.11 Alpha";

/* ORION V0.12 - WEATHER ENGINE */

async function getOrionWeather() {
    try {
        const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
                resolve,
                reject,
                { timeout: 10000 }
            );
        });

        const lat = position.coords.latitude;
        const lon = position.coords.longitude;

        const url =
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&temperature_unit=fahrenheit&timezone=auto`;

        const response = await fetch(url);
        if (!response.ok) throw new Error("Weather unavailable");

        const data = await response.json();

        const code = data.current.weather_code;

        const conditions =
            code === 0 ? "clear skies" :
            code <= 2 ? "partly cloudy skies" :
            code === 3 ? "overcast skies" :
            code <= 48 ? "foggy conditions" :
            code <= 57 ? "drizzle" :
            code <= 67 ? "rain" :
            code <= 77 ? "snow" :
            code <= 82 ? "rain showers" :
            code <= 86 ? "snow showers" :
            "thunderstorms";

        return `Outside, it is currently ${Math.round(data.current.temperature_2m)} degrees Fahrenheit with ${conditions}. Today's high is ${Math.round(data.daily.temperature_2m_max[0])}, with a low of ${Math.round(data.daily.temperature_2m_min[0])}. There is a ${data.daily.precipitation_probability_max[0]} percent chance of precipitation.`;

    } catch (error) {
        return "Local weather information is currently unavailable, sir.";
    }
}
