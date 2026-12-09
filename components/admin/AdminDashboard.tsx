
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Customer = {
  id: string;
  full_name: string;
  mobile: string;
  email: string | null;
  address: string | null;
  notes: string | null;
};

type Project = {
  id: string;
  customer_id: string;
  project_name: string;
  event_type: string | null;
  package_name: string | null;
  total_amount: number;
  status: string;
  notes: string | null;
  customer_name?: string;
};

type StudioEvent = {
  id: string;
  project_id: string;
  event_name: string;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  venue: string | null;
  reporting_time: string | null;
  project_name?: string;
  customer_name?: string;
};

type Payment = {
  id: string;
  project_id: string;
  amount: number;
  payment_method: string | null;
  transaction_reference: string | null;
  payment_date: string | null;
  notes: string | null;
};

type Expense = {
  id: string;
  project_id: string | null;
  expense_name: string;
  amount: number;
  expense_date: string | null;
  notes: string | null;
};

type Profile = {
  id: string;
  full_name: string;
  mobile: string | null;
  role: string;
  customer_id: string | null;
};

type Assignment = {
  id: string;
  event_id: string;
  staff_id: string;
  assignment_role: string | null;
  payment_amount: number;
  status: string;
};

type LocalGalleryMedia = {
  id: string;
  name: string;
  kind: "photo" | "video";
  dataUrl: string;
  album: string;
};

const nav = [
  ["Overview", "◫"],
  ["Customers", "♙"],
  ["Projects & events", "▣"],
  ["Enquiries", "✉"],
  ["Quotations", "▤"],
  ["Payments", "₹"],
  ["Expenses", "−"],
  ["Team & assignments", "♧"],
  ["Calendar", "▦"],
  ["Galleries", "▧"],
  ["Reports", "▥"],
  ["Settings", "⚙"],
];

const statuses = [
  "enquiry",
  "quoted",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
];

const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n || 0);

const today = () => new Date().toISOString().slice(0, 10);

const inputClass =
  "mt-1 w-full border border-[#ded8ce] bg-white px-3 py-3 text-sm outline-none focus:border-[#8b7658]";

const buttonClass =
  "bg-[#292a25] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-white disabled:opacity-50";

