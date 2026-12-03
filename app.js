(() => {
  "use strict";
  const cfg = window.BELLEZA_CONFIG || {};
  const apiBase = (cfg.API_BASE_URL || "").replace(/\/$/, "");
  const listPath = cfg.LIST_APPOINTMENTS_PATH || "/listappointments";
  const submitPath = cfg.SUBMIT_APPOINTMENT_PATH || "/submitappointment";
  const $ = (id) => document.getElementById(id);
  const form = $("appointmentForm");
  const monthPicker = $("monthPicker");
  const calendar = $("calendar");
  const status = $("availabilityStatus");
  const selectedDate = $("selectedDate");
  const selectedTime = $("selectedTime");
  const selectedSlot = $("selectedSlot");
  const message = $("formMessage");
  const submitButton = $("submitButton");
  
  let availability = {};
  let chosenDate = "";
  let chosenTime = "";

  $("year").textContent = new Date().getFullYear();
  const today = new Date();
  const pad = n => String(n).padStart(2, "0");
  const monthString = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  monthPicker.min = monthString(today);
  const secondMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  monthPicker.max = monthString(secondMonth);
  monthPicker.value = monthString(today);

  function apiConfigured() {
    return apiBase && !apiBase.includes("YOUR-APIM-NAME");
  }

  async function readResponse(response) {
    const raw = await response.text();
    let data = {};
    if (raw) {
      try { data = JSON.parse(raw); }
      catch { throw new Error("The appointment service returned an unreadable response."); }
    }
    if (!response.ok || (data.code !== undefined && Number(data.code) >= 400) || data.success === false) {
      throw new Error(data.message || `Appointment service error (${response.status}).`);
    }
    return data;
  }

  // Accept either { available: { "yyyy-MM-dd": ["10:00 am"] } }
  // or { appointments: [{ date, time, available: true }] } from /listappointments.
  function normaliseAvailability(data) {
    if (data.available && !Array.isArray(data.available) && typeof data.available === "object") {
      return data.available;
    }
    const rows = Array.isArray(data.appointments) ? data.appointments : (Array.isArray(data) ? data : []);
    const result = {};
    rows.forEach(row => {
      if (!row || !row.date || !row.time) return;
      const state = String(row.status || "").toLowerCase();
      // The simple API contract is [{ "date": "YYYY-MM-DD", "time": "10:00 AM" }].
      // If an explicit availability/status field is supplied, honour it.
      const isAvailable = row.available === false || ["booked", "unavailable", "closed"].includes(state)
        ? false
        : (row.available === true || ["available", "open"].includes(state) || (!row.status && row.available === undefined));
      if (!isAvailable) return;
      (result[row.date] ||= []).push(row.time);
    });
    return result;
  }

  function demoAvailability(month) {
    // Demo mode supplies two months of sample availability until the Azure API is configured.
    const [year, mon] = month.split("-").map(Number);
    const first = new Date(year, mon - 1, 1);
    const last = new Date(year, mon, 0);
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const rows = [];
    for (let cursor = new Date(first); cursor <= last; cursor.setDate(cursor.getDate() + 1)) {
      const day = cursor.getDay();
      const date = `${cursor.getFullYear()}-${pad(cursor.getMonth() + 1)}-${pad(cursor.getDate())}`;
      if (cursor < todayStart || day === 1) continue; // Sample salon hours: Tuesday to Sunday.
      const times = day === 0 || day === 6
        ? ["10:00 AM", "11:30 AM", "2:00 PM", "4:00 PM"]
        : ["10:00 AM", "12:00 PM", "2:00 PM", "3:30 PM", "5:00 PM"];
      times.forEach(time => rows.push({ date, time }));
    }
    return normaliseAvailability(rows);
  }

  async function apiGetAvailability(month) {
    if (!apiConfigured()) return demoAvailability(month);
    const url = `${apiBase}${listPath}?month=${encodeURIComponent(month)}`;
    const response = await fetch(url, { method: "GET", headers: { "Accept": "application/json","x-functions-key":cfg.functionKey } });
    const data = await readResponse(response);
    return normaliseAvailability(data);
  }

  function clearSelection() {
    chosenDate = "";
    chosenTime = "";
    selectedDate.value = "";
    selectedTime.value = "";
    selectedSlot.textContent = "Choose an available date, then select a time.";
  }

  function renderCalendar(month) {
    calendar.innerHTML = "";
    const [year, mon] = month.split("-").map(Number);
    const first = new Date(year, mon - 1, 1);
    const count = new Date(year, mon, 0).getDate();
    const grid = document.createElement("div");
    grid.className = "calendar-grid";
    ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].forEach(x => {
      const el = document.createElement("span");
      el.className = "weekday";
      el.textContent = x;
      grid.append(el);
    });
    for (let i = 0; i < first.getDay(); i++) grid.append(document.createElement("span"));
    for (let day = 1; day <= count; day++) {
      const date = `${year}-${pad(mon)}-${pad(day)}`;
      const slots = availability[date] || [];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day";
      btn.textContent = day;
      btn.disabled = !slots.length;
      if (slots.length) btn.classList.add("available");
      if (date === chosenDate) btn.classList.add("selected");
      btn.setAttribute("aria-label", `${date}${slots.length ? ", available" : ", unavailable"}`);
      if (slots.length) btn.addEventListener("click", () => chooseDate(date));
      grid.append(btn);
    }
    calendar.append(grid);
    if (chosenDate && availability[chosenDate]) renderTimes(chosenDate);
  }

  function renderTimes(date) {
    const old = calendar.querySelector(".time-slots");
    if (old) old.remove();
    const wrap = document.createElement("div");
    wrap.className = "time-slots";
    (availability[date] || []).forEach(time => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "time-slot" + (time === chosenTime ? " selected" : "");
      button.textContent = time;
      button.addEventListener("click", () => {
        chosenTime = time;
        selectedTime.value = time;
        selectedSlot.textContent = `Selected: ${date} at ${time}`;
        renderTimes(date);
      });
      wrap.append(button);
    });
    calendar.append(wrap);
  }

  function chooseDate(date) {
    chosenDate = date;
    chosenTime = "";
    selectedDate.value = date;
    selectedTime.value = "";
    selectedSlot.textContent = `Selected date: ${date}. Now choose a time.`;
    renderCalendar(monthPicker.value);
  }

  async function loadMonth(month) {
    status.textContent = "Loading available dates…";
    calendar.innerHTML = "";
    clearSelection();
    try {
      availability = await apiGetAvailability(month);
      renderCalendar(month);
      const count = Object.values(availability).filter(slots => Array.isArray(slots) && slots.length).length;
      status.textContent = `${count} date(s) with available appointments${apiConfigured() ? "" : " · sample demo data"}`;
      if (!count) calendar.textContent = "No appointment times are currently available for this month. Please check another month or contact us.";
    } catch (error) {
      availability = {};
      status.textContent = "Availability is temporarily unavailable.";
      calendar.textContent = error.message;
    }
  }
  monthPicker.addEventListener("change", () => loadMonth(monthPicker.value));

  document.querySelectorAll("[data-service]").forEach(link => link.addEventListener("click", () => {
    $("service").value = link.dataset.service;
  }));

  form.addEventListener("submit", async event => {
    event.preventDefault();
    message.classList.remove("error");
    if (!chosenDate || !chosenTime) {
      message.textContent = "Please select an available date and time from the calendar.";
      message.classList.add("error");
      return;
    }
    if (!apiConfigured()) {
      message.textContent = "Online booking is not configured yet. Please call or WhatsApp the salon.";
      message.classList.add("error");
      return;
    }
    const fd = new FormData(form);
    const payload = {
      name: String(fd.get("name") || "").trim(),
      phone: String(fd.get("phone") || "").trim(),
      email: String(fd.get("email") || "").trim() || null,
      service: fd.get("service"),
      date: chosenDate,
      time: chosenTime,
      notes: String(fd.get("notes") || "").trim() || null
    };
    submitButton.disabled = true;
    submitButton.textContent = "Submitting…";
    try {
      const response = await fetch(`${apiBase}${submitPath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json","x-functions-key":cfg.functionKey },
        body: JSON.stringify(payload)
      });
      const data = await readResponse(response);
      if (data.code !== undefined && Number(data.code) !== 200) throw new Error(data.message || "Appointment submission failed.");
      if (data.success === false) throw new Error(data.message || "Appointment submission failed.");
      message.textContent = data.message || "Your appointment request has been submitted successfully.";
      form.reset();
      clearSelection();
      await loadMonth(monthPicker.value);
    } catch (error) {
      message.textContent = error.message || "An error occurred. Please try again.";
      message.classList.add("error");
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = 'Submit appointment request <span>↗</span>';
    }
  });

  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".main-nav");
  menuButton.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  }));

  loadMonth(monthPicker.value);
})();
