import React, { useState } from 'react';
import {
  QrCode,
  FileText,
  Users,
  Award,
  CheckCircle2,
  ExternalLink,
  Search,
  Calendar,
  MapPin,
  ShieldCheck,
  FolderOpen,
  Download,
  Sparkles,
  UserCheck
} from 'lucide-react';

const DRIVE_FOLDER_ID = '12O643RGr3elmmZbhBjri_S9x3bt4dGJe';
const DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${DRIVE_FOLDER_ID}`;

const SEMINAR_MATERIALS = [
  {
    id: 'mat-01',
    title: 'LGSF Program Guidelines & SubayBAYAN Overview',
    category: 'Presentation Deck (PDF)',
    size: '4.2 MB',
    updated: 'Nov 2026',
    url: DRIVE_FOLDER_URL
  },
  {
    id: 'mat-02',
    title: 'MOVs Checklist & Field Validation Standards',
    category: 'Reference Guide',
    size: '2.8 MB',
    updated: 'Nov 2026',
    url: DRIVE_FOLDER_URL
  },
  {
    id: 'mat-03',
    title: 'Most Significant Change (MSC) Narrative Template',
    category: 'Document Template',
    size: '1.5 MB',
    updated: 'Nov 2026',
    url: DRIVE_FOLDER_URL
  },
  {
    id: 'mat-04',
    title: 'Caraga Regional Infrastructure & Monitoring Briefing',
    category: 'Seminar Handout',
    size: '6.1 MB',
    updated: 'Nov 2026',
    url: DRIVE_FOLDER_URL
  }
];

const INITIAL_ATTENDEES = [
  {
    id: 'ATT-2026-001',
    fullName: 'Engr. Maria Clara Santos',
    province: 'Agusan del Norte',
    lgu: 'Butuan City',
    designation: 'Municipal Engineer',
    checkedInAt: '08:15 AM',
    status: 'Verified'
  },
  {
    id: 'ATT-2026-002',
    fullName: 'Juan Dela Cruz',
    province: 'Surigao del Sur',
    lgu: 'Tandag City',
    designation: 'PDO / Focal Person',
    checkedInAt: '08:28 AM',
    status: 'Verified'
  },
  {
    id: 'ATT-2026-003',
    fullName: 'Elena Reyes',
    province: 'Agusan del Sur',
    lgu: 'Prosperidad',
    designation: 'Planning Officer',
    checkedInAt: '08:42 AM',
    status: 'Verified'
  }
];

const CARAGA_PROVINCES = [
  'All Provinces',
  'Agusan del Norte',
  'Agusan del Sur',
  'Surigao del Norte',
  'Surigao del Sur',
  'Dinagat Islands'
];

export default function App() {
  const [activeTab, setActiveTab] = useState('attendance');
  const [attendees, setAttendees] = useState(INITIAL_ATTENDEES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProvince, setSelectedProvince] = useState('All Provinces');
  const [qrInput, setQrInput] = useState('');
  const [scanFeedback, setScanFeedback] = useState(null);

  const [formData, setFormData] = useState({
    fullName: '',
    province: 'Agusan del Norte',
    lgu: '',
    designation: ''
  });

  const [certParticipant, setCertParticipant] = useState(INITIAL_ATTENDEES[0]);

  const handleAttendanceSubmit = (e) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.lgu.trim()) {
      setScanFeedback({
        type: 'error',
        message: 'Palihog isulod ang Full Name ug LGU/Office.'
      });
      return;
    }

    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });

    const newRecord = {
      id: `ATT-2026-${String(attendees.length + 1).padStart(3, '0')}`,
      fullName: formData.fullName.trim(),
      province: formData.province,
      lgu: formData.lgu.trim(),
      designation: formData.designation.trim() || 'LGU Representative',
      checkedInAt: nowTime,
      status: 'Verified'
    };

    setAttendees([newRecord, ...attendees]);
    setCertParticipant(newRecord);
    setFormData({
      fullName: '',
      province: formData.province,
      lgu: '',
      designation: ''
    });
    setScanFeedback({
      type: 'success',
      message: `Na-record na ang attendance ni ${newRecord.fullName} (${newRecord.lgu}) alas ${newRecord.checkedInAt}.`
    });
  };

  const handleQuickQrCheckIn = (e) => {
    e.preventDefault();
    const code = qrInput.trim();
    if (!code) {
      setScanFeedback({
        type: 'error',
        message: 'Pag-enter o pag-scan og QR pass code sa participant.'
      });
      return;
    }

    const existing = attendees.find(
      (item) =>
        item.id.toLowerCase() === code.toLowerCase() ||
        item.fullName.toLowerCase().includes(code.toLowerCase())
    );

    if (existing) {
      setCertParticipant(existing);
      setScanFeedback({
        type: 'success',
        message: `QR Verified: ${existing.fullName} (${existing.id}) — naka-check-in na alas ${existing.checkedInAt}.`
      });
      return;
    }

    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });

    const qrRecord = {
      id: code.toUpperCase().startsWith('ATT-') ? code.toUpperCase() : `QR-${Date.now().toString().slice(-4)}`,
      fullName: code,
      province: 'Agusan del Norte',
      lgu: 'Caraga Regional Pool',
      designation: 'QR Pass Attendee',
      checkedInAt: nowTime,
      status: 'Verified'
    };

    setAttendees([qrRecord, ...attendees]);
    setCertParticipant(qrRecord);
    setQrInput('');
    setScanFeedback({
      type: 'success',
      message: `Bag-ong QR check-in na-save: ${qrRecord.fullName} (${qrRecord.id}).`
    });
  };

  const filteredAttendees = attendees.filter((person) => {
    const matchesProvince =
      selectedProvince === 'All Provinces' || person.province === selectedProvince;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      person.fullName.toLowerCase().includes(q) ||
      person.lgu.toLowerCase().includes(q) ||
      person.id.toLowerCase().includes(q) ||
      person.designation.toLowerCase().includes(q);
    return matchesProvince && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      {/* Top Official Banner */}
      <header className="bg-[#001052] text-white border-b-4 border-[#ffc107] shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="bg-[#ffc107] text-[#001052] p-3 rounded-xl shadow shrink-0">
              <QrCode className="w-7 h-7" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#ffc107]">
                <ShieldCheck className="w-3.5 h-3.5" />
                DILG Region Caraga • PDMU
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight mt-0.5">
                QR Code Attendance &amp; Seminar Materials Portal
              </h1>
              <p className="text-xs sm:text-sm text-blue-100 mt-0.5">
                Project Development and Monitoring Unit • Digital Check-In, Resource Repository &amp; E-Certificate
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <a
              href={DRIVE_FOLDER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#ffc107] hover:bg-amber-300 text-[#001052] font-semibold text-sm px-4 py-2.5 rounded-lg transition shadow"
            >
              <FolderOpen className="w-4 h-4" />
              Drive Folder
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="bg-[#000b38] border-t border-blue-900/70">
          <div className="max-w-6xl mx-auto px-4 flex overflow-x-auto gap-1">
            {[
              { id: 'attendance', label: 'QR Attendance', icon: QrCode },
              { id: 'materials', label: 'Seminar Materials', icon: FileText },
              { id: 'roster', label: 'Provincial Roster', icon: Users },
              { id: 'certificate', label: 'E-Certificate', icon: Award }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition cursor-pointer ${
                    isActive
                      ? 'border-[#ffc107] text-[#ffc107] bg-[#001052]/70'
                      : 'border-transparent text-blue-100 hover:text-white hover:bg-blue-950/50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Checked-In
              </p>
              <p className="text-2xl font-bold text-[#001052] mt-1">{attendees.length}</p>
            </div>
            <div className="bg-blue-50 text-[#001052] p-3 rounded-lg">
              <UserCheck className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Seminar Materials
              </p>
              <p className="text-2xl font-bold text-[#001052] mt-1">
                {SEMINAR_MATERIALS.length} Files
              </p>
            </div>
            <div className="bg-amber-50 text-amber-700 p-3 rounded-lg">
              <FileText className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Coverage Area
              </p>
              <p className="text-2xl font-bold text-[#001052] mt-1">Caraga Region</p>
            </div>
            <div className="bg-emerald-50 text-emerald-700 p-3 rounded-lg">
              <MapPin className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Feedback Banner */}
        {scanFeedback && (
          <div
            className={`rounded-xl px-4 py-3 flex items-center justify-between gap-3 border ${
              scanFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2.5 text-sm font-medium">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
              <span>{scanFeedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setScanFeedback(null)}
              className="text-xs font-semibold underline opacity-75 hover:opacity-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: QR ATTENDANCE */}
        {activeTab === 'attendance' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Quick QR Pass Lookup / Check-in */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
              <div className="flex items-center gap-2.5">
                <span className="bg-[#001052] text-[#ffc107] p-2 rounded-lg">
                  <QrCode className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-[#001052]">Quick QR Pass Check-In</h2>
                  <p className="text-xs text-slate-500">
                    Scan or enter Participant ID / Name for instant verification
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-5 text-center space-y-2">
                <div className="w-28 h-28 mx-auto bg-[#001052] text-[#ffc107] rounded-xl flex flex-col items-center justify-center shadow-inner">
                  <QrCode className="w-14 h-14" />
                  <span className="text-[10px] font-bold tracking-widest uppercase mt-1">
                    PDMU CARAGA
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-600">
                  Event QR Pass Ready for Participant Check-In
                </p>
              </div>

              <form onSubmit={handleQuickQrCheckIn} className="space-y-3">
                <label className="block text-sm font-semibold text-slate-700">
                  QR Code / Participant ID
                </label>
                <input
                  type="text"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  placeholder="e.g., ATT-2026-001 or Full Name"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#001052] text-sm"
                />
                <button
                  type="submit"
                  className="w-full bg-[#001052] hover:bg-blue-950 text-[#ffc107] font-semibold py-2.5 px-4 rounded-lg transition flex items-center justify-center gap-2 text-sm cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  Verify &amp; Log Attendance
                </button>
              </form>
            </div>

            {/* Manual Registration Form */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="mb-5">
                <h2 className="text-lg font-bold text-[#001052]">Participant Attendance Form</h2>
                <p className="text-xs text-slate-500">
                  Complete the details below to record seminar attendance and unlock E-Certificate
                </p>
              </div>

              <form onSubmit={handleAttendanceSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Full Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="e.g., Engr. Juanito B. Reyes"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#001052] text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      Province
                    </label>
                    <select
                      value={formData.province}
                      onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#001052] text-sm bg-white"
                    >
                      {CARAGA_PROVINCES.filter((p) => p !== 'All Provinces').map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      LGU / Municipality / Office <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.lgu}
                      onChange={(e) => setFormData({ ...formData, lgu: e.target.value })}
                      placeholder="e.g., Nasipit / Butuan City / DILG"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#001052] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Designation / Position
                  </label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    placeholder="e.g., Municipal Engineer / MPDC / Focal Person"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#001052] text-sm"
                  />
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    className="bg-[#ffc107] hover:bg-amber-300 text-[#001052] font-bold px-6 py-2.5 rounded-lg transition shadow-sm text-sm cursor-pointer"
                  >
                    Submit Attendance
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('materials')}
                    className="text-sm font-semibold text-[#001052] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    View Seminar Materials
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* TAB 2: SEMINAR MATERIALS */}
        {activeTab === 'materials' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#001052]">Seminar Materials Repository</h2>
                <p className="text-xs text-slate-500">
                  Connected directly to DILG PDMU Caraga Google Drive ({DRIVE_FOLDER_ID})
                </p>
              </div>
              <a
                href={DRIVE_FOLDER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[#001052] hover:bg-blue-950 text-[#ffc107] font-semibold text-sm px-4 py-2 rounded-lg transition self-start sm:self-auto"
              >
                <FolderOpen className="w-4 h-4" />
                Open Full Drive Folder
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SEMINAR_MATERIALS.map((item) => (
                <div
                  key={item.id}
                  className="border border-slate-200 rounded-xl p-4 hover:border-[#001052] transition flex flex-col justify-between gap-4 bg-slate-50/50"
                >
                  <div className="space-y-1.5">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#001052] text-[#ffc107]">
                      {item.category}
                    </span>
                    <h3 className="font-bold text-slate-900 text-base">{item.title}</h3>
                    <p className="text-xs text-slate-500 flex items-center gap-3">
                      <span>Size: {item.size}</span>
                      <span>•</span>
                      <span>Updated: {item.updated}</span>
                    </p>
                  </div>

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full bg-white hover:bg-[#001052] text-[#001052] hover:text-[#ffc107] border border-[#001052] font-semibold text-sm py-2 px-3 rounded-lg transition"
                  >
                    <Download className="w-4 h-4" />
                    Access in Google Drive
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: PROVINCIAL ROSTER */}
        {activeTab === 'roster' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#001052]">Provincial Attendance Roster</h2>
                <p className="text-xs text-slate-500">
                  Filter checked-in participants across Caraga provinces and LGUs
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, LGU, ID..."
                    className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#001052]"
                  />
                </div>

                <select
                  value={selectedProvince}
                  onChange={(e) => setSelectedProvince(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#001052]"
                >
                  {CARAGA_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#001052] text-[#ffc107] text-xs uppercase tracking-wider">
                    <th className="py-3 px-4 rounded-tl-lg">Pass ID</th>
                    <th className="py-3 px-4">Participant</th>
                    <th className="py-3 px-4">Province</th>
                    <th className="py-3 px-4">LGU / Office</th>
                    <th className="py-3 px-4">Time In</th>
                    <th className="py-3 px-4 rounded-tr-lg">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredAttendees.length > 0 ? (
                    filteredAttendees.map((person) => (
                      <tr key={person.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-600">
                          {person.id}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{person.fullName}</div>
                          <div className="text-xs text-slate-500">{person.designation}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{person.province}</td>
                        <td className="py-3 px-4 text-slate-700">{person.lgu}</td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          {person.checkedInAt}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => {
                              setCertParticipant(person);
                              setActiveTab('certificate');
                            }}
                            className="text-xs font-semibold bg-amber-100 hover:bg-[#ffc107] text-[#001052] px-3 py-1.5 rounded-md transition cursor-pointer"
                          >
                            View Cert
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500 text-sm">
                        Walay nakit-an nga participant para sa napiling filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: E-CERTIFICATE */}
        {activeTab === 'certificate' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#001052]">Certificate of Attendance Preview</h2>
                <p className="text-xs text-slate-500">
                  Select a verified participant below to preview their certificate
                </p>
              </div>

              <select
                value={certParticipant.id}
                onChange={(e) => {
                  const found = attendees.find((a) => a.id === e.target.value);
                  if (found) setCertParticipant(found);
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#001052]"
              >
                {attendees.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.fullName} — {person.lgu}
                  </option>
                ))}
              </select>
            </div>

            <div className="border-4 border-[#001052] rounded-2xl p-6 sm:p-10 bg-gradient-to-br from-white via-slate-50 to-amber-50/40 relative">
              <div className="border border-[#ffc107] rounded-xl p-6 sm:p-8 text-center space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#001052] text-[#ffc107] text-xs font-bold uppercase tracking-widest">
                  <Sparkles className="w-3.5 h-3.5" />
                  DILG Region Caraga • PDMU
                </div>

                <h3 className="text-2xl sm:text-3xl font-extrabold text-[#001052] tracking-tight">
                  CERTIFICATE OF PARTICIPATION
                </h3>

                <p className="text-sm text-slate-600 max-w-xl mx-auto">
                  This certificate is proudly awarded to
                </p>

                <div className="py-2">
                  <p className="text-2xl sm:text-3xl font-bold text-slate-900 border-b-2 border-[#ffc107] inline-block px-6 pb-1">
                    {certParticipant.fullName}
                  </p>
                  <p className="text-sm font-medium text-slate-600 mt-2">
                    {certParticipant.designation} • {certParticipant.lgu}, {certParticipant.province}
                  </p>
                </div>

                <p className="text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
                  for actively participating in the{' '}
                  <strong className="text-[#001052]">
                    DILG PDMU Caraga Seminar &amp; Capacity Development Briefing
                  </strong>{' '}
                  and completing attendance verification via the official QR Attendance Portal.
                </p>

                <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-6 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#001052]" />
                    November 2026
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#001052]" />
                    DILG Caraga Regional Office
                  </span>
                  <span className="font-mono font-semibold text-[#001052]">
                    Ref: {certParticipant.id}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#001052] text-blue-100 text-xs py-4 px-4 border-t-2 border-[#ffc107]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © 2026 Department of the Interior and Local Government — Caraga Region (PDMU)
          </span>
          <span className="text-[#ffc107] font-medium">
            QR Code Attendance &amp; Seminar Materials Portal
          </span>
        </div>
      </footer>
    </div>
  );
}