export function AdminDashboard() {
  const router = useRouter();
  const [active, setActive] = useState("Overview");
  const [loading, setLoading] = useState(true);
  const [accessChecking, setAccessChecking] = useState(true);
  const [accessMessage, setAccessMessage] = useState("");
  const [error, setError] = useState("");

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [events, setEvents] = useState<StudioEvent[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [quotationCustomer, setQuotationCustomer] = useState("");
  const [quotationCustomerName, setQuotationCustomerName] = useState("");
  const [quotationAmount, setQuotationAmount] = useState("");
  const [quotationEvents, setQuotationEvents] = useState<string[]>([]);
  const quotationServiceOptions = [
    { name: "Conventional photography", defaultQty: "1" },
    { name: "Conventional HD video", defaultQty: "1" },
    { name: "Candid photography", defaultQty: "1" },
    { name: "4K cinematic video", defaultQty: "1" },
    { name: "Drone shoot", defaultQty: "1" },
    { name: "6×8 size LED wall", defaultQty: "1" },
  ];
  const [quotationServicesByEvent, setQuotationServicesByEvent] = useState<Record<string, Record<string, string>>>({});
  const [quotationDate, setQuotationDate] = useState(today());
  const [quotationVenue, setQuotationVenue] = useState("");

  const [customerForm, setCustomerForm] = useState(false);
  const [projectForm, setProjectForm] = useState(false);
  const [paymentForm, setPaymentForm] = useState(false);
  const [expenseForm, setExpenseForm] = useState(false);
  const [assignmentForm, setAssignmentForm] = useState(false);
  const [staffForm, setStaffForm] = useState(false);
  const [staffFullName, setStaffFullName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffMobile, setStaffMobile] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffRole, setStaffRole] = useState("photographer");

  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");

  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [projectName, setProjectName] = useState("");
  const [eventType, setEventType] = useState("Wedding");
  const [packageName, setPackageName] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [projectStatus, setProjectStatus] = useState("enquiry");
  const [projectNotes, setProjectNotes] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("");
  const [venue, setVenue] = useState("");

  const [paymentProject, setPaymentProject] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentDate, setPaymentDate] = useState(today());
  const [paymentNotes, setPaymentNotes] = useState("");

  const [expenseName, setExpenseName] = useState("");
  const [expenseProject, setExpenseProject] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(today());
  const [expenseNotes, setExpenseNotes] = useState("");

  const [assignmentEvent, setAssignmentEvent] = useState("");
  const [assignmentStaff, setAssignmentStaff] = useState("");
  const [assignmentRole, setAssignmentRole] = useState("Photographer");
  const [assignmentPayment, setAssignmentPayment] = useState("");

  const [gallerySearch, setGallerySearch] = useState("");
  const [galleryFilter, setGalleryFilter] = useState("All");
  const [galleryCreateOpen, setGalleryCreateOpen] = useState(false);
  const [galleryTitle, setGalleryTitle] = useState("");
  const [galleryCustomer, setGalleryCustomer] = useState("");
  const [galleryEventType, setGalleryEventType] = useState("Wedding");
  const [galleryEventDate, setGalleryEventDate] = useState(today());
  const [galleryVenue, setGalleryVenue] = useState("");
  const [galleryStatus, setGalleryStatus] = useState("Draft");
  const [galleryProjectId, setGalleryProjectId] = useState("");
  const [galleryCoverName, setGalleryCoverName] = useState("");
  const [galleryPreview, setGalleryPreview] = useState<{ title: string; customer: string; eventType: string; date: string; venue: string; status: string; photos: number; videos: number } | null>(null);
  const [gallerySettings, setGallerySettings] = useState<{ id: string; title: string; customer: string } | null>(null);
  const [galleryAccess, setGalleryAccess] = useState("Private link");
  const [galleryPasswordEnabled, setGalleryPasswordEnabled] = useState(true);
  const [galleryAllowDownloads, setGalleryAllowDownloads] = useState(true);
  const [galleryNotice, setGalleryNotice] = useState("");
  const [mediaGalleryId, setMediaGalleryId] = useState("");
  const [aiDiscoveryEnabled, setAiDiscoveryEnabled] = useState(false);
  const [galleryMedia, setGalleryMedia] = useState<LocalGalleryMedia[]>([]);
  const [pendingGalleryMedia, setPendingGalleryMedia] = useState<LocalGalleryMedia[]>([]);
  const [mediaAlbum, setMediaAlbum] = useState("Highlights");
  const [newMediaAlbum, setNewMediaAlbum] = useState("");
  const [mediaAlbumFilter, setMediaAlbumFilter] = useState("All");
  const [mediaNotice, setMediaNotice] = useState("");
  const [mediaBusy, setMediaBusy] = useState(false);
  const [mediaAlbums, setMediaAlbums] = useState(["Highlights", "Haldi", "Mehndi", "Sangeeth", "Wedding", "Reception"]);
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);
  const [albumRenameFrom, setAlbumRenameFrom] = useState("");
  const [albumRenameTo, setAlbumRenameTo] = useState("");
  const [bulkMoveAlbum, setBulkMoveAlbum] = useState("Highlights");
  const [galleryItems, setGalleryItems] = useState([
    { id: "sample-1", title: "Prajwal Wedding", customer: "Prajwal", eventType: "Wedding", date: "2026-11-22", venue: "Bengaluru", status: "Published", photos: 248, videos: 12 },
    { id: "sample-2", title: "Rahul Engagement", customer: "Rahul", eventType: "Engagement", date: "2026-11-18", venue: "Bengaluru", status: "Draft", photos: 0, videos: 0 },
    { id: "sample-3", title: "Kiran Haldi", customer: "Kiran", eventType: "Haldi", date: "2026-11-12", venue: "Bengaluru", status: "Published", photos: 186, videos: 8 },
  ]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const results = await Promise.all([
      supabase
        .from("customers")
        .select("id,full_name,mobile,email,address,notes")
        .order("created_at", { ascending: false }),
      supabase
        .from("projects")
        .select(
          "id,customer_id,project_name,event_type,package_name,total_amount,status,notes"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("events")
        .select(
          "id,project_id,event_name,event_date,start_time,end_time,venue,reporting_time"
        )
        .order("event_date", { ascending: true }),
      supabase
        .from("payments")
        .select(
          "id,project_id,amount,payment_method,transaction_reference,payment_date,notes"
        )
        .order("payment_date", { ascending: false }),
      supabase
        .from("expenses")
        .select("id,project_id,expense_name,amount,expense_date,notes")
        .order("expense_date", { ascending: false }),
      supabase
        .from("profiles")
        .select("id,full_name,mobile,role,customer_id")
        .order("full_name"),
      supabase
        .from("staff_assignments")
        .select(
          "id,event_id,staff_id,assignment_role,payment_amount,status"
        ),
    ]);

    const labels = [
      "Customers",
      "Projects",
      "Events",
      "Payments",
      "Expenses",
      "Profiles",
      "Staff assignments",
    ];

    const failed = results.find((r) => r.error);

    if (failed?.error) {
      const index = results.findIndex((r) => r === failed);
      setError(`${labels[index]}: ${failed.error.message}`);
    }

    const [
      customerResult,
      projectResult,
      eventResult,
      paymentResult,
      expenseResult,
      profileResult,
      assignmentResult,
    ] = results;

    const customerRows = (customerResult.data ?? []) as Customer[];
    const projectRows = (projectResult.data ?? []).map((p) => ({
      ...p,
      total_amount: Number(p.total_amount ?? 0),
      customer_name:
        customerRows.find((c) => c.id === p.customer_id)?.full_name ?? "",
    })) as Project[];

    setCustomers(customerRows);
    setProjects(projectRows);
    setEvents((eventResult.data ?? []) as StudioEvent[]);
    setPayments(
      (paymentResult.data ?? []).map((p) => ({
        ...p,
        amount: Number(p.amount ?? 0),
      })) as Payment[]
    );
    setExpenses(
      (expenseResult.data ?? []).map((e) => ({
        ...e,
        amount: Number(e.amount ?? 0),
      })) as Expense[]
    );
    setProfiles((profileResult.data ?? []) as Profile[]);
    setAssignments(
      (assignmentResult.data ?? []).map((a) => ({
        ...a,
        payment_amount: Number(a.payment_amount ?? 0),
      })) as Assignment[]
    );

    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;

    async function verifyAdminAccess() {
      const { data: userData, error: userError } = await supabase.auth.getUser();

      if (userError || !userData.user) {
        router.replace("/admin/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userData.user.id)
        .maybeSingle();

      if (profileError || !profile || !["owner", "admin"].includes(profile.role)) {
        await supabase.auth.signOut();
        if (active) {
          setAccessMessage("This account is not authorised to access the studio dashboard.");
          setAccessChecking(false);
        }
        return;
      }

      if (active) {
        setAccessChecking(false);
        loadData();
      }
    }

    verifyAdminAccess();

    return () => {
      active = false;
    };
  }, [loadData, router]);

  const receivedByProject = useMemo(() => {
    const map = new Map<string, number>();
    payments.forEach((p) =>
      map.set(p.project_id, (map.get(p.project_id) ?? 0) + p.amount)
    );
    return map;
  }, [payments]);

  const totalBooking = projects.reduce(
    (sum, p) => sum + p.total_amount,
    0
  );
  const totalReceived = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const outstanding = projects.reduce(
    (sum, p) =>
      sum + Math.max(p.total_amount - (receivedByProject.get(p.id) ?? 0), 0),
    0
  );
  const profit = totalReceived - totalExpenses;

  const projectFor = (id: string) =>
    projects.find((p) => p.id === id);

  const customerFor = (id: string) =>
    customers.find((c) => c.id === id);

  const eventFor = (id: string) =>
    events.find((e) => e.id === id);

  const staffFor = (id: string) =>
    profiles.find((p) => p.id === id);

  function resetForms() {
    setCustomerName("");
    setCustomerMobile("");
    setCustomerEmail("");
    setCustomerAddress("");
    setCustomerNotes("");
    setSelectedCustomer("");
    setProjectName("");
    setEventType("Wedding");
    setPackageName("");
    setTotalAmount("");
    setProjectStatus("enquiry");
    setProjectNotes("");
    setEventDate("");
    setStartTime("09:00");
    setEndTime("");
    setVenue("");
    setPaymentProject("");
    setPaymentAmount("");
    setPaymentMethod("UPI");
    setPaymentReference("");
    setPaymentDate(today());
    setPaymentNotes("");
    setExpenseName("");
    setExpenseProject("");
    setExpenseAmount("");
    setExpenseDate(today());
    setExpenseNotes("");
    setAssignmentEvent("");
    setAssignmentStaff("");
    setAssignmentRole("Photographer");
    setAssignmentPayment("");
  }

  function generateQuotation() {
    const customerName = quotationCustomerName.trim();
    const amount = Number(quotationAmount);
    if (!customerName || !Number.isFinite(amount) || amount <= 0 || quotationEvents.length === 0) {
      setError("Enter the customer name, a valid amount and select at least one event.");
      return;
    }
    const escapeHtml = (value: string) =>
      value.replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
      })[char] ?? char);
    const name = escapeHtml(customerName);
    const phone = "—";
    const email = "—";
    const venueText = escapeHtml(quotationVenue.trim() || "To be confirmed");
    const dateLabel = new Date(`${quotationDate}T12:00:00`).toLocaleDateString("en-IN", {
      day: "numeric", month: "long", year: "numeric",
    });
    const formattedAmount = money(amount);
    const eventCards = quotationEvents.map((event, index) => {
      const services = quotationServiceOptions
        .map((service) => ({ name: service.name, qty: quotationServicesByEvent[event]?.[service.name] || "" }))
        .filter((service) => Number(service.qty) > 0);
      const rows = services.map((service) => `<li><span>${escapeHtml(service.name)}</span><b>${escapeHtml(service.qty)}</b></li>`).join("");
      return `<article class="event-card"><div class="event-heading"><span class="event-index">${String(index + 1).padStart(2, "0")}</span><h3>${escapeHtml(event)}</h3></div><ul class="service-lines">${rows || "<li><span>No services selected</span></li>"}</ul></article>`;
    }).join("");
    const workImages = [1, 2, 3, 4, 5, 6].map((n) =>
      `<img src="/images/chirag-${String(n).padStart(2, "0")}.jpg" alt="Chirag Photography portfolio image">`
    ).join("");
    const popup = window.open("", "_blank", "width=1000,height=1100");
    if (!popup) {
      setError("Your browser blocked the quotation window. Allow pop-ups for this website and try again.");
      return;
    }
    popup.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8">
      <title>Chirag Photography - ${name} - Quotation</title>
      <style>
      @page{size:A4;margin:0}*{box-sizing:border-box}
      html,body{margin:0;padding:0;background:#ddd8cf;color:#302b26;font-family:Arial,Helvetica,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      .page{width:210mm;height:297mm;position:relative;overflow:hidden;margin:0 auto 12px;padding:16mm 16mm 18mm;background:#f7f4ed;page-break-after:always;break-after:page}
      .page:last-child{page-break-after:auto;break-after:auto}
      .topline{position:absolute;left:0;top:0;width:100%;height:3mm;background:#30251f}
      .brand{margin:0 0 17mm;background:#30251f;color:#fff;padding:9mm;display:flex;align-items:center;gap:7mm;min-height:42mm}
      .camera{width:27mm;height:24mm;border:1.2mm solid #b99a62;border-radius:5mm;position:relative;flex:none}
      .camera:before{content:"";position:absolute;width:10mm;height:10mm;border:1mm solid #b99a62;border-radius:50%;left:7.5mm;top:5mm}
      .camera:after{content:"";position:absolute;width:7mm;height:3mm;background:#b99a62;left:4mm;top:-3mm;border-radius:2mm}
      .brand h1{font-size:23px;letter-spacing:1px;margin:0 0 4px;color:#fff}
      .brand .sub{font-size:9px;letter-spacing:1.4px;color:#d7c9ad;text-transform:uppercase}
      .brand .contact{font-size:8px;line-height:1.8;color:#e4ddd1;margin-top:7px}
      .eyebrow{font-size:9px;font-weight:bold;letter-spacing:1.6px;text-transform:uppercase;color:#a78b56}
      .headline{font-size:34px;line-height:1.12;margin:8px 0 9px;max-width:145mm}
      .muted{color:#777067;font-size:11px;line-height:1.7}
      .rule{border:0;border-top:1px solid #bca77f;margin:6mm 0}
      .hello{font-size:12px;line-height:1.75;margin:8mm 0 4mm}
      .serif{font-family:Georgia,'Times New Roman',serif}
      .section-title{font-size:25px;margin:2mm 0 5mm}
      .body-copy{font-size:10.5px;line-height:1.75;color:#49443e}
      .feature-title{font-size:18px;margin:3mm 0}
      .feature-grid{display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin-top:7mm}
      .feature{border-top:1px solid #c7b995;padding:4mm 1mm}
      .feature b{font-size:9px;letter-spacing:1px;color:#9b8050;text-transform:uppercase}
      .feature p{font-size:10px;line-height:1.6;margin:2mm 0;color:#5c554d}
      .footer{position:absolute;left:16mm;right:16mm;bottom:8mm;border-top:1px solid #d5cfc3;padding-top:3mm;display:flex;justify-content:space-between;color:#777067;font-size:8px;letter-spacing:.5px}
      .portfolio-grid{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,48mm);gap:3mm;margin-top:20mm;background:#fff;padding:3mm;border-radius:4mm}
      .portfolio-grid img{width:100%;height:100%;object-fit:cover;border-radius:1mm}
      .portfolio-grid img:first-child{grid-row:span 2}
      .portfolio-grid img:last-child{grid-column:span 2;height:45mm}
      .caption{text-align:center;font-size:9px;color:#81796f;margin-top:4mm}
      .client-strip{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin:7mm 0}
      .client-cell{background:#eee9df;padding:4mm 5mm}
      .client-cell small{display:block;color:#9b8050;font-size:8px;letter-spacing:1.2px;text-transform:uppercase}
      .client-cell strong{display:block;font-size:11px;margin-top:2mm;overflow-wrap:anywhere}
      .event-list{display:grid;gap:4mm;margin-top:8mm}
      .event-card{background:#fff;border-radius:3mm;padding:5mm 6mm;break-inside:avoid;margin-bottom:4mm}
      .event-heading{display:flex;align-items:center;gap:4mm;margin-bottom:3mm}
      .event-index{background:#5a4437;color:#fff;border-radius:20px;padding:2.5mm 4mm;font-size:9px;min-width:17mm;text-align:center}
      .event-card h3{font-size:12px;margin:0;text-transform:uppercase}
      .service-lines{list-style:none;padding:0;margin:0}
      .service-lines li{display:flex;justify-content:space-between;gap:8mm;font-size:9px;line-height:1.65;color:#514b44}
      .service-lines li b{min-width:8mm;text-align:right;color:#5a4437}
      .amount-box{background:#30251f;color:#fff;border-radius:3mm;padding:7mm;margin-top:8mm;display:flex;align-items:center;justify-content:space-between}
      .amount-box small{display:block;color:#d7c9ad;text-transform:uppercase;letter-spacing:1.2px;font-size:8px}
      .amount-box strong{font-family:Georgia,serif;font-size:24px;color:#e5d3aa}
      .note-box{background:#5a4437;color:#fff;border-radius:3mm;padding:5mm;font-size:9px;line-height:1.6;margin-top:8mm}
      .deliver-grid{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-top:8mm}
      .deliver{background:#fff;border-radius:3mm;padding:5mm;min-height:35mm}
      .deliver h3{font-size:9px;color:#a78b56;text-transform:uppercase;letter-spacing:1px;margin:0 0 3mm}
      .deliver p{font-size:9px;line-height:1.7;margin:0;color:#5d574f}
      .terms{margin-top:8mm}
      .terms h3{font-size:17px;margin:0 0 4mm}
      .terms ol{padding:0;list-style:none;counter-reset:terms;margin:0}
      .terms li{counter-increment:terms;display:flex;gap:4mm;font-size:8.5px;line-height:1.55;color:#6c655d;margin:0 0 2mm}
      .terms li:before{content:counter(terms,decimal-leading-zero);color:#a78b56;font-weight:bold}
      .closing{position:absolute;left:16mm;right:16mm;bottom:18mm;background:#30251f;color:#fff;padding:7mm;border-radius:3mm}
      .closing b{display:block;color:#d7c9ad;font-size:9px;letter-spacing:1px;margin-bottom:3mm}
      @media screen{.page{box-shadow:0 5px 22px #777}}
      @media print{html,body{background:#fff}.page{margin:0;box-shadow:none}}
      </style></head><body>
      <section class="page"><div class="topline"></div>
        <header class="brand"><div class="camera"></div><div><h1>CHIRAG PHOTOGRAPHY</h1><div class="sub">Wedding Photography &amp; Cinematic Films</div>
        <div class="contact">1st Main, Swapna Layout, Abbigere, Bengaluru, Karnataka 560060<br>9036343493&nbsp; | &nbsp;9480549929&nbsp; | &nbsp;chiragphotography.co.in</div></div></header>
        <div class="eyebrow">A personalized photography proposal</div>
        <h2 class="headline">A celebration,<br>beautifully remembered.</h2>
        <div class="muted">Prepared for ${name} &nbsp;•&nbsp; ${dateLabel}</div><hr class="rule">
        <p class="hello">Hello ${name},</p>
        <p class="body-copy">Thank you for considering Chirag Photography for your special celebration. We are delighted to be part of your occasion. Our team is dedicated to capturing every moment with care, creativity and attention to detail — preserving your memories beautifully for years to come.</p>
        <p class="serif" style="font-size:15px;line-height:1.5;color:#5a4437">Established in 2015, Chirag Photography has become a premier choice for timeless wedding and event photography.</p>
        <p class="body-copy">Based on the event coverage you have selected, please find your personalized quotation and photography experience in the following pages.</p>
        <div style="margin-top:9mm"><div class="eyebrow">The Chirag Photography experience</div><h3 class="feature-title">Every frame tells part of your story.</h3>
        <p class="body-copy">We believe photography is about preserving joy, emotions, traditions and people. Our approach brings together elegant traditional photography, natural candid moments and cinematic films to tell the complete story of your day.</p>
        <div class="feature-grid"><div class="feature"><b>Thoughtful coverage</b><p>Important rituals, family portraits and meaningful details.</p></div><div class="feature"><b>Creative storytelling</b><p>Natural candid moments and cinematic visual narratives.</p></div><div class="feature"><b>Careful delivery</b><p>Professionally curated photographs and films.</p></div><div class="feature"><b>Personal attention</b><p>A considered experience for you and your guests.</p></div></div></div>
        <div class="footer"><span>CHIRAG PHOTOGRAPHY&nbsp; • &nbsp;chiragphotography.co.in</span><span>WELCOME&nbsp; | &nbsp;01</span></div>
      </section>
      <section class="page"><div class="topline"></div><div class="eyebrow">Chirag Photography / selected work</div><h2 class="section-title">A glimpse of our work</h2><hr class="rule">
        <div class="portfolio-grid">${workImages}</div><div class="caption">Selected portfolio photographs</div>
        <div class="footer"><span>CHIRAG PHOTOGRAPHY&nbsp; • &nbsp;chiragphotography.co.in</span><span>PORTFOLIO&nbsp; | &nbsp;02</span></div>
      </section>
      <section class="page"><div class="topline"></div><div class="eyebrow">01 / event-wise coverage</div><h2 class="section-title">Quotation summary</h2><hr class="rule">
        <p class="body-copy">Coverage plan prepared for the celebration details shared with us.</p>
        <div class="client-strip"><div class="client-cell"><small>Prepared for</small><strong>${name}</strong></div><div class="client-cell"><small>Quotation date</small><strong>${dateLabel}</strong></div>
        <div class="client-cell"><small>Contact number</small><strong>${phone}</strong></div><div class="client-cell"><small>Venue</small><strong>${venueText}</strong></div></div>
        <div class="event-list">${eventCards}</div>
        <div class="footer"><span>CHIRAG PHOTOGRAPHY&nbsp; • &nbsp;chiragphotography.co.in</span><span>EVENT COVERAGE&nbsp; | &nbsp;03</span></div>
      </section>
      <section class="page"><div class="topline"></div><div class="eyebrow">02 / quotation investment</div><h2 class="section-title">Your photography investment</h2><hr class="rule">
        <p class="body-copy">A complete quotation for the event coverage and services selected above.</p>
        <div class="client-strip"><div class="client-cell"><small>Prepared for</small><strong>${name}</strong></div><div class="client-cell"><small>Venue</small><strong>${venueText}</strong></div></div>
        <div class="amount-box" style="margin-top:18mm;padding:12mm"><div><small>Total quotation amount</small><span style="display:block;font-size:10px;color:#e4ddd1;margin-top:3mm">As per selected event coverage</span></div><strong style="font-size:30px;white-space:nowrap">${formattedAmount}</strong></div>
        <div class="note-box">Production note<br>Drone coverage, where requested, is subject to venue permissions, local regulations and weather conditions.</div>
        <div style="margin-top:18mm;padding:8mm;border:1px solid #c7b995;background:#fff"><div class="eyebrow">A note from our team</div><p class="serif" style="font-size:17px;line-height:1.6;color:#5a4437;margin:4mm 0 0">We look forward to capturing your celebration with care, creativity and attention to every meaningful detail.</p></div>
        <div class="footer"><span>CHIRAG PHOTOGRAPHY&nbsp; • &nbsp;chiragphotography.co.in</span><span>INVESTMENT&nbsp; | &nbsp;04</span></div>
      </section>
      <section class="page"><div class="topline"></div><div class="eyebrow">03 / FINAL WEDDING OUTPUT</div><h2 class="section-title">Your wedding collection</h2><hr class="rule">
        <div class="deliver-grid">
          <div class="deliver"><h3>PHOTOGRAPHY</h3><p>• Photos soft copy<br>• Approximately 100 edited candid pictures<br>• 2 albums · 40 sheets each, approximately 250 photos per album</p></div>
          <div class="deliver"><h3>VIDEO &amp; CINEMATIC</h3><p>• HD video output — 1080p<br>• 4K cinematic teaser · approximately 1 minute<br>• 1 cinematic film · approximately 4 minutes<br>• 4 reels<br>• 30 Instagram posts</p></div>
          <div class="deliver"><h3>ADDITIONAL OUTPUT</h3><p>• 2 pen drives<br>• 2 photo frames — 12 × 18 inches</p></div>
          <div class="deliver"><h3>PRE-WEDDING PHOTO SHOOT</h3><p>• Photo shoot from 6:00 AM to 3:00 PM on a half day</p></div>
        </div>
        <div class="terms"><h3>Terms &amp; conditions</h3><ol>
          <li>Soft copies of photos will be available within 10 working days from the event date.</li>
          <li>Extra charges will be applicable for additional album sheets.</li>
          <li>Clients must provide a detailed event list in advance.</li>
          <li>Albums will be delivered within 20 days after photo selection.</li>
          <li>Payment terms: 50% advance at booking, 40% on or before the next day of the event, and 10% before album printing.</li>
          <li>Quote is not inclusive of GST; 18% GST will be charged on the agreed quote.</li>
          <li>Travel and conveyance charges apply outside Bengaluru; well-maintained accommodation must be provided.</li>
          <li>Additional charges may apply beyond the agreed schedule: morning to 2:30 PM; evening 4:00 PM to 11:00 PM.</li>
          <li>Orders, including photo selection and album printing, must be finalized within 90 days post-event.</li>
          <li>Client must provide their own hard disk to collect the data.</li>
        </ol></div>
        <div class="closing"><b>THANK YOU FOR CONSIDERING CHIRAG PHOTOGRAPHY</b>9036343493&nbsp; | &nbsp;9480549929&nbsp; | &nbsp;chiragphotography.co.in</div>
        <div class="footer"><span>CHIRAG PHOTOGRAPHY&nbsp; • &nbsp;chiragphotography.co.in</span><span>DELIVERABLES &amp; TERMS&nbsp; | &nbsp;05</span></div>
      </section>
      <script>window.onload=()=>setTimeout(()=>window.print(),900);</script></body></html>`);
    popup.document.close();
    setError("");
  }

  async function saveCustomer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const { error } = await supabase.from("customers").insert({
      full_name: customerName.trim(),
      mobile: customerMobile.trim(),
      email: customerEmail.trim() || null,
      address: customerAddress.trim() || null,
      notes: customerNotes.trim() || null,
    });

    if (error) setError(error.message);
    else {
      setCustomerForm(false);
      resetForms();
      await loadData();
    }
    setSaving(false);
  }

  async function saveProject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!selectedCustomer || !projectName.trim() || !eventDate) {
      setError("Choose a customer, enter a project name and event date.");
      return;
    }

    setSaving(true);
    setError("");

    const { data: project, error: projectError } = await supabase
      .from("projects")
      .insert({
        customer_id: selectedCustomer,
        project_name: projectName.trim(),
        event_type: eventType,
        package_name: packageName.trim() || null,
        total_amount: Number(totalAmount) || 0,
        status: projectStatus,
        notes: projectNotes.trim() || null,
      })
      .select("id")
      .single();

    if (projectError || !project) {
      setError(projectError?.message ?? "Project could not be saved.");
      setSaving(false);
      return;
    }

    const { error: eventError } = await supabase.from("events").insert({
      project_id: project.id,
      event_name: projectName.trim(),
      event_date: eventDate,
      start_time: startTime || null,
      end_time: endTime || null,
      venue: venue.trim() || null,
      reporting_time: startTime
        ? `${eventDate}T${startTime}:00`
        : null,
    });

    if (eventError) {
      setError(
        `Project saved, but event creation failed: ${eventError.message}. Do not submit again; check Projects first.`
      );
      setSaving(false);
      await loadData();
      return;
    }

    setProjectForm(false);
    resetForms();
    await loadData();
    setActive("Projects & events");
    setSaving(false);
  }

  async function savePayment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const amount = Number(paymentAmount);
    const project = projectFor(paymentProject);

    if (!project || !Number.isFinite(amount) || amount <= 0) {
      setError("Select a booking and enter a valid payment amount.");
      return;
    }

    const balance =
      project.total_amount - (receivedByProject.get(project.id) ?? 0);

    if (amount > balance) {
      setError(`Payment exceeds the remaining balance of ${money(balance)}.`);
      return;
    }

    setSaving(true);
    setError("");

    const { error } = await supabase.from("payments").insert({
      project_id: paymentProject,
      amount,
      payment_method: paymentMethod,
      transaction_reference: paymentReference.trim() || null,
      payment_date: new Date(`${paymentDate}T12:00:00`).toISOString(),
      notes: paymentNotes.trim() || null,
    });

    if (error) setError(error.message);
    else {
      setPaymentForm(false);
      resetForms();
      await loadData();
    }
    setSaving(false);
  }

  async function saveExpense(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const amount = Number(expenseAmount);

    if (!expenseName.trim() || !Number.isFinite(amount) || amount <= 0) {
      setError("Enter an expense name and a valid amount.");
      return;
    }

    setSaving(true);
    setError("");

    const { error } = await supabase.from("expenses").insert({
      project_id: expenseProject || null,
      expense_name: expenseName.trim(),
      amount,
      expense_date: expenseDate || today(),
      notes: expenseNotes.trim() || null,
    });

    if (error) setError(error.message);
    else {
      setExpenseForm(false);
      resetForms();
      await loadData();
    }
    setSaving(false);
  }

  async function createStaffAccount(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!staffFullName.trim() || !staffEmail.trim() || staffPassword.length < 10) {
      setError("Enter the staff member's name, email and a temporary password of at least 10 characters.");
      return;
    }

    setSaving(true);
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData.session?.access_token) {
      setError("Your session expired. Please sign in again.");
      setSaving(false);
      return;
    }

    try {
      const response = await fetch("/api/admin/staff", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
        body: JSON.stringify({
          fullName: staffFullName.trim(),
          email: staffEmail.trim(),
          mobile: staffMobile.trim(),
          password: staffPassword,
          role: staffRole,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Staff account could not be created.");
      } else {
        setStaffForm(false);
        setStaffFullName("");
        setStaffEmail("");
        setStaffMobile("");
        setStaffPassword("");
        setStaffRole("photographer");
        await loadData();
      }
    } catch {
      setError("Unable to reach the staff account service. Please try again.");
    }
    setSaving(false);
  }

  async function saveAssignment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!assignmentEvent || !assignmentStaff) {
      setError("Choose an event and a staff member.");
      return;
    }

    setSaving(true);
    setError("");

    const { error } = await supabase.from("staff_assignments").insert({
      event_id: assignmentEvent,
      staff_id: assignmentStaff,
      assignment_role: assignmentRole,
      payment_amount: Number(assignmentPayment) || 0,
      status: "assigned",
    });

    if (error) setError(error.message);
    else {
      setAssignmentForm(false);
      resetForms();
      await loadData();
    }
    setSaving(false);
  }

  async function updateAssignmentStatus(
    id: string,
    status: string
  ) {
    setError("");
    const { error } = await supabase
      .from("staff_assignments")
      .update({ status })
      .eq("id", id);

    if (error) setError(error.message);
    else await loadData();
  }

  async function updateProjectStatus(id: string, status: string) {
    setError("");
    const { error } = await supabase
      .from("projects")
      .update({ status })
      .eq("id", id);

    if (error) setError(error.message);
    else await loadData();
  }

  const filteredCustomers = customers.filter((c) =>
    [c.full_name, c.mobile, c.email ?? ""]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredProjects = projects.filter((p) =>
    [
      p.project_name,
      p.customer_name ?? "",
      p.event_type ?? "",
      p.status,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredPayments = payments.filter((p) => {
    const project = projectFor(p.project_id);
    return [
      project?.project_name ?? "",
      project?.customer_name ?? "",
      p.payment_method ?? "",
      p.transaction_reference ?? "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());
  });

  const filteredExpenses = expenses.filter((e) =>
    [
      e.expense_name,
      e.notes ?? "",
      projectFor(e.project_id ?? "")?.project_name ?? "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const pageTitle =
    active === "Overview" ? "Studio Dashboard" : active;

  if (accessChecking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f4ef] text-sm text-[#625f58]">
        Checking your studio access...
      </main>
    );
  }

  if (accessMessage) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f6f4ef] px-6 text-center text-[#292a25]">
        <h1 className="font-serif text-3xl">Access restricted</h1>
        <p className="max-w-md text-sm text-[#625f58]">{accessMessage}</p>
        <button
          type="button"
          onClick={() => router.replace("/admin/login")}
          className="bg-[#292a25] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white"
        >
          Return to login
        </button>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f4ef] text-[#22231f]">
      <header className="flex items-center justify-between border-b border-[#e6e1d8] bg-[#fbfaf7] px-5 py-3">
        <div className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#8b7658]">
          Chirag Photography · Studio Management
        </div>
        <button
          type="button"
          onClick={async () => {
            await supabase.auth.signOut();
            router.replace("/admin/login");
          }}
          className="border border-[#d8cdbb] px-4 py-2 text-[10px] font-semibold uppercase tracking-[.16em] text-[#625f58] transition hover:bg-[#292a25] hover:text-white"
        >
          Log out
        </button>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        <aside className="hidden min-h-[calc(100vh-44px)] w-[250px] shrink-0 border-r border-[#e7e2d9] bg-[#f1eee8] px-5 py-7 lg:block">
          <div className="mb-10 px-2">
            <div className="font-serif text-[27px] leading-none">
              Chirag <span className="italic">Studio</span>
            </div>
            <div className="mt-2 text-[9px] uppercase tracking-[.24em] text-[#8a8378]">
              Photography management
            </div>
          </div>

          <div className="mb-3 px-3 text-[9px] font-bold uppercase tracking-[.2em] text-[#9b9388]">
            Workspace
          </div>

          <nav className="space-y-1">
            {nav.map(([label, icon]) => (
              <button
                key={label}
                onClick={() => {
                  setActive(label);
                  setSearch("");
                  setError("");
                }}
                className={`flex w-full items-center gap-3 rounded-sm px-3 py-3 text-left text-[12px] transition ${
                  active === label
                    ? "bg-[#292a25] text-white shadow-sm"
                    : "text-[#625f58] hover:bg-white/70"
                }`}
              >
                <span className="w-5 text-center text-[15px]">
                  {icon}
                </span>
                {label}
              </button>
            ))}
          </nav>

          <div className="mt-12 rounded-sm border border-[#dfd8cc] bg-[#f8f6f1] p-4">
            <div className="text-[9px] uppercase tracking-[.18em] text-[#8a8378]">
              Studio workspace
            </div>
            <p className="mt-2 font-serif text-[19px] leading-tight">
              Your studio, all in one place.
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-2 text-[9px] uppercase tracking-[.24em] text-[#968b7b]">
                Chirag Photography / Workspace
              </div>
              <h1 className="font-serif text-[36px] leading-none sm:text-[44px]">
                {pageTitle}
              </h1>
              <p className="mt-2 text-[12px] text-[#827c72]">
                Manage your customers, bookings and studio operations.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {active === "Customers" && (
                <button
                  className={buttonClass}
                  onClick={() => setCustomerForm(true)}
                >
                  + Add Customer
                </button>
              )}
              {active === "Projects & events" && (
                <button
                  className={buttonClass}
                  onClick={() => setProjectForm(true)}
                >
                  + New Booking
                </button>
              )}
              {active === "Payments" && (
                <button
                  className={buttonClass}
                  onClick={() => setPaymentForm(true)}
                  disabled={!projects.length}
                >
                  + Record Payment
                </button>
              )}
              {active === "Expenses" && (
                <button
                  className={buttonClass}
                  onClick={() => setExpenseForm(true)}
                >
                  + Add Expense
                </button>
              )}
              {active === "Team & assignments" && (
                <>
                  <button className={buttonClass} onClick={() => setStaffForm(true)}>
                    + Add Staff Account
                  </button>
                  <button
                    className={buttonClass}
                    onClick={() => setAssignmentForm(true)}
                    disabled={!events.length || !profiles.length}
                  >
                    + Assign Staff
                  </button>
                </>
              )}
              <button
                className="border border-[#d8d1c6] px-4 py-3 text-xs"
                onClick={loadData}
              >
                Refresh
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-5 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="border border-[#e6e1d8] bg-white p-8 text-sm text-[#827c72]">
              Loading studio records...
            </div>
          ) : (
            <>
              {active === "Overview" && (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      ["Customers", customers.length.toString()],
                      ["Projects", projects.length.toString()],
                      ["Booking value", money(totalBooking)],
                      ["Received", money(totalReceived)],
                      ["Outstanding", money(outstanding)],
                      ["Expenses", money(totalExpenses)],
                      ["Net cash position", money(profit)],
                      ["Upcoming events", events.filter((e) => e.event_date >= today()).length.toString()],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="border border-[#e6e1d8] bg-[#fbfaf7] p-5"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-[#91897e]">
                          {label}
                        </div>
                        <div className="mt-3 break-words font-serif text-2xl">
                          {value}
                        </div>
                      </div>
                    ))}
                  </div>

                  <section className="mt-8 border border-[#e6e1d8] bg-[#fbfaf7] p-5">
                    <h2 className="font-serif text-2xl">Recent Projects</h2>
                    <div className="mt-4 space-y-3">
                      {projects.slice(0, 6).map((p) => (
                        <div
                          key={p.id}
                          className="flex flex-wrap justify-between gap-3 border-b border-[#e9e4dc] py-3 text-sm"
                        >
                          <div>
                            <div className="font-medium">{p.project_name}</div>
                            <div className="text-xs text-[#827c72]">
                              {p.customer_name} · {p.event_type}
                            </div>
                          </div>
                          <div className="text-right">
                            <div>{money(p.total_amount)}</div>
                            <div className="text-xs text-[#827c72]">
                              {p.status}
                            </div>
                          </div>
                        </div>
                      ))}
                      {!projects.length && (
                        <p className="text-sm text-[#827c72]">
                          No projects have been created yet.
                        </p>
                      )}
                    </div>
                  </section>
                </>
              )}

              {active === "Customers" && (
                <section className="border border-[#e6e1d8] bg-white p-6">
                  <h2 className="font-serif text-2xl">Customer Records</h2>
                  <input
                    className={`${inputClass} max-w-md`}
                    placeholder="Search customers..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead>
                        <tr className="border-b text-[#827c72]">
                          <th className="p-3">Name</th>
                          <th className="p-3">Mobile</th>
                          <th className="p-3">Email</th>
                          <th className="p-3">Bookings</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCustomers.map((c) => (
                          <tr key={c.id} className="border-b">
                            <td className="p-3 font-medium">{c.full_name}</td>
                            <td className="p-3">{c.mobile}</td>
                            <td className="p-3">{c.email || "—"}</td>
                            <td className="p-3">
                              {projects.filter((p) => p.customer_id === c.id).length}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!filteredCustomers.length && (
                      <p className="py-5 text-sm text-[#827c72]">
                        No customers found.
                      </p>
                    )}
                  </div>
                </section>
              )}

              {active === "Projects & events" && (
                <section className="border border-[#e6e1d8] bg-white p-6">
                  <h2 className="font-serif text-2xl">Projects & Events</h2>
                  <input
                    className={`${inputClass} max-w-md`}
                    placeholder="Search projects..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-sm">
                      <thead>
                        <tr className="border-b text-[#827c72]">
                          <th className="p-3">Project</th>
                          <th className="p-3">Customer</th>
                          <th className="p-3">Event date</th>
                          <th className="p-3">Venue</th>
                          <th className="p-3">Amount</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProjects.map((p) => {
                          const ev = events.find((e) => e.project_id === p.id);
                          return (
                            <tr key={p.id} className="border-b">
                              <td className="p-3 font-medium">
                                {p.project_name}
                                <div className="text-xs text-[#827c72]">
                                  {p.event_type}
                                </div>
                              </td>
                              <td className="p-3">{p.customer_name || "—"}</td>
                              <td className="p-3">{ev?.event_date || "—"}</td>
                              <td className="p-3">{ev?.venue || "—"}</td>
                              <td className="p-3">{money(p.total_amount)}</td>
                              <td className="p-3">
                                <select
                                  className="border bg-white p-2 text-xs"
                                  value={p.status}
                                  onChange={(e) =>
                                    updateProjectStatus(p.id, e.target.value)
                                  }
                                >
                                  {statuses.map((s) => (
                                    <option key={s} value={s}>{s}</option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {!filteredProjects.length && (
                      <p className="py-5 text-sm text-[#827c72]">
                        No projects found.
                      </p>
                    )}
                  </div>
                </section>
              )}

              {active === "Enquiries" && (
                <section className="border border-[#e6e1d8] bg-white p-6">
                  <h2 className="font-serif text-2xl">Enquiry Tracker</h2>
                  <p className="mt-2 text-sm text-[#827c72]">Projects with enquiry status appear here. Change the status when a quotation is prepared.</p>
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead><tr className="border-b text-[#827c72]"><th className="p-3">Project</th><th className="p-3">Customer</th><th className="p-3">Package</th><th className="p-3">Amount</th><th className="p-3">Status</th></tr></thead>
                      <tbody>{projects.filter((p) => p.status === "enquiry").map((p) => <tr key={p.id} className="border-b"><td className="p-3">{p.project_name}</td><td className="p-3">{p.customer_name}</td><td className="p-3">{p.package_name || "—"}</td><td className="p-3">{money(p.total_amount)}</td><td className="p-3">{p.status}</td></tr>)}</tbody>
                    </table>
                  </div>
                </section>
              )}

              {active === "Quotations" && (
                <section className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
                  <div className="border border-[#e6e1d8] bg-white p-6">
                    <div className="text-[10px] uppercase tracking-[.2em] text-[#8b7658]">Chirag Photography · Studio documents</div>
                    <h2 className="mt-2 font-serif text-3xl">Create a quotation</h2>
                    <p className="mt-2 text-sm leading-6 text-[#827c72]">Choose a customer, select the functions to be covered and enter the agreed quotation amount. Your branded PDF will open ready to print or save.</p>
                    <div className="mt-6 space-y-4">
                      <Field label="Customer name *">
                        <input required type="text" className={inputClass} value={quotationCustomerName} onChange={(e) => setQuotationCustomerName(e.target.value)} placeholder="Enter customer name" />
                      </Field>
                      <Field label="Total quotation amount (₹) *">
                        <input required type="number" min="1" step="1" className={inputClass} value={quotationAmount} onChange={(e) => setQuotationAmount(e.target.value)} placeholder="Enter total amount" />
                      </Field>
                      <Field label="Quotation date">
                        <input type="date" className={inputClass} value={quotationDate} onChange={(e) => setQuotationDate(e.target.value)} />
                      </Field>
                      <Field label="Venue (optional)">
                        <input className={inputClass} value={quotationVenue} onChange={(e) => setQuotationVenue(e.target.value)} placeholder="Enter event venue" />
                      </Field>
                      <div>
                        <div className="text-sm">Select event coverage *</div>
                        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {["Haldi","Mehndi","Sangeeth","Engagement","Reception","Muhurtham","Wedding","Pre-wedding shoot","Birthday","Baby shower","Maternity","Naming ceremony","Corporate event","Other"].map((eventName) => (
                            <label key={eventName} className="flex cursor-pointer items-center gap-3 border border-[#e5dfd5] px-3 py-3 text-sm hover:bg-[#f8f6f1]">
                              <input type="checkbox" checked={quotationEvents.includes(eventName)} onChange={(e) => {
                                if (e.target.checked) {
                                  setQuotationEvents((current) => [...current, eventName]);
                                  setQuotationServicesByEvent((current) => ({
                                    ...current,
                                    [eventName]: Object.fromEntries(quotationServiceOptions.map((service) => [service.name, service.defaultQty])),
                                  }));
                                } else {
                                  setQuotationEvents((current) => current.filter((item) => item !== eventName));
                                }
                              }} className="h-4 w-4 accent-[#705848]" />
                              {eventName}
                            </label>
                          ))}
                        </div>
                        <p className="mt-2 text-xs text-[#827c72]">{quotationEvents.length} event{quotationEvents.length === 1 ? "" : "s"} selected</p>
                      </div>
                      {quotationEvents.map((eventName) => (
                        <div key={eventName} className="border border-[#dcd4c7] bg-[#faf8f3] p-4">
                          <div className="font-serif text-lg">{eventName}</div>
                          <p className="mt-1 text-xs text-[#827c72]">Choose the services required for this event and set the quantity. Untick anything you do not need.</p>
                          <div className="mt-3 space-y-2">
                            {quotationServiceOptions.map((service) => {
                              const qty = quotationServicesByEvent[eventName]?.[service.name] || "";
                              return (
                                <div key={service.name} className="flex items-center justify-between gap-3 border-b border-[#e9e3d9] py-2 last:border-0">
                                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-sm">
                                    <input type="checkbox" checked={Boolean(qty)} onChange={(e) => setQuotationServicesByEvent((current) => ({
                                      ...current,
                                      [eventName]: { ...(current[eventName] || {}), [service.name]: e.target.checked ? service.defaultQty : "" },
                                    }))} className="h-4 w-4 accent-[#705848]" />
                                    <span>{service.name}</span>
                                  </label>
                                  {Boolean(qty) && (
                                    <input aria-label={service.name + " quantity for " + eventName} type="number" min="1" max="99" value={qty} onChange={(e) => setQuotationServicesByEvent((current) => ({
                                      ...current,
                                      [eventName]: { ...(current[eventName] || {}), [service.name]: e.target.value },
                                    }))} className="w-16 border border-[#d8d0c4] bg-white px-2 py-2 text-center text-sm" />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                      <button type="button" className={`${buttonClass} w-full py-4`} onClick={generateQuotation} disabled={!quotationCustomerName.trim() || !quotationAmount || quotationEvents.length === 0}>
                        Generate &amp; Download Quotation
                      </button>
                      <p className="text-xs text-[#827c72]">You can create the customer record later, after the quotation is accepted.</p>
                    </div>
                  </div>
                  <aside className="h-fit border border-[#e6e1d8] bg-[#f1eee8] p-6">
                    <div className="text-[10px] uppercase tracking-[.2em] text-[#8b7658]">PDF preview details</div>
                    <h3 className="mt-2 font-serif text-2xl">Your quotation</h3>
                    <div className="mt-5 space-y-4 text-sm">
                      <div><div className="text-xs text-[#8b8378]">CUSTOMER</div><div className="mt-1 font-medium">{quotationCustomerName.trim() || "Not entered"}</div></div>
                      <div><div className="text-xs text-[#8b8378]">EVENTS</div><div className="mt-1">{quotationEvents.length ? quotationEvents.join(" · ") : "No events selected"}</div></div>
                      <div><div className="text-xs text-[#8b8378]">TOTAL AMOUNT</div><div className="mt-1 font-serif text-2xl">{quotationAmount ? money(Number(quotationAmount)) : "—"}</div></div>
                    </div>
                    <div className="mt-6 border-t border-[#d8d0c4] pt-4 text-xs leading-5 text-[#827c72]">The PDF includes the customer contact details, selected event list, total amount, premium photography description and Chirag Photography contact information.</div>
                  </aside>
                </section>
              )}

              {active === "Payments" && (
                <section className="border border-[#e6e1d8] bg-white p-6">
                  <h2 className="font-serif text-2xl">Payments & Balances</h2>
                  <p className="mt-1 text-sm text-[#827c72]">
                    Record customer payments and track outstanding booking balances.
                  </p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-3">
                    {[
                      ["Booking value", money(totalBooking)],
                      ["Total received", money(totalReceived)],
                      ["Outstanding", money(outstanding)],
                    ].map(([label, value]) => (
                      <div key={label} className="border border-[#e6e1d8] p-5">
                        <div className="text-[10px] uppercase text-[#91897e]">{label}</div>
                        <div className="mt-3 font-serif text-2xl">{value}</div>
                      </div>
                    ))}
                  </div>

                  <h3 className="mt-8 font-serif text-xl">Booking balances</h3>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead>
                        <tr className="border-b text-[#827c72]">
                          <th className="p-3">Project</th>
                          <th className="p-3">Customer</th>
                          <th className="p-3">Booking</th>
                          <th className="p-3">Received</th>
                          <th className="p-3">Balance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {projects.map((p) => {
                          const received = receivedByProject.get(p.id) ?? 0;
                          return (
                            <tr key={p.id} className="border-b">
                              <td className="p-3">{p.project_name}</td>
                              <td className="p-3">{p.customer_name}</td>
                              <td className="p-3">{money(p.total_amount)}</td>
                              <td className="p-3">{money(received)}</td>
                              <td className="p-3">{money(Math.max(p.total_amount - received, 0))}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <h3 className="mt-8 font-serif text-xl">Payment history</h3>
                  <input
                    className={`${inputClass} max-w-md`}
                    placeholder="Search payments..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[700px] text-left text-sm">
                      <thead>
                        <tr className="border-b text-[#827c72]">
                          <th className="p-3">Date</th>
                          <th className="p-3">Project</th>
                          <th className="p-3">Customer</th>
                          <th className="p-3">Method</th>
                          <th className="p-3">Reference</th>
                          <th className="p-3">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPayments.map((p) => {
                          const project = projectFor(p.project_id);
                          return (
                            <tr key={p.id} className="border-b">
                              <td className="p-3">
                                {p.payment_date
                                  ? new Date(p.payment_date).toLocaleDateString("en-IN")
                                  : "—"}
                              </td>
                              <td className="p-3">{project?.project_name || "—"}</td>
                              <td className="p-3">{project?.customer_name || "—"}</td>
                              <td className="p-3">{p.payment_method || "—"}</td>
                              <td className="p-3">{p.transaction_reference || "—"}</td>
                              <td className="p-3">{money(p.amount)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {active === "Expenses" && (
                <section className="border border-[#e6e1d8] bg-white p-6">
                  <h2 className="font-serif text-2xl">Studio Expenses</h2>
                  <div className="mt-5 grid gap-4 sm:grid-cols-3">
                    <div className="border p-5">
                      <div className="text-[10px] uppercase text-[#91897e]">Total expenses</div>
                      <div className="mt-3 font-serif text-2xl">{money(totalExpenses)}</div>
                    </div>
                    <div className="border p-5">
                      <div className="text-[10px] uppercase text-[#91897e]">Total received</div>
                      <div className="mt-3 font-serif text-2xl">{money(totalReceived)}</div>
                    </div>
                    <div className="border p-5">
                      <div className="text-[10px] uppercase text-[#91897e]">Net cash position</div>
                      <div className="mt-3 font-serif text-2xl">{money(profit)}</div>
                    </div>
                  </div>
                  <input
                    className={`${inputClass} max-w-md`}
                    placeholder="Search expenses..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead>
                        <tr className="border-b text-[#827c72]">
                          <th className="p-3">Date</th>
                          <th className="p-3">Expense</th>
                          <th className="p-3">Project</th>
                          <th className="p-3">Notes</th>
                          <th className="p-3">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredExpenses.map((e) => (
                          <tr key={e.id} className="border-b">
                            <td className="p-3">{e.expense_date || "—"}</td>
                            <td className="p-3">{e.expense_name}</td>
                            <td className="p-3">{projectFor(e.project_id ?? "")?.project_name || "Studio"}</td>
                            <td className="p-3">{e.notes || "—"}</td>
                            <td className="p-3">{money(e.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {active === "Team & assignments" && (
                <section className="border border-[#e6e1d8] bg-white p-6">
                  <h2 className="font-serif text-2xl">Team & Assignments</h2>
                  <p className="mt-2 text-sm text-[#827c72]">
                    Staff members are loaded from profiles. Their profile IDs must belong to existing authenticated users.
                  </p>
                  <h3 className="mt-6 font-serif text-xl">Studio team</h3>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b text-[#827c72]">
                          <th className="p-3">Name</th>
                          <th className="p-3">Mobile</th>
                          <th className="p-3">Role</th>
                        </tr>
                      </thead>
                      <tbody>
                        {profiles.filter((p) => p.role !== "customer").map((p) => (
                          <tr key={p.id} className="border-b">
                            <td className="p-3">{p.full_name}</td>
                            <td className="p-3">{p.mobile || "—"}</td>
                            <td className="p-3">{p.role}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <h3 className="mt-8 font-serif text-xl">Event assignments</h3>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[700px] text-left text-sm">
                      <thead>
                        <tr className="border-b text-[#827c72]">
                          <th className="p-3">Event</th>
                          <th className="p-3">Staff</th>
                          <th className="p-3">Assignment</th>
                          <th className="p-3">Payment</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assignments.map((a) => (
                          <tr key={a.id} className="border-b">
                            <td className="p-3">{eventFor(a.event_id)?.event_name || "—"}</td>
                            <td className="p-3">{staffFor(a.staff_id)?.full_name || "—"}</td>
                            <td className="p-3">{a.assignment_role || "—"}</td>
                            <td className="p-3">{money(a.payment_amount)}</td>
                            <td className="p-3">
                              <select
                                className="border p-2 text-xs"
                                value={a.status}
                                onChange={(e) => updateAssignmentStatus(a.id, e.target.value)}
                              >
                                {["assigned", "accepted", "completed", "cancelled"].map((s) => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {active === "Calendar" && (
                <section className="border border-[#e6e1d8] bg-white p-6">
                  <h2 className="font-serif text-2xl">Event Calendar</h2>
                  <div className="mt-5 space-y-3">
                    {events.map((e) => (
                      <div key={e.id} className="flex flex-wrap justify-between gap-3 border-b py-4">
                        <div>
                          <div className="font-medium">{e.event_name}</div>
                          <div className="text-sm text-[#827c72]">
                            {projectFor(e.project_id)?.customer_name || "Customer"} · {e.venue || "Venue not added"}
                          </div>
                        </div>
                        <div className="text-right text-sm">
                          <div>{e.event_date}</div>
                          <div className="text-[#827c72]">{e.start_time || "Time not set"}</div>
                        </div>
                      </div>
                    ))}
                    {!events.length && <p className="text-sm text-[#827c72]">No events scheduled.</p>}
                  </div>
                </section>
              )}

              {active === "Reports" && (
                <section className="border border-[#e6e1d8] bg-white p-6">
                  <h2 className="font-serif text-2xl">Studio Reports</h2>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {[
                      ["Total customers", customers.length.toString()],
                      ["Total projects", projects.length.toString()],
                      ["Total booking value", money(totalBooking)],
                      ["Payments received", money(totalReceived)],
                      ["Outstanding balances", money(outstanding)],
                      ["Expenses recorded", money(totalExpenses)],
                      ["Net cash position", money(profit)],
                      ["Staff assignment costs", money(assignments.reduce((s, a) => s + a.payment_amount, 0))],
                    ].map(([label, value]) => (
                      <div key={label} className="border border-[#e6e1d8] p-5">
                        <div className="text-[10px] uppercase text-[#91897e]">{label}</div>
                        <div className="mt-3 font-serif text-2xl">{value}</div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-5 text-xs text-[#827c72]">
                    Net cash position is payments received minus recorded expenses. It is not an accounting profit calculation.
                  </p>
                </section>
              )}

              {active === "Galleries" && (
                <section className="space-y-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                      <div className="text-[10px] uppercase tracking-[.2em] text-[#9a8058]">Studio workspace</div>
                      <h2 className="mt-2 font-serif text-3xl">Customer Galleries</h2>
                      <p className="mt-2 text-sm text-[#827c72]">Organise event collections and prepare customer gallery pages</p>
                    </div>
                    <button type="button" className={buttonClass} onClick={() => { setGalleryNotice(""); setGalleryCreateOpen(true); }}>+ Create gallery</button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      ["Total galleries", galleryItems.length.toString(), "▧"],
                      ["Published", galleryItems.filter((g) => g.status === "Published").length.toString(), "✓"],
                      ["Drafts", galleryItems.filter((g) => g.status === "Draft").length.toString(), "◷"],
                      ["Photos organised", galleryItems.reduce((sum, g) => sum + g.photos, 0).toLocaleString("en-IN"), "▦"],
                    ].map(([label, value, symbol]) => (
                      <div key={label} className="border border-[#e6e1d8] bg-white p-5">
                        <div className="flex items-center justify-between text-[#9a8058]"><span className="text-xs">{label}</span><span className="text-xl">{symbol}</span></div>
                        <div className="mt-3 font-serif text-3xl">{value}</div>
                      </div>
                    ))}
                  </div>

                  <div className="border border-[#e6e1d8] bg-white p-4 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <input className={inputClass + " mt-0 flex-1"} value={gallerySearch} onChange={(e) => setGallerySearch(e.target.value)} placeholder="Search by gallery, customer or venue..." />
                      <div className="flex flex-wrap gap-2">
                        {["All", "Published", "Draft"].map((filter) => (
                          <button key={filter} type="button" onClick={() => setGalleryFilter(filter)} className={galleryFilter === filter ? "bg-[#292a25] px-4 py-2 text-xs text-white" : "border border-[#ded8ce] px-4 py-2 text-xs text-[#625b52]"}>{filter}</button>
                        ))}
                      </div>
                    </div>
                    <div className="mt-5 flex items-center justify-between">
                      <h3 className="font-serif text-xl">Your galleries</h3>
                      <span className="text-xs text-[#827c72]">{galleryItems.filter((g) => (galleryFilter === "All" || g.status === galleryFilter) && (g.title + g.customer + g.venue).toLowerCase().includes(gallerySearch.toLowerCase())).length} results</span>
                    </div>
                    <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {galleryItems.filter((g) => (galleryFilter === "All" || g.status === galleryFilter) && (g.title + g.customer + g.venue).toLowerCase().includes(gallerySearch.toLowerCase())).map((gallery) => (
                        <article key={gallery.id} className="overflow-hidden border border-[#e6e1d8] bg-[#fbfaf7]">
                          <div className="flex h-36 items-center justify-center bg-[#e9e4da]">
                            <div className="text-center text-[#8b7658]"><div className="text-4xl">▧</div><div className="mt-2 text-[10px] uppercase tracking-[.2em]">Gallery cover</div></div>
                          </div>
                          <div className="p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div><h4 className="font-serif text-xl">{gallery.title}</h4><p className="mt-1 text-xs text-[#827c72]">{gallery.customer} · {gallery.eventType}</p></div>
                              <span className={gallery.status === "Published" ? "bg-[#e6eee5] px-2 py-1 text-[10px] text-[#456447]" : "bg-[#f2eadb] px-2 py-1 text-[10px] text-[#876b3e]"}>{gallery.status}</span>
                            </div>
                            <p className="mt-3 text-xs text-[#827c72]">{gallery.date} · {gallery.venue || "Venue not added"}</p>
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#e6e1d8] pt-3 text-xs text-[#625b52]">
                              <span>{gallery.photos} photos · {gallery.videos} videos</span>
                              <div className="flex items-center gap-4">
                                <button type="button" className="font-semibold text-[#625b52] hover:text-[#8b7658]" onClick={() => { setMediaGalleryId(gallery.id); setPendingGalleryMedia([]); setMediaNotice(""); setMediaAlbumFilter("All"); }}>Manage media</button>
                                <button type="button" className="font-semibold text-[#625b52] hover:text-[#8b7658]" onClick={() => { setGallerySettings({ id: gallery.id, title: gallery.title, customer: gallery.customer }); setGalleryAccess("Private link"); setGalleryPasswordEnabled(true); setGalleryAllowDownloads(true); }}>Settings</button>
                                <button type="button" className="font-semibold text-[#8b7658]" onClick={() => setGalleryPreview(gallery)}>Preview →</button>
                              </div>
                            </div>
                          </div>
                        </article>
                      ))}
                      {!galleryItems.length && <p className="col-span-full py-8 text-center text-sm text-[#827c72]">No galleries created yet. Select Create gallery to begin.</p>}
                    </div>
                    {galleryItems.length > 0 && galleryItems.filter((g) => (galleryFilter === "All" || g.status === galleryFilter) && (g.title + g.customer + g.venue).toLowerCase().includes(gallerySearch.toLowerCase())).length === 0 && <p className="py-8 text-center text-sm text-[#827c72]">No galleries match your search.</p>}
                  </div>
                  <div className="border border-dashed border-[#cfc4b2] bg-[#f7f4ed] p-4 text-xs leading-5 text-[#827c72]">
                    Layout preview only: gallery records are held in this page's temporary browser state. Photo/video uploads, secure customer links, OTP access and download permissions are not connected yet.
                  </div>
                  {mediaGalleryId && (() => {
                    const selectedGallery = galleryItems.find((item) => item.id === mediaGalleryId);
                    if (!selectedGallery) return null;
                    const visibleMedia = galleryMedia.filter((item) => item.album === mediaAlbumFilter || mediaAlbumFilter === "All");
                    return (
                      <section className="space-y-5 border border-[#d8d0c4] bg-white p-4 sm:p-6">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div>
                            <div className="text-[10px] uppercase tracking-[.2em] text-[#9a8058]">Media workspace</div>
                            <h3 className="mt-1 font-serif text-2xl">{selectedGallery.title}</h3>
                            <p className="mt-1 text-xs text-[#827c72]">Add photographs and films, preview them, and organise them into albums</p>
                          </div>
                          <button type="button" onClick={() => { setMediaGalleryId(""); setPendingGalleryMedia([]); }} className="self-start border border-[#ded8ce] px-3 py-2 text-xs">Close media ×</button>
                        </div>

                        <div className="my-5 border-2 border-[#b99a62] bg-[#30251f] p-5 text-white shadow-md sm:p-6">
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="max-w-2xl">
                              <div className="text-[10px] uppercase tracking-[.25em] text-[#d6bd8c]">New gallery feature · AI</div>
                              <h4 className="mt-2 font-serif text-2xl sm:text-3xl">AI Photo Discovery</h4>
                              <p className="mt-2 text-xs leading-5 text-[#e2d9ce]">Allow guests to find their event photographs using a selfie. This is a preview control only; AI matching and secure face-data processing will be connected in the storage phase.</p>
                              <p className="mt-3 text-[10px] uppercase tracking-wider text-[#d6bd8c]">{aiDiscoveryEnabled ? "Preview enabled · AI matching not connected" : "Preview currently disabled"}</p>
                            </div>
                            <button type="button" onClick={() => setAiDiscoveryEnabled((value) => !value)} className="shrink-0 border border-[#d6bd8c] bg-[#d6bd8c] px-5 py-3 text-xs font-semibold uppercase tracking-[.12em] text-[#30251f] hover:bg-white">{aiDiscoveryEnabled ? "Disable AI preview" : "Enable AI Photo Discovery"}</button>
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3">
                          <div className="bg-[#f7f4ed] p-4"><div className="font-serif text-2xl">{galleryMedia.filter((m) => m.kind === "photo").length}</div><div className="text-[10px] uppercase tracking-wider text-[#827c72]">Photos added</div></div>
                          <div className="bg-[#f7f4ed] p-4"><div className="font-serif text-2xl">{galleryMedia.filter((m) => m.kind === "video").length}</div><div className="text-[10px] uppercase tracking-wider text-[#827c72]">Videos added</div></div>
                          <div className="bg-[#f7f4ed] p-4"><div className="font-serif text-2xl">{mediaAlbums.length}</div><div className="text-[10px] uppercase tracking-wider text-[#827c72]">Albums</div></div>
                        </div>

                        <div className="border border-dashed border-[#cfc4b2] bg-[#fbfaf7] p-4 sm:p-5">
                          <div className="mb-2 flex flex-wrap items-center gap-2"><label className="block text-sm font-medium">Camera capture & media upload</label><span className="border border-[#d6bd8c] bg-[#f7f4ed] px-2 py-1 text-[9px] uppercase tracking-wider text-[#8b7658]">Mobile camera ready</span></div>
                          <p className="mt-1 text-xs leading-5 text-[#827c72]">On a phone, use the camera option to capture a new photo directly, or choose existing photos and videos. Files appear in the preview before you add them to this gallery.</p>
                          <input type="file" multiple capture="environment" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" className={inputClass} disabled={mediaBusy} onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            if (!files.length) return;
                            setMediaBusy(true);
                            setMediaNotice("");
                            const readFile = (file: File) => new Promise<LocalGalleryMedia>((resolve, reject) => {
                              const reader = new FileReader();
                              reader.onload = () => resolve({ id: `media-${Date.now()}-${Math.random().toString(36).slice(2)}`, name: file.name, kind: file.type.startsWith("video/") ? "video" : "photo", dataUrl: String(reader.result || ""), album: mediaAlbum });
                              reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
                              reader.readAsDataURL(file);
                            });
                            try {
                              const loaded = await Promise.all(files.map(readFile));
                              setPendingGalleryMedia((current) => [...current, ...loaded]);
                              setMediaNotice(`${loaded.length} file(s) ready to preview. Select Add to gallery when ready.`);
                            } catch {
                              setMediaNotice("One or more files could not be previewed. Please try again.");
                            } finally {
                              setMediaBusy(false);
                              e.target.value = "";
                            }
                          }} />
                          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
                            <label className="flex-1 text-xs text-[#625b52]">Add to album
                              <select className={inputClass} value={mediaAlbum} onChange={(e) => setMediaAlbum(e.target.value)}>{mediaAlbums.map((album) => <option key={album}>{album}</option>)}</select>
                            </label>
                            <div className="flex flex-1 gap-2">
                              <input className={inputClass} value={newMediaAlbum} onChange={(e) => setNewMediaAlbum(e.target.value)} placeholder="New album name" aria-label="New album name" />
                              <button type="button" className="border border-[#ded8ce] px-3 text-xs" onClick={() => { const name = newMediaAlbum.trim(); if (name && !mediaAlbums.includes(name)) { setMediaAlbums((current) => [...current, name]); setMediaAlbum(name); setNewMediaAlbum(""); } }}>Create album</button>
                            </div>
                          </div>
                        </div>

                        {pendingGalleryMedia.length > 0 && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between"><h4 className="font-serif text-xl">Ready to add</h4><span className="text-xs text-[#827c72]">{pendingGalleryMedia.length} selected</span></div>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                              {pendingGalleryMedia.map((item) => (
                                <div key={item.id} className="overflow-hidden border border-[#e6e1d8] bg-[#fbfaf7]">
                                  {item.kind === "photo" ? <img src={item.dataUrl} alt={item.name} className="aspect-square w-full object-cover" /> : <video src={item.dataUrl} controls className="aspect-square w-full bg-[#211c19] object-contain" />}
                                  <div className="p-2"><p className="truncate text-xs">{item.name}</p><p className="mt-1 text-[10px] uppercase tracking-wider text-[#9a8058]">{item.kind}</p><button type="button" onClick={() => setPendingGalleryMedia((current) => current.filter((m) => m.id !== item.id))} className="mt-2 text-xs text-red-700">Remove</button></div>
                                </div>
                              ))}
                            </div>
                            <button type="button" className={buttonClass} onClick={() => {
                              const added = pendingGalleryMedia.map((item) => ({ ...item, album: mediaAlbum }));
                              setGalleryMedia((current) => [...current, ...added]);
                              setGalleryItems((current) => current.map((g) => g.id === mediaGalleryId ? { ...g, photos: g.photos + added.filter((m) => m.kind === "photo").length, videos: g.videos + added.filter((m) => m.kind === "video").length } : g));
                              setPendingGalleryMedia([]);
                              setMediaNotice("Media added to this temporary gallery preview. Files are not uploaded or saved.");
                            }}>Add {pendingGalleryMedia.length} item(s) to gallery</button>
                          </div>
                        )}

                        <div className="space-y-3 border border-[#e6e1d8] bg-[#fbfaf7] p-4">
                          <h4 className="font-serif text-xl">Manage albums</h4>
                          <div className="flex flex-wrap gap-2">
                            {mediaAlbums.map((album) => (
                              <div key={album} className="flex items-center gap-2 border border-[#ded8ce] bg-white px-3 py-2 text-xs">
                                <span>{album}</span>
                                <button type="button" aria-label={`Rename ${album}`} className="text-[#8b7658] underline" onClick={() => { setAlbumRenameFrom(album); setAlbumRenameTo(album); }}>Rename</button>
                                {album !== "Highlights" && <button type="button" aria-label={`Delete ${album}`} className="text-red-700" onClick={() => {
                                  setMediaAlbums((current) => current.filter((name) => name !== album));
                                  setGalleryMedia((current) => current.map((item) => item.album === album ? { ...item, album: "Highlights" } : item));
                                  setPendingGalleryMedia((current) => current.map((item) => item.album === album ? { ...item, album: "Highlights" } : item));
                                  if (mediaAlbum === album) setMediaAlbum("Highlights");
                                  if (mediaAlbumFilter === album) setMediaAlbumFilter("All");
                                  setMediaNotice(`Album "${album}" deleted. Its media was moved to Highlights.`);
                                }}>Delete</button>}
                              </div>
                            ))}
                          </div>
                          {albumRenameFrom && (
                            <div className="flex flex-col gap-2 sm:flex-row">
                              <input aria-label="New album name" className={inputClass + " mt-0 flex-1"} value={albumRenameTo} onChange={(e) => setAlbumRenameTo(e.target.value)} />
                              <button type="button" className="border border-[#ded8ce] px-4 py-2 text-xs" onClick={() => {
                                const next = albumRenameTo.trim();
                                if (!next || (next !== albumRenameFrom && mediaAlbums.includes(next))) {
                                  setMediaNotice("Enter a unique album name.");
                                  return;
                                }
                                setMediaAlbums((current) => current.map((name) => name === albumRenameFrom ? next : name));
                                setGalleryMedia((current) => current.map((item) => item.album === albumRenameFrom ? { ...item, album: next } : item));
                                setPendingGalleryMedia((current) => current.map((item) => item.album === albumRenameFrom ? { ...item, album: next } : item));
                                if (mediaAlbum === albumRenameFrom) setMediaAlbum(next);
                                if (mediaAlbumFilter === albumRenameFrom) setMediaAlbumFilter(next);
                                setAlbumRenameFrom("");
                                setAlbumRenameTo("");
                                setMediaNotice("Album renamed successfully in this temporary preview.");
                              }}>Save name</button>
                              <button type="button" className="px-3 py-2 text-xs text-[#827c72]" onClick={() => setAlbumRenameFrom("")}>Cancel</button>
                            </div>
                          )}
                        </div>

                        <div className="space-y-3">
                          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                            <h4 className="font-serif text-xl">Gallery media</h4>
                            <select aria-label="Filter media by album" className="border border-[#ded8ce] bg-white px-3 py-2 text-xs" value={mediaAlbumFilter} onChange={(e) => setMediaAlbumFilter(e.target.value)}>
                              <option>All</option>{mediaAlbums.map((album) => <option key={album}>{album}</option>)}
                            </select>
                          </div>
                          {visibleMedia.length > 0 && (
                            <div className="flex flex-col gap-2 border border-[#e6e1d8] bg-[#fbfaf7] p-3 sm:flex-row sm:items-center">
                              <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={visibleMedia.length > 0 && visibleMedia.every((item) => selectedMediaIds.includes(item.id))} onChange={(e) => setSelectedMediaIds((current) => e.target.checked ? Array.from(new Set([...current, ...visibleMedia.map((item) => item.id)])) : current.filter((id) => !visibleMedia.some((item) => item.id === id)))} /> Select all in this view</label>
                              <span className="text-xs text-[#827c72]">{selectedMediaIds.filter((id) => visibleMedia.some((item) => item.id === id)).length} selected</span>
                              <select aria-label="Move selected media to album" className="border border-[#ded8ce] bg-white px-3 py-2 text-xs" value={bulkMoveAlbum} onChange={(e) => setBulkMoveAlbum(e.target.value)}>{mediaAlbums.map((album) => <option key={album}>{album}</option>)}</select>
                              <button type="button" disabled={!selectedMediaIds.some((id) => visibleMedia.some((item) => item.id === id))} className="border border-[#ded8ce] px-3 py-2 text-xs disabled:opacity-40" onClick={() => {
                                const ids = new Set(selectedMediaIds);
                                setGalleryMedia((current) => current.map((item) => ids.has(item.id) ? { ...item, album: bulkMoveAlbum } : item));
                                setSelectedMediaIds([]);
                                setMediaNotice("Selected media moved to the chosen album.");
                              }}>Move selected</button>
                            </div>
                          )}
                          {visibleMedia.length ? (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                              {visibleMedia.map((item) => (
                                <div key={item.id} className="overflow-hidden border border-[#e6e1d8]">
                                  <div className="flex items-center justify-between bg-[#fbfaf7] px-2 py-2 text-xs">
                                    <label className="flex items-center gap-2"><input type="checkbox" checked={selectedMediaIds.includes(item.id)} onChange={(e) => setSelectedMediaIds((current) => e.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} /> Select</label>
                                    <select aria-label={`Move ${item.name} to album`} className="max-w-[58%] border border-[#ded8ce] bg-white px-1 py-1 text-[10px]" value={item.album} onChange={(e) => setGalleryMedia((current) => current.map((media) => media.id === item.id ? { ...media, album: e.target.value } : media))}>{mediaAlbums.map((album) => <option key={album}>{album}</option>)}</select>
                                  </div>
                                  {item.kind === "photo" ? <img src={item.dataUrl} alt={item.name} className="aspect-square w-full object-cover" /> : <video src={item.dataUrl} controls className="aspect-square w-full bg-[#211c19] object-contain" />}
                                  <div className="p-2"><p className="truncate text-xs">{item.name}</p><p className="mt-1 text-[10px] text-[#827c72]">{item.album} · {item.kind}</p><button type="button" className="mt-2 text-xs text-red-700" onClick={() => {
                                    setGalleryMedia((current) => current.filter((m) => m.id !== item.id));
                                    setGalleryItems((current) => current.map((g) => g.id === mediaGalleryId ? { ...g, photos: Math.max(0, g.photos - (item.kind === "photo" ? 1 : 0)), videos: Math.max(0, g.videos - (item.kind === "video" ? 1 : 0)) } : g));
                                  }}>Remove media</button></div>
                                </div>
                              ))}
                            </div>
                          ) : <p className="border border-dashed border-[#ded8ce] p-8 text-center text-sm text-[#827c72]">No media in this album yet. Choose files above to get started.</p>}
                        </div>
                        {mediaNotice && <p className="border border-[#d8d0c4] bg-[#f7f4ed] p-3 text-xs text-[#625b52]">{mediaNotice}</p>}
                        <p className="text-[10px] leading-5 text-[#827c72]">Camera capture preview is available on supported mobile browsers. Files currently stay in temporary page memory and are cleared on refresh; persistent cloud/NAS upload and automatic camera-to-gallery sync are not connected yet.</p>
                      </section>
                    );
                  })()}
                  {galleryNotice && <p className="border border-[#d8d0c4] bg-white p-3 text-sm text-[#625b52]">{galleryNotice}</p>}
                  {galleryPreview && (
                    <div className="overflow-hidden border border-[#d8d0c4] bg-[#fbfaf7] shadow-sm">
                      <div className="flex flex-col gap-3 bg-[#30251f] px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="text-[10px] uppercase tracking-[.22em] text-[#d6bd8c]">Customer gallery · Preview mode</div>
                          <h3 className="mt-1 font-serif text-2xl tracking-wide">CHIRAG PHOTOGRAPHY</h3>
                        </div>
                        <button type="button" onClick={() => setGalleryPreview(null)} className="self-start border border-white/40 px-3 py-2 text-xs transition hover:bg-white/10 sm:self-auto">Close preview ×</button>
                      </div>
                      <div className="relative overflow-hidden bg-[#211c19] px-5 py-16 text-center text-white sm:px-10 sm:py-24">
                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#806747]/35 via-[#30251f] to-[#211c19]" />
                        <div className="relative mx-auto max-w-2xl">
                          <div className="text-[10px] uppercase tracking-[.35em] text-[#d6bd8c]">{galleryPreview.eventType} · {galleryPreview.date}</div>
                          <div className="mx-auto my-5 h-px w-16 bg-[#b99a62]" />
                          <h4 className="font-serif text-4xl leading-tight sm:text-5xl">{galleryPreview.title}</h4>
                          <p className="mt-5 text-sm tracking-wide text-[#e2d9ce]">A collection of moments, beautifully remembered.</p>
                          <p className="mt-8 font-serif text-xl text-[#e7d4b1]">Welcome, {galleryPreview.customer}</p>
                          <p className="mt-2 text-xs text-[#d2c7b8]">{galleryPreview.venue || "Venue to be confirmed"}</p>
                        </div>
                      </div>
                      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                          <div className="border border-[#e5dfd4] bg-white p-4 text-center"><div className="font-serif text-3xl text-[#30251f]">{galleryPreview.photos}</div><div className="mt-1 text-[10px] uppercase tracking-[.18em] text-[#827c72]">Photographs</div></div>
                          <div className="border border-[#e5dfd4] bg-white p-4 text-center"><div className="font-serif text-3xl text-[#30251f]">{galleryPreview.videos}</div><div className="mt-1 text-[10px] uppercase tracking-[.18em] text-[#827c72]">Films</div></div>
                          <div className="col-span-2 border border-[#e5dfd4] bg-white p-4 text-center sm:col-span-1"><div className="font-serif text-lg text-[#30251f]">{galleryPreview.status}</div><div className="mt-1 text-[10px] uppercase tracking-[.18em] text-[#827c72]">Gallery status</div></div>
                        </div>
                        <div className="mb-5 mt-10 text-center">
                          <div className="text-[10px] uppercase tracking-[.25em] text-[#9a8058]">The collection</div>
                          <h5 className="mt-2 font-serif text-3xl text-[#30251f]">Beautiful moments</h5>
                          <p className="mt-2 text-xs text-[#827c72]">A little preview of the memories captured for you</p>
                        </div>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                          {[1,2,3,4,5,6,7,8].map((item) => (
                            <div key={item} className={item === 1 || item === 6 ? "flex aspect-[4/5] items-center justify-center bg-[#e9e4da] text-center text-[10px] uppercase tracking-wider text-[#8b7658] sm:col-span-2 sm:row-span-2" : "flex aspect-square items-center justify-center bg-[#e9e4da] text-center text-[10px] uppercase tracking-wider text-[#8b7658]"}>
                              <span>Photo placeholder</span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-10 border-t border-[#ded6c9] pt-6 text-center">
                          <div className="font-serif text-xl text-[#30251f]">Thank you for being part of our story.</div>
                          <p className="mt-2 text-[10px] uppercase tracking-[.2em] text-[#9a8058]">Chirag Photography · Bengaluru</p>
                          <p className="mt-4 text-xs text-[#827c72]">This is a design preview. Real photographs, video playback, downloads and private customer access will be connected in a later stage.</p>
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {gallerySettings && (
                <Modal title="Gallery access settings" onClose={() => setGallerySettings(null)}>
                  <div className="space-y-5">
                    <div>
                      <div className="text-xs uppercase tracking-wider text-[#9a8058]">Gallery</div>
                      <h3 className="mt-1 font-serif text-xl">{gallerySettings.title}</h3>
                      <p className="mt-1 text-xs text-[#827c72]">Customer: {gallerySettings.customer}</p>
                    </div>
                    <Field label="Customer access">
                      <select className={inputClass} value={galleryAccess} onChange={(e) => setGalleryAccess(e.target.value)}>
                        <option>Private link</option>
                        <option>Password protected</option>
                        <option>Restricted customer login</option>
                      </select>
                    </Field>
                    <div className="flex items-center justify-between border border-[#e6e1d8] bg-white p-4">
                      <div><div className="text-sm font-medium">Password protection</div><p className="mt-1 text-xs text-[#827c72]">Require a password before viewing this gallery</p></div>
                      <input aria-label="Enable password protection" type="checkbox" checked={galleryPasswordEnabled} onChange={(e) => setGalleryPasswordEnabled(e.target.checked)} className="h-4 w-4 accent-[#8b7658]" />
                    </div>
                    <div className="flex items-center justify-between border border-[#e6e1d8] bg-white p-4">
                      <div><div className="text-sm font-medium">Allow downloads</div><p className="mt-1 text-xs text-[#827c72]">Let customers download gallery photos and videos</p></div>
                      <input aria-label="Allow customer downloads" type="checkbox" checked={galleryAllowDownloads} onChange={(e) => setGalleryAllowDownloads(e.target.checked)} className="h-4 w-4 accent-[#8b7658]" />
                    </div>
                    <div className="border border-dashed border-[#cfc4b2] bg-[#f7f4ed] p-3 text-xs leading-5 text-[#827c72]">
                      Design prototype only. These settings are not saved or enforced yet. Secure links, passwords and download permissions will be connected with the gallery storage stage.
                    </div>
                    <button type="button" className={buttonClass + " w-full"} onClick={() => { setGallerySettings(null); setGalleryNotice("Gallery access preferences previewed only. Settings are not saved yet."); }}>Save preview settings</button>
                  </div>
                </Modal>
              )}

              {galleryCreateOpen && (
                <Modal title="Create customer gallery" onClose={() => setGalleryCreateOpen(false)}>
                  <form className="space-y-3" onSubmit={(e) => {
                    e.preventDefault();
                    const title = galleryTitle.trim();
                    const customer = galleryCustomer.trim();
                    if (!title || !customer) return;
                    setGalleryItems((current) => [{ id: "local-" + Date.now(), title, customer, eventType: galleryEventType, date: galleryEventDate, venue: galleryVenue.trim(), status: galleryStatus, photos: 0, videos: 0 }, ...current]);
                    setGalleryTitle(""); setGalleryCustomer(""); setGalleryEventType("Wedding"); setGalleryEventDate(today()); setGalleryVenue(""); setGalleryStatus("Draft"); setGalleryProjectId(""); setGalleryCoverName(""); setGalleryCreateOpen(false);
                    setGalleryNotice("Gallery added to this temporary preview. It is not saved to the database.");
                  }}>
                    <Field label="Link existing project (optional)"><select className={inputClass} value={galleryProjectId} onChange={(e) => {
                      const id = e.target.value;
                      setGalleryProjectId(id);
                      const project = projects.find((item) => item.id === id);
                      if (project) {
                        setGalleryTitle(project.project_name);
                        setGalleryCustomer(project.customer_name || "");
                        setGalleryEventType(project.event_type || "Wedding");
                      }
                    }}><option value="">Create without linking a project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.project_name} — {project.customer_name || "Customer"}</option>)}</select></Field>
                    <Field label="Gallery name *"><input required className={inputClass} value={galleryTitle} onChange={(e) => setGalleryTitle(e.target.value)} placeholder="Example: Ananya & Rahul Wedding" /></Field>
                    <Field label="Customer name *"><input required className={inputClass} value={galleryCustomer} onChange={(e) => setGalleryCustomer(e.target.value)} placeholder="Enter customer name" /></Field>
                    <Field label="Event type"><select className={inputClass} value={galleryEventType} onChange={(e) => setGalleryEventType(e.target.value)}>{["Wedding","Engagement","Reception","Haldi","Mehndi","Sangeeth","Birthday","Baby shower","Pre-wedding","Corporate event","Other"].map((item) => <option key={item}>{item}</option>)}</select></Field>
                    <Field label="Event date"><input type="date" className={inputClass} value={galleryEventDate} onChange={(e) => setGalleryEventDate(e.target.value)} /></Field>
                    <Field label="Venue"><input className={inputClass} value={galleryVenue} onChange={(e) => setGalleryVenue(e.target.value)} placeholder="Enter venue" /></Field>
                    <Field label="Cover image (visual selection only)"><input type="file" accept="image/*" className={inputClass} onChange={(e) => setGalleryCoverName(e.target.files?.[0]?.name || "")} /><span className="mt-1 block text-xs text-[#827c72]">{galleryCoverName || "No cover image selected"}. The file is not uploaded or saved.</span></Field>
                    <Field label="Initial status"><select className={inputClass} value={galleryStatus} onChange={(e) => setGalleryStatus(e.target.value)}><option>Draft</option><option>Published</option></select></Field>
                    <p className="text-xs leading-5 text-[#827c72]">This creates a temporary gallery card only. Project linking is for preview purposes; no database changes, file uploads or customer links are made.</p>
                    <button className={buttonClass + " w-full"} type="submit">Create gallery preview</button>
                  </form>
                </Modal>
              )}



              {active === "Settings" && (
                <section className="border border-[#e6e1d8] bg-white p-6">
                  <h2 className="font-serif text-2xl">Studio Settings</h2>
                  <p className="mt-3 text-sm leading-6 text-[#827c72]">
                    Your current profile records and roles are shown below. User creation and role changes should be handled through a secure server-side administrative process, not directly from this browser page.
                  </p>
                  <div className="mt-5 space-y-3">
                    {profiles.map((p) => (
                      <div key={p.id} className="flex justify-between border-b py-3 text-sm">
                        <span>{p.full_name}</span>
                        <span className="text-[#827c72]">{p.role}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </div>

      {customerForm && (
        <Modal title="Add Customer" onClose={() => setCustomerForm(false)}>
          <form onSubmit={saveCustomer} className="space-y-3">
            <Field label="Customer name *">
              <input required className={inputClass} value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </Field>
            <Field label="Mobile number *">
              <input required className={inputClass} value={customerMobile} onChange={(e) => setCustomerMobile(e.target.value)} />
            </Field>
            <Field label="Email">
              <input type="email" className={inputClass} value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} />
            </Field>
            <Field label="Address">
              <input className={inputClass} value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} />
            </Field>
            <Field label="Notes">
              <textarea className={inputClass} rows={3} value={customerNotes} onChange={(e) => setCustomerNotes(e.target.value)} />
            </Field>
            <button disabled={saving} className={`${buttonClass} w-full`}>{saving ? "Saving..." : "Save Customer"}</button>
          </form>
        </Modal>
      )}

      {projectForm && (
        <Modal title="New Booking" onClose={() => setProjectForm(false)}>
          <form onSubmit={saveProject} className="space-y-3">
            <Field label="Customer *">
              <select required className={inputClass} value={selectedCustomer} onChange={(e) => setSelectedCustomer(e.target.value)}>
                <option value="">Choose customer</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name} — {c.mobile}</option>)}
              </select>
            </Field>
            <Field label="Project name *">
              <input required className={inputClass} value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="Example: Rahul Wedding" />
            </Field>
            <Field label="Event type">
              <select className={inputClass} value={eventType} onChange={(e) => setEventType(e.target.value)}>
                {["Wedding", "Engagement", "Reception", "Birthday", "Baby shower", "Pre-wedding", "Maternity", "Corporate", "Other"].map((v) => <option key={v}>{v}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Event date *">
                <input required type="date" className={inputClass} value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
              </Field>
              <Field label="Reporting time">
                <input type="time" className={inputClass} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              </Field>
              <Field label="End time">
                <input type="time" className={inputClass} value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </Field>
              <Field label="Package">
                <input className={inputClass} value={packageName} onChange={(e) => setPackageName(e.target.value)} placeholder="Gold / Platinum" />
              </Field>
            </div>
            <Field label="Venue">
              <input className={inputClass} value={venue} onChange={(e) => setVenue(e.target.value)} />
            </Field>
            <Field label="Total amount (₹)">
              <input type="number" min="0" className={inputClass} value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} />
            </Field>
            <Field label="Booking status">
              <select className={inputClass} value={projectStatus} onChange={(e) => setProjectStatus(e.target.value)}>
                {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Notes">
              <textarea rows={3} className={inputClass} value={projectNotes} onChange={(e) => setProjectNotes(e.target.value)} />
            </Field>
            <button disabled={saving || !customers.length} className={`${buttonClass} w-full`}>{saving ? "Saving..." : "Save Booking"}</button>
            {!customers.length && <p className="text-xs text-red-600">Add a customer first.</p>}
          </form>
        </Modal>
      )}

      {paymentForm && (
        <Modal title="Record Payment" onClose={() => setPaymentForm(false)}>
          <form onSubmit={savePayment} className="space-y-3">
            <Field label="Booking *">
              <select required className={inputClass} value={paymentProject} onChange={(e) => setPaymentProject(e.target.value)}>
                <option value="">Choose booking</option>
                {projects.map((p) => {
                  const balance = Math.max(p.total_amount - (receivedByProject.get(p.id) ?? 0), 0);
                  return <option key={p.id} value={p.id}>{p.project_name} — Balance {money(balance)}</option>;
                })}
              </select>
            </Field>
            <Field label="Amount received (₹) *">
              <input required type="number" min="0.01" step="0.01" className={inputClass} value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} />
            </Field>
            <Field label="Payment date">
              <input required type="date" className={inputClass} value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
            </Field>
            <Field label="Payment method">
              <select className={inputClass} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                {["UPI", "Cash", "Bank Transfer", "Card", "Cheque", "Other"].map((m) => <option key={m}>{m}</option>)}
              </select>
            </Field>
            <Field label="Transaction reference">
              <input className={inputClass} value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} />
            </Field>
            <Field label="Notes">
              <textarea className={inputClass} rows={3} value={paymentNotes} onChange={(e) => setPaymentNotes(e.target.value)} />
            </Field>
            <button disabled={saving} className={`${buttonClass} w-full`}>{saving ? "Saving..." : "Save Payment"}</button>
          </form>
        </Modal>
      )}

      {expenseForm && (
        <Modal title="Add Expense" onClose={() => setExpenseForm(false)}>
          <form onSubmit={saveExpense} className="space-y-3">
            <Field label="Expense name *">
              <input required className={inputClass} value={expenseName} onChange={(e) => setExpenseName(e.target.value)} placeholder="Travel / equipment / food" />
            </Field>
            <Field label="Related project (optional)">
              <select className={inputClass} value={expenseProject} onChange={(e) => setExpenseProject(e.target.value)}>
                <option value="">Studio expense</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.project_name}</option>)}
              </select>
            </Field>
            <Field label="Amount (₹) *">
              <input required type="number" min="0.01" step="0.01" className={inputClass} value={expenseAmount} onChange={(e) => setExpenseAmount(e.target.value)} />
            </Field>
            <Field label="Expense date">
              <input type="date" className={inputClass} value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)} />
            </Field>
            <Field label="Notes">
              <textarea className={inputClass} rows={3} value={expenseNotes} onChange={(e) => setExpenseNotes(e.target.value)} />
            </Field>
            <button disabled={saving} className={`${buttonClass} w-full`}>{saving ? "Saving..." : "Save Expense"}</button>
          </form>
        </Modal>
      )}

      {staffForm && (
        <Modal title="Create Staff Account" onClose={() => setStaffForm(false)}>
          <form onSubmit={createStaffAccount} className="space-y-3">
            <Field label="Full name *">
              <input required className={inputClass} value={staffFullName} onChange={(e) => setStaffFullName(e.target.value)} />
            </Field>
            <Field label="Email address *">
              <input required type="email" className={inputClass} value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} />
            </Field>
            <Field label="Mobile number">
              <input className={inputClass} value={staffMobile} onChange={(e) => setStaffMobile(e.target.value)} />
            </Field>
            <Field label="Role *">
              <select className={inputClass} value={staffRole} onChange={(e) => setStaffRole(e.target.value)}>
                <option value="photographer">Photographer</option>
                <option value="videographer">Videographer</option>
                <option value="editor">Editor</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </Field>
            <Field label="Temporary password * (minimum 10 characters)">
              <input required type="password" minLength={10} autoComplete="new-password" className={inputClass} value={staffPassword} onChange={(e) => setStaffPassword(e.target.value)} />
            </Field>
            <p className="text-xs leading-5 text-[#827c72]">
              Share the temporary password with the staff member securely. Do not reuse your own password.
            </p>
            <button disabled={saving} className={`${buttonClass} w-full`}>{saving ? "Creating account..." : "Create Staff Account"}</button>
          </form>
        </Modal>
      )}

      {assignmentForm && (
        <Modal title="Assign Staff to Event" onClose={() => setAssignmentForm(false)}>
          <form onSubmit={saveAssignment} className="space-y-3">
            <Field label="Event *">
              <select required className={inputClass} value={assignmentEvent} onChange={(e) => setAssignmentEvent(e.target.value)}>
                <option value="">Choose event</option>
                {events.map((e) => <option key={e.id} value={e.id}>{e.event_name} — {e.event_date}</option>)}
              </select>
            </Field>
            <Field label="Staff member *">
              <select required className={inputClass} value={assignmentStaff} onChange={(e) => setAssignmentStaff(e.target.value)}>
                <option value="">Choose staff</option>
                {profiles.filter((p) => ["owner", "admin", "photographer", "videographer", "editor", "manager"].includes(p.role)).map((p) => <option key={p.id} value={p.id}>{p.full_name} — {p.role}</option>)}
              </select>
            </Field>
            <Field label="Assignment role">
              <select className={inputClass} value={assignmentRole} onChange={(e) => setAssignmentRole(e.target.value)}>
                {["Photographer", "Videographer", "Editor", "Drone operator", "Assistant", "Other"].map((r) => <option key={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="Staff payment amount (₹)">
              <input type="number" min="0" className={inputClass} value={assignmentPayment} onChange={(e) => setAssignmentPayment(e.target.value)} />
            </Field>
            <button disabled={saving} className={`${buttonClass} w-full`}>{saving ? "Saving..." : "Save Assignment"}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm">
      {label}
      {children}
    </label>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="admin-modal-overlay fixed inset-0 z-[150] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
      <div className="my-6 w-full max-w-xl border border-[#e6e1d8] bg-[#fbfaf7] p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-serif text-2xl">{title}</h2>
          <button type="button" onClick={onClose} className="text-2xl">×</button>
        </div>
        {children}
        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full border border-[#ddd6cb] px-4 py-3 text-sm"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
