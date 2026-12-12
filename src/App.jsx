import { useEffect, useMemo, useState } from "react";
import { CalendarDays, MapPin, MessageCircle, Phone, Sparkles, Star } from "lucide-react";
import BELLEZA_CONFIG from "../config.js";

const API_BASE_URL = "/api";
const LIST_PATH = import.meta.env.VITE_LIST_APPOINTMENTS_PATH || "/listappointments";
const SUBMIT_PATH = import.meta.env.VITE_SUBMIT_APPOINTMENT_PATH || "/submitappointment";
const WHATSAPP_URL = "https://api.whatsapp.com/send/?phone=6589973095&text&type=phone_number&app_absent=0";
const FACEBOOK_URL = "https://www.facebook.com/p/Belleza-Vibes-61596861147480/";
const { offers } = BELLEZA_CONFIG.PRICING;

const services = [
  { number: "01", category: "SKINCARE", title: "Facial Treatments", text: "Refresh your skin with a facial tailored to your needs, for a comfortable, cared-for and renewed feel.", image: "facial.webp" },
  { number: "02", category: "BROW SHAPING", title: "Eyebrow Threading", text: "Shape and define your brows with precise threading that complements your natural features for a polished finish.", image: "eyebrow.webp" },
  { number: "03", category: "SMOOTH SKIN", title: "Waxing", text: "Enjoy smooth results with waxing services delivered with care and attention to your comfort and skin.", image: "waxing.webp" },
  { number: "04", category: "HAIR", title: "Head Oil Massage", text: "Relax with a nourishing head oil massage that soothes the scalp and leaves your hair feeling cared for.", image: "hotoil.webp" },
];

function SocialIcon({ network }) {
  return (
    <span className={`social-icon social-icon-${network}`} aria-hidden="true">
      {network === "facebook" ? (
        <svg viewBox="0 0 24 24">
          <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8h3.4z" />
        </svg>
      ) : network === "instagram" ? (
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="3.25" y="3.25" width="17.5" height="17.5" rx="5" />
          <circle cx="12" cy="12" r="4.1" />
          <circle className="social-icon-dot" cx="17.65" cy="6.65" r="1" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24">
          <path d="M12 2a9.7 9.7 0 0 0-8.3 14.7L2.4 22l5.5-1.4A9.7 9.7 0 1 0 12 2Zm0 17.6a7.9 7.9 0 0 1-4-1.1l-.3-.2-3.2.8.9-3.1-.2-.3A7.8 7.8 0 1 1 12 19.6Zm4.3-5.8c-.2-.1-1.3-.7-1.5-.7s-.4-.1-.5.2-.6.7-.7.8-.3.2-.5.1a6.4 6.4 0 0 1-1.9-1.2 7.1 7.1 0 0 1-1.3-1.6c-.1-.2 0-.3.1-.4l.4-.5.2-.4c0-.1 0-.2-.1-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3a2.5 2.5 0 0 0-.8 1.8 4.4 4.4 0 0 0 .9 2.3 10.1 10.1 0 0 0 3.9 3.4c.5.2.9.4 1.2.4.5.1 1 .1 1.4 0 .4-.1 1.3-.5 1.5-1 .2-.5.2-.9.1-1 0-.1-.2-.2-.4-.3Z" />
        </svg>
      )}
    </span>
  );
}

const pad = (number) => String(number).padStart(2, "0");
const monthString = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;

