// ─── TASK 1: Setup & console log on load ─────────────────────────────────────
console.log("Welcome to the Community Portal");

window.addEventListener("load", () => {
  alert("Welcome! The Community Portal has loaded successfully.");
  initPortal();
});

// ─── TASK 2: Data Types & Variables ──────────────────────────────────────────
const PORTAL_NAME = "CommunityHub";
const LAUNCH_DATE = "2026-01-01";
let totalSeatsBooked = 0;

// ─── EVENT CLASS (Task 5 – Objects & Prototypes) ──────────────────────────────
function Event({ id, name, category, date, location, seats, past }) {
  this.id       = id;
  this.name     = name;
  this.category = category;
  this.date     = date;
  this.location = location;
  this.seats    = seats;
  this.past     = past;
  this.registered = false;
}

Event.prototype.checkAvailability = function () {
  return !this.past && this.seats > 0;
};

// ─── CLOSURE: track registrations per category (Task 4) ──────────────────────
function makeRegistrationTracker() {
  const counts = {};
  return {
    increment(category) {
      counts[category] = (counts[category] || 0) + 1;
    },
    decrement(category) {
      if (counts[category]) counts[category]--;
    },
    getCount(category) {
      return counts[category] || 0;
    },
    getAll() {
      return { ...counts };
    }
  };
}
const tracker = makeRegistrationTracker();

// ─── STATE ────────────────────────────────────────────────────────────────────
let allEvents     = [];
let activeFilter  = "all";
let searchQuery   = "";

// ─── TASK 9 / 12: Fetch events from mock JSON (Async/Await + Fetch) ──────────
async function fetchEvents() {
  showLoading(true);
  try {
    const response = await fetch("events.json");
    if (!response.ok) throw new Error(`HTTP error: ${response.status}`);
    const data = await response.json();

    // Task 6: manage array – map raw objects to Event instances
    allEvents = data.map(e => new Event(e));

    populateEventSelect();
    renderEvents();
  } catch (err) {
    console.error("Failed to fetch events:", err);
    document.getElementById("eventsContainer").innerHTML =
      `<p class="no-events">⚠️ Could not load events. Please try again later.</p>`;
  } finally {
    showLoading(false);
  }
}

function showLoading(state) {
  document.getElementById("loading").classList.toggle("hidden", !state);
}

// ─── TASK 4: addEvent helper ──────────────────────────────────────────────────
function addEvent(eventData) {
  const newEvent = new Event(eventData);
  allEvents.push(newEvent);   // Task 6: .push()
  populateEventSelect();
  renderEvents();
}

// ─── TASK 4: filterEventsByCategory (higher-order with callback) ──────────────
function filterEventsByCategory(events, category, callback) {
  const filtered = category === "all"
    ? events
    : events.filter(e => e.category === category);
  return callback ? filtered.filter(callback) : filtered;
}

// ─── TASK 7: DOM Manipulation – render event cards ───────────────────────────
function renderEvents() {
  const container = document.getElementById("eventsContainer");
  container.innerHTML = "";

  // Task 3: filter past / full events; apply search & category
  let visible = filterEventsByCategory(
    allEvents,
    activeFilter,
    e => {
      if (!e.checkAvailability() && !e.registered) {
        // still show full/past cards but disabled
      }
      const matchesSearch = e.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    }
  );

  // Task 3: separate valid vs invalid
  const upcoming = visible.filter(e => !e.past);

  if (upcoming.length === 0) {
    container.innerHTML = `<p class="no-events">No events found. Try a different search or category.</p>`;
    return;
  }

  upcoming.forEach((event, idx) => {
    const card = createEventCard(event, idx);
    container.appendChild(card);
  });
}

