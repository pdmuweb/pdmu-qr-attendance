import React, { useEffect, useState, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";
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
} from "lucide-react";

const TIME_SLOTS = [
  { id: "08:00", code: "08:00", label: "Morning In (AM Arrival)" },
  { id: "12:00", code: "12:00", label: "Morning Out (Lunch Break)" },
  { id: "13:00", code: "13:00", label: "Afternoon In (PM Session)" },
  { id: "17:00", code: "17:00", label: "Afternoon Out (Departure)" },
];

const INITIAL_ROSTER = [
  {
    id: "DILG-PAR-1001",
    name: "Ian Ray R. Responte",
    province: "Agusan del Norte",
    office: "DILG Caraga Regional Office — PDMU",
    designation: "Information Systems Analyst III",
    logs: { "08:00": true, "12:00": true, "13:00": true, "17:00": true },
  },
  {
    id: "DILG-PAR-1002",
    name: "Juanito B. Reyes",
    province: "Agusan del Sur",
    office: "Municipal Engineering Office — Prosperidad",
    designation: "Municipal Engineer",
    logs: { "08:00": true, "12:00": true, "13:00": false, "17:00": false },
  },
  {
    id: "DILG-PAR-1003",
    name: "Maria Clara S. Santos",
    province: "Surigao del Norte",
    office: "City Planning & Development Office — Surigao City",
    designation: "Project Development Officer",
    logs: { "08:00": true, "12:00": false, "13:00": false, "17:00": false },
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

export default function App() {
  const [viewMode, setViewMode] = useState("participant");

  // Organizer States
  const [orgTab, setOrgTab] = useState("scanner");
  const [activeSlot, setActiveSlot] = useState("08:00");
  const [roster, setRoster] = useState(INITIAL_ROSTER);
  const [scanInput, setScanInput] = useState("");
  const [scanFeedback, setScanFeedback] = useState(null);
  const [rosterSearch, setRosterSearch] = useState("");
  const [provinceFilter, setProvinceFilter] = useState("All");
  const [minSlotsRequired, setMinSlotsRequired] = useState(2);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const html5QrCodeRef = useRef(null);

  // Time Slots State
  const [slotSchedules, setSlotSchedules] = useState({
    "08:00": "07:30 AM – 09:00 AM",
    "12:00": "11:45 AM – 12:30 PM",
    "13:00": "12:45 PM – 02:00 PM",
    "17:00": "04:30 PM – 06:00 PM",
  });
  const [slotSavedNotice, setSlotSavedNotice] = useState(false);

  // Organizer Certificate Designer States
  const [selectedCertParticipantId, setSelectedCertParticipantId] = useState(
    INITIAL_ROSTER[0].id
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

  // Participant States
  const [participantTab, setParticipantTab] = useState("status");
  const [lookupQuery, setLookupQuery] = useState("");
  const [checkedParticipantId, setCheckedParticipantId] = useState(
    INITIAL_ROSTER[0].id
  );
  const [lookupError, setLookupError] = useState("");

  const [regForm, setRegForm] = useState({
    name: "",
    province: "Agusan del Norte",
    office: "",
    designation: "",
  });
  const [newlyRegistered, setNewlyRegistered] = useState(null);

  const currentSlotObj =
    TIME_SLOTS.find((s) => s.id === activeSlot) || TIME_SLOTS[0];

  const handleOrganizerScan = (rawValue) => {
    const query = (rawValue ?? scanInput).trim().toLowerCase();
    if (!query) {
      setScanFeedback({
        type: "error",
        message: "Walang Participant ID o QR code na nabasa.",
      });
      return;
    }

    const found = roster.find(
      (p) =>
        p.id.toLowerCase() === query || p.name.toLowerCase().includes(query)
    );

    if (!found) {
      setScanFeedback({
        type: "error",
        message: `Hindi mahanap ang participant para sa "${rawValue ?? scanInput}".`,
      });
      return;
    }

    setRoster((prev) =>
      prev.map((p) =>
        p.id === found.id
          ? { ...p, logs: { ...p.logs, [activeSlot]: true } }
          : p
      )
    );
    setSelectedCertParticipantId(found.id);
    setScanFeedback({
      type: "success",
      participant: found,
      slotLabel: `${currentSlotObj.code} — ${currentSlotObj.label}`,
      timeRecorded: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
    setScanInput("");
  };

  // Direct Live Camera Scanner Controller
  useEffect(() => {
    if (viewMode !== "organizer" || orgTab !== "scanner") {
      if (html5QrCodeRef.current && isCameraActive) {
        html5QrCodeRef.current
          .stop()
          .then(() => setIsCameraActive(false))
          .catch(() => {});
      }
      return;
    }

    let lastScanned = "";
    let lastScanAt = 0;

    const html5QrCode = new Html5Qrcode("pdmu-qr-reader-live");
    html5QrCodeRef.current = html5QrCode;

    const config = { fps: 10, qrbox: { width: 250, height: 250 } };

    html5QrCode
      .start(
        { facingMode: "environment" },
        config,
        (decodedText) => {
          const cleanText = decodedText.trim();
          const now = Date.now();
          if (cleanText === lastScanned && now - lastScanAt < 2500) {
            return;
          }
          lastScanned = cleanText;
          lastScanAt = now;
          handleOrganizerScan(cleanText);
        },
        () => {}
      )
      .then(() => {
        setIsCameraActive(true);
      })
      .catch((err) => {
        console.error("Camera start error:", err);
        setIsCameraActive(false);
      });

    return () => {
      if (html5QrCode.isScanning) {
        html5QrCode.stop().catch(() => {});
      }
    };
  }, [viewMode, orgTab, activeSlot, roster]);

  const handleToggleSlot = (participantId, slotId) => {
    setRoster((prev) =>
      prev.map((p) =>
        p.id === participantId
          ? { ...p, logs: { ...p.logs, [slotId]: !p.logs[slotId] } }
          : p
      )
    );
  };

  const handleExportCsv = () => {
    const headers = [
      "Participant ID",
      "Full Name",
      "Province",
      "Office / LGU",
      "Designation",
      "08:00 Morning In",
      "12:00 Morning Out",
      "13:00 Afternoon In",
      "17:00 Afternoon Out",
      "Logged Slots",
      "Certificate Eligible",
    ];
    const rows = roster.map((p) => {
      const count = getLoggedCount(p.logs);
      const eligible = count >= minSlotsRequired ? "YES" : "NO";
      return [
        p.id,
        p.name,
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

  const handleParticipantLookup = (e) => {
    e.preventDefault();
    const q = lookupQuery.trim().toLowerCase();
    if (!q) {
      setLookupError("Ilagay ang iyong Participant ID o Pangalan.");
      return;
    }

    const match = roster.find(
      (p) => p.id.toLowerCase() === q || p.name.toLowerCase().includes(q)
    );

    if (!match) {
      setLookupError(
        "Hindi mahanap ang ID o pangalan. Mag-register sa Registration tab."
      );
      return;
    }

    setLookupError("");
    setCheckedParticipantId(match.id);
  };

  const handleParticipantRegister = (e) => {
    e.preventDefault();
    if (!regForm.name.trim() || !regForm.office.trim()) return;

    const nextNum = 1001 + roster.length;
    const newId = `DILG-PAR-${nextNum}`;
    const created = {
      id: newId,
      name: regForm.name.trim(),
      province: regForm.province,
      office: regForm.office.trim(),
      designation: regForm.designation.trim() || "LGU / PDMU Participant",
      logs: { "08:00": false, "12:00": false, "13:00": false, "17:00": false },
    };

    setRoster((prev) => [created, ...prev]);
    setCheckedParticipantId(newId);
    setNewlyRegistered(created);
    setRegForm({
      name: "",
      province: "Agusan del Norte",
      office: "",
      designation: "",
    });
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

  const participantProfile =
    roster.find((p) => p.id === checkedParticipantId) || roster[0];
  const participantLoggedCount = getLoggedCount(participantProfile.logs);
  const participantEligible = participantLoggedCount >= minSlotsRequired;

  return (
    <div className="min-h-screen bg-[#F3F6FA] text-slate-900 flex flex-col">
      {/* Top Official Header */}
      <header className="bg-[#071B3A] text-white border-b-4 border-[#FACC15] print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#FACC15] text-[#071B3A] font-extrabold text-xl flex items-center justify-center shadow">
              P
            </div>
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
              </p>
            </div>
          </div>

          <div className="bg-[#0D2752] p-1 rounded-xl border border-white/10 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode("participant")}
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
              onClick={() => setViewMode("organizer")}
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
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {viewMode === "participant" ? (
          <div className="space-y-6">
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
              <div>
                <h1 className="text-xl font-extrabold text-[#071B3A]">
                  Participant Portal
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Tingnan ang iyong attendance logs, mag-register, at kunin ang iyong QR Pass.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setParticipantTab("status")}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    participantTab === "status"
                      ? "bg-[#071B3A] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <ClipboardCheck className="w-4 h-4 text-[#FACC15]" />
                  My Check-In / Out Logs
                </button>

                <button
                  type="button"
                  onClick={() => setParticipantTab("register")}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    participantTab === "register"
                      ? "bg-[#071B3A] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <UserPlus className="w-4 h-4 text-amber-500" />
                  Registration &amp; QR Pass
                </button>

                <button
                  type="button"
                  onClick={() => setParticipantTab("profile")}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    participantTab === "profile"
                      ? "bg-[#071B3A] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <IdCard className="w-4 h-4 text-amber-500" />
                  Profile Details
                </button>
              </div>
            </section>

            {participantTab === "status" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                  <h2 className="text-base font-extrabold text-[#071B3A]">
                    Check My Attendance Logs
                  </h2>
                  <p className="text-xs text-slate-600">
                    Ilagay ang iyong Participant ID o Pangalan para ma-verify ang iyong mga naitalang check-in/out.
                  </p>
                  <form onSubmit={handleParticipantLookup} className="space-y-3">
                    <input
                      type="text"
                      value={lookupQuery}
                      onChange={(e) => setLookupQuery(e.target.value)}
                      placeholder="e.g., DILG-PAR-1001 or Ian Ray"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#071B3A]"
                    />
                    <button
                      type="submit"
                      className="w-full bg-[#071B3A] hover:bg-[#0E2C5C] text-white font-bold text-sm py-2.5 rounded-xl transition cursor-pointer"
                    >
                      View My Logs
                    </button>
                  </form>

                  {lookupError && (
                    <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs text-amber-900 font-semibold">
                      {lookupError}
                    </div>
                  )}
                </section>

                <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#071B3A]">
                        {participantProfile.name}
                      </h2>
                      <p className="text-xs text-slate-600">
                        ID:{" "}
                        <span className="font-bold text-slate-800">
                          {participantProfile.id}
                        </span>{" "}
                        • {participantProfile.province} •{" "}
                        {participantProfile.office}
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
                        : "Not Yet Qualified for Certificate"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {TIME_SLOTS.map((slot) => {
                      const isLogged = !!participantProfile.logs[slot.id];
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
              </div>
            )}

            {participantTab === "register" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <form
                  onSubmit={handleParticipantRegister}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4 print:hidden"
                >
                  <div>
                    <h2 className="text-lg font-extrabold text-[#071B3A]">
                      Participant Registration
                    </h2>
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
                        setRegForm({ ...regForm, designation: e.target.value })
                      }
                      placeholder="e.g., Engineer II / Planning Officer"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#FACC15] hover:bg-amber-300 text-[#071B3A] font-extrabold text-sm py-3 rounded-xl transition cursor-pointer shadow-sm"
                  >
                    Register &amp; Generate My QR Pass
                  </button>
                </form>

                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col items-center text-center space-y-4">
                  <span className="text-[11px] font-black uppercase tracking-wider bg-[#071B3A] text-[#FACC15] px-3 py-1 rounded-full">
                    Venue QR Pass (Present to Organizer)
                  </span>

                  <div className="w-48 h-48 rounded-2xl bg-[#071B3A] text-[#FACC15] flex flex-col items-center justify-center p-4 shadow">
                    <QrCode className="w-24 h-24 stroke-[1.75]" />
                    <span className="mt-2 text-xs font-black tracking-wider">
                      {participantProfile.id}
                    </span>
                  </div>

                  <div>
                    <div className="text-lg font-extrabold text-[#071B3A]">
                      {participantProfile.name}
                    </div>
                    <div className="text-xs text-slate-600">
                      {participantProfile.designation} •{" "}
                      {participantProfile.office}
                    </div>
                    <div className="text-xs font-semibold text-slate-500 mt-0.5">
                      {participantProfile.province}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer print:hidden"
                  >
                    <Printer className="w-4 h-4" />
                    Print QR Pass
                  </button>
                </section>
              </div>
            )}

            {participantTab === "profile" && (
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <h2 className="text-lg font-extrabold text-[#071B3A]">
                    Participant Profile Details
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-semibold">
                      Participant ID
                    </div>
                    <div className="font-extrabold text-[#071B3A] mt-1">
                      {participantProfile.id}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-semibold">
                      Full Name
                    </div>
                    <div className="font-extrabold text-slate-900 mt-1">
                      {participantProfile.name}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-semibold">
                      Province
                    </div>
                    <div className="font-bold text-slate-900 mt-1">
                      {participantProfile.province}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-semibold">
                      LGU / Office
                    </div>
                    <div className="font-bold text-slate-900 mt-1">
                      {participantProfile.office}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-semibold">
                      Designation
                    </div>
                    <div className="font-bold text-slate-900 mt-1">
                      {participantProfile.designation}
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 print:hidden">
              <div>
                <h1 className="text-xl font-extrabold text-[#071B3A]">
                  Organizer Control Desk
                </h1>
                <p className="text-xs sm:text-sm text-slate-600">
                  Direct Live Scan Mode: Itapat lang ang QR code sa camera para awtomatikong ma-log.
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
                  onClick={() => setOrgTab("roster")}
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
                  <div className="w-full max-w-md mb-4 overflow-hidden rounded-2xl border-4 border-[#071B3A] bg-black shadow-lg relative min-h-[260px] flex items-center justify-center">
                    <div id="pdmu-qr-reader-live" className="w-full h-full" />
                    {!isCameraActive && (
                      <div className="absolute inset-0 bg-[#071B3A]/90 text-white flex flex-col items-center justify-center p-4 text-center">
                        <Camera className="w-12 h-12 text-[#FACC15] mb-2 animate-bounce" />
                        <p className="text-sm font-bold">Inihahanda ang Camera Scanner...</p>
                        <p className="text-xs text-slate-300 mt-1">
                          Siguraduhing pinayagan (Allowed) ang Camera Permissions sa iyong browser.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="w-full max-w-xl text-center text-xs text-slate-500 mb-3">
                    Awtomatikong magre-record ang attendance pagkatapat ng QR code. Walang kailangang i-click o i-type.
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
                      Nakahanda nang mag-scan mula sa camera.
                    </div>
                  ) : scanFeedback.type === "error" ? (
                    <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700 font-medium">
                      {scanFeedback.message}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        Attendance Recorded!
                      </div>
                      <p className="text-base font-extrabold text-slate-900">
                        {scanFeedback.participant.name}
                      </p>
                      <p className="text-xs text-slate-600">
                        ID:{" "}
                        <span className="font-semibold">
                          {scanFeedback.participant.id}
                        </span>{" "}
                        • {scanFeedback.participant.province}
                      </p>
                      <div className="pt-2 border-t border-emerald-200/80 text-xs font-semibold text-emerald-900">
                        Window: {scanFeedback.slotLabel} (
                        {scanFeedback.timeRecorded})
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
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 text-white cursor-pointer"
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
                        <th className="py-3 px-3">Participant</th>
                        <th className="py-3 px-3">Province / Office</th>
                        {TIME_SLOTS.map((s) => (
                          <th key={s.id} className="py-3 px-3 text-center">
                            {s.code}
                          </th>
                        ))}
                        <th className="py-3 px-3 text-center">Logs</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRoster.map((person) => {
                        const count = getLoggedCount(person.logs);
                        return (
                          <tr key={person.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-3">
                              <div className="font-bold text-slate-900">
                                {person.name}
                              </div>
                              <div className="text-xs text-slate-500">
                                {person.id}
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
                                <td key={s.id} className="py-3 px-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleSlot(person.id, s.id)}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                                      checked
                                        ? "bg-emerald-100 text-emerald-800"
                                        : "bg-slate-100 text-slate-400"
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
                <h2 className="text-lg font-extrabold text-[#071B3A]">
                  Daily Time Windows
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {TIME_SLOTS.map((slot) => (
                    <div key={slot.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-extrabold text-[#071B3A] bg-[#FACC15] px-2 py-0.5 rounded">
                          {slot.code}
                        </span>
                        <span className="text-sm font-bold text-slate-800">
                          {slot.label}
                        </span>
                      </div>
                      <input
                        type="text"
                        value={slotSchedules[slot.id]}
                        onChange={(e) =>
                          setSlotSchedules((prev) => ({
                            ...prev,
                            [slot.id]: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {orgTab === "certificate" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3.5 print:hidden">
                  <h2 className="text-base font-extrabold text-[#071B3A]">
                    Certificate Designer
                  </h2>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Upload Custom Design Template
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCertImageUpload}
                      className="text-xs w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Participant
                    </label>
                    <select
                      value={selectedCertParticipantId}
                      onChange={(e) => setSelectedCertParticipantId(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {roster.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({getLoggedCount(p.logs)}/4 logs)
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={!activeCertEligible}
                    onClick={() => window.print()}
                    className={`w-full text-sm font-bold py-2.5 rounded-xl transition ${
                      activeCertEligible
                        ? "bg-[#071B3A] text-white"
                        : "bg-slate-200 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    Print / Save Certificate
                  </button>
                </section>

                <section className="lg:col-span-2 bg-white rounded-2xl border-8 border-[#071B3A] p-8 text-center space-y-4">
                  <h2 className="text-2xl font-extrabold text-[#071B3A]">
                    CERTIFICATE OF PARTICIPATION
                  </h2>
                  <div className="text-2xl font-black text-[#071B3A]">
                    {activeCertPerson.name}
                  </div>
                  <p className="text-xs text-slate-600">
                    {activeCertPerson.designation} • {activeCertPerson.office}
                  </p>
                </section>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}