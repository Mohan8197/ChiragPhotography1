"use client";

import { useMemo, useState } from "react";

type Customer = {
  id: string;
  full_name: string;
  mobile: string;
  email: string | null;
  address: string | null;
};

type EventLine = {
  id: number;
  name: string;
  date: string;
  services: string[];
};

const eventOptions = [
  "Haldi",
  "Mehndi",
  "Sangeeth",
  "Reception",
  "Muhurtham",
  "Wedding",
  "Engagement",
  "Pre-wedding Shoot",
  "Birthday",
  "Baby Shower",
  "Corporate Event",
  "Other",
];

const serviceOptions = [
  "Conventional Photography",
  "Conventional HD Video",
  "Candid Photography",
  "4K Cinematic Video",
  "Drone Shoot",
  "LED Wall",
  "Pre-wedding Photo Shoot",
];

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!
  );

const formatDate = (value: string) => {
  if (!value) return "Date to be confirmed";
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

export function QuotationBuilder({ customers }: { customers: Customer[] }) {
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [quotationAmount, setQuotationAmount] = useState("");
  const [eventChoice, setEventChoice] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [events, setEvents] = useState<EventLine[]>([]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const selectedCustomer = useMemo(
    () => customers.find((customer) => customer.id === customerId),
    [customers, customerId]
  );

  function chooseCustomer(id: string) {
    setCustomerId(id);
    const customer = customers.find((item) => item.id === id);
    if (customer) {
      setCustomerName(customer.full_name);
      setCustomerMobile(customer.mobile || "");
      setCustomerEmail(customer.email || "");
    }
  }

  function addEvent() {
    if (!eventChoice) return;
    if (events.some((event) => event.name === eventChoice)) {
      setError(`${eventChoice} is already added. You can edit its date and services below.`);
      return;
    }
    setEvents((current) => [
      ...current,
      { id: Date.now(), name: eventChoice, date: eventDate, services: [...serviceOptions.slice(0, 4)] },
    ]);
    setEventChoice("");
    setEventDate("");
    setError("");
  }

  function updateEvent(id: number, changes: Partial<EventLine>) {
    setEvents((current) =>
      current.map((event) => (event.id === id ? { ...event, ...changes } : event))
    );
  }

  function toggleService(event: EventLine, service: string) {
    const services = event.services.includes(service)
      ? event.services.filter((item) => item !== service)
      : [...event.services, service];
    updateEvent(event.id, { services });
  }

  function generateQuotation() {
    const amount = Number(quotationAmount);
    if (!customerName.trim()) {
      setError("Enter the customer's name.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid quotation amount.");
      return;
    }
    if (!events.length) {
      setError("Add at least one event to the quotation.");
      return;
    }
    if (events.some((event) => !event.services.length)) {
      setError("Select at least one service for every event.");
      return;
    }

    const popup = window.open("", "_blank");
    if (!popup) {
      setError("Your browser blocked the quotation window. Allow pop-ups for this website and try again.");
      return;
    }

    const eventRows = events
      .map(
        (event, index) => `
          <section class="event">
            <div class="event-head">
              <span class="event-number">0${index + 1}</span>
              <div><h3>${escapeHtml(event.name)}</h3><p>${escapeHtml(formatDate(event.date))}</p></div>
            </div>
            <ul>${event.services.map((service) => `<li>${escapeHtml(service)}</li>`).join("")}</ul>
          </section>`
      )
      .join("");

    const documentHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Chirag Photography Quotation - ${escapeHtml(customerName)}</title>
<style>
  @page { size: A4; margin: 17mm 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #302820; background: #fff; font-family: Arial, Helvetica, sans-serif; }
  .topline { height: 8px; background: #302820; margin: -17mm -16mm 25px; }
  .brand { display:flex; justify-content:space-between; align-items:center; gap:20px; padding:16px 18px; background:#302820; color:#fff; }
  .brand-name { font-family: Georgia,serif; font-size:24px; letter-spacing:1px; }
  .brand-sub { margin-top:5px; color:#d7c29c; font-size:9px; letter-spacing:2px; text-transform:uppercase; }
  .contact { text-align:right; color:#eee5d7; font-size:9px; line-height:1.7; }
  .eyebrow { margin-top:30px; color:#a98750; font-size:9px; font-weight:bold; letter-spacing:2px; text-transform:uppercase; }
  h1 { margin:8px 0 5px; font-family:Georgia,serif; font-size:31px; font-weight:normal; }
  .subtitle { color:#77716a; font-size:11px; }
  .rule { height:1px; background:#c6a66a; margin:19px 0 22px; }
  .greeting { font-family:Georgia,serif; font-size:16px; margin-bottom:8px; }
  .intro { color:#5f5a53; font-size:10px; line-height:1.65; max-width:650px; }
  .details { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:22px 0; }
  .detail { padding:12px 14px; background:#f7f3ed; border-left:2px solid #c6a66a; }
  .label { color:#8b7658; font-size:8px; letter-spacing:1.5px; text-transform:uppercase; }
  .value { margin-top:5px; font-size:11px; font-weight:bold; }
  h2 { margin:24px 0 12px; font-family:Georgia,serif; font-size:21px; font-weight:normal; }
  .event { border:1px solid #e9e2d7; padding:13px 15px; margin:0 0 10px; break-inside:avoid; }
  .event-head { display:flex; align-items:center; gap:12px; }
  .event-number { display:grid; place-items:center; width:30px; height:30px; border-radius:50%; background:#705848; color:#fff; font-size:10px; }
  .event h3 { margin:0; font-size:12px; text-transform:uppercase; letter-spacing:1px; }
  .event-head p { margin:4px 0 0; color:#81796f; font-size:9px; }
  ul { display:flex; flex-wrap:wrap; gap:7px 22px; margin:12px 0 0 42px; padding:0; list-style:none; }
  li { position:relative; color:#5e5952; font-size:9px; }
  li:before { content:""; position:absolute; left:-10px; top:4px; width:4px; height:4px; border-radius:50%; background:#477b78; }
  .amount { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-top:20px; padding:16px 18px; background:#302820; color:#fff; break-before:page; page-break-before:always; break-inside:avoid; page-break-inside:avoid; -webkit-column-break-inside:avoid; }
  .amount > div { min-width:0; }
  .amount-value { white-space:nowrap; }
  .amount-label { color:#d7c29c; font-size:9px; letter-spacing:1.5px; text-transform:uppercase; }
  .amount-value { font-family:Georgia,serif; font-size:23px; }
  .notes { margin-top:18px; padding:12px 14px; background:#f7f3ed; color:#655f57; font-size:9px; line-height:1.6; white-space:pre-wrap; }
  .closing { margin-top:25px; font-family:Georgia,serif; font-size:15px; }
  footer { margin-top:28px; padding-top:12px; border-top:1px solid #ded6ca; color:#81796f; font-size:8px; line-height:1.7; text-align:center; }
  .terms { margin-top:18px; color:#77716a; font-size:8px; line-height:1.6; }
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .amount { break-before:page !important; page-break-before:always !important; break-inside:avoid !important; page-break-inside:avoid !important; }
    .event, .detail, .notes, footer { break-inside:avoid; page-break-inside:avoid; }
  }
</style>
</head>
<body>
<div class="topline"></div>
<header class="brand">
  <div><div class="brand-name">CHIRAG PHOTOGRAPHY</div><div class="brand-sub">Wedding Photography &amp; Cinematic Films</div></div>
  <div class="contact">1st Main, Swapna Layout, Abbigere<br>Bengaluru, Karnataka 560060<br>9036343493 · 9480549929<br>chiragphotography.co.in</div>
</header>
<div class="eyebrow">Personalised wedding photography proposal</div>
<h1>A celebration,<br>beautifully remembered.</h1>
<div class="subtitle">Prepared for ${escapeHtml(customerName.trim())}</div>
<div class="rule"></div>
<div class="greeting">Hello ${escapeHtml(customerName.trim())},</div>
<p class="intro">Congratulations on your upcoming celebration! We would be delighted to be part of your special day. At Chirag Photography, we combine thoughtful traditional coverage, natural candid storytelling and cinematic filmmaking to preserve the people, emotions and details that make your celebration unique. Your photographs and films are carefully selected and professionally edited, creating memories you can revisit and share for years to come.</p>
<div class="details">
  <div class="detail"><div class="label">Customer</div><div class="value">${escapeHtml(customerName.trim())}</div></div>
  <div class="detail"><div class="label">Contact</div><div class="value">${escapeHtml(customerMobile.trim() || "Not provided")}</div></div>
  ${customerEmail.trim() ? `<div class="detail"><div class="label">Email</div><div class="value">${escapeHtml(customerEmail.trim())}</div></div>` : ""}
  <div class="detail"><div class="label">Proposal date</div><div class="value">${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</div></div>
</div>
<h2>Event coverage &amp; selected services</h2>
${eventRows}
<div class="amount"><div><div class="amount-label">Total quotation amount</div><div style="font-size:9px;color:#eee5d7;margin-top:5px">As discussed for the selected coverage</div></div><div class="amount-value">${escapeHtml(money(amount))}</div></div>
${notes.trim() ? `<div class="notes"><b>Additional notes</b><br>${escapeHtml(notes.trim())}</div>` : ""}
<div class="closing">We look forward to capturing your celebration.</div>
<div class="terms">Final event timings and coverage schedule will be coordinated with the client before the event. Drone coverage, where selected, is subject to venue permissions, local regulations and weather conditions. Any additional requirements can be discussed and confirmed separately.</div>
<footer><b>CHIRAG PHOTOGRAPHY</b><br>1st Main, Swapna Layout, Abbigere, Bengaluru, Karnataka 560060<br>9036343493 · 9480549929 · chiragphotography.co.in<br><br>Thank you for considering Chirag Photography.</footer>
<script>window.onload = () => { window.focus(); setTimeout(() => window.print(), 450); };</script>
</body></html>`;

    popup.document.open();
    popup.document.write(documentHtml);
    popup.document.close();
    setError("");
  }

  return (
    <section className="space-y-6">
      <div className="border border-[#e6e1d8] bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-[9px] font-semibold uppercase tracking-[.2em] text-[#9b8059]">Chirag Photography / Documents</div>
            <h2 className="mt-2 font-serif text-3xl">Create a quotation</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#827c72]">
              Prepare a customer-specific quotation with selected event coverage and a total amount. Generate a print-ready PDF in your studio branding.
            </p>
          </div>
          <div className="border border-[#e6e1d8] bg-[#f7f3ed] px-4 py-3 text-xs text-[#705848]">PDF quotation</div>
        </div>

        {error && <div className="mt-5 border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm sm:col-span-2">
            Select existing customer (optional)
            <select className="mt-1 w-full border border-[#ded8ce] bg-white px-3 py-3 text-sm" value={customerId} onChange={(event) => chooseCustomer(event.target.value)}>
              <option value="">Enter a new customer below</option>
              {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.full_name} — {customer.mobile}</option>)}
            </select>
          </label>
          <label className="block text-sm">
            Customer name *
            <input className="mt-1 w-full border border-[#ded8ce] px-3 py-3 text-sm" value={customerName} onChange={(event) => { setCustomerName(event.target.value); setCustomerId(""); }} placeholder="Enter customer name" />
          </label>
          <label className="block text-sm">
            Mobile number
            <input className="mt-1 w-full border border-[#ded8ce] px-3 py-3 text-sm" value={customerMobile} onChange={(event) => setCustomerMobile(event.target.value)} placeholder="Customer contact number" />
          </label>
          <label className="block text-sm sm:col-span-2">
            Email address
            <input type="email" className="mt-1 w-full border border-[#ded8ce] px-3 py-3 text-sm" value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} placeholder="Optional" />
          </label>
        </div>

        <div className="mt-7 border-t border-[#eee9e1] pt-6">
          <h3 className="font-serif text-xl">Select event functions</h3>
          <p className="mt-1 text-xs text-[#827c72]">Add as many functions as this customer requires. You can choose services separately for each function.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label className="block text-sm">
              Event / function
              <select className="mt-1 w-full border border-[#ded8ce] bg-white px-3 py-3 text-sm" value={eventChoice} onChange={(event) => setEventChoice(event.target.value)}>
                <option value="">Choose an event</option>
                {eventOptions.map((event) => <option key={event} value={event}>{event}</option>)}
              </select>
            </label>
            <label className="block text-sm">
              Event date (optional)
              <input type="date" className="mt-1 w-full border border-[#ded8ce] px-3 py-3 text-sm" value={eventDate} onChange={(event) => setEventDate(event.target.value)} />
            </label>
            <button type="button" onClick={addEvent} disabled={!eventChoice} className="bg-[#292a25] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white disabled:opacity-40">+ Add event</button>
          </div>

          <div className="mt-5 space-y-4">
            {events.map((event) => (
              <div key={event.id} className="border border-[#e6e1d8] bg-[#fbfaf7] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h4 className="font-serif text-xl">{event.name}</h4>
                  <button type="button" onClick={() => setEvents((current) => current.filter((item) => item.id !== event.id))} className="text-xs text-red-700 underline">Remove</button>
                </div>
                <label className="mt-3 block max-w-xs text-xs text-[#827c72]">Event date
                  <input type="date" className="mt-1 w-full border border-[#ded8ce] bg-white px-3 py-2 text-sm text-[#292a25]" value={event.date} onChange={(e) => updateEvent(event.id, { date: e.target.value })} />
                </label>
                <div className="mt-4 text-[10px] font-semibold uppercase tracking-[.15em] text-[#8b7658]">Photography & production services</div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {serviceOptions.map((service) => (
                    <label key={service} className="flex items-center gap-2 text-xs text-[#625f58]">
                      <input type="checkbox" checked={event.services.includes(service)} onChange={() => toggleService(event, service)} className="accent-[#705848]" />
                      {service}
                    </label>
                  ))}
                </div>
              </div>
            ))}
            {!events.length && <div className="border border-dashed border-[#d9d1c5] p-6 text-center text-sm text-[#91897e]">No events added yet. Choose Haldi, Reception, Muhurtham or another function above.</div>}
          </div>
        </div>

        <div className="mt-7 grid gap-4 border-t border-[#eee9e1] pt-6 sm:grid-cols-2">
          <label className="block text-sm">
            Total quotation amount (₹) *
            <input type="number" min="1" step="1" className="mt-1 w-full border border-[#ded8ce] px-3 py-3 text-sm" value={quotationAmount} onChange={(event) => setQuotationAmount(event.target.value)} placeholder="Enter total amount" />
          </label>
          <label className="block text-sm">
            Additional notes (optional)
            <input className="mt-1 w-full border border-[#ded8ce] px-3 py-3 text-sm" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Any special instructions" />
          </label>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-xl text-xs leading-5 text-[#827c72]">Generate opens a print-ready quotation. In the print window, choose “Save as PDF” to download the PDF file.</p>
          <button type="button" onClick={generateQuotation} className="bg-[#292a25] px-6 py-4 text-xs font-semibold uppercase tracking-[.16em] text-white transition hover:bg-[#705848]">Generate quotation PDF ↗</button>
        </div>
      </div>
    </section>
  );
}