function createEventCard(event, idx) {
  const card = document.createElement("div");
  card.className = "event-card";
  card.style.animationDelay = `${idx * 0.07}s`;
  card.setAttribute("data-id", event.id);

  const seatsLabel = event.seats === 0
    ? "Fully Booked"
    : event.seats <= 5
      ? `⚡ Only ${event.seats} seats left`
      : `${event.seats} seats available`;

  const seatsClass = event.seats <= 5 ? "seats low" : "seats";
  const available  = event.checkAvailability();

  // Task 6: .map() display format
  const formattedName = `${event.category.charAt(0).toUpperCase() + event.category.slice(1)} · ${event.name}`;

  // Task 5: Object.entries – log for debugging
  console.log("Event details:", Object.entries(event));

  // Task 2: template literal
  const dateFormatted = new Date(event.date).toLocaleDateString("en-IN", {
    weekday: "short", year: "numeric", month: "short", day: "numeric"
  });

  card.innerHTML = `
    <span class="badge ${event.category}">${event.category}</span>
    <h3>${event.name}</h3>
    <div class="meta">
      <span>📅 ${dateFormatted}</span>
      <span>📍 ${event.location}</span>
    </div>
    <span class="${seatsClass}">${seatsLabel}</span>
    ${event.registered
      ? `<button class="btn-register" disabled>✓ Registered</button>
         <button class="btn-cancel" data-id="${event.id}">Cancel Registration</button>`
      : `<button class="btn-register" data-id="${event.id}" ${!available ? "disabled" : ""}>
           ${available ? "Register" : "Unavailable"}
         </button>`
    }
  `;

  return card;
}

// ─── TASK 4: registerUser ─────────────────────────────────────────────────────
function registerUser(eventId) {
  // Task 3: try-catch error handling
  try {
    const event = allEvents.find(e => e.id === eventId);
    if (!event) throw new Error("Event not found.");
    if (!event.checkAvailability()) throw new Error("No seats available.");
    if (event.registered) throw new Error("Already registered.");

    event.seats--;          // Task 2: decrement operator
    totalSeatsBooked++;
    event.registered = true;

    tracker.increment(event.category);  // closure tracker
    console.log(`Registrations for ${event.category}:`, tracker.getCount(event.category));

    renderEvents();
    updateEventSelect(event);
  } catch (err) {
    alert(`Registration error: ${err.message}`);
    console.error(err);
  }
}

function cancelRegistration(eventId) {
  try {
    const event = allEvents.find(e => e.id === eventId);
    if (!event || !event.registered) throw new Error("Not registered for this event.");

    event.seats++;
    totalSeatsBooked--;
    event.registered = false;

    tracker.decrement(event.category);
    renderEvents();
    updateEventSelect(event);
  } catch (err) {
    alert(`Cancellation error: ${err.message}`);
    console.error(err);
  }
}

// ─── TASK 8: Event Delegation (onclick, onchange, keydown) ───────────────────
document.getElementById("eventsContainer").addEventListener("click", (e) => {
  if (e.target.classList.contains("btn-register")) {
    const id = parseInt(e.target.getAttribute("data-id"));
    registerUser(id);
  }
  if (e.target.classList.contains("btn-cancel")) {
    const id = parseInt(e.target.getAttribute("data-id"));
    cancelRegistration(id);
  }
});

document.getElementById("categoryFilter").addEventListener("change", function () {
  activeFilter = this.value;
  renderEvents();
});

document.getElementById("searchInput").addEventListener("keydown", function () {
  // slight debounce via timeout
  clearTimeout(this._debounce);
  this._debounce = setTimeout(() => {
    searchQuery = this.value.trim();
    renderEvents();
  }, 250);
});

// ─── TASK 11: Form Handling ───────────────────────────────────────────────────
function populateEventSelect() {
  const sel = document.getElementById("eventSelect");
  sel.innerHTML = `<option value="">-- Choose an Event --</option>`;

  // Task 6: filter only available events
  const available = allEvents.filter(e => e.checkAvailability());
  available.forEach(e => {
    const opt = document.createElement("option");
    opt.value = e.id;
    opt.textContent = e.name;
    sel.appendChild(opt);
  });
}

function updateEventSelect() {
  populateEventSelect();
}

