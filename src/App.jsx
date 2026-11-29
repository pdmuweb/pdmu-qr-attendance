import React, { useState } from "react";
import {
  ShieldCheck,
  UserCheck,
  QrCode,
  Users,
  Clock,
  FolderOpen,
  Award,
  CheckCircle2,
  Printer,
  ExternalLink,
  Search,
  Sparkles,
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
    logs: { "08:00": true, "12:00": true, "13:00": false, "17:00": false },
  },
  {
    id: "DILG-PAR-1002",
    name: "Juanito B. Reyes",
    province: "Agusan del Sur",
    office: "Municipal Engineering Office — Prosperidad",
    designation: "Municipal Engineer",
    logs: { "08:00": true, "12:00": false, "13:00": false, "17:00": false },
  },
  {
    id: "DILG-PAR-1003",
    name: "Maria Clara S. Santos",
    province: "Surigao del Norte",
    office: "City Planning & Development Office — Surigao City",
    designation: "Project Development Officer",
    logs: { "08:00": true, "12:00": true, "13:00": true, "17:00": false },
  },
];

const INITIAL_MATERIALS = [
  {
    id: "MAT-01",
    title: "LGSF Physical & Financial Monitoring Guidelines (2026)",
    category: "Policy & Guidelines",
    format: "PDF",
    size: "2.4 MB",
    url: "https://drive.google.com",
  },
  {
    id: "MAT-02",
    title: "Subaybayan MOV Validation Checklist & Standards",
    category: "Template",
    format: "XLSX",
    size: "1.1 MB",
    url: "https://drive.google.com",
  },
  {
    id: "MAT-03",
    title: "Most Significant Change (MSC) Narrative Writing Deck",
    category: "Presentation",
    format: "PPTX",
    size: "6.8 MB",
    url: "https://drive.google.com",
  },
  {
    id: "MAT-04",
    title: "Caraga Regional PDMU Technical Orientation Slides",
    category: "Presentation",
    format: "PDF",
    size: "4.2 MB",
    url: "https://drive.google.com",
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

export default function App() {
  const [mode, setMode] = useState("organizer"); // "organizer" | "participant"
  const [activeTab, setActiveTab] = useState("scanner"); // "scanner" | "roster" | "slots" | "materials" | "certificate"
  const [activeSlot, setActiveSlot] = useState("08:00");
  const [roster, setRoster] = useState(INITIAL_ROSTER);
  const [materials, setMaterials] = useState(INITIAL_MATERIALS);

  // Organizer QR / ID Scan State
  const [scanInput, setScanInput] = useState("");
  const [scanFeedback, setScanFeedback] = useState(null);
  const [rosterSearch, setRosterSearch] = useState("");
  const [provinceFilter, setProvinceFilter] = useState("All");

  // Time Slots State
  const [slotSchedules, setSlotSchedules] = useState({
    "08:00": "07:30 AM – 09:00 AM",
    "12:00": "11:45 AM – 12:30 PM",
    "13:00": "12:45 PM – 02:00 PM",
    "17:00": "04:30 PM – 06:00 PM",
  });
  const [slotSavedNotice, setSlotSavedNotice] = useState(false);

  // Add Drive Material Form (Organizer)
  const [newMatTitle, setNewMatTitle] = useState("");
  const [newMatCategory, setNewMatCategory] = useState("Presentation");
  const [newMatUrl, setNewMatUrl] = useState("");

  // Participant View States
  const [participantSubTab, setParticipantSubTab] = useState("checkin"); // "checkin" | "materials" | "certificate"
  const [participantIdInput, setParticipantIdInput] = useState("");
  const [participantCheckinResult, setParticipantCheckinResult] = useState(null);
  const [regForm, setRegForm] = useState({
    name: "",
    province: "Agusan del Norte",
    office: "",
    designation: "",
  });
  const [regSuccess, setRegSuccess] = useState(null);

  // Certificate Designer / E-Certificate State
  const [selectedCertParticipantId, setSelectedCertParticipantId] = useState(
    INITIAL_ROSTER[0].id
  );
  const [eventTitle, setEventTitle] = useState(
    "PDMU Caraga Regional Technical Forum & Monitoring Capacity Building"
  );
  const [eventDate, setEventDate] = useState("November 29, 2026");
  const [signatoryName, setSignatoryName] = useState("PDMU Regional Head");
  const [signatoryRole, setSignatoryRole] = useState(
    "Project Development and Monitoring Unit — DILG Region XIII (Caraga)"
  );

  const currentSlotObj =
    TIME_SLOTS.find((s) => s.id === activeSlot) || TIME_SLOTS[0];

  const handleRecordAttendance = (rawQuery) => {
    const query = (rawQuery ?? scanInput).trim().toLowerCase();
    if (!query) {
      setScanFeedback({
        type: "error",
        message: "Palihog pag-enter og Participant ID o Full Name.",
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
        message: `Walay nakita nga participant para sa "${rawQuery ?? scanInput}".`,
      });
      return;
    }

    const updated = roster.map((p) =>
      p.id === found.id
        ? { ...p, logs: { ...p.logs, [activeSlot]: true } }
        : p
    );
    setRoster(updated);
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

  const toggleSlotLog = (participantId, slotId) => {
    setRoster((prev) =>
      prev.map((p) =>
        p.id === participantId
          ? { ...p, logs: { ...p.logs, [slotId]: !p.logs[slotId] } }
          : p
      )
    );
  };

  const handleParticipantLookup = (e) => {
    e.preventDefault();
    const q = participantIdInput.trim().toLowerCase();
    if (!q) return;

    const match = roster.find(
      (p) => p.id.toLowerCase() === q || p.name.toLowerCase().includes(q)
    );

    if (!match) {
      setParticipantCheckinResult({
        type: "error",
        text: "Wala makit-i ang ID o pangalan. Puwede ka mag-register sa ubos.",
      });
      return;
    }

    setRoster((prev) =>
      prev.map((p) =>
        p.id === match.id
          ? { ...p, logs: { ...p.logs, [activeSlot]: true } }
          : p
      )
    );
    setSelectedCertParticipantId(match.id);
    setParticipantCheckinResult({
      type: "success",
      text: `Na-record ang attendance ni ${match.name} (${match.id}) para sa ${currentSlotObj.code} ${currentSlotObj.label}.`,
    });
  };

  const handleSelfRegister = (e) => {
    e.preventDefault();
    if (!regForm.name.trim() || !regForm.office.trim()) return;

    const nextNum = 1001 + roster.length;
    const newId = `DILG-PAR-${nextNum}`;
    const newPerson = {
      id: newId,
      name: regForm.name.trim(),
      province: regForm.province,
      office: regForm.office.trim(),
      designation: regForm.designation.trim() || "LGU / PDMU Participant",
      logs: {
        "08:00": activeSlot === "08:00",
        "12:00": activeSlot === "12:00",
        "13:00": activeSlot === "13:00",
        "17:00": activeSlot === "17:00",
      },
    };

    setRoster((prev) => [newPerson, ...prev]);
    setSelectedCertParticipantId(newId);
    setRegSuccess(newPerson);
    setRegForm({
      name: "",
      province: "Agusan del Norte",
      office: "",
      designation: "",
    });
  };

  const handleAddMaterial = (e) => {
    e.preventDefault();
    if (!newMatTitle.trim()) return;
    const item = {
      id: `MAT-0${materials.length + 1}`,
      title: newMatTitle.trim(),
      category: newMatCategory,
      format: "LINK / DOC",
      size: "Drive",
      url: newMatUrl.trim() || "https://drive.google.com",
    };
    setMaterials((prev) => [item, ...prev]);
    setNewMatTitle("");
    setNewMatUrl("");
  };

  const filteredRoster = roster.filter((p) => {
    const matchesProvince =
      provinceFilter === "All" || p.province === provinceFilter;
    const matchesQuery =
      !rosterSearch.trim() ||
      p.name.toLowerCase().includes(rosterSearch.toLowerCase()) ||
      p.id.toLowerCase().includes(rosterSearch.toLowerCase()) ||
      p.office.toLowerCase().includes(rosterSearch.toLowerCase());
    return matchesProvince && matchesQuery;
  });

  const activeCertPerson =
    roster.find((p) => p.id === selectedCertParticipantId) || roster[0];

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
                <span className="font-extrabold tracking-wide text-base sm:text-lg">
                  DILG PDMU CARAGA
                </span>
                <span className="bg-[#FACC15] text-[#071B3A] text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider">
                  OFFICIAL
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Event Attendance &amp; Activity Materials Portal
              </p>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="bg-[#0D2752] p-1 rounded-xl border border-white/10 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMode("organizer")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                mode === "organizer"
                  ? "bg-[#FACC15] text-[#071B3A] shadow"
                  : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Admin / Organizer Mode
            </button>
            <button
              type="button"
              onClick={() => setMode("participant")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                mode === "participant"
                  ? "bg-[#FACC15] text-[#071B3A] shadow"
                  : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <UserCheck className="w-4 h-4" />
              Participant View
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {mode === "organizer" ? (
          <>
            {/* Organizer Control Desk Card */}
            <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 print:hidden">
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-[#071B3A]">
                  Organizer Control Desk
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Scan participant QR codes, filter logs, and set activity
                  schedules.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("scanner")}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    activeTab === "scanner"
                      ? "bg-[#071B3A] text-white shadow-sm"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <QrCode className="w-4 h-4 text-[#FACC15]" />
                  QR Scanner
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("roster")}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    activeTab === "roster"
                      ? "bg-[#071B3A] text-white shadow-sm"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Users className="w-4 h-4 text-amber-500" />
                  Provincial Roster ({roster.length})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("slots")}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    activeTab === "slots"
                      ? "bg-[#071B3A] text-white shadow-sm"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Clock className="w-4 h-4 text-amber-500" />
                  Time Slots
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("materials")}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    activeTab === "materials"
                      ? "bg-[#071B3A] text-white shadow-sm"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <FolderOpen className="w-4 h-4 text-amber-500" />
                  Drive Materials
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("certificate")}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    activeTab === "certificate"
                      ? "bg-[#071B3A] text-white shadow-sm"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Award className="w-4 h-4 text-amber-500" />
                  Certificate Designer
                </button>
              </div>
            </section>

            {/* Active Scan Window Bar (shown on scanner & roster) */}
            {(activeTab === "scanner" || activeTab === "roster") && (
              <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5 print:hidden">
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

            {/* TAB 1: QR SCANNER */}
            {activeTab === "scanner" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 flex flex-col items-center">
                  {/* QR Frame */}
                  <div className="w-64 h-64 rounded-2xl bg-[#071B3A] text-[#FACC15] flex flex-col items-center justify-center shadow-md border-4 border-[#0F2C59] mb-6">
                    <QrCode className="w-28 h-28 stroke-[1.75]" />
                    <span className="mt-3 text-[11px] font-bold tracking-[0.2em] uppercase text-[#FACC15]/90">
                      ALIGN QR CODE IN FRAME
                    </span>
                  </div>

                  {/* Manual / Scanned ID Input */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleRecordAttendance(scanInput);
                    }}
                    className="w-full max-w-xl flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
                  >
                    <input
                      type="text"
                      value={scanInput}
                      onChange={(e) => setScanInput(e.target.value)}
                      placeholder="Enter Participant ID (e.g. DILG-PAR-1001)"
                      className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#071B3A]"
                    />
                    <button
                      type="submit"
                      className="bg-[#071B3A] hover:bg-[#0E2C5C] text-white font-bold text-sm px-5 py-2.5 rounded-xl transition cursor-pointer shrink-0"
                    >
                      Scan / Record
                    </button>
                  </form>

                  {/* Quick Simulation Buttons */}
                  <div className="w-full max-w-xl mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRecordAttendance("DILG-PAR-1001")}
                      className="text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg transition cursor-pointer"
                    >
                      Simulate: Ian (DILG-PAR-1001)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRecordAttendance("DILG-PAR-1002")}
                      className="text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg transition cursor-pointer"
                    >
                      Simulate: Juan (DILG-PAR-1002)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRecordAttendance("DILG-PAR-1003")}
                      className="text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg transition cursor-pointer"
                    >
                      Simulate: Maria (DILG-PAR-1003)
                    </button>
                  </div>
                </section>

                {/* Instant Scan Feedback Panel */}
                <aside className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 min-h-[260px] flex flex-col">
                  <h2 className="text-xs font-extrabold tracking-wider text-slate-500 uppercase mb-4">
                    INSTANT SCAN FEEDBACK
                  </h2>

                  {!scanFeedback ? (
                    <div className="flex-1 flex items-center justify-center text-center text-sm text-slate-400 py-10">
                      Ready to scan participant QR codes.
                    </div>
                  ) : scanFeedback.type === "error" ? (
                    <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700 font-medium">
                      {scanFeedback.message}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        Attendance Recorded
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
                      <p className="text-xs text-slate-600">
                        {scanFeedback.participant.office}
                      </p>
                      <div className="pt-2 border-t border-emerald-200/80 text-xs font-semibold text-emerald-900">
                        Window: {scanFeedback.slotLabel} ({scanFeedback.timeRecorded})
                      </div>
                    </div>
                  )}
                </aside>
              </div>
            )}

            {/* TAB 2: PROVINCIAL ROSTER */}
            {activeTab === "roster" && (
              <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#071B3A]">
                      Caraga Provincial Attendance Roster
                    </h2>
                    <p className="text-xs text-slate-500">
                      Click any time-slot badge to toggle attendance verification.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={rosterSearch}
                        onChange={(e) => setRosterSearch(e.target.value)}
                        placeholder="Search name, ID, office..."
                        className="pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#071B3A]"
                      />
                    </div>
                    <select
                      value={provinceFilter}
                      onChange={(e) => setProvinceFilter(e.target.value)}
                      className="px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#071B3A]"
                    >
                      <option value="All">All Provinces</option>
                      {PROVINCES.map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
                        <th className="py-3 px-3">Participant</th>
                        <th className="py-3 px-3">Province / Office</th>
                        {TIME_SLOTS.map((s) => (
                          <th key={s.id} className="py-3 px-3 text-center">
                            {s.code}
                          </th>
                        ))}
                        <th className="py-3 px-3 text-right">Certificate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRoster.map((person) => (
                        <tr key={person.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900">
                              {person.name}
                            </div>
                            <div className="text-xs text-slate-500">
                              {person.id} • {person.designation}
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
                                  onClick={() => toggleSlotLog(person.id, s.id)}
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
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCertParticipantId(person.id);
                                setActiveTab("certificate");
                              }}
                              className="text-xs font-bold text-[#071B3A] bg-[#FACC15] hover:bg-amber-300 px-3 py-1.5 rounded-lg transition cursor-pointer"
                            >
                              Open Cert
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* TAB 3: TIME SLOTS */}
            {activeTab === "slots" && (
              <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-[#071B3A]">
                      Daily Attendance Time Windows
                    </h2>
                    <p className="text-xs text-slate-500">
                      Configure the four daily check-in and check-out windows.
                    </p>
                  </div>
                  {slotSavedNotice && (
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-lg">
                      Schedule Updated
                    </span>
                  )}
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
                  Save Time Slot Windows
                </button>
              </section>
            )}

            {/* TAB 4: DRIVE MATERIALS */}
            {activeTab === "materials" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-3">
                  <h2 className="text-base font-bold text-[#071B3A]">
                    Seminar &amp; Activity Materials Repository
                  </h2>
                  <div className="divide-y divide-slate-100">
                    {materials.map((mat) => (
                      <div
                        key={mat.id}
                        className="py-3.5 flex items-center justify-between gap-4"
                      >
                        <div>
                          <div className="font-bold text-sm text-slate-900">
                            {mat.title}
                          </div>
                          <div className="text-xs text-slate-500">
                            {mat.category} • {mat.format} • {mat.size}
                          </div>
                        </div>
                        <a
                          href={mat.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#071B3A] bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-xl shrink-0"
                        >
                          Open <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    ))}
                  </div>
                </section>

                <form
                  onSubmit={handleAddMaterial}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-3"
                >
                  <h3 className="text-sm font-bold text-[#071B3A]">
                    Add Material Resource
                  </h3>
                  <input
                    type="text"
                    value={newMatTitle}
                    onChange={(e) => setNewMatTitle(e.target.value)}
                    placeholder="Material title"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <select
                    value={newMatCategory}
                    onChange={(e) => setNewMatCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="Presentation">Presentation</option>
                    <option value="Policy & Guidelines">
                      Policy &amp; Guidelines
                    </option>
                    <option value="Template">Template</option>
                  </select>
                  <input
                    type="url"
                    value={newMatUrl}
                    onChange={(e) => setNewMatUrl(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full bg-[#071B3A] hover:bg-[#0E2C5C] text-white text-sm font-bold py-2.5 rounded-xl cursor-pointer"
                  >
                    Add to Repository
                  </button>
                </form>
              </div>
            )}

            {/* TAB 5: CERTIFICATE DESIGNER */}
            {activeTab === "certificate" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-3 print:hidden">
                  <h2 className="text-sm font-bold text-[#071B3A]">
                    Certificate Settings
                  </h2>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                          {p.name} ({p.id})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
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
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Signatory Title
                    </label>
                    <input
                      type="text"
                      value={signatoryRole}
                      onChange={(e) => setSignatoryRole(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full flex items-center justify-center gap-2 bg-[#071B3A] hover:bg-[#0E2C5C] text-white text-sm font-bold py-2.5 rounded-xl cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-[#FACC15]" />
                    Print / Save Certificate
                  </button>
                </section>

                {/* Certificate Preview */}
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
                      {activeCertPerson.designation} • {activeCertPerson.office} (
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
                      Participant ID: {activeCertPerson.id}
                    </div>
                  </div>
                </section>
              </div>
            )}
          </>
        ) : (
          /* PARTICIPANT VIEW */
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-[#071B3A]">
                  Participant Check-In &amp; Resources
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Log attendance, download seminar materials, and view your
                  certificate.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setParticipantSubTab("checkin")}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
                    participantSubTab === "checkin"
                      ? "bg-[#071B3A] text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  Check-In / Register
                </button>
                <button
                  type="button"
                  onClick={() => setParticipantSubTab("materials")}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
                    participantSubTab === "materials"
                      ? "bg-[#071B3A] text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  Seminar Materials ({materials.length})
                </button>
                <button
                  type="button"
                  onClick={() => setParticipantSubTab("certificate")}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
                    participantSubTab === "certificate"
                      ? "bg-[#071B3A] text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  My Certificate
                </button>
              </div>
            </div>

            {participantSubTab === "checkin" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Quick Check-In by ID */}
                <form
                  onSubmit={handleParticipantLookup}
                  className="rounded-2xl border border-slate-200 p-5 space-y-3"
                >
                  <h2 className="font-bold text-base text-[#071B3A]">
                    Quick Check-In ({currentSlotObj.code}{" "}
                    {currentSlotObj.label})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Enter your Participant ID (e.g., DILG-PAR-1001) or Full Name.
                  </p>
                  <input
                    type="text"
                    value={participantIdInput}
                    onChange={(e) => setParticipantIdInput(e.target.value)}
                    placeholder="DILG-PAR-1001 or Full Name"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    className="bg-[#071B3A] hover:bg-[#0E2C5C] text-white text-sm font-bold px-5 py-2.5 rounded-xl cursor-pointer"
                  >
                    Log Attendance
                  </button>

                  {participantCheckinResult && (
                    <div
                      className={`p-3 rounded-xl text-xs font-semibold ${
                        participantCheckinResult.type === "success"
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                      }`}
                    >
                      {participantCheckinResult.text}
                    </div>
                  )}
                </form>

                {/* New Participant Registration */}
                <form
                  onSubmit={handleSelfRegister}
                  className="rounded-2xl border border-slate-200 p-5 space-y-3"
                >
                  <h2 className="font-bold text-base text-[#071B3A]">
                    Participant Registration
                  </h2>
                  <input
                    type="text"
                    required
                    value={regForm.name}
                    onChange={(e) =>
                      setRegForm({ ...regForm, name: e.target.value })
                    }
                    placeholder="Full Name *"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                  <select
                    value={regForm.province}
                    onChange={(e) =>
                      setRegForm({ ...regForm, province: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white"
                  >
                    {PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={regForm.office}
                    onChange={(e) =>
                      setRegForm({ ...regForm, office: e.target.value })
                    }
                    placeholder="LGU / Municipality / Office *"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={regForm.designation}
                    onChange={(e) =>
                      setRegForm({ ...regForm, designation: e.target.value })
                    }
                    placeholder="Designation / Position"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="bg-[#FACC15] hover:bg-amber-300 text-[#071B3A] text-sm font-extrabold px-5 py-2.5 rounded-xl cursor-pointer"
                  >
                    Register &amp; Generate ID
                  </button>

                  {regSuccess && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
                      Registered! Your ID is{" "}
                      <span className="font-black">{regSuccess.id}</span> for{" "}
                      {regSuccess.name}.
                    </div>
                  )}
                </form>
              </div>
            )}

            {participantSubTab === "materials" && (
              <div className="divide-y divide-slate-100">
                {materials.map((mat) => (
                  <div
                    key={mat.id}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-bold text-sm text-slate-900">
                        {mat.title}
                      </div>
                      <div className="text-xs text-slate-500">
                        {mat.category} • {mat.format} • {mat.size}
                      </div>
                    </div>
                    <a
                      href={mat.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#071B3A] bg-[#FACC15] hover:bg-amber-300 px-3.5 py-2 rounded-xl"
                    >
                      Download / View <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            )}

            {participantSubTab === "certificate" && (
              <div className="rounded-2xl border-4 border-[#071B3A] p-6 sm:p-8 text-center space-y-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#071B3A] bg-[#FACC15] px-3 py-1 rounded">
                  <Sparkles className="w-3.5 h-3.5" /> E-CERTIFICATE PREVIEW
                </div>
                <h2 className="text-2xl font-extrabold text-[#071B3A]">
                  {activeCertPerson.name}
                </h2>
                <p className="text-sm text-slate-600">
                  {activeCertPerson.designation} — {activeCertPerson.office} (
                  {activeCertPerson.province})
                </p>
                <p className="text-xs text-slate-500">
                  Event: {eventTitle} ({eventDate}) • ID: {activeCertPerson.id}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 bg-[#071B3A] text-white text-xs sm:text-sm font-bold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-[#FACC15]" />
                    Print Certificate
                  </button>
                </div>
              </div>
            )}
          </section>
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
            DILG PDMU CARAGA Attendance &amp; Materials Portal
          </span>
        </div>
      </footer>
    </div>
  );
}