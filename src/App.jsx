import React, { useEffect, useState, useRef, useCallback } from "react";
import jsQR from "jsqr";
import { QRCodeSVG } from "qrcode.react";
import {
  ShieldCheck,
  UserCheck,
  QrCode,
  Users,
  Clock,
  Award,
  CheckCircle2,
  XCircle,
  Printer,
  Search,
  Upload,
  Download,
  UserPlus,
  IdCard,
  ClipboardCheck,
  Camera,
  RotateCcw,
  RefreshCw,
  Lock,
  LogOut,
  FileText,
  Send,
  MessageSquare,
  ClipboardList,
  Plus,
  ExternalLink,
  Settings,
} from "lucide-react";

const SHEET_API_URL =
  "https://script.google.com/macros/s/AKfycbyNLaONTXoXjvSJdT0pOpR9p2XPuu72sjujxDS4xadyLhv4txSmDyPmF74RjlL0lOIU/exec";

// Organizer Login Credentials
const ORGANIZER_USERNAME = "organizer";
const ORGANIZER_PASSWORD = "PDMU-ORG-2026";

// Logo path sa public/ folder (i-save ang LOGO ICON.png sa public/LOGO ICON.png)
const LOGO_ICON_SRC = `${import.meta.env.BASE_URL || "/"}LOGO ICON.png`;

// Default SMS Webhook URL (pwede pud i-configure diretso sa Organizer Desk > SMS & Reminders)
const DEFAULT_SMS_WEBHOOK_URL = "";

const STORAGE_KEYS = {
  ROSTER: "pdmu_caraga_roster_v1",
  SLOTS: "pdmu_caraga_slot_schedules_v1",
  MIN_SLOTS: "pdmu_caraga_min_slots_v1",
  RESOURCES: "pdmu_caraga_resources_v1",
  PRE_TEST: "pdmu_caraga_pre_test_v1",
  POST_EVAL: "pdmu_caraga_post_eval_v1",
  SMS_LOGS: "pdmu_caraga_sms_logs_v1",
  SMS_WEBHOOK: "pdmu_caraga_sms_webhook_v1",
  SESSION_USER_ID: "pdmu_caraga_session_user_id_v1",
  SESSION_ORG_AUTH: "pdmu_caraga_session_org_auth_v1",
};

const TIME_SLOTS = [
  { id: "08:00", code: "08:00", label: "Morning In (Morning Session)" },
  { id: "12:00", code: "12:00", label: "Morning Break-out (Lunch)" },
  { id: "13:00", code: "13:00", label: "Afternoon Break-in (PM Session)" },
  { id: "17:00", code: "17:00", label: "Check-out (Session Dismissal)" },
];

const INITIAL_ROSTER = [
  {
    id: "DILG-PAR-1001",
    password: "PDMU-1001",
    phone: "09171234567",
    email: "ian.responte@caraga.dilg.gov.ph",
    name: "Ian Ray R. Responte",
    province: "Agusan del Norte",
    office: "DILG Caraga Regional Office — PDMU",
    designation: "Information Systems Analyst III",
    logs: { "08:00": true, "12:00": true, "13:00": true, "17:00": true },
  },
  {
    id: "DILG-PAR-1002",
    password: "PDMU-1002",
    phone: "09182345678",
    email: "juanito.reyes@lgu.gov.ph",
    name: "Juanito B. Reyes",
    province: "Agusan del Sur",
    office: "Municipal Engineering Office — Prosperidad",
    designation: "Municipal Engineer",
    logs: { "08:00": true, "12:00": true, "13:00": false, "17:00": false },
  },
  {
    id: "DILG-PAR-1003",
    password: "PDMU-1003",
    phone: "09193456789",
    email: "mariaclara.santos@lgu.gov.ph",
    name: "Maria Clara S. Santos",
    province: "Surigao del Norte",
    office: "City Planning & Development Office — Surigao City",
    designation: "Project Development Officer",
    logs: { "08:00": true, "12:00": false, "13:00": false, "17:00": false },
  },
];

const INITIAL_SLOT_SCHEDULES = {
  "08:00": "07:30 AM – 09:00 AM",
  "12:00": "11:45 AM – 12:30 PM",
  "13:00": "12:45 PM – 02:00 PM",
  "17:00": "04:30 PM – 06:00 PM",
};

const INITIAL_RESOURCES = [
  {
    id: "RES-1",
    title: "PDMU Monitoring & Evaluation Guidelines (Overview)",
    category: "Organizer Material",
    uploadedBy: "Organizer (PDMU Caraga)",
    url: "https://dilg.gov.ph",
    fileName: "PDMU-ME-Guidelines.pdf",
    createdAt: "2026-11-30 08:00 AM",
  },
  {
    id: "RES-2",
    title: "LGU Project Validation & MOV Checklist",
    category: "Organizer Material",
    uploadedBy: "Organizer (PDMU Caraga)",
    url: "https://subaybayan.dilg.gov.ph",
    fileName: "LGU-MOV-Checklist.xlsx",
    createdAt: "2026-11-30 08:15 AM",
  },
];

const PRE_TEST_QUESTIONS = [
  {
    id: "q1",
    question:
      "1. Unsa ang pangunahing katuyuan sa project monitoring sa PDMU?",
    options: [
      "A. Masiguro ang timely ug compliant nga implementasyon sa proyekto",
      "B. Ilisan ang procurement rules sa LGU",
      "C. I-delay ang liquidation sa pondo",
    ],
    correct: "A",
  },
  {
    id: "q2",
    question:
      "2. Unsa ang gikinahanglan aron ma-verify ang physical progress sa site?",
    options: [
      "A. Verbal update lamang sa telepono",
      "B. Means of Verification (MOVs), geotagged photos, ug actual validation",
      "C. Paghulat sa sunod tuig nga report",
    ],
    correct: "B",
  },
  {
    id: "q3",
    question:
      "3. Nganong importante ang tukmang attendance logs sa matag session?",
    options: [
      "A. Para sa documentation ug certificate eligibility tracking",
      "B. Wala kini kalabotan sa kalihokan",
      "C. Para lang sa snacks",
    ],
    correct: "A",
  },
];

const PROVINCES = [
  "Agusan del Norte",
  "Agusan del Sur",
  "Dinagat Islands",
  "Surigao del Norte",
  "Surigao del Sur",
  "DILG Caraga Regional Office",
];

function getLoggedCount(logs) {
  return TIME_SLOTS.filter((s) => !!logs?.[s.id]).length;
}

function generatePasswordForId(idStr) {
  const match = String(idStr || "").match(/(\d+)$/);
  const num = match ? match[1] : String(Math.floor(1000 + Math.random() * 9000));
  return `PDMU-${num}`;
}

function normalizeRosterList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((p) => p && p.id && p.name)
    .map((p) => ({
      id: String(p.id),
      password: String(p.password || generatePasswordForId(p.id)),
      phone: String(p.phone || ""),
      email: String(p.email || ""),
      name: String(p.name),
      province: String(p.province || "Agusan del Norte"),
      office: String(p.office || ""),
      designation: String(p.designation || "LGU / PDMU Participant"),
      logs: {
        "08:00": Boolean(p.logs?.["08:00"]),
        "12:00": Boolean(p.logs?.["12:00"]),
        "13:00": Boolean(p.logs?.["13:00"]),
        "17:00": Boolean(p.logs?.["17:00"]),
      },
    }));
}

function loadSavedRoster() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ROSTER);
    if (!raw) return INITIAL_ROSTER;
    const parsed = JSON.parse(raw);
    const normalized = normalizeRosterList(parsed);
    return normalized.length > 0 ? normalized : INITIAL_ROSTER;
  } catch {
    return INITIAL_ROSTER;
  }
}

function loadSavedSlots() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SLOTS);
    if (!raw) return INITIAL_SLOT_SCHEDULES;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? { ...INITIAL_SLOT_SCHEDULES, ...parsed }
      : INITIAL_SLOT_SCHEDULES;
  } catch {
    return INITIAL_SLOT_SCHEDULES;
  }
}

function loadSavedMinSlots() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MIN_SLOTS);
    const num = Number(raw);
    return num >= 1 && num <= 4 ? num : 2;
  } catch {
    return 2;
  }
}

function loadJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function playScanBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(980, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
  } catch {
    // Ignore audio restrictions
  }
}

