(function (global) {
  'use strict';

  const OTHS = (global.OTHS = global.OTHS || {});

  const ArchitectureView = {
    activeTab: 'dfd0',

    render(container) {
      const { UI, Store } = OTHS;
      const d = Store.data;

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">System Architecture — DFD (Level 0, 1 &amp; 2) &amp; Data Dictionary</div>
              <div class="card-subtitle">SRS Reference (FR-1 to FR-20) mapped directly to the 5 live browser Data Stores</div>
            </div>
            <button class="btn btn-outline btn-sm" id="arch-reset-btn">Reset Demo Data</button>
          </div>

          <div class="tabs">
            <button class="tab-btn ${this.activeTab === 'dfd0' ? 'active' : ''}" data-arch-tab="dfd0">DFD Level 0 (Context)</button>
            <button class="tab-btn ${this.activeTab === 'dfd1' ? 'active' : ''}" data-arch-tab="dfd1">DFD Level 1 (FR-1 to FR-20)</button>
            <button class="tab-btn ${this.activeTab === 'dfd2' ? 'active' : ''}" data-arch-tab="dfd2">DFD Level 2 (Core Workflows)</button>
            <button class="tab-btn ${this.activeTab === 'dict' ? 'active' : ''}" data-arch-tab="dict">Data Dictionary (5 Stores)</button>
            <button class="tab-btn ${this.activeTab === 'live' ? 'active' : ''}" data-arch-tab="live">Live Data Store Inspector</button>
          </div>

          <div id="arch-tab-body">
            ${this.activeTab === 'dfd0' ? this.renderDFD0() : ''}
            ${this.activeTab === 'dfd1' ? this.renderDFD1() : ''}
            ${this.activeTab === 'dfd2' ? this.renderDFD2() : ''}
            ${this.activeTab === 'dict' ? this.renderDataDictionary() : ''}
            ${this.activeTab === 'live' ? this.renderLiveInspector(d, UI) : ''}
          </div>
        </div>
      `;

      container.querySelectorAll('[data-arch-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.activeTab = btn.dataset.archTab;
          this.render(container);
        });
      });

      document.getElementById('arch-reset-btn')?.addEventListener('click', () => {
        Store.resetDemoData();
        UI.toast('All 5 data stores reset to pre-seeded demo state.', 'success');
        OTHS.App.render();
      });
    },

    openModal() {
      const { UI } = OTHS;
      UI.openModal({
        title: 'System Architecture — DFD & Data Dictionary Reference',
        size: 'xl',
        bodyHtml: '<div id="arch-modal-host"></div>',
        footerHtml: '<button class="btn btn-primary" id="arch-modal-close">Close Reference</button>'
      });
      const host = document.getElementById('arch-modal-host');
      if (host) this.render(host);
      document.getElementById('arch-modal-close')?.addEventListener('click', () => UI.closeModal());
    },

    renderDFD0() {
      return `
        <p class="text-sm text-muted mb-2">
          <strong>Context Diagram (DFD Level 0):</strong> 3 internal user roles (<strong>Student</strong>, <strong>Tutor</strong>, <strong>Administrator</strong>) and 1 simulated external integration (<strong>Payment Gateway</strong>) interacting with <strong>0.0 Online Tutor Hiring System</strong>. (Live session delivery / video classroom is strictly out of scope.)
        </p>
        <div class="dfd-box">
          <svg viewBox="0 0 920 380" width="100%" style="max-width:920px;display:block;margin:0 auto;">
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
              </marker>
            </defs>

            <circle cx="460" cy="190" r="92" fill="#eef2ff" stroke="#4f46e5" stroke-width="3" />
            <text x="460" y="176" text-anchor="middle" font-weight="700" font-size="14" fill="#1e1b4b">0.0</text>
            <text x="460" y="196" text-anchor="middle" font-weight="700" font-size="14" fill="#1e1b4b">Online Tutor</text>
            <text x="460" y="214" text-anchor="middle" font-weight="700" font-size="14" fill="#1e1b4b">Hiring System</text>

            <rect x="28" y="45" width="155" height="62" rx="8" fill="#ffffff" stroke="#0d9488" stroke-width="2.5" />
            <text x="105" y="72" text-anchor="middle" font-weight="700" font-size="14" fill="#0f172a">Student</text>
            <text x="105" y="92" text-anchor="middle" font-size="11" fill="#64748b">Internal Role</text>

            <rect x="737" y="45" width="155" height="62" rx="8" fill="#ffffff" stroke="#0d9488" stroke-width="2.5" />
            <text x="814" y="72" text-anchor="middle" font-weight="700" font-size="14" fill="#0f172a">Tutor</text>
            <text x="814" y="92" text-anchor="middle" font-size="11" fill="#64748b">Internal Role</text>

            <rect x="28" y="275" width="155" height="62" rx="8" fill="#ffffff" stroke="#d97706" stroke-width="2.5" />
            <text x="105" y="302" text-anchor="middle" font-weight="700" font-size="14" fill="#0f172a">Administrator</text>
            <text x="105" y="322" text-anchor="middle" font-size="11" fill="#64748b">Internal Role</text>

            <rect x="737" y="275" width="155" height="62" rx="8" fill="#ffffff" stroke="#0284c7" stroke-width="2.5" />
            <text x="814" y="302" text-anchor="middle" font-weight="700" font-size="14" fill="#0f172a">Payment Gateway</text>
            <text x="814" y="322" text-anchor="middle" font-size="11" fill="#64748b">External Integration</text>

            <line x1="183" y1="68" x2="374" y2="146" stroke="#475569" stroke-width="1.8" marker-end="url(#arrow)" />
            <text x="275" y="90" text-anchor="middle" font-size="11" fill="#334155">Reg, Search, Hire Req, Booking, Pay, Review</text>
            <line x1="368" y1="168" x2="183" y2="95" stroke="#475569" stroke-width="1.8" marker-end="url(#arrow)" />
            <text x="260" y="150" text-anchor="middle" font-size="11" fill="#334155">Approved Tutors, Bookings, Receipts, Alerts</text>

            <line x1="737" y1="68" x2="546" y2="146" stroke="#475569" stroke-width="1.8" marker-end="url(#arrow)" />
            <text x="650" y="90" text-anchor="middle" font-size="11" fill="#334155">Profile, Certs, Slots, Accept/Reject, Status</text>
            <line x1="552" y1="168" x2="737" y2="95" stroke="#475569" stroke-width="1.8" marker-end="url(#arrow)" />
            <text x="665" y="150" text-anchor="middle" font-size="11" fill="#334155">Hiring Reqs, Bookings, Reviews, Alerts</text>

            <line x1="183" y1="292" x2="368" y2="218" stroke="#475569" stroke-width="1.8" marker-end="url(#arrow)" />
            <text x="265" y="242" text-anchor="middle" font-size="11" fill="#334155">Verify Decisions, User Mgmt, Resolutions</text>
            <line x1="378" y1="240" x2="183" y2="316" stroke="#475569" stroke-width="1.8" marker-end="url(#arrow)" />
            <text x="295" y="295" text-anchor="middle" font-size="11" fill="#334155">Pending Tutors, Complaints, CSV Reports</text>

            <line x1="546" y1="218" x2="737" y2="292" stroke="#475569" stroke-width="1.8" marker-end="url(#arrow)" />
            <text x="652" y="242" text-anchor="middle" font-size="11" fill="#334155">Checkout Request &amp; Fee Amount</text>
            <line x1="737" y1="316" x2="542" y2="240" stroke="#475569" stroke-width="1.8" marker-end="url(#arrow)" />
            <text x="635" y="295" text-anchor="middle" font-size="11" fill="#334155">TXN ID, Success / Failed Status</text>
          </svg>
        </div>
      `;
    },

    renderDFD1() {
      const processes = [
        { id: '1.0', fr: 'FR1, FR2, FR3, FR4, FR5, FR19', name: 'User Management', actors: 'Student, Tutor, Admin', stores: 'D1 User DB, D2 Tutor DB', desc: 'Registration, RBAC login (blocking suspended accounts), student/tutor profiles, simulated certificate uploads, tutor verification, and administrator account moderation.' },
        { id: '2.0', fr: 'FR6, FR7, FR8, FR9, FR10', name: 'Tutor Search & Hiring', actors: 'Student, Tutor', stores: 'D2 Tutor DB, D3 Hiring & Booking DB', desc: 'Strict visibility of Approved tutors only; multi-criteria search; tutor details; duplicate-blocked hiring requests; locked Accept/Reject responses; tutor availability management.' },
        { id: '3.0', fr: 'FR11, FR12, FR13, FR14, FR15', name: 'Booking & Payment Management', actors: 'Student, Tutor, Admin, Payment Gateway', stores: 'D2 Tutor DB, D3 Hiring & Booking DB, D4 Payment DB', desc: 'Availability & conflict check, duration-based booking fee calculation, rescheduling/cancellation, session completion tracker, external payment gateway checkout, and payment records.' },
        { id: '4.0', fr: 'FR16, FR17, FR18', name: 'Review, Notification & Complaint Management', actors: 'Student, Tutor, Admin', stores: 'D3 Booking DB, D5 Review & Complaint DB', desc: 'Post-completion 1–5 star ratings & reviews (1 per Session ID), real-time in-app notifications, and complaint submission/resolution tracking.' },
        { id: '5.0', fr: 'FR20', name: 'Report Management', actors: 'Administrator', stores: 'D6 Various Databases (D1–D5)', desc: 'Filterable system reports (Registered Users, Tutors, Bookings, Payments, Reviews, Complaints) by date range & status with charts and CSV export.' }
      ];

      return `
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Process</th><th>SRS Ref</th><th>Module Name</th><th>Actors</th><th>Data Stores</th><th>Core Rules</th></tr>
            </thead>
            <tbody>
              ${processes.map((p) => `
                <tr>
                  <td class="mono"><strong>${p.id}</strong></td>
                  <td class="mono text-xs">${p.fr}</td>
                  <td><strong>${p.name}</strong></td>
                  <td>${p.actors}</td>
                  <td class="mono text-xs">${p.stores}</td>
                  <td class="text-sm">${p.desc}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    },

    renderDFD2() {
      return `
        <div class="grid-2">
          <div class="dfd-box">
            <h4 class="mb-2">DFD Level 2 — End-to-End Tutor Verification &amp; Hiring</h4>
            <ol class="text-sm" style="padding-left:18px;display:flex;flex-direction:column;gap:8px;">
              <li><strong>Register Tutor (FR-1):</strong> Creates D1 + D2 record with status <code>Pending Verification</code> (hidden from students).</li>
              <li><strong>Profile &amp; Certificates (FR-4):</strong> Tutor uploads qualification certificates and adds availability slots (FR-10).</li>
              <li><strong>Admin Approval (FR-5):</strong> Admin previews certificates and marks Tutor <code>Approved</code> (missing documents block approval).</li>
              <li><strong>Student Search &amp; Request (FR-6–FR-8):</strong> Approved tutor becomes visible; Student filters, inspects details, and submits duplicate-checked Hiring Request.</li>
              <li><strong>Tutor Decision (FR-9):</strong> Tutor Accepts or Rejects request (locked once decided) and notifies Student.</li>
            </ol>
          </div>
          <div class="dfd-box">
            <h4 class="mb-2">DFD Level 2 — Booking, Payment, Completion &amp; Review</h4>
            <ol class="text-sm" style="padding-left:18px;display:flex;flex-direction:column;gap:8px;">
              <li><strong>Book Session (FR-11):</strong> Student picks Subject, Date, Slot &amp; Duration → auto-calculates <code>Hourly Fee × Duration</code> and blocks double-booking.</li>
              <li><strong>Manage Booking (FR-12):</strong> Student or Tutor can Reschedule (conflict-checked) or Cancel, notifying the other party.</li>
              <li><strong>External Payment Gateway (FR-13–14):</strong> Student pays via Card/UPI/Net Banking (no raw card/CVV stored); simulates Success or Failure.</li>
              <li><strong>Session Completion (FR-15):</strong> Tutor or Student marks the Scheduled session as <code>Completed</code> in Session Tracker.</li>
              <li><strong>Rating &amp; Review (FR-16):</strong> Student submits a single 1–5 star review for that Session ID, updating the tutor's profile rating immediately.</li>
            </ol>
          </div>
        </div>
      `;
    },

    renderDataDictionary() {
      const stores = [
        {
          id: 'D1',
          name: 'User Database',
          pk: 'userId (STU-xxxx / TUT-xxxx / ADM-xxxx)',
          fields: 'userId, username, name, email (UNIQUE), phone (UNIQUE), password, role [Student|Tutor|Admin], status [Active|Suspended], createdAt, location, educationLevel, subjects[], learningRequirements, preferredMode [Online|In-Person|Both]'
        },
        {
          id: 'D2',
          name: 'Tutor Database',
          pk: 'tutorId (FK → D1.userId)',
          fields: 'tutorId, qualifications, experienceYears, subjects[], educationLevels[], teachingMode [Online|In-Person|Both], hourlyFee, bio, documents[{name, type, uploadedAt, size, previewSummary, verified}], verificationStatus [Pending Verification|Approved|Rejected|Further Verification Required], verificationRemarks, averageRating, reviewCount, availability[{slotId, date, startTime, endTime, teachingMode, isBooked}]'
        },
        {
          id: 'D3',
          name: 'Hiring / Booking Database',
          pk: 'requestId (REQ-xxxx) / bookingId (BKG-xxxx)',
          fields: 'HiringRequests: requestId, studentId, tutorId, subject, learningRequirements, preferredSchedule, message, status [Pending|Accepted|Rejected], tutorNote | Bookings: bookingId, requestId, studentId, tutorId, slotId, subject, date, startTime, endTime, durationHours, teachingMode, amount, paymentStatus [Unpaid|Paid], sessionStatus [Scheduled|Completed|Cancelled], notes'
        },
        {
          id: 'D4',
          name: 'Payment Database',
          pk: 'paymentId (PAY-xxxx) / transactionId (TXN-xxxxxxxx)',
          fields: 'paymentId, transactionId, bookingId (FK → D3), studentId (FK → D1), tutorId (FK → D2), amount, paymentMethod [Card|UPI|Net Banking], date, status [Success|Failed], reference (masked only — NO raw card number or CVV)'
        },
        {
          id: 'D5',
          name: 'Review & Complaint Database',
          pk: 'reviewId (REV-xxxx) / complaintId (CMP-xxxx)',
          fields: 'Reviews: reviewId, bookingId (UNIQUE FK → D3), studentId, tutorId, rating (1–5), comment, date | Complaints: complaintId, userId, userRole, complaintType [Tutoring Service|Payment|Booking|Other], attachmentRef, description, date, status [Open|In Progress|Resolved], resolution'
        }
      ];

      return `
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Store ID</th><th>Data Store Name</th><th>Primary / Foreign Keys</th><th>Attributes &amp; Constraints</th></tr>
            </thead>
            <tbody>
              ${stores.map((s) => `
                <tr>
                  <td class="mono"><strong>${s.id}</strong></td>
                  <td><strong>${s.name}</strong></td>
                  <td class="mono text-xs">${s.pk}</td>
                  <td class="text-sm">${s.fields}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    },

    renderLiveInspector(d, UI) {
      const blocks = [
        { id: 'D1', name: 'User Database (users)', count: d.users.length, data: d.users.map(({ password, ...rest }) => rest) },
        { id: 'D2', name: 'Tutor Database (tutors)', count: d.tutors.length, data: d.tutors },
        { id: 'D3a', name: 'Hiring/Booking DB — Hiring Requests', count: d.hiringRequests.length, data: d.hiringRequests },
        { id: 'D3b', name: 'Hiring/Booking DB — Bookings / Sessions', count: d.bookings.length, data: d.bookings },
        { id: 'D4', name: 'Payment Database (payments)', count: d.payments.length, data: d.payments },
        { id: 'D5a', name: 'Review & Complaint DB — Reviews', count: d.reviews.length, data: d.reviews },
        { id: 'D5b', name: 'Review & Complaint DB — Complaints', count: d.complaints.length, data: d.complaints }
      ];

      return `
        <p class="text-sm text-muted mb-2">Live snapshot of the persistent browser data stores backing this prototype (passwords excluded; zero raw card/CVV data stored):</p>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${blocks.map((b) => `
            <details style="border:1px solid var(--border);border-radius:10px;padding:10px 14px;background:var(--surface-muted);">
              <summary style="cursor:pointer;font-weight:600;font-size:0.9rem;">
                <span class="mono" style="color:var(--primary);">${b.id}</span> — ${b.name}
                <span class="badge badge-primary" style="margin-left:8px;">${b.count} record(s)</span>
              </summary>
              <pre style="margin:10px 0 0;padding:12px;background:#0f172a;color:#e2e8f0;border-radius:8px;overflow:auto;max-height:260px;font-size:0.76rem;">${UI.esc(JSON.stringify(b.data, null, 2))}</pre>
            </details>
          `).join('')}
        </div>
      `;
    }
  };

  OTHS.ArchitectureView = ArchitectureView;
})(window);