function validateForm(name, email, eventId) {
  let valid = true;
  const nameEl  = document.getElementById("userName");
  const emailEl = document.getElementById("userEmail");
  const evtEl   = document.getElementById("eventSelect");

  document.getElementById("nameError").textContent  = "";
  document.getElementById("emailError").textContent = "";
  document.getElementById("eventError").textContent = "";
  nameEl.classList.remove("invalid");
  emailEl.classList.remove("invalid");
  evtEl.classList.remove("invalid");

  if (!name.trim()) {
    document.getElementById("nameError").textContent = "Name is required.";
    nameEl.classList.add("invalid");
    valid = false;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email.trim() || !emailRegex.test(email)) {
    document.getElementById("emailError").textContent = "Enter a valid email address.";
    emailEl.classList.add("invalid");
    valid = false;
  }
  if (!eventId) {
    document.getElementById("eventError").textContent = "Please select an event.";
    evtEl.classList.add("invalid");
    valid = false;
  }
  return valid;
}

document.getElementById("registrationForm").addEventListener("submit", async function (e) {
  e.preventDefault();  // Task 11: prevent default

  // Task 11: capture using form.elements
  const name    = this.elements["userName"].value;
  const email   = this.elements["userEmail"].value;
  const eventId = parseInt(this.elements["eventSelect"].value);

  if (!validateForm(name, email, eventId)) return;

  // Task 12: POST to mock API (simulated)
  await submitRegistration({ name, email, eventId });
});

// ─── TASK 12: AJAX & Fetch API (POST simulation) ─────────────────────────────
async function submitRegistration(payload) {
  const msg = document.getElementById("formMessage");
  msg.className = "form-message hidden";

  console.log("Submitting registration payload:", payload);  // Task 13: log steps

  // Task 12: simulate delayed response
  await new Promise(resolve => setTimeout(resolve, 1200));

  try {
    // Simulate a POST – real fetch would be:
    // const res = await fetch("/api/register", { method: "POST", body: JSON.stringify(payload) });
    const success = Math.random() > 0.1; // 90% success rate simulation

    if (!success) throw new Error("Server error. Please try again.");

    registerUser(payload.eventId);

    msg.textContent = `✅ Success! ${payload.name}, you're registered!`;
    msg.className = "form-message success";
    document.getElementById("registrationForm").reset();

    console.log("Registration submitted. Tracker state:", tracker.getAll()); // Task 13
  } catch (err) {
    msg.textContent = `❌ ${err.message}`;
    msg.className = "form-message error-msg";
    console.error("Submission failed:", err);  // Task 13
  }
}

// ─── TASK 10: ES6+ Features demo ─────────────────────────────────────────────
function formatEventInfo(event, prefix = "📌") {
  // destructuring + default parameter
  const { name, category, date, location } = event;
  // template literal
  return `${prefix} [${category.toUpperCase()}] ${name} — ${date} at ${location}`;
}

function cloneAndFilterEvents(events, category) {
  // spread operator to clone
  const cloned = [...events];
  return cloned.filter(e => e.category === category);
}

// ─── TASK 14: jQuery DOM Tasks ────────────────────────────────────────────────
$(document).ready(function () {
  // jQuery click on register button (delegated)
  $(document).on("click", "#registerBtn", function () {
    $(this).fadeOut(100).fadeIn(100);
  });

  // jQuery fadeIn for event cards after render
  $(document).on("DOMSubtreeModified", "#eventsContainer", function () {
    $(".event-card").hide().fadeIn(300);
  });

  /*
   * jQuery simplifies DOM operations like .fadeIn(), .fadeOut(), .click(),
   * making code more concise than vanilla JS.
   *
   * Moving to React or Vue brings component-based architecture,
   * virtual DOM diffing, state management, and better scalability
   * for larger applications — making them preferred over jQuery
   * for modern frontend development.
   */
});

// ─── INIT ─────────────────────────────────────────────────────────────────────
function initPortal() {
  fetchEvents();

  // Task 13: Debugging – log form submission steps
  document.getElementById("registrationForm").addEventListener("input", function () {
    console.log("[Debug] Form state:", {
      name:    document.getElementById("userName").value,
      email:   document.getElementById("userEmail").value,
      eventId: document.getElementById("eventSelect").value
    });
  });
}