export default function App() {
  const [viewMode, setViewMode] = useState("participant");
  const [logoLoadError, setLogoLoadError] = useState(false);

  // Organizer Authentication State
  const [isOrganizerLoggedIn, setIsOrganizerLoggedIn] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SESSION_ORG_AUTH) === "true";
    } catch {
      return false;
    }
  });
  const [orgUsernameInput, setOrgUsernameInput] = useState("");
  const [orgPasswordInput, setOrgPasswordInput] = useState("");
  const [orgLoginError, setOrgLoginError] = useState("");

  // Organizer States
  const [orgTab, setOrgTab] = useState("scanner");
  const [activeSlot, setActiveSlot] = useState("08:00");
  const [roster, setRoster] = useState(loadSavedRoster);
  const [scanInput, setScanInput] = useState("");
  const [scanFeedback, setScanFeedback] = useState(null);
  const [scanSuccessFlash, setScanSuccessFlash] = useState(null);
  const [rosterSearch, setRosterSearch] = useState("");
  const [provinceFilter, setProvinceFilter] = useState("All");
  const [minSlotsRequired, setMinSlotsRequired] = useState(loadSavedMinSlots);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState("");

  // Additional Features State (Resources, Pre-Test, Post-Evaluation, SMS Reminders, Participant Account)
  const [resources, setResources] = useState(() =>
    loadJsonStorage(STORAGE_KEYS.RESOURCES, INITIAL_RESOURCES)
  );
  const [preTestSubmissions, setPreTestSubmissions] = useState(() =>
    loadJsonStorage(STORAGE_KEYS.PRE_TEST, {})
  );
  const [postEvalSubmissions, setPostEvalSubmissions] = useState(() =>
    loadJsonStorage(STORAGE_KEYS.POST_EVAL, {})
  );
  const [smsLogs, setSmsLogs] = useState(() =>
    loadJsonStorage(STORAGE_KEYS.SMS_LOGS, [])
  );
  const [smsWebhookUrl, setSmsWebhookUrl] = useState(() => {
    try {
      return (
        localStorage.getItem(STORAGE_KEYS.SMS_WEBHOOK) ||
        DEFAULT_SMS_WEBHOOK_URL
      );
    } catch {
      return DEFAULT_SMS_WEBHOOK_URL;
    }
  });
  const [showSmsConfig, setShowSmsConfig] = useState(false);
  const [smsConfigSaved, setSmsConfigSaved] = useState(false);

  // Participant Account & Login State
  const [loggedInUserId, setLoggedInUserId] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SESSION_USER_ID) || "";
    } catch {
      return "";
    }
  });
  const [loginIdInput, setLoginIdInput] = useState("");
  const [loginPasswordInput, setLoginPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [authScreenMode, setAuthScreenMode] = useState("login"); // "login" | "register"

  // Resource Upload Form State
  const [resForm, setResForm] = useState({
    title: "",
    url: "",
    fileName: "",
  });
  const [resNotice, setResNotice] = useState("");

  // Pre-Test & Post-Evaluation Form State
  const [preAnswersDraft, setPreAnswersDraft] = useState({
    q1: "A",
    q2: "B",
    q3: "A",
  });
  const [preNotice, setPreNotice] = useState("");

  const [postEvalDraft, setPostEvalDraft] = useState({
    rating: "5",
    relevance: "5",
    facilitators: "5",
    comments: "",
  });
  const [postNotice, setPostNotice] = useState("");

  // Organizer SMS / Reminder State
  const [smsTargetMode, setSmsTargetMode] = useState("all"); // "all" | "single"
  const [smsRecipientId, setSmsRecipientId] = useState(
    () => loadSavedRoster()[0]?.id || INITIAL_ROSTER[0].id
  );
  const [smsTemplateType, setSmsTemplateType] = useState("pm_session"); // "morning_session" | "pm_session" | "credentials_reminder" | "custom"
  const [smsCustomText, setSmsCustomText] = useState(
    "Reminder: Mag-ready na para sa sunod nga activity. I-open ang attendance portal gamit ang imong ID ug password."
  );
  const [smsStatusMsg, setSmsStatusMsg] = useState("");

  // Organizer Resource Add State
  const [orgResForm, setOrgResForm] = useState({
    title: "",
    url: "",
    fileName: "",
  });

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const rosterRef = useRef(roster);
  const activeSlotRef = useRef(activeSlot);
  const flashTimerRef = useRef(null);
  const inFlightPostsRef = useRef(0);
  const lastLocalUpdateAtRef = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.SESSION_ORG_AUTH,
        isOrganizerLoggedIn ? "true" : "false"
      );
    } catch {
      // Ignore storage errors
    }
  }, [isOrganizerLoggedIn]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.RESOURCES, JSON.stringify(resources));
    } catch {
      // Ignore storage quota errors
    }
  }, [resources]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.PRE_TEST,
        JSON.stringify(preTestSubmissions)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [preTestSubmissions]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.POST_EVAL,
        JSON.stringify(postEvalSubmissions)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [postEvalSubmissions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SMS_LOGS, JSON.stringify(smsLogs));
    } catch {
      // Ignore storage quota errors
    }
  }, [smsLogs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SMS_WEBHOOK, smsWebhookUrl.trim());
    } catch {
      // Ignore storage errors
    }
  }, [smsWebhookUrl]);

  useEffect(() => {
    try {
      if (loggedInUserId) {
        localStorage.setItem(STORAGE_KEYS.SESSION_USER_ID, loggedInUserId);
      } else {
        localStorage.removeItem(STORAGE_KEYS.SESSION_USER_ID);
      }
    } catch {
      // Ignore storage errors
    }
  }, [loggedInUserId]);

  const commitRosterImmediate = useCallback((nextList) => {
    const normalized = normalizeRosterList(nextList);
    rosterRef.current = normalized;
    setRoster(normalized);
    try {
      localStorage.setItem(STORAGE_KEYS.ROSTER, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota errors
    }
    return normalized;
  }, []);

  useEffect(() => {
    rosterRef.current = roster;
    try {
      localStorage.setItem(STORAGE_KEYS.ROSTER, JSON.stringify(roster));
    } catch {
      // Ignore storage quota errors
    }
  }, [roster]);

  useEffect(() => {
    activeSlotRef.current = activeSlot;
  }, [activeSlot]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MIN_SLOTS, String(minSlotsRequired));
    } catch {
      // Ignore storage errors
    }
  }, [minSlotsRequired]);

  const [slotSchedules, setSlotSchedules] = useState(loadSavedSlots);
  const [slotSavedNotice, setSlotSavedNotice] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(slotSchedules));
    } catch {
      // Ignore storage errors
    }
  }, [slotSchedules]);

  const fetchRosterFromSheet = useCallback(
    async (seedIfEmpty = false, silent = false) => {
      if (!SHEET_API_URL) {
        if (!silent) setSyncStatus("Local mode (walay Sheet URL)");
        return;
      }

      if (
        silent &&
        (inFlightPostsRef.current > 0 ||
          Date.now() - lastLocalUpdateAtRef.current < 1500)
      ) {
        return;
      }

      if (!silent) setIsSyncing(true);
      try {
        const res = await fetch(
          `${SHEET_API_URL}${
            SHEET_API_URL.includes("?") ? "&" : "?"
          }_t=${Date.now()}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );
        const data = await res.json();
        if (
          silent &&
          (inFlightPostsRef.current > 0 ||
            Date.now() - lastLocalUpdateAtRef.current < 1500)
        ) {
          return;
        }

        if (data && data.ok) {
          const remoteRoster = normalizeRosterList(data.roster);
          if (remoteRoster.length > 0) {
            const prevById = new Map(
              rosterRef.current.map((item) => [item.id.toLowerCase(), item])
            );
            const merged = remoteRoster.map((rItem) => {
              const existing = prevById.get(rItem.id.toLowerCase());
              return {
                ...rItem,
                password:
                  rItem.password ||
                  existing?.password ||
                  generatePasswordForId(rItem.id),
                phone: rItem.phone || existing?.phone || "",
                email: rItem.email || existing?.email || "",
              };
            });
            commitRosterImmediate(merged);
            setSyncStatus("Real-time synced sa Google Sheets");
          } else if (seedIfEmpty) {
            const seedRes = await fetch(SHEET_API_URL, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({
                action: "sync_initial",
                roster: INITIAL_ROSTER,
              }),
            });
            const seedData = await seedRes.json();
            const seeded = normalizeRosterList(seedData?.roster);
            if (seeded.length > 0) {
              commitRosterImmediate(seeded);
            }
            setSyncStatus("Na-initialize sa Google Sheets");
          }
        }
      } catch {
        if (!silent) setSyncStatus("Offline / Dili ma-reach ang Sheet");
      } finally {
        if (!silent) setIsSyncing(false);
      }
    },
    [commitRosterImmediate]
  );

  const postToSheet = useCallback(
    async (payload) => {
      if (!SHEET_API_URL) return;
      inFlightPostsRef.current += 1;
      lastLocalUpdateAtRef.current = Date.now();
      setIsSyncing(true);
      try {
        const res = await fetch(SHEET_API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.roster)) {
          const serverRoster = normalizeRosterList(data.roster);
          if (serverRoster.length > 0) {
            const prevById = new Map(
              rosterRef.current.map((item) => [item.id.toLowerCase(), item])
            );
            const merged = serverRoster.map((rItem) => {
              const existing = prevById.get(rItem.id.toLowerCase());
              return {
                ...rItem,
                password:
                  rItem.password ||
                  existing?.password ||
                  generatePasswordForId(rItem.id),
                phone: rItem.phone || existing?.phone || "",
                email: rItem.email || existing?.email || "",
              };
            });
            commitRosterImmediate(merged);
          }
          setSyncStatus("Na-save sa Google Sheets");
        }
      } catch {
        setSyncStatus("Na-save locally (i-retry sync)");
      } finally {
        inFlightPostsRef.current = Math.max(0, inFlightPostsRef.current - 1);
        setIsSyncing(false);
      }
    },
    [commitRosterImmediate]
  );

  useEffect(() => {
    fetchRosterFromSheet(true, false);

    if (!SHEET_API_URL) return;
    const interval = setInterval(() => {
      fetchRosterFromSheet(false, true);
    }, 2500);

    const handleWakeOrFocus = () => {
      if (document.visibilityState === "visible") {
        fetchRosterFromSheet(false, true);
      }
    };

    document.addEventListener("visibilitychange", handleWakeOrFocus);
    window.addEventListener("focus", handleWakeOrFocus);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleWakeOrFocus);
      window.removeEventListener("focus", handleWakeOrFocus);
    };
  }, [fetchRosterFromSheet]);

  const [selectedCertParticipantId, setSelectedCertParticipantId] = useState(
    () => loadSavedRoster()[0]?.id || INITIAL_ROSTER[0].id
  );
  const [customCertBg, setCustomCertBg] = useState(null);
  const [customCertName, setCustomCertName] = useState("");
  const [eventTitle, setEventTitle] = useState(
    "PDMU Caraga Regional Technical Forum & Monitoring Capacity Building"
  );
  const [eventDate, setEventDate] = useState("November 30, 2026");
  const [signatoryName, setSignatoryName] = useState("PDMU Regional Head");
  const [signatoryRole, setSignatoryRole] = useState(
    "Project Development and Monitoring Unit — DILG Region XIII (Caraga)"
  );
  const [nameTopPct, setNameTopPct] = useState(46);

  // Participant sub-tabs once logged in: "profile" | "logs" | "materials" | "tests"
  const [participantTab, setParticipantTab] = useState("profile");

  const [regForm, setRegForm] = useState({
    name: "",
    province: "Agusan del Norte",
    office: "",
    designation: "",
    phone: "",
    email: "",
  });
  const [newlyRegistered, setNewlyRegistered] = useState(null);

  const currentSlotObj =
    TIME_SLOTS.find((s) => s.id === activeSlot) || TIME_SLOTS[0];

  const triggerGreenScanFlash = (person, slotLabel, count) => {
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    setScanSuccessFlash({
      name: person.name,
      id: person.id,
      slotLabel,
      count,
    });
    playScanBeep();
    flashTimerRef.current = setTimeout(() => {
      setScanSuccessFlash(null);
    }, 1800);
  };

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  const handleOrganizerScan = (rawValue) => {
    const raw = (rawValue ?? scanInput).trim();
    if (!raw) {
      setScanFeedback({
        type: "error",
        message: "Walay Participant ID o QR code nga nabasa.",
      });
      return;
    }

    const query = raw.toLowerCase();
    const currentRoster = rosterRef.current;
    const slotId = activeSlotRef.current;
    const slotInfo = TIME_SLOTS.find((s) => s.id === slotId) || TIME_SLOTS[0];

    const found = currentRoster.find(
      (p) =>
        p.id.toLowerCase() === query ||
        p.name.toLowerCase() === query ||
        p.id.toLowerCase().includes(query) ||
        p.name.toLowerCase().includes(query)
    );

    if (!found) {
      setScanFeedback({
        type: "error",
        message: `Na-detect ang QR (${raw}), pero wala makit-i sa roster.`,
      });
      return;
    }

    lastLocalUpdateAtRef.current = Date.now();
    const updatedPerson = {
      ...found,
      logs: { ...found.logs, [slotId]: true },
    };
    const nextRoster = currentRoster.map((p) =>
      p.id === found.id ? updatedPerson : p
    );
    commitRosterImmediate(nextRoster);

    const nextCount = getLoggedCount(updatedPerson.logs);
    const slotLabel = `${slotInfo.code} — ${slotInfo.label}`;

    setSelectedCertParticipantId(found.id);
    triggerGreenScanFlash(updatedPerson, slotLabel, nextCount);
    setScanFeedback({
      type: "success",
      participant: updatedPerson,
      slotLabel,
      timeRecorded: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
    setScanInput("");
    postToSheet({ action: "scan", id: found.id, slot: slotId });
  };

  useEffect(() => {
    const stopCamera = () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      setIsCameraActive(false);
    };

    if (viewMode !== "organizer" || !isOrganizerLoggedIn || orgTab !== "scanner") {
      stopCamera();
      return;
    }

    let isActive = true;
    let lastCode = "";
    let lastScanAt = 0;

    setCameraError("");
    setIsCameraActive(false);

    const scanFrame = () => {
      if (!isActive) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        const width = video.videoWidth;
        const height = video.videoHeight;

        if (width > 0 && height > 0) {
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, width, height);
            const imageData = ctx.getImageData(0, 0, width, height);
            const code = jsQR(
              imageData.data,
              imageData.width,
              imageData.height,
              { inversionAttempts: "attemptBoth" }
            );

            if (code && code.data) {
              const decoded = String(code.data).trim();
              const now = Date.now();
              if (
                decoded &&
                !(decoded === lastCode && now - lastScanAt < 2200)
              ) {
                lastCode = decoded;
                lastScanAt = now;
                handleOrganizerScan(decoded);
              }
            }
          }
        }
      }

      rafRef.current = requestAnimationFrame(scanFrame);
    };

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (isActive) {
          setCameraError(
            "Wala mosuporta og camera ang browser o dili HTTPS ang connection."
          );
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!isActive) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setIsCameraActive(true);
        rafRef.current = requestAnimationFrame(scanFrame);
      } catch (err) {
        if (isActive) {
          setIsCameraActive(false);
          setCameraError(
            err?.message ||
              "Dili ma-open ang camera. I-allow ang Camera permission sa browser."
          );
        }
      }
    };

    startCamera();

    return () => {
      isActive = false;
      stopCamera();
    };
  }, [viewMode, isOrganizerLoggedIn, orgTab]);

  const handleOrganizerLogin = (e) => {
    e.preventDefault();
    const userTrim = orgUsernameInput.trim().toLowerCase();
    const passTrim = orgPasswordInput.trim();
    if (
      userTrim === ORGANIZER_USERNAME.toLowerCase() &&
      passTrim === ORGANIZER_PASSWORD
    ) {
      setOrgLoginError("");
      setIsOrganizerLoggedIn(true);
      setOrgUsernameInput("");
      setOrgPasswordInput("");
      fetchRosterFromSheet(false, true);
    } else {
      setOrgLoginError(
        "Sayop ang Organizer Username o Password. Restricted kini sa authorized organizers lamang."
      );
    }
  };

  const handleOrganizerLogout = () => {
    setIsOrganizerLoggedIn(false);
    setViewMode("participant");
  };

  const handleToggleSlot = (participantId, slotId) => {
    lastLocalUpdateAtRef.current = Date.now();
    const nextRoster = rosterRef.current.map((p) =>
      p.id === participantId
        ? { ...p, logs: { ...p.logs, [slotId]: !p.logs[slotId] } }
        : p
    );
    commitRosterImmediate(nextRoster);
    postToSheet({ action: "toggle", id: participantId, slot: slotId });
  };

  const handleResetDemoData = () => {
    lastLocalUpdateAtRef.current = Date.now();
    localStorage.removeItem(STORAGE_KEYS.ROSTER);
    localStorage.removeItem(STORAGE_KEYS.SLOTS);
    localStorage.removeItem(STORAGE_KEYS.MIN_SLOTS);
    localStorage.removeItem(STORAGE_KEYS.RESOURCES);
    localStorage.removeItem(STORAGE_KEYS.PRE_TEST);
    localStorage.removeItem(STORAGE_KEYS.POST_EVAL);
    localStorage.removeItem(STORAGE_KEYS.SMS_LOGS);
    localStorage.removeItem(STORAGE_KEYS.SESSION_USER_ID);
    commitRosterImmediate(INITIAL_ROSTER);
    setSlotSchedules(INITIAL_SLOT_SCHEDULES);
    setMinSlotsRequired(2);
    setResources(INITIAL_RESOURCES);
    setPreTestSubmissions({});
    setPostEvalSubmissions({});
    setSmsLogs([]);
    setLoggedInUserId("");
    setSelectedCertParticipantId(INITIAL_ROSTER[0].id);
    setNewlyRegistered(null);
    setScanFeedback(null);
    setScanSuccessFlash(null);
  };

  const handleExportCsv = () => {
    const headers = [
      "Participant ID",
      "Full Name",
      "Phone",
      "Email",
      "Province",
      "Office / LGU",
      "Designation",
      "08:00 Morning In",
      "12:00 Morning Break-out",
      "13:00 Afternoon Break-in",
      "17:00 Check-out",
      "Logged Slots",
      "Certificate Eligible",
    ];
    const rows = roster.map((p) => {
      const count = getLoggedCount(p.logs);
      const eligible = count >= minSlotsRequired ? "YES" : "NO";
      return [
        p.id,
        p.name,
        p.phone || "",
        p.email || "",
        p.province,
        p.office,
        p.designation,
        p.logs["08:00"] ? "LOGGED" : "NO LOG",
        p.logs["12:00"] ? "LOGGED" : "NO LOG",
        p.logs["13:00"] ? "LOGGED" : "NO LOG",
        p.logs["17:00"] ? "LOGGED" : "NO LOG",
        `${count}/4`,
        eligible,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "DILG-PDMU-Caraga-Attendance-Roster.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCertImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCustomCertName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setCustomCertBg(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleParticipantLogin = (e) => {
    e.preventDefault();
    const idTrim = loginIdInput.trim().toLowerCase();
    const passTrim = loginPasswordInput.trim();
    if (!idTrim || !passTrim) {
      setLoginError("Ibutang ang imong Account ID / Username ug Password.");
      return;
    }

    const match = rosterRef.current.find(
      (p) =>
        (p.id.toLowerCase() === idTrim ||
          (p.email && p.email.toLowerCase() === idTrim)) &&
        String(p.password || "").trim() === passTrim
    );

    if (!match) {
      setLoginError(
        "Sayop ang Account ID o Password. Kung bag-o ka, mag-register una para mahatagan og account ug password."
      );
      return;
    }

    setLoginError("");
    setLoggedInUserId(match.id);
    setParticipantTab("profile");
    setLoginIdInput("");
    setLoginPasswordInput("");
    fetchRosterFromSheet(false, true);
  };

  const handleParticipantLogout = () => {
    setLoggedInUserId("");
    setParticipantTab("profile");
    setAuthScreenMode("login");
  };

  const handleParticipantRegister = (e) => {
    e.preventDefault();
    if (!regForm.name.trim() || !regForm.office.trim() || !regForm.phone.trim())
      return;

    lastLocalUpdateAtRef.current = Date.now();
    const existingNums = rosterRef.current
      .map((p) => {
        const m = String(p.id).match(/(\d+)$/);
        return m ? Number(m[1]) : 1000;
      })
      .filter((n) => !Number.isNaN(n));
    const maxNum = existingNums.length > 0 ? Math.max(...existingNums) : 1003;
    const newId = `DILG-PAR-${maxNum + 1}`;
    const generatedPass = generatePasswordForId(newId);

    const created = {
      id: newId,
      password: generatedPass,
      phone: regForm.phone.trim(),
      email: regForm.email.trim(),
      name: regForm.name.trim(),
      province: regForm.province,
      office: regForm.office.trim(),
      designation: regForm.designation.trim() || "LGU / PDMU Participant",
      logs: { "08:00": false, "12:00": false, "13:00": false, "17:00": false },
    };

    commitRosterImmediate([created, ...rosterRef.current]);
    setLoggedInUserId(newId);
    setParticipantTab("profile");
    setNewlyRegistered(created);
    setSmsLogs((prev) => [
      {
        id: `SMS-${Date.now()}`,
        to: created.phone,
        recipientName: created.name,
        type: "Welcome & Account Credentials",
        message: `DILG PDMU Caraga: Registered ka na! Account ID: ${created.id} | Password: ${created.password}. Gamita kini sa pag-login sa attendance web app.`,
        sentAt: new Date().toLocaleString(),
        gatewayStatus: "Logged (No Webhook)",
      },
      ...prev,
    ]);
    setRegForm({
      name: "",
      province: "Agusan del Norte",
      office: "",
      designation: "",
      phone: "",
      email: "",
    });
    postToSheet({ action: "register", participant: created });
  };

  const handleAddParticipantResource = (e) => {
    e.preventDefault();
    if (!loggedInUser || !resForm.title.trim()) return;

    const newItem = {
      id: `RES-${Date.now()}`,
      title: resForm.title.trim(),
      category: "Participant Upload",
      uploadedBy: `${loggedInUser.name} (${loggedInUser.id})`,
      url: resForm.url.trim() || "",
      fileName: resForm.fileName.trim() || "Uploaded-Material.pdf",
      createdAt: new Date().toLocaleString(),
    };

    setResources((prev) => [newItem, ...prev]);
    setResForm({ title: "", url: "", fileName: "" });
    setResNotice("Na-upload na ang resource material ug makita na dinhi.");
    postToSheet({ action: "add_resource", resource: newItem });
  };

  const handleAddOrganizerResource = (e) => {
    e.preventDefault();
    if (!orgResForm.title.trim()) return;

    const newItem = {
      id: `RES-${Date.now()}`,
      title: orgResForm.title.trim(),
      category: "Organizer Material",
      uploadedBy: "Organizer (PDMU Caraga)",
      url: orgResForm.url.trim() || "",
      fileName: orgResForm.fileName.trim() || "Organizer-Material.pdf",
      createdAt: new Date().toLocaleString(),
    };

    setResources((prev) => [newItem, ...prev]);
    setOrgResForm({ title: "", url: "", fileName: "" });
    setResNotice("Na-publish na ang resource material para sa participants.");
    postToSheet({ action: "add_resource", resource: newItem });
  };

  const handleSubmitPreTest = (e) => {
    e.preventDefault();
    if (!loggedInUser) return;

    let score = 0;
    PRE_TEST_QUESTIONS.forEach((q) => {
      if (preAnswersDraft[q.id] === q.correct) score += 1;
    });

    const record = {
      participantId: loggedInUser.id,
      participantName: loggedInUser.name,
      province: loggedInUser.province,
      answers: { ...preAnswersDraft },
      score,
      total: PRE_TEST_QUESTIONS.length,
      submittedAt: new Date().toLocaleString(),
    };

    setPreTestSubmissions((prev) => ({
      ...prev,
      [loggedInUser.id]: record,
    }));
    setPreNotice(
      `Na-submit na ang imong Pre-Test! Score: ${score}/${PRE_TEST_QUESTIONS.length}.`
    );
    postToSheet({ action: "submit_pre_test", preTest: record });
  };

  const handleSubmitPostEval = (e) => {
    e.preventDefault();
    if (!loggedInUser) return;

    const record = {
      participantId: loggedInUser.id,
      participantName: loggedInUser.name,
      province: loggedInUser.province,
      rating: Number(postEvalDraft.rating),
      relevance: Number(postEvalDraft.relevance),
      facilitators: Number(postEvalDraft.facilitators),
      comments: postEvalDraft.comments.trim(),
      submittedAt: new Date().toLocaleString(),
    };

    setPostEvalSubmissions((prev) => ({
      ...prev,
      [loggedInUser.id]: record,
    }));
    setPostNotice(
      "Salamat! Na-submit na ang imong Post-Evaluation ug makita na kini sa Organizer View."
    );
    postToSheet({ action: "submit_post_eval", postEval: record });
  };

  const buildSmsMessageForPerson = (person) => {
    if (smsTemplateType === "morning_session") {
      return `DILG PDMU Caraga: Mag-start na ang Morning Session (${slotSchedules["08:00"]}). Palihug i-andam ang imong QR Pass para sa attendance check-in.`;
    }
    if (smsTemplateType === "pm_session") {
      return `DILG PDMU Caraga: Mag-start na ang PM Session (${slotSchedules["13:00"]}). Palihug mobalik sa venue para sa Afternoon Break-in & Check-out.`;
    }
    if (smsTemplateType === "credentials_reminder") {
      return `DILG PDMU Caraga Quick Reminder: Para sa Attendance Web App, ang imong Account ID kay ${person.id} ug Password kay ${person.password}.`;
    }
    return `${smsCustomText} (ID: ${person.id} | Pass: ${person.password})`;
  };

  const handleSaveSmsWebhook = (e) => {
    e.preventDefault();
    const cleanUrl = smsWebhookUrl.trim();
    setSmsWebhookUrl(cleanUrl);
    try {
      localStorage.setItem(STORAGE_KEYS.SMS_WEBHOOK, cleanUrl);
    } catch {
      // Ignore storage errors
    }
    setSmsConfigSaved(true);
    setTimeout(() => setSmsConfigSaved(false), 2500);
  };

  const handleSendSmsReminders = async (e) => {
    e.preventDefault();
    const targets =
      smsTargetMode === "single"
        ? roster.filter((p) => p.id === smsRecipientId)
        : roster;

    if (targets.length === 0) return;

    const timestamp = new Date().toLocaleString();
    const activeWebhook = smsWebhookUrl.trim();
    let gatewayStatusLabel = "Local Log Only (No Webhook URL set)";

    if (activeWebhook) {
      try {
        const res = await fetch(activeWebhook, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "send_sms",
            messages: targets.map((person) => ({
              to: person.phone,
              recipientName: person.name,
              participantId: person.id,
              message: buildSmsMessageForPerson(person),
              sentAt: timestamp,
            })),
          }),
        });
        gatewayStatusLabel = res.ok
          ? "Sent to SMS Webhook"
          : `Webhook HTTP ${res.status}`;
      } catch {
        gatewayStatusLabel = "Webhook Request Failed (Check CORS/URL)";
      }
    }

    const createdLogs = targets.map((person) => ({
      id: `SMS-${Date.now()}-${person.id}`,
      to: person.phone || "No phone registered",
      recipientName: person.name,
      participantId: person.id,
      type:
        smsTemplateType === "morning_session"
          ? "Morning Session Alert"
          : smsTemplateType === "pm_session"
          ? "PM Session Alert"
          : smsTemplateType === "credentials_reminder"
          ? "Account & Password Reminder"
          : "Custom Activity Alert",
      message: buildSmsMessageForPerson(person),
      sentAt: timestamp,
      gatewayStatus: gatewayStatusLabel,
    }));

    setSmsLogs((prev) => [...createdLogs, ...prev]);
    setSmsStatusMsg(
      `Na-process na ang text reminder para sa ${targets.length} ka participant(s) (${gatewayStatusLabel}).`
    );
    postToSheet({ action: "send_sms", messages: createdLogs });
  };

  const filteredRoster = roster.filter((p) => {
    const matchesProvince =
      provinceFilter === "All" || p.province === provinceFilter;
    const matchesSearch =
      !rosterSearch.trim() ||
      p.name.toLowerCase().includes(rosterSearch.toLowerCase()) ||
      p.id.toLowerCase().includes(rosterSearch.toLowerCase()) ||
      p.office.toLowerCase().includes(rosterSearch.toLowerCase());
    return matchesProvince && matchesSearch;
  });

  const activeCertPerson =
    roster.find((p) => p.id === selectedCertParticipantId) || roster[0];
  const activeCertCount = getLoggedCount(activeCertPerson.logs);
  const activeCertEligible = activeCertCount >= minSlotsRequired;

  const loggedInUser =
    roster.find((p) => p.id === loggedInUserId) || null;
  const participantLoggedCount = loggedInUser
    ? getLoggedCount(loggedInUser.logs)
    : 0;
  const participantEligible = participantLoggedCount >= minSlotsRequired;
  const myPreTest = loggedInUser ? preTestSubmissions[loggedInUser.id] : null;
  const myPostEval = loggedInUser
    ? postEvalSubmissions[loggedInUser.id]
    : null;

  const preTestList = Object.values(preTestSubmissions);
  const postEvalList = Object.values(postEvalSubmissions);

  return (
    <div className="min-h-screen bg-[#F3F6FA] text-slate-900 flex flex-col">
      {/* Top Official Header */}
      <header className="bg-[#071B3A] text-white border-b-4 border-[#FACC15] print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {!logoLoadError ? (
              <img
                src={LOGO_ICON_SRC}
                alt="PDMU Logo"
                onError={() => setLogoLoadError(true)}
                className="w-11 h-11 rounded-xl object-cover bg-white/10 p-0.5 shadow shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-[#FACC15] text-[#071B3A] font-extrabold text-xl flex items-center justify-center shadow shrink-0">
                P
              </div>
            )}
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-extrabold tracking-wide text-base sm:text-lg text-white">
                  DILG PDMU CARAGA
                </span>
                <span className="bg-[#FACC15] text-[#071B3A] text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider">
                  OFFICIAL
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Event Attendance &amp; Activity Portal
                {syncStatus ? ` • ${syncStatus}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchRosterFromSheet(false, false)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#0D2752] hover:bg-white/15 text-slate-200 border border-white/10 transition cursor-pointer"
              title="Refresh data from Google Sheets"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#FACC15] ${
                  isSyncing ? "animate-spin" : ""
                }`}
              />
              Sync
            </button>

            <div className="bg-[#0D2752] p-1 rounded-xl border border-white/10 flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setViewMode("participant");
                  fetchRosterFromSheet(false, true);
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                  viewMode === "participant"
                    ? "bg-[#FACC15] text-[#071B3A] shadow"
                    : "text-slate-200 hover:bg-white/10"
                }`}
              >
                <UserCheck className="w-4 h-4" />
                Participant View
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode("organizer");
                  fetchRosterFromSheet(false, true);
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                  viewMode === "organizer"
                    ? "bg-[#FACC15] text-[#071B3A] shadow"
                    : "text-slate-200 hover:bg-white/10"
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                Organizer Desk
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {viewMode === "participant" ? (
          !loggedInUser ? (
            <div className="space-y-6">
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-extrabold text-[#071B3A]">
                    Participant Portal — Login / Register
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Mag-login gamit ang imong Account ID ug Password, o
                    mag-register aron makakuha og account, QR pass, materials,
                    ug pre/post forms.
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAuthScreenMode("login")}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                      authScreenMode === "login"
                        ? "bg-[#071B3A] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <Lock className="w-4 h-4 text-[#FACC15]" />
                    Login with Account
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthScreenMode("register")}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                      authScreenMode === "register"
                        ? "bg-[#071B3A] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <UserPlus className="w-4 h-4 text-amber-500" />
                    New Registration
                  </button>
                </div>
              </section>

              {authScreenMode === "login" ? (
                <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#071B3A] text-[#FACC15] flex items-center justify-center">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-[#071B3A]">
                        Participant Account Login
                      </h2>
                      <p className="text-xs text-slate-600">
                        Gamita ang Account ID (pananglitan: DILG-PAR-1001) ug
                        Password nga gihatag sa registration.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleParticipantLogin} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Account ID or Email *
                      </label>
                      <input
                        type="text"
                        required
                        value={loginIdInput}
                        onChange={(e) => setLoginIdInput(e.target.value)}
                        placeholder="e.g., DILG-PAR-1001"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Password *
                      </label>
                      <input
                        type="password"
                        required
                        value={loginPasswordInput}
                        onChange={(e) => setLoginPasswordInput(e.target.value)}
                        placeholder="e.g., PDMU-1001"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    {loginError && (
                      <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-semibold">
                        {loginError}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full bg-[#071B3A] hover:bg-[#0E2C5C] text-white font-bold text-sm py-3 rounded-xl transition cursor-pointer"
                    >
                      Sign In to My Profile
                    </button>
                  </form>

                  <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
                    Demo credentials para sa test: ID{" "}
                    <span className="font-bold text-slate-800">
                      DILG-PAR-1001
                    </span>{" "}
                    | Password{" "}
                    <span className="font-bold text-slate-800">PDMU-1001</span>
                  </div>
                </div>
              ) : (
                <div className="max-w-2xl mx-auto">
                  <form
                    onSubmit={handleParticipantRegister}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4"
                  >
                    <div>
                      <h2 className="text-lg font-extrabold text-[#071B3A]">
                        Participant Registration
                      </h2>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Punan ang imong detalye apil ang Phone Number para
                        makadawat og Account ID, Password, ug session
                        reminders.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={regForm.name}
                        onChange={(e) =>
                          setRegForm({ ...regForm, name: e.target.value })
                        }
                        placeholder="e.g., Engr. Juanito B. Reyes"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Phone Number (for SMS Reminders) *
                        </label>
                        <input
                          type="tel"
                          required
                          value={regForm.phone}
                          onChange={(e) =>
                            setRegForm({ ...regForm, phone: e.target.value })
                          }
                          placeholder="e.g., 09171234567"
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Email Address (Optional)
                        </label>
                        <input
                          type="email"
                          value={regForm.email}
                          onChange={(e) =>
                            setRegForm({ ...regForm, email: e.target.value })
                          }
                          placeholder="e.g., name@lgu.gov.ph"
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Province *
                      </label>
                      <select
                        value={regForm.province}
                        onChange={(e) =>
                          setRegForm({ ...regForm, province: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                      >
                        {PROVINCES.map((prov) => (
                          <option key={prov} value={prov}>
                            {prov}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        LGU / Municipality / Office *
                      </label>
                      <input
                        type="text"
                        required
                        value={regForm.office}
                        onChange={(e) =>
                          setRegForm({ ...regForm, office: e.target.value })
                        }
                        placeholder="e.g., Municipal Engineering Office — Nasipit"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Designation / Position
                      </label>
                      <input
                        type="text"
                        value={regForm.designation}
                        onChange={(e) =>
                          setRegForm({
                            ...regForm,
                            designation: e.target.value,
                          })
                        }
                        placeholder="e.g., Engineer II / Planning Officer"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-[#FACC15] hover:bg-amber-300 text-[#071B3A] font-extrabold text-sm py-3 rounded-xl transition cursor-pointer shadow-sm"
                    >
                      Register &amp; Create My Account
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            // LOGGED-IN PARTICIPANT VIEW
            <div className="space-y-6">
              {newlyRegistered && newlyRegistered.id === loggedInUser.id && (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-4 text-xs sm:text-sm text-emerald-950 flex flex-wrap items-center justify-between gap-3 print:hidden">
                  <div>
                    <span className="font-extrabold">
                      Welcome, {loggedInUser.name}!
                    </span>{" "}
                    Ang imong login account kay{" "}
                    <span className="font-black underline">
                      {loggedInUser.id}
                    </span>{" "}
                    ug ang imong Password kay{" "}
                    <span className="font-black underline">
                      {loggedInUser.password}
                    </span>{" "}
                    (Phone: {loggedInUser.phone || "—"}). I-save kini para sa
                    imong sunod nga login.
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewlyRegistered(null)}
                    className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 print:hidden">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl font-extrabold text-[#071B3A]">
                      {loggedInUser.name}
                    </h1>
                    <span className="text-xs font-extrabold bg-slate-100 text-[#071B3A] px-2.5 py-0.5 rounded-lg border border-slate-200">
                      {loggedInUser.id}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    My Participant Account • {loggedInUser.province} •{" "}
                    {loggedInUser.office}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setParticipantTab("profile")}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                      participantTab === "profile"
                        ? "bg-[#071B3A] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <IdCard className="w-4 h-4 text-[#FACC15]" />
                    My Profile &amp; QR
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setParticipantTab("logs");
                      fetchRosterFromSheet(false, true);
                    }}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                      participantTab === "logs"
                        ? "bg-[#071B3A] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <ClipboardCheck className="w-4 h-4 text-[#FACC15]" />
                    Attendance Status ({participantLoggedCount}/4)
                  </button>

                  <button
                    type="button"
                    onClick={() => setParticipantTab("materials")}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                      participantTab === "materials"
                        ? "bg-[#071B3A] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <FileText className="w-4 h-4 text-amber-500" />
                    Resource Materials ({resources.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setParticipantTab("tests")}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                      participantTab === "tests"
                        ? "bg-[#071B3A] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <ClipboardList className="w-4 h-4 text-amber-500" />
                    Pre-Test &amp; Post-Eval
                  </button>

                  <button
                    type="button"
                    onClick={handleParticipantLogout}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Logout
                  </button>
                </div>
              </section>

              {participantTab === "profile" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                  <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
                    <div className="border-b border-slate-100 pb-4">
                      <h2 className="text-lg font-extrabold text-[#071B3A]">
                        My Profile &amp; Account Credentials
                      </h2>
                      <p className="text-xs text-slate-500">
                        Ang imong kaugalingong profile ug login credentials para
                        sa attendance app.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                        <div className="text-xs text-slate-500 font-semibold">
                          Account ID / Username
                        </div>
                        <div className="font-extrabold text-[#071B3A] mt-1">
                          {loggedInUser.id}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                        <div className="text-xs text-slate-500 font-semibold">
                          Account Password
                        </div>
                        <div className="font-extrabold text-[#071B3A] mt-1">
                          {loggedInUser.password}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                        <div className="text-xs text-slate-500 font-semibold">
                          Full Name
                        </div>
                        <div className="font-extrabold text-slate-900 mt-1">
                          {loggedInUser.name}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                        <div className="text-xs text-slate-500 font-semibold">
                          Phone Number
                        </div>
                        <div className="font-bold text-slate-900 mt-1">
                          {loggedInUser.phone || "Not provided"}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                        <div className="text-xs text-slate-500 font-semibold">
                          Province / Office
                        </div>
                        <div className="font-bold text-slate-900 mt-1">
                          {loggedInUser.province} • {loggedInUser.office}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                        <div className="text-xs text-slate-500 font-semibold">
                          Designation &amp; Certificate Status
                        </div>
                        <div className="font-bold text-slate-900 mt-1">
                          {loggedInUser.designation} •{" "}
                          <span
                            className={
                              participantEligible
                                ? "text-emerald-700"
                                : "text-amber-700"
                            }
                          >
                            {participantEligible
                              ? `Qualified (${participantLoggedCount}/4)`
                              : `Needs ${minSlotsRequired} (${participantLoggedCount}/4)`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col items-center text-center space-y-4">
                    <span className="text-[11px] font-black uppercase tracking-wider bg-[#071B3A] text-[#FACC15] px-3 py-1 rounded-full">
                      My Venue QR Pass
                    </span>

                    <div className="p-4 rounded-2xl bg-white border-4 border-[#071B3A] flex flex-col items-center justify-center shadow">
                      <QRCodeSVG
                        value={loggedInUser.id}
                        size={148}
                        bgColor="#FFFFFF"
                        fgColor="#071B3A"
                        level="M"
                      />
                      <span className="mt-2.5 text-xs font-black tracking-wider text-[#071B3A]">
                        {loggedInUser.id}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer print:hidden"
                    >
                      <Printer className="w-4 h-4" />
                      Print My QR Pass
                    </button>
                  </section>
                </div>
              )}

              {participantTab === "logs" && (
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#071B3A]">
                        My Attendance Status (Morning, Break-out, Break-in &amp;
                        Check-out)
                      </h2>
                      <p className="text-xs text-slate-600">
                        Real-time status sa imong attendance logs gikan sa QR
                        scan sa organizer.
                      </p>
                    </div>

                    <span
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold ${
                        participantEligible
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : "bg-amber-100 text-amber-900 border border-amber-300"
                      }`}
                    >
                      {participantLoggedCount}/4 Slots Logged •{" "}
                      {participantEligible
                        ? "Qualified for Certificate"
                        : `Needs at least ${minSlotsRequired} slots`}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {TIME_SLOTS.map((slot) => {
                      const isLogged = !!loggedInUser.logs[slot.id];
                      return (
                        <div
                          key={slot.id}
                          className={`rounded-xl border p-4 flex items-start justify-between gap-3 ${
                            isLogged
                              ? "bg-emerald-50/70 border-emerald-200"
                              : "bg-slate-50 border-slate-200"
                          }`}
                        >
                          <div>
                            <div className="text-xs font-black text-[#071B3A]">
                              {slot.code} — {slot.label}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              Schedule: {slotSchedules[slot.id]}
                            </div>
                          </div>

                          {isLogged ? (
                            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Logged
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 bg-slate-200/80 px-2.5 py-1 rounded-lg shrink-0">
                              <XCircle className="w-3.5 h-3.5" />
                              No Log Yet
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {participantTab === "materials" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                  <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#071B3A]">
                        Resource Materials
                      </h2>
                      <p className="text-xs text-slate-600">
                        Mga materials nga gi-provide sa organizer ug mga
                        na-upload nga materials sa participants.
                      </p>
                    </div>

                    <div className="space-y-3">
                      {resources.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#071B3A] text-[#FACC15]">
                                {item.category}
                              </span>
                              <span className="text-sm font-extrabold text-slate-900">
                                {item.title}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 mt-1">
                              File/Ref: {item.fileName} • By:{" "}
                              {item.uploadedBy} • {item.createdAt}
                            </div>
                          </div>

                          {item.url ? (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#071B3A] hover:bg-[#0E2C5C] text-white px-3 py-2 rounded-xl"
                            >
                              Open Material
                              <ExternalLink className="w-3.5 h-3.5 text-[#FACC15]" />
                            </a>
                          ) : (
                            <span className="text-xs font-bold text-slate-600 bg-slate-200/80 px-3 py-1.5 rounded-xl">
                              {item.fileName}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>

                  <form
                    onSubmit={handleAddParticipantResource}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3.5"
                  >
                    <h2 className="text-base font-extrabold text-[#071B3A]">
                      Upload Resource Material
                    </h2>
                    <p className="text-xs text-slate-600">
                      Mag-upload og resource material (file name o link)
                      diretso sa imong view.
                    </p>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Material Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={resForm.title}
                        onChange={(e) =>
                          setResForm({ ...resForm, title: e.target.value })
                        }
                        placeholder="e.g., LGU Progress Presentation"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Attach File (Optional)
                      </label>
                      <input
                        type="file"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            setResForm((prev) => ({
                              ...prev,
                              fileName: f.name,
                              title: prev.title || f.name,
                            }));
                          }
                        }}
                        className="w-full text-xs text-slate-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Document / Drive Link (Optional)
                      </label>
                      <input
                        type="url"
                        value={resForm.url}
                        onChange={(e) =>
                          setResForm({ ...resForm, url: e.target.value })
                        }
                        placeholder="https://..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    {resNotice && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 text-xs font-bold text-emerald-800">
                        {resNotice}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#FACC15] hover:bg-amber-300 text-[#071B3A] font-extrabold text-sm py-2.5 rounded-xl transition cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      Upload Material
                    </button>
                  </form>
                </div>
              )}

              {participantTab === "tests" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  {/* Pre-Test Form */}
                  <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-extrabold text-[#071B3A]">
                          Pre-Test Form
                        </h2>
                        <p className="text-xs text-slate-600">
                          Tubaga sa dili pa magsugod ang activity ug i-check
                          ang imong pre-test record dinhi.
                        </p>
                      </div>
                      {myPreTest && (
                        <span className="text-xs font-extrabold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-lg">
                          Score: {myPreTest.score}/{myPreTest.total}
                        </span>
                      )}
                    </div>

                    <form onSubmit={handleSubmitPreTest} className="space-y-4">
                      {PRE_TEST_QUESTIONS.map((q) => (
                        <div
                          key={q.id}
                          className="rounded-xl border border-slate-200 p-3.5 space-y-2 bg-slate-50/50"
                        >
                          <p className="text-xs font-extrabold text-slate-900">
                            {q.question}
                          </p>
                          <div className="space-y-1.5">
                            {q.options.map((opt) => {
                              const letter = opt.charAt(0);
                              return (
                                <label
                                  key={opt}
                                  className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                                >
                                  <input
                                    type="radio"
                                    name={q.id}
                                    value={letter}
                                    checked={preAnswersDraft[q.id] === letter}
                                    onChange={() =>
                                      setPreAnswersDraft((prev) => ({
                                        ...prev,
                                        [q.id]: letter,
                                      }))
                                    }
                                  />
                                  <span>{opt}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      ))}

                      {preNotice && (
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-800">
                          {preNotice}
                        </div>
                      )}

                      <button
                        type="submit"
                        className="w-full bg-[#071B3A] hover:bg-[#0E2C5C] text-white font-bold text-sm py-2.5 rounded-xl transition cursor-pointer"
                      >
                        {myPreTest ? "Update My Pre-Test" : "Submit Pre-Test"}
                      </button>
                    </form>

                    {myPreTest && (
                      <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
                        Last Submitted: {myPreTest.submittedAt} • Score:{" "}
                        <span className="font-bold text-slate-900">
                          {myPreTest.score}/{myPreTest.total}
                        </span>
                      </div>
                    )}
                  </section>

                  {/* Post-Evaluation Form */}
                  <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-extrabold text-[#071B3A]">
                          Post-Evaluation Form
                        </h2>
                        <p className="text-xs text-slate-600">
                          I-evaluate ang activity. Ang detailed results makita sa
                          Organizer View.
                        </p>
                      </div>
                      {myPostEval && (
                        <span className="text-xs font-extrabold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-lg">
                          Completed
                        </span>
                      )}
                    </div>

                    <form onSubmit={handleSubmitPostEval} className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Overall Activity Rating (1–5)
                        </label>
                        <select
                          value={postEvalDraft.rating}
                          onChange={(e) =>
                            setPostEvalDraft({
                              ...postEvalDraft,
                              rating: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                        >
                          <option value="5">5 — Excellent</option>
                          <option value="4">4 — Very Good</option>
                          <option value="3">3 — Satisfactory</option>
                          <option value="2">2 — Fair</option>
                          <option value="1">1 — Needs Improvement</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Topic Relevance to Work (1–5)
                        </label>
                        <select
                          value={postEvalDraft.relevance}
                          onChange={(e) =>
                            setPostEvalDraft({
                              ...postEvalDraft,
                              relevance: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                        >
                          <option value="5">5 — Highly Relevant</option>
                          <option value="4">4 — Relevant</option>
                          <option value="3">3 — Moderately Relevant</option>
                          <option value="2">2 — Slightly Relevant</option>
                          <option value="1">1 — Not Relevant</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Resource Persons / Facilitators (1–5)
                        </label>
                        <select
                          value={postEvalDraft.facilitators}
                          onChange={(e) =>
                            setPostEvalDraft({
                              ...postEvalDraft,
                              facilitators: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                        >
                          <option value="5">5 — Outstanding</option>
                          <option value="4">4 — Good</option>
                          <option value="3">3 — Fair</option>
                          <option value="2">2 — Below Average</option>
                          <option value="1">1 — Poor</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Feedback / Suggestions
                        </label>
                        <textarea
                          rows={3}
                          value={postEvalDraft.comments}
                          onChange={(e) =>
                            setPostEvalDraft({
                              ...postEvalDraft,
                              comments: e.target.value,
                            })
                          }
                          placeholder="Unsa ang imong feedback sa session?"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>

                      {postNotice && (
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-800">
                          {postNotice}
                        </div>
                      )}

                      <button
                        type="submit"
                        className="w-full bg-[#FACC15] hover:bg-amber-300 text-[#071B3A] font-extrabold text-sm py-2.5 rounded-xl transition cursor-pointer"
                      >
                        {myPostEval
                          ? "Update My Post-Evaluation"
                          : "Submit Post-Evaluation"}
                      </button>
                    </form>

                    {myPostEval && (
                      <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
                        Submitted: {myPostEval.submittedAt} • Rating:{" "}
                        <span className="font-bold text-slate-900">
                          {myPostEval.rating}/5
                        </span>
                      </div>
                    )}
                  </section>
                </div>
              )}
            </div>
          )
        ) : !isOrganizerLoggedIn ? (
          // ORGANIZER LOGIN GATE
          <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#071B3A] text-[#FACC15] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold text-[#071B3A]">
                  Organizer Desk Login
                </h1>
                <p className="text-xs text-slate-600">
                  Para sa authorized organizers lamang. Dili makasulod dinhi ang
                  participants.
                </p>
              </div>
            </div>

            <form onSubmit={handleOrganizerLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Organizer Username *
                </label>
                <input
                  type="text"
                  required
                  value={orgUsernameInput}
                  onChange={(e) => setOrgUsernameInput(e.target.value)}
                  placeholder="organizer"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Organizer Password *
                </label>
                <input
                  type="password"
                  required
                  value={orgPasswordInput}
                  onChange={(e) => setOrgPasswordInput(e.target.value)}
                  placeholder="Enter organizer password"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              {orgLoginError && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-semibold">
                  {orgLoginError}
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-[#071B3A] hover:bg-[#0E2C5C] text-white font-bold text-sm py-3 rounded-xl transition cursor-pointer"
              >
                Login as Organizer
              </button>
            </form>
          </div>
        ) : (
          // AUTHENTICATED ORGANIZER DESK VIEW
          <div className="space-y-6">
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 print:hidden">
              <div>
                <h1 className="text-xl font-extrabold text-[#071B3A]">
                  Organizer Control Desk
                </h1>
                <p className="text-xs sm:text-sm text-slate-600">
                  Direct Live Scan Mode, Roster, Time Slots, SMS Reminders,
                  Pre/Post Results, ug Certificate Designer.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOrgTab("scanner")}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    orgTab === "scanner"
                      ? "bg-[#071B3A] text-white"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <QrCode className="w-4 h-4 text-[#FACC15]" />
                  Live QR Scanner
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOrgTab("roster");
                    fetchRosterFromSheet(false, false);
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    orgTab === "roster"
                      ? "bg-[#071B3A] text-white"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Users className="w-4 h-4 text-amber-500" />
                  Provincial Roster ({roster.length})
                </button>

                <button
                  type="button"
                  onClick={() => setOrgTab("slots")}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    orgTab === "slots"
                      ? "bg-[#071B3A] text-white"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Clock className="w-4 h-4 text-amber-500" />
                  Time Slots
                </button>

                <button
                  type="button"
                  onClick={() => setOrgTab("sms")}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    orgTab === "sms"
                      ? "bg-[#071B3A] text-white"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <MessageSquare className="w-4 h-4 text-amber-500" />
                  SMS &amp; Reminders
                </button>

                <button
                  type="button"
                  onClick={() => setOrgTab("evaluations")}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    orgTab === "evaluations"
                      ? "bg-[#071B3A] text-white"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <ClipboardList className="w-4 h-4 text-amber-500" />
                  Pre/Post Results ({preTestList.length + postEvalList.length})
                </button>

                <button
                  type="button"
                  onClick={() => setOrgTab("certificate")}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    orgTab === "certificate"
                      ? "bg-[#071B3A] text-white"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Award className="w-4 h-4 text-amber-500" />
                  Certificate Designer
                </button>

                <button
                  type="button"
                  onClick={handleResetDemoData}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                  title="Reset local demo data"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>

                <button
                  type="button"
                  onClick={handleOrganizerLogout}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition cursor-pointer"
                  title="Lock Organizer Desk"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Lock Org
                </button>
              </div>
            </section>

            {(orgTab === "scanner" || orgTab === "roster") && (
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 print:hidden">
                <p className="text-[11px] font-extrabold tracking-wider text-slate-500 uppercase mb-3">
                  ACTIVE SCAN WINDOW:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {TIME_SLOTS.map((slot) => {
                    const isSelected = activeSlot === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setActiveSlot(slot.id)}
                        className={`text-left rounded-xl p-3.5 border transition cursor-pointer ${
                          isSelected
                            ? "bg-[#071B3A] text-white border-[#071B3A] ring-2 ring-[#FACC15] shadow"
                            : "bg-white text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <div
                          className={`text-xs font-bold mb-0.5 ${
                            isSelected ? "text-[#FACC15]" : "text-slate-500"
                          }`}
                        >
                          {slot.code}
                        </div>
                        <div className="text-sm font-bold">{slot.label}</div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {orgTab === "scanner" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col items-center">
                  <div
                    className={`w-full max-w-md mb-4 overflow-hidden rounded-2xl border-4 bg-black shadow-lg relative min-h-[280px] flex items-center justify-center transition-all duration-200 ${
                      scanSuccessFlash
                        ? "border-emerald-400 ring-4 ring-emerald-400/50"
                        : "border-[#071B3A]"
                    }`}
                  >
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-72 object-cover"
                    />
                    <canvas ref={canvasRef} className="hidden" />

                    {/* Live / Green Scan Indicator Frame */}
                    <div
                      className={`pointer-events-none absolute inset-6 border-2 rounded-xl transition-colors duration-200 ${
                        scanSuccessFlash
                          ? "border-emerald-400 bg-emerald-500/15"
                          : "border-emerald-400/60"
                      }`}
                    />

                    <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 bg-black/70 text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      {scanSuccessFlash ? "SCAN SUCCESSFUL" : "SCANNING QR..."}
                    </div>

                    {scanSuccessFlash && (
                      <div className="pointer-events-none absolute inset-x-4 bottom-4 rounded-xl bg-emerald-600/95 text-white px-4 py-3 shadow-xl border border-emerald-200">
                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wide">
                          <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                          Na-scan &amp; Na-log Successfully!
                        </div>
                        <div className="text-sm font-extrabold mt-0.5">
                          {scanSuccessFlash.name} ({scanSuccessFlash.id})
                        </div>
                        <div className="text-[11px] text-emerald-100 font-semibold">
                          {scanSuccessFlash.slotLabel} • Total Logs:{" "}
                          {scanSuccessFlash.count}/4
                        </div>
                      </div>
                    )}

                    {!isCameraActive && (
                      <div className="absolute inset-0 bg-[#071B3A]/95 text-white flex flex-col items-center justify-center p-4 text-center">
                        <Camera className="w-12 h-12 text-[#FACC15] mb-2 animate-bounce" />
                        <p className="text-sm font-bold">
                          Gi-andam ang Camera Scanner...
                        </p>
                        <p className="text-xs text-slate-300 mt-1">
                          {cameraError ||
                            "Siguroa nga naka-Allow ang Camera Permissions sa imong browser."}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="w-full max-w-xl text-center text-xs text-slate-600 font-medium mb-3">
                    Active Window:{" "}
                    <span className="font-extrabold text-[#071B3A]">
                      {currentSlotObj.code} — {currentSlotObj.label}
                    </span>
                    . Itutok lang ang QR code sa camera—mo-green dayon ug mo-log
                    matik.
                  </div>

                  <div className="w-full max-w-xl pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2">
                    {roster.slice(0, 3).map((person) => (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => handleOrganizerScan(person.id)}
                        className="text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        Simulate: {person.name.split(" ")[0]} ({person.id})
                      </button>
                    ))}
                  </div>
                </section>

                <aside className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 min-h-[260px] flex flex-col">
                  <h2 className="text-xs font-extrabold tracking-wider text-slate-500 uppercase mb-4">
                    INSTANT SCAN FEEDBACK
                  </h2>

                  {!scanFeedback ? (
                    <div className="flex-1 flex items-center justify-center text-center text-sm text-slate-400 py-10">
                      Nakahanda na mo-scan gikan sa camera.
                    </div>
                  ) : scanFeedback.type === "error" ? (
                    <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700 font-medium">
                      {scanFeedback.message}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-sm">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        Scan Successful &amp; Logged!
                      </div>
                      <p className="text-base font-extrabold text-slate-900">
                        {scanFeedback.participant.name}
                      </p>
                      <p className="text-xs text-slate-700">
                        ID:{" "}
                        <span className="font-bold">
                          {scanFeedback.participant.id}
                        </span>{" "}
                        • {scanFeedback.participant.province}
                      </p>
                      <p className="text-xs text-slate-600">
                        {scanFeedback.participant.office}
                      </p>
                      <div className="pt-2 border-t border-emerald-200/80 text-xs font-bold text-emerald-900">
                        Window: {scanFeedback.slotLabel} (
                        {scanFeedback.timeRecorded}) • Total Logs:{" "}
                        {getLoggedCount(scanFeedback.participant.logs)}/4
                      </div>
                    </div>
                  )}
                </aside>
              </div>
            )}

            {orgTab === "roster" && (
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#071B3A]">
                      Caraga Provincial Attendance Roster
                    </h2>
                    <p className="text-xs text-slate-600">
                      Minimum required slots for certificate:{" "}
                      <span className="font-bold text-slate-800">
                        {minSlotsRequired}/4
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={rosterSearch}
                        onChange={(e) => setRosterSearch(e.target.value)}
                        placeholder="Search name, ID..."
                        className="pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300"
                      />
                    </div>
                    <select
                      value={provinceFilter}
                      onChange={(e) => setProvinceFilter(e.target.value)}
                      className="px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white"
                    >
                      <option value="All">All Provinces</option>
                      {PROVINCES.map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Export CSV
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-600 bg-slate-50">
                        <th className="py-3 px-3">Participant &amp; Account</th>
                        <th className="py-3 px-3">Province / Office</th>
                        {TIME_SLOTS.map((s) => (
                          <th key={s.id} className="py-3 px-3 text-center">
                            {s.code}
                          </th>
                        ))}
                        <th className="py-3 px-3 text-center">Logs</th>
                        <th className="py-3 px-3 text-right">Certificate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRoster.map((person) => {
                        const count = getLoggedCount(person.logs);
                        const eligible = count >= minSlotsRequired;
                        return (
                          <tr key={person.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-3">
                              <div className="font-bold text-slate-900">
                                {person.name}
                              </div>
                              <div className="text-xs text-slate-500">
                                {person.id} • Pass: {person.password} •{" "}
                                {person.phone || "No phone"}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-semibold text-slate-800 text-xs">
                                {person.province}
                              </div>
                              <div className="text-xs text-slate-500">
                                {person.office}
                              </div>
                            </td>
                            {TIME_SLOTS.map((s) => {
                              const checked = !!person.logs[s.id];
                              return (
                                <td
                                  key={s.id}
                                  className="py-3 px-3 text-center"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleSlot(person.id, s.id)
                                    }
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                                      checked
                                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                        : "bg-slate-100 text-slate-400 border border-slate-200"
                                    }`}
                                  >
                                    {checked ? "Logged" : "—"}
                                  </button>
                                </td>
                              );
                            })}
                            <td className="py-3 px-3 text-center text-xs font-extrabold text-slate-700">
                              {count}/4
                            </td>
                            <td className="py-3 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCertParticipantId(person.id);
                                  setOrgTab("certificate");
                                }}
                                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition cursor-pointer ${
                                  eligible
                                    ? "text-[#071B3A] bg-[#FACC15] hover:bg-amber-300"
                                    : "text-slate-600 bg-slate-100 hover:bg-slate-200"
                                }`}
                              >
                                {eligible ? "Issue Cert" : "Review Cert"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {orgTab === "slots" && (
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#071B3A]">
                      Daily Check-In / Check-Out Windows &amp; Cert Rule
                    </h2>
                    <p className="text-xs text-slate-600">
                      I-set ang oras sa matag time slot ug ang minimum nga
                      logs aron maka-qualify sa certificate.
                    </p>
                  </div>
                  {slotSavedNotice && (
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-lg">
                      Settings Saved
                    </span>
                  )}
                </div>

                <div className="max-w-sm rounded-xl border border-slate-200 p-4 bg-slate-50 space-y-2">
                  <label className="block text-xs font-extrabold text-[#071B3A]">
                    Minimum Logged Slots for Certificate
                  </label>
                  <select
                    value={minSlotsRequired}
                    onChange={(e) => {
                      setMinSlotsRequired(Number(e.target.value));
                      setSlotSavedNotice(false);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white font-semibold"
                  >
                    <option value={1}>At least 1 of 4 slots logged</option>
                    <option value={2}>At least 2 of 4 slots logged</option>
                    <option value={3}>At least 3 of 4 slots logged</option>
                    <option value={4}>All 4 of 4 slots logged</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {TIME_SLOTS.map((slot) => (
                    <div
                      key={slot.id}
                      className="rounded-xl border border-slate-200 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#071B3A] bg-[#FACC15] px-2.5 py-0.5 rounded">
                          {slot.code}
                        </span>
                        <span className="text-sm font-bold text-slate-800">
                          {slot.label}
                        </span>
                      </div>
                      <input
                        type="text"
                        value={slotSchedules[slot.id]}
                        onChange={(e) => {
                          setSlotSchedules((prev) => ({
                            ...prev,
                            [slot.id]: e.target.value,
                          }));
                          setSlotSavedNotice(false);
                        }}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setSlotSavedNotice(true)}
                  className="bg-[#071B3A] hover:bg-[#0E2C5C] text-white text-sm font-bold px-5 py-2.5 rounded-xl transition cursor-pointer"
                >
                  Save Schedule &amp; Rule
                </button>
              </section>
            )}

            {orgTab === "sms" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                  <form
                    onSubmit={handleSendSmsReminders}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-base font-extrabold text-[#071B3A]">
                          Send Text / SMS Notifications &amp; Reminders
                        </h2>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Magpadala og session alert (Morning / PM) o quick
                          reminder sa ilang Account ID &amp; Password.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSmsConfig((prev) => !prev)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg cursor-pointer shrink-0"
                        title="Configure SMS Gateway Webhook"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        Webhook
                      </button>
                    </div>

                    {showSmsConfig && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-2">
                        <label className="block text-[11px] font-extrabold text-[#071B3A]">
                          SMS Gateway Webhook URL (Apps Script / API)
                        </label>
                        <input
                          type="url"
                          value={smsWebhookUrl}
                          onChange={(e) => setSmsWebhookUrl(e.target.value)}
                          placeholder="https://script.google.com/macros/s/.../exec"
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={handleSaveSmsWebhook}
                            className="text-xs font-bold bg-[#071B3A] text-white px-3 py-1 rounded-lg cursor-pointer"
                          >
                            Save Webhook
                          </button>
                          {smsConfigSaved && (
                            <span className="text-[11px] font-bold text-emerald-700">
                              Saved!
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Recipients
                      </label>
                      <select
                        value={smsTargetMode}
                        onChange={(e) => setSmsTargetMode(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="all">
                          All Registered Participants ({roster.length})
                        </option>
                        <option value="single">Single Participant</option>
                      </select>
                    </div>

                    {smsTargetMode === "single" && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Select Participant
                        </label>
                        <select
                          value={smsRecipientId}
                          onChange={(e) => setSmsRecipientId(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                        >
                          {roster.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.phone || "No phone"})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Notification Type
                      </label>
                      <select
                        value={smsTemplateType}
                        onChange={(e) => setSmsTemplateType(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="morning_session">
                          Morning Session Starting Reminder
                        </option>
                        <option value="pm_session">
                          PM Session Starting Reminder
                        </option>
                        <option value="credentials_reminder">
                          Quick Reminder: Account ID &amp; Password
                        </option>
                        <option value="custom">Custom Message</option>
                      </select>
                    </div>

                    {smsTemplateType === "custom" && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Custom Text Message
                        </label>
                        <textarea
                          rows={3}
                          value={smsCustomText}
                          onChange={(e) => setSmsCustomText(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                    )}

                    {smsStatusMsg && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-800">
                        {smsStatusMsg}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#071B3A] hover:bg-[#0E2C5C] text-white font-bold text-sm py-2.5 rounded-xl transition cursor-pointer"
                    >
                      <Send className="w-4 h-4 text-[#FACC15]" />
                      Dispatch SMS / Reminder
                    </button>
                  </form>

                  <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base font-extrabold text-[#071B3A]">
                        Dispatched SMS &amp; Quick Reminder Log ({smsLogs.length})
                      </h2>
                      <span className="text-[11px] font-semibold text-slate-500">
                        Webhook:{" "}
                        {smsWebhookUrl.trim() ? "Configured" : "Not set (Local + sms: link)"}
                      </span>
                    </div>

                    {smsLogs.length === 0 ? (
                      <div className="text-sm text-slate-400 py-10 text-center">
                        Wala pay na-dispatch nga text reminder karon.
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                        {smsLogs.map((log) => (
                          <div
                            key={log.id}
                            className="rounded-xl border border-slate-200 p-3.5 bg-slate-50/70 space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-xs font-extrabold text-[#071B3A]">
                                {log.recipientName} • {log.to}
                              </div>
                              <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded">
                                {log.type} • {log.sentAt}
                              </span>
                            </div>
                            <p className="text-xs text-slate-700">
                              {log.message}
                            </p>
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                              <span className="text-[11px] text-slate-500 font-medium">
                                Status: {log.gatewayStatus || "Logged"}
                              </span>
                              {log.to && log.to.startsWith("09") && (
                                <a
                                  href={`sms:${log.to}?body=${encodeURIComponent(
                                    log.message
                                  )}`}
                                  className="inline-block text-[11px] font-bold text-[#071B3A] underline"
                                >
                                  Open in Phone SMS App ({log.to})
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              </div>
            )}

            {orgTab === "evaluations" && (
              <div className="space-y-6">
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
                  <h2 className="text-lg font-extrabold text-[#071B3A]">
                    Pre-Test Results ({preTestList.length} Submissions)
                  </h2>
                  {preTestList.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Wala pay participant nga naka-submit sa Pre-Test.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-xs uppercase text-slate-600 bg-slate-50">
                            <th className="py-2.5 px-3">Participant</th>
                            <th className="py-2.5 px-3">Province</th>
                            <th className="py-2.5 px-3 text-center">Score</th>
                            <th className="py-2.5 px-3 text-right">
                              Submitted At
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {preTestList.map((item) => (
                            <tr key={item.participantId}>
                              <td className="py-2.5 px-3 font-bold text-slate-900">
                                {item.participantName} ({item.participantId})
                              </td>
                              <td className="py-2.5 px-3 text-xs text-slate-600">
                                {item.province}
                              </td>
                              <td className="py-2.5 px-3 text-center font-extrabold text-emerald-700">
                                {item.score}/{item.total}
                              </td>
                              <td className="py-2.5 px-3 text-right text-xs text-slate-500">
                                {item.submittedAt}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
                  <h2 className="text-lg font-extrabold text-[#071B3A]">
                    Post-Evaluation Results ({postEvalList.length} Submissions)
                  </h2>
                  {postEvalList.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Wala pay participant nga naka-submit sa Post-Evaluation.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-xs uppercase text-slate-600 bg-slate-50">
                            <th className="py-2.5 px-3">Participant</th>
                            <th className="py-2.5 px-3 text-center">
                              Overall
                            </th>
                            <th className="py-2.5 px-3 text-center">
                              Relevance
                            </th>
                            <th className="py-2.5 px-3 text-center">
                              Facilitators
                            </th>
                            <th className="py-2.5 px-3">Comments</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {postEvalList.map((ev) => (
                            <tr key={ev.participantId}>
                              <td className="py-2.5 px-3 font-bold text-slate-900">
                                {ev.participantName} ({ev.participantId})
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold">
                                {ev.rating}/5
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold">
                                {ev.relevance}/5
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold">
                                {ev.facilitators}/5
                              </td>
                              <td className="py-2.5 px-3 text-xs text-slate-700">
                                {ev.comments || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                  <h2 className="text-lg font-extrabold text-[#071B3A]">
                    Publish Organizer Resource Material
                  </h2>
                  <form
                    onSubmit={handleAddOrganizerResource}
                    className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
                  >
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={orgResForm.title}
                        onChange={(e) =>
                          setOrgResForm({
                            ...orgResForm,
                            title: e.target.value,
                          })
                        }
                        placeholder="e.g., Day 2 Presentation Deck"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        File Name
                      </label>
                      <input
                        type="text"
                        value={orgResForm.fileName}
                        onChange={(e) =>
                          setOrgResForm({
                            ...orgResForm,
                            fileName: e.target.value,
                          })
                        }
                        placeholder="e.g., Day2-Deck.pdf"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Link URL
                      </label>
                      <input
                        type="url"
                        value={orgResForm.url}
                        onChange={(e) =>
                          setOrgResForm({ ...orgResForm, url: e.target.value })
                        }
                        placeholder="https://..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 bg-[#071B3A] hover:bg-[#0E2C5C] text-white font-bold text-sm py-2.5 px-4 rounded-xl cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-[#FACC15]" />
                      Add Material
                    </button>
                  </form>
                </section>
              </div>
            )}

            {orgTab === "certificate" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3.5 print:hidden">
                  <h2 className="text-base font-extrabold text-[#071B3A]">
                    Certificate Designer (Organizer)
                  </h2>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Upload Custom Certificate Design (PNG / JPG)
                    </label>
                    <label className="flex items-center justify-center gap-2 w-full rounded-xl border-2 border-dashed border-slate-300 hover:border-[#071B3A] px-3 py-2.5 text-xs font-bold text-slate-700 cursor-pointer bg-slate-50">
                      <Upload className="w-4 h-4 text-[#071B3A]" />
                      {customCertName ? customCertName : "Choose Template Image"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCertImageUpload}
                        className="hidden"
                      />
                    </label>
                    {customCertBg && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomCertBg(null);
                          setCustomCertName("");
                        }}
                        className="mt-1.5 text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        Remove Custom Image (Use Default Layout)
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Participant
                    </label>
                    <select
                      value={selectedCertParticipantId}
                      onChange={(e) =>
                        setSelectedCertParticipantId(e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {roster.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({getLoggedCount(p.logs)}/4 logs)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div
                    className={`rounded-xl p-2.5 text-xs font-bold ${
                      activeCertEligible
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-amber-50 text-amber-900 border border-amber-300"
                    }`}
                  >
                    Attendance Logs: {activeCertCount}/4 slots —{" "}
                    {activeCertEligible
                      ? "Qualified for Certificate"
                      : `Kulangan pa og log (min ${minSlotsRequired} slots)`}
                  </div>

                  {customCertBg && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Recipient Name Vertical Position ({nameTopPct}%)
                      </label>
                      <input
                        type="range"
                        min="25"
                        max="75"
                        value={nameTopPct}
                        onChange={(e) => setNameTopPct(Number(e.target.value))}
                        className="w-full"
                      />
                    </div>
                  )}

                  {!customCertBg && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Event / Activity Title
                        </label>
                        <input
                          type="text"
                          value={eventTitle}
                          onChange={(e) => setEventTitle(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Date Issued
                        </label>
                        <input
                          type="text"
                          value={eventDate}
                          onChange={(e) => setEventDate(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Signatory Name
                        </label>
                        <input
                          type="text"
                          value={signatoryName}
                          onChange={(e) => setSignatoryName(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Signatory Title
                        </label>
                        <input
                          type="text"
                          value={signatoryRole}
                          onChange={(e) => setSignatoryRole(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </>
                  )}

                  <button
                    type="button"
                    disabled={!activeCertEligible}
                    onClick={() => window.print()}
                    className={`w-full flex items-center justify-center gap-2 text-sm font-bold py-2.5 rounded-xl transition ${
                      activeCertEligible
                        ? "bg-[#071B3A] hover:bg-[#0E2C5C] text-white cursor-pointer"
                        : "bg-slate-200 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    <Printer className="w-4 h-4 text-[#FACC15]" />
                    {activeCertEligible
                      ? "Print / Save Certificate"
                      : "Cannot Print (Incomplete Logs)"}
                  </button>
                </section>

                {customCertBg ? (
                  <section className="lg:col-span-2 relative rounded-2xl overflow-hidden border border-slate-300 shadow-sm bg-white aspect-[1.414/1] flex items-center justify-center">
                    <img
                      src={customCertBg}
                      alt="Custom Certificate Template"
                      className="w-full h-full object-cover select-none"
                    />
                    <div
                      style={{ top: `${nameTopPct}%` }}
                      className="absolute inset-x-6 -translate-y-1/2 text-center"
                    >
                      <div className="text-2xl sm:text-4xl font-black text-[#071B3A] drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                        {activeCertPerson.name}
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-slate-800 mt-1 drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                        {activeCertPerson.designation} •{" "}
                        {activeCertPerson.office} ({activeCertPerson.province})
                      </div>
                    </div>
                  </section>
                ) : (
                  <section className="lg:col-span-2 bg-white rounded-2xl border-8 border-[#071B3A] shadow-sm p-8 sm:p-10 text-center space-y-4">
                    <div className="inline-block bg-[#FACC15] text-[#071B3A] text-xs font-black px-3 py-1 rounded uppercase tracking-widest">
                      DILG Region XIII (Caraga) • PDMU
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071B3A] tracking-tight">
                      CERTIFICATE OF PARTICIPATION
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                      This certificate is proudly awarded to
                    </p>
                    <div className="py-2 border-b-2 border-amber-400 max-w-lg mx-auto">
                      <div className="text-2xl sm:text-3xl font-black text-[#071B3A]">
                        {activeCertPerson.name}
                      </div>
                      <div className="text-xs text-slate-600 mt-1">
                        {activeCertPerson.designation} •{" "}
                        {activeCertPerson.office} (
                        {activeCertPerson.province})
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
                      For actively participating in the{" "}
                      <span className="font-bold text-slate-900">
                        {eventTitle}
                      </span>{" "}
                      held on{" "}
                      <span className="font-semibold text-slate-900">
                        {eventDate}
                      </span>
                      .
                    </p>
                    <div className="pt-8 flex flex-col items-center">
                      <div className="border-t border-slate-400 pt-2 px-8">
                        <div className="text-sm font-extrabold text-[#071B3A]">
                          {signatoryName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {signatoryRole}
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-4">
                        Participant ID: {activeCertPerson.id} • Logged Slots:{" "}
                        {activeCertCount}/4
                      </div>
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#071B3A] text-slate-300 text-xs py-3.5 px-4 sm:px-6 border-t border-white/10 print:hidden">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>
            © 2026 Department of the Interior and Local Government — Caraga
            Region (PDMU)
          </span>
          <span className="text-[#FACC15] font-semibold">
            DILG PDMU CARAGA Event Attendance Portal
          </span>
        </div>
      </footer>
    </div>
  );
}