function normaliseAvailability(data) {
  if (data.available && !Array.isArray(data.available) && typeof data.available === "object") return data.available;
  const rows = Array.isArray(data.appointments) ? data.appointments : (Array.isArray(data) ? data : []);
  const result = {};
  rows.forEach((row) => {
    if (!row?.date || !row?.time) return;
    const state = String(row.status || "").toLowerCase();
    const available = row.available === false || ["booked", "unavailable", "closed"].includes(state)
      ? false
      : row.available === true || ["available", "open"].includes(state) || (!row.status && row.available === undefined);
    if (available) (result[row.date] ||= []).push(row.time);
  });
  return result;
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

function App() {
  const today = useMemo(() => new Date(), []);
  const minMonth = useMemo(() => monthString(today), [today]);
  const maxMonth = useMemo(() => monthString(new Date(today.getFullYear(), today.getMonth() + 1, 1)), [today]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [whatsAppChatOpen, setWhatsAppChatOpen] = useState(false);
  const [selectedService, setSelectedService] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [month, setMonth] = useState(minMonth);
  const [availability, setAvailability] = useState({});
  const [availabilityStatus, setAvailabilityStatus] = useState("Loading available dates...");
  const [chosenDate, setChosenDate] = useState("");
  const [chosenTime, setChosenTime] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);

  async function loadMonth(nextMonth) {
    setAvailabilityStatus("Loading available dates...");
    setAvailability({});
    setChosenDate("");
    setChosenTime("");
    try {
      const response = await fetch(`${API_BASE_URL}${LIST_PATH}?month=${encodeURIComponent(nextMonth)}`, { headers: { Accept: "application/json" } });
      const data = await readResponse(response);
      const nextAvailability = normaliseAvailability(data);
      setAvailability(nextAvailability);
      const count = Object.values(nextAvailability).filter((slots) => Array.isArray(slots) && slots.length).length;
      setAvailabilityStatus(`${count} date(s) with available appointments`);
    } catch (error) {
      setAvailabilityStatus("Availability is temporarily unavailable.");
      setFormMessage(error.message);
    }
  }

  useEffect(() => { loadMonth(month); }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormMessage("");
    const formElement = event.currentTarget;
    if (!chosenDate || !chosenTime) {
      setFormMessage("Please select an available date and time from the calendar.");
      return;
    }
    const form = new FormData(formElement);
    const payload = { name: String(form.get("name") || "").trim(), phone: String(form.get("phone") || "").trim(), email: String(form.get("email") || "").trim() || null, service: selectedService, date: chosenDate, time: chosenTime, notes: String(form.get("notes") || "").trim() || null };
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}${SUBMIT_PATH}`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) });
      await readResponse(response);
      formElement.reset();
      setSelectedService("");
      setSpecialRequests("");
      setChosenDate("");
      setChosenTime("");
      setShowSuccessOverlay(true);
      await loadMonth(month);
    } catch (error) {
      setFormMessage(error.message || "An error occurred. Please try again.");
    } finally { setSubmitting(false); }
  }

  const [year, mon] = month.split("-").map(Number);
  const firstDay = new Date(year, mon - 1, 1).getDay();
  const dayCount = new Date(year, mon, 0).getDate();

  return (
    <>
      <div className="holiday-snow" aria-hidden="true">
        {Array.from({ length: 18 }, (_, index) => <span key={index}>✦</span>)}
      </div>
      <div className="holiday-characters" aria-hidden="true">
        <span className="holiday-santa holiday-santa-left">🎅</span>
        <span className="holiday-bell holiday-bell-left">🔔</span>
        <span className="holiday-bell holiday-bell-right">🔔</span>
        <span className="holiday-santa holiday-santa-right">🎅</span>
      </div>
      <div className="holiday-banner" role="status">
        <span aria-hidden="true">❄</span>
        <strong>Merry Christmas</strong>
        <i aria-hidden="true">•</i>
        <strong>Happy New Year 2027</strong>
        <span aria-hidden="true">❄</span>
      </div>
      <header className="site-header" id="home">
        <a className="banner-link" href="#home" aria-label="Belleza Vibes home"><img className="brand-banner" src="assets/belleza-vibes-header.png" alt="Belleza Vibes - Threading, Waxing, Facial, Hair - Beauty Salon" /></a>
        <div className="nav-wrap">
          <button className="menu-toggle" aria-expanded={menuOpen} aria-label="Open navigation" onClick={() => setMenuOpen(!menuOpen)}>☰ <span>MENU</span></button>
          <nav className={menuOpen ? "main-nav open" : "main-nav"}>
            {[['Home','home'],['Services','services'],['Book Appointment','booking'],['About Us','about'],['Contact','contact']].map(([label,id]) => <a key={id} href={`#${id}`} onClick={() => setMenuOpen(false)}>{label}</a>)}
            <div className="social-nav" aria-label="Social media"><a href={WHATSAPP_URL} aria-label="WhatsApp" title="WhatsApp" target="_blank" rel="noopener"><SocialIcon network="whatsapp" /></a><a href={FACEBOOK_URL} aria-label="Facebook" title="Facebook" target="_blank" rel="noopener"><SocialIcon network="facebook" /></a><a href="https://instagram.com/bellezavibes88" aria-label="Instagram" title="Instagram" target="_blank" rel="noopener"><SocialIcon network="instagram" /></a></div>
          </nav>
        </div>
      </header>
      <main>
        <section className="hero" id="introduction">
          <aside className="hero-offers" aria-label="Salon offers">
            <div className="hero-offers-heading"><span className="about-offer-label">A LITTLE SOMETHING FOR YOU</span><h2>Salon Offers</h2></div>
            <div className="hero-offers-list">{offers.map((offer) => <div className="about-offer-item" key={offer.name}><div><span>{offer.name}</span><strong>{offer.displayPrice || `${offer.currency} ${offer.amount}`}</strong></div><a href="#booking" onClick={() => { if (offer.bookingService) setSelectedService(offer.bookingService); setSpecialRequests((current) => { const promo = `Promotion: ${offer.name} - ${offer.promoText}`; return current.includes(promo) ? current : [current.trim(), promo].filter(Boolean).join("\n"); }); }}>Book <span aria-hidden="true">↗</span></a></div>)}</div>
          </aside>
          <div className="hero-content">
            <p className="eyebrow">WELCOME TO BELLEZA VIBES · BEAUTY &amp; SELF-CARE</p>
            <div className="holiday-hero-tag"><span>🎄</span><strong>SEASON OF GLOW</strong><span>2027</span><span aria-hidden="true">🔔</span></div>
            <h1>Beauty that feels<br /><em>beautifully you.</em></h1>
            <p>At Belleza Vibes in Midpoint Orchard, enjoy facial treatments, eyebrow threading, waxing and head oil massage in a warm, welcoming salon. We take time to understand your preferences, so every visit feels personal and leaves you feeling refreshed.</p>
            <div className="hero-actions"><a className="btn btn-gold" href="#booking">Book an appointment <span>↗</span></a><a className="text-link" href="#services">Explore our services</a></div>
          </div>
          <div className="hero-image">
            <img src="/assets/belleza-vibes-salon.png?v=7" width="1561" height="1000" alt="Belleza Vibes salon storefront and interior at Midpoint Orchard" />
          </div>
        </section>
        <section className="services section" id="services"><div className="section-kicker">OUR BEAUTY SERVICES</div><h2>Thoughtful touches. <em>Beautiful results.</em></h2><p className="section-intro">Explore facial care, brow shaping, waxing and head oil massage. Choose what suits you, and we will make your visit personal and comfortable.</p><div className="service-grid">{services.map((service) => <article className="service-card" key={service.title}><div className="service-image"><img src={`assets/${service.image}`} alt={service.title} /></div><div className="service-info"><small>{service.number} · {service.category}</small><h3>{service.title}</h3><p>{service.text}</p><a href="#booking" onClick={() => setSelectedService(service.title)}>Book {service.title === "Eyebrow Threading" ? "threading" : service.title.toLowerCase()} <b>↗</b></a></div></article>)}</div></section>
        <section className="booking section" id="booking"><div className="booking-intro"><div className="section-kicker">RESERVE YOUR TIME</div><h2>Your next beauty moment <em>starts here.</em></h2><p>Choose a service, select an available date and time, and send your appointment request. Available slots are loaded from our appointment API.</p><div className="api-note"><b>Two-month appointment calendar</b><span>Select an available date to see its time slots. A request is confirmed only after appointment submission is accepted.</span></div></div>
          <form className="booking-form" onSubmit={handleSubmit}><h3>Book an appointment</h3><p className="form-sub">Please complete the details below. Email is optional.</p><div className="fields"><label>Full name *<input name="name" required maxLength="100" placeholder="Your full name" /></label><label>Phone number *<input name="phone" required maxLength="30" type="tel" placeholder="+65" /></label><label>Email address <input name="email" type="email" maxLength="160" placeholder="Optional" /></label><label>Service *<select name="service" required value={selectedService} onChange={(event) => setSelectedService(event.target.value)}><option value="">Choose a service</option>{services.map((service) => <option key={service.title}>{service.title}</option>)}</select></label></div>
            <div className="calendar-heading"><div><label htmlFor="monthPicker">Available appointments</label><span>{availabilityStatus}</span></div><input type="month" id="monthPicker" min={minMonth} max={maxMonth} value={month} onChange={(event) => { setMonth(event.target.value); loadMonth(event.target.value); }} /></div>
            <div className="calendar" aria-live="polite"><div className="calendar-grid">{["Su","Mo","Tu","We","Th","Fr","Sa"].map((day) => <span className="weekday" key={day}>{day}</span>)}{Array.from({ length: firstDay }).map((_, index) => <span key={`blank-${index}`} />)}{Array.from({ length: dayCount }, (_, index) => index + 1).map((day) => { const date = `${year}-${pad(mon)}-${pad(day)}`; const slots = availability[date] || []; return <button type="button" className={`day${slots.length ? " available" : ""}${date === chosenDate ? " selected" : ""}`} disabled={!slots.length} aria-label={`${date}${slots.length ? ", available" : ", unavailable"}`} key={date} onClick={() => { setChosenDate(date); setChosenTime(""); }}>{day}</button>; })}</div>{chosenDate && <div className="time-slots">{(availability[chosenDate] || []).map((time) => <button type="button" className={`time-slot${time === chosenTime ? " selected" : ""}`} key={time} onClick={() => setChosenTime(time)}>{time}</button>)}</div>}</div>
            <div className="selected-slot">{chosenDate && chosenTime ? `Selected: ${chosenDate} at ${chosenTime}` : chosenDate ? `Selected date: ${chosenDate}. Now choose a time.` : "Choose an available date, then select a time."}</div><label className="notes-label">Special requests (optional)<textarea name="notes" rows="2" maxLength="1000" placeholder="Let us know if you have any preferences" value={specialRequests} onChange={(event) => setSpecialRequests(event.target.value)} /></label><label className="consent"><input type="checkbox" required /> I agree that Belleza Vibes may contact me about this appointment.</label><button className="btn btn-gold submit-btn" type="submit" disabled={submitting}>{submitting ? "Submitting..." : "Submit appointment request"} <span>↗</span></button>{formMessage && <p className="form-message" role="status">{formMessage}</p>}</form>
        </section>
        <section className="about section" id="about"><img className="about-mark" src="/assets/saloninner.webp" alt="Inside Belleza Vibes salon, showing the styling chairs and beauty stations" /><div className="about-copy"><div className="section-kicker">ABOUT OUR SALON</div><h2>Beauty is personal.<br /><em>So is our care.</em></h2><p>Belleza Vibes is a place to pause, feel looked after and make time for yourself. From a refreshing facial to brow shaping, waxing or a soothing head oil massage, we listen to what you want and tailor each visit to your preferences.</p><p>Our goal is a warm, comfortable experience and a result that feels right for you, whether you are keeping to your usual routine or ready for a change.</p><a className="text-link" href="#services">Discover our services ↗</a></div></section>
        <section className="experience"><div className="section-kicker">THE BELLEZA VIBES EXPERIENCE</div><h2>Feel welcomed. Feel cared for.<br /><em>Feel like yourself.</em></h2><div className="benefits"><div><b><Sparkles /></b><h3>Personal attention</h3><p>We take time to understand what you want from every visit.</p></div><div><b><Star /></b><h3>Beauty essentials</h3><p>Facial, threading, waxing and head oil massage in one place.</p></div><div><b>♡</b><h3>A warm experience</h3><p>A friendly salon atmosphere where your comfort matters.</p></div></div></section>
        <section className="contact section" id="contact"><div className="section-kicker">CONNECT WITH US</div><h2>We would love to <em>hear from you.</em></h2><p className="contact-intro">Visit our salon at Midpoint Orchard, call us or send a WhatsApp message to enquire about our beauty services and appointments.</p><div className="contact-grid"><article className="contact-card"><div className="contact-icon"><MapPin /></div><h3>Visit Our Salon</h3><address>220 Orchard Road<br />#01-08 Midpoint Orchard<br />Singapore 238852</address><a className="contact-action" href="https://maps.app.goo.gl/3Ury8sccSBFwwBt3A" target="_blank" rel="noopener">Get directions <span>↗</span></a></article><article className="contact-card"><div className="contact-icon"><Phone /></div><h3>Call or WhatsApp</h3><p className="contact-number"><a href="tel:+6589973095">+65 8997 3095</a></p><a className="contact-action" href={WHATSAPP_URL} target="_blank" rel="noopener"><MessageCircle size={16} /> WhatsApp this number <span>↗</span></a><p className="contact-number second-number"><a href="tel:+6591069599">+65 9106 9599</a></p><a className="contact-action" href="https://wa.me/6591069599" target="_blank" rel="noopener"><MessageCircle size={16} /> WhatsApp this number <span>↗</span></a></article><article className="contact-card hours-card"><div className="contact-icon"><CalendarDays /></div><h3>Consultation Hours</h3><p className="hours-day">Monday - Saturday</p><p className="hours-time">11:00 AM - 8:00 PM</p><p className="hours-day">Sunday</p><p className="hours-time">11:00 AM - 6:00 PM</p><p className="hours-day closed-day">Public Holidays</p><p className="hours-closed">Closed</p></article></div><div className="contact-social"><a href={WHATSAPP_URL} aria-label="WhatsApp" target="_blank" rel="noopener"><SocialIcon network="whatsapp" /><span>WhatsApp</span></a><a href={FACEBOOK_URL} aria-label="Facebook" target="_blank" rel="noopener"><SocialIcon network="facebook" /><span>Facebook</span></a><a href="https://instagram.com/bellezavibes88" aria-label="Instagram" target="_blank" rel="noopener"><SocialIcon network="instagram" /><span>Instagram</span></a></div></section>
      </main>
      {showSuccessOverlay && <div className="success-overlay" role="presentation" onClick={() => setShowSuccessOverlay(false)}><section className="success-dialog" role="alertdialog" aria-modal="true" aria-labelledby="success-title" aria-describedby="success-description" onClick={(event) => event.stopPropagation()}><span className="success-icon" aria-hidden="true">✓</span><h2 id="success-title">Appointment submitted successfully</h2><p id="success-description">Thank you. Your appointment request has been received.</p><button className="btn btn-gold" type="button" onClick={() => setShowSuccessOverlay(false)}>Close</button></section></div>}
      <footer><div className="footer-brand">Belleza Vibes <span>✧</span></div><p>THREADING · WAXING · FACIAL · HAIR</p><small>© {today.getFullYear()} Belleza Vibes Beauty Salon. All rights reserved.</small></footer>
      <aside className="whatsapp-widget" aria-label="WhatsApp chat">
        {whatsAppChatOpen ? (
          <section className="whatsapp-chat" aria-labelledby="whatsapp-chat-title">
            <header className="whatsapp-chat-header">
              <SocialIcon network="whatsapp" />
              <div><h2 id="whatsapp-chat-title">Belleza Vibes</h2><p>Typically replies as soon as possible</p></div>
              <button type="button" className="whatsapp-chat-close" aria-label="Close WhatsApp chat" onClick={() => setWhatsAppChatOpen(false)}>×</button>
            </header>
            <div className="whatsapp-chat-body">
              <p className="whatsapp-chat-message">Hi there! Welcome to Belleza Vibes. How can we help you today?</p>
              <a className="whatsapp-chat-action" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} /> Chat on WhatsApp</a>
            </div>
          </section>
        ) : (
          <button type="button" className="whatsapp-chat-launcher" aria-label="Open WhatsApp chat" onClick={() => setWhatsAppChatOpen(true)}>
            <SocialIcon network="whatsapp" />
          </button>
        )}
      </aside>
    </>
  );
}
export default App;
