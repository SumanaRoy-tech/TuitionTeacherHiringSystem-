(function (global) {
  'use strict';

  const OTHS = (global.OTHS = global.OTHS || {});

  const TutorView = {
    sessionFilter: 'All',

    render(section, container) {
      const user = OTHS.Store.getCurrentUser();
      if (!user || user.role !== 'Tutor') return;
      const tutor = OTHS.Store.getTutorById(user.userId);
      if (!tutor) return;

      switch (section) {
        case 'overview':
          this.renderOverview(user, tutor, container);
          break;
        case 'requests':
          this.renderRequests(user, tutor, container);
          break;
        case 'bookings':
          this.renderBookings(user, tutor, container);
          break;
        case 'sessions':
          this.renderSessionsTracker(user, tutor, container);
          break;
        case 'profile':
          this.renderProfileAndAvailability(user, tutor, container);
          break;
        case 'earnings':
          this.renderEarnings(user, tutor, container);
          break;
        case 'reviews':
          this.renderReviews(user, tutor, container);
          break;
        case 'complaints':
          OTHS.StudentView.renderUserComplaintsPanel(user, container);
          break;
        default:
          this.renderOverview(user, tutor, container);
      }
    },

    renderVerificationBanner(tutor) {
      const { UI } = OTHS;
      if (tutor.verificationStatus === 'Approved') {
        return `<div class="alert alert-success"><strong>Verified &amp; Approved Tutor:</strong> Your profile is visible in Student Tutor Search. Updating Qualifications or uploading new Certificates resets status to <strong>Pending Verification</strong>.</div>`;
      }
      const cls = tutor.verificationStatus === 'Rejected' ? 'alert-danger' : 'alert-warning';
      return `
        <div class="alert ${cls}">
          <div style="flex:1;">
            <strong>Verification Status: ${UI.esc(tutor.verificationStatus)}</strong> — ${UI.esc(tutor.verificationRemarks || 'Awaiting administrator credential review.')}
            <div class="text-xs mt-1">You remain hidden from Student Search until an Administrator approves your credentials.</div>
          </div>
          <button class="btn btn-outline btn-sm" data-goto="profile">Profile &amp; Certificates</button>
        </div>
      `;
    },

    // ---------- Fig. 6.3: Tutor Dashboard – Availability and Requests ----------
    renderOverview(user, tutor, container) {
      const { Store, UI } = OTHS;
      const reqs = Store.data.hiringRequests.filter((r) => r.tutorId === tutor.tutorId);
      const pendingReqs = reqs.filter((r) => r.status === 'Pending');
      const bookings = Store.data.bookings.filter((b) => b.tutorId === tutor.tutorId);
      const upcoming = bookings.filter((b) => b.sessionStatus === 'Scheduled');
      const earnings = Store.data.payments
        .filter((p) => p.tutorId === tutor.tutorId && p.status === 'Success')
        .reduce((a, p) => a + p.amount, 0);
      const openSlots = tutor.availability.filter((s) => !s.isBooked);

      container.innerHTML = `
        ${this.renderVerificationBanner(tutor)}

        <div class="kpi-grid">
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Pending Requests</div>
              <div class="kpi-value">${pendingReqs.length}</div>
              <div class="kpi-meta">${reqs.length} total hiring requests</div>
            </div>
            <div class="kpi-icon amber">${UI.icon('send')}</div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Open Availability Slots</div>
              <div class="kpi-value">${openSlots.length}</div>
              <div class="kpi-meta">${tutor.availability.length} total scheduled slots</div>
            </div>
            <div class="kpi-icon teal">${UI.icon('clock')}</div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Upcoming Sessions</div>
              <div class="kpi-value">${upcoming.length}</div>
              <div class="kpi-meta">${bookings.filter((b) => b.sessionStatus === 'Completed').length} completed</div>
            </div>
            <div class="kpi-icon indigo">${UI.icon('calendar')}</div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Confirmed Earnings</div>
              <div class="kpi-value">${UI.currency(earnings)}</div>
              <div class="kpi-meta">Rate: ₹${tutor.hourlyFee}/hr • ${tutor.averageRating > 0 ? tutor.averageRating.toFixed(1) + '★' : 'New'}</div>
            </div>
            <div class="kpi-icon emerald">${UI.icon('credit')}</div>
          </div>
        </div>

        <div class="grid-2">
          <!-- Left Card: Incoming Hiring Requests (with inline Accept / Reject) -->
          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Incoming Hiring Requests (FR-9)</div>
                <div class="card-subtitle">Accept or Reject student hiring requests</div>
              </div>
              <button class="btn btn-outline btn-sm" data-goto="requests">All Requests</button>
            </div>
            ${reqs.length === 0 ? '<p class="text-sm text-muted">No hiring requests received yet.</p>' : `
              <div style="display:flex;flex-direction:column;gap:10px;">
                ${reqs.slice(0, 4).map((r) => {
                  const stu = Store.getUserById(r.studentId);
                  return `
                    <div style="border:1px solid var(--border);border-radius:10px;padding:12px;">
                      <div class="flex-between">
                        <div>
                          <strong>${UI.esc(stu?.name || r.studentId)}</strong> — <span style="color:var(--primary);font-weight:600;">${UI.esc(r.subject)}</span>
                        </div>
                        ${UI.badge(r.status)}
                      </div>
                      <div class="text-xs text-muted mt-1"><span class="mono">${UI.esc(r.requestId)}</span> • Preferred: ${UI.esc(r.preferredSchedule)}</div>
                      <p class="text-sm text-muted mt-1">${UI.esc(r.message)}</p>
                      ${r.status === 'Pending' ? `
                        <div class="flex-gap mt-2">
                          <button class="btn btn-success btn-sm" data-dash-resp="${r.requestId}" data-decision="Accepted">Accept Request</button>
                          <button class="btn btn-danger btn-sm" data-dash-resp="${r.requestId}" data-decision="Rejected">Reject</button>
                        </div>
                      ` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>

          <!-- Right Card: Tutor Availability Schedule (with inline Add / Edit / Delete) -->
          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">My Availability Schedule (FR-10)</div>
                <div class="card-subtitle">Manage conflict-free tutoring dates &amp; time slots</div>
              </div>
              <button class="btn btn-accent btn-sm" id="dash-add-slot-btn">+ Add Slot</button>
            </div>
            ${tutor.availability.length === 0 ? '<p class="text-sm text-muted">No availability slots configured yet.</p>' : `
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Date &amp; Time</th><th>Mode</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    ${tutor.availability.map((s) => `
                      <tr>
                        <td><strong>${s.date}</strong><div class="text-xs mono text-muted">${s.startTime}–${s.endTime} (${UI.esc(s.slotId)})</div></td>
                        <td>${UI.badge(s.teachingMode)}</td>
                        <td>${s.isBooked ? '<span class="badge badge-warning">Booked</span>' : '<span class="badge badge-success">Available</span>'}</td>
                        <td>
                          <div class="flex-gap">
                            <button class="btn btn-outline btn-sm" data-dash-edit-slot="${s.slotId}" ${s.isBooked ? 'disabled' : ''}>Edit</button>
                            <button class="btn btn-ghost btn-sm" data-dash-del-slot="${s.slotId}" ${s.isBooked ? 'disabled' : ''}>✕</button>
                          </div>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        </div>
      `;

      container.querySelectorAll('[data-goto]').forEach((btn) => {
        btn.addEventListener('click', () => OTHS.App.navigate(btn.dataset.goto));
      });
      container.querySelectorAll('[data-dash-resp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.openRespondModal(btn.dataset.dashResp, btn.dataset.decision, tutor.tutorId);
        });
      });
      document.getElementById('dash-add-slot-btn')?.addEventListener('click', () => {
        this.openAddSlotModal(tutor.tutorId);
      });
      container.querySelectorAll('[data-dash-edit-slot]').forEach((btn) => {
        btn.addEventListener('click', () => this.openEditSlotModal(tutor.tutorId, btn.dataset.dashEditSlot));
      });
      container.querySelectorAll('[data-dash-del-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = Store.removeAvailabilitySlot(tutor.tutorId, btn.dataset.dashDelSlot);
          if (!res.ok) UI.toast(res.error, 'danger');
          else {
            UI.toast('Availability slot deleted.');
            this.renderOverview(user, Store.getTutorById(tutor.tutorId), container);
          }
        });
      });
    },

    openAddSlotModal(tutorId) {
      const { Store, UI } = OTHS;
      UI.openModal({
        title: 'Add Availability Slot (FR-10)',
        bodyHtml: `
          <div id="add-slot-modal-err"></div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Date <span class="req">*</span></label>
              <input type="date" class="form-control" id="ms-date" min="${Store.todayStr()}" value="2026-12-08" />
            </div>
            <div class="form-group">
              <label class="form-label">Teaching Mode <span class="req">*</span></label>
              <select class="form-control" id="ms-mode">
                <option value="Online">Online</option>
                <option value="In-Person">In-Person</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Start Time <span class="req">*</span></label>
              <input type="time" class="form-control" id="ms-start" value="15:00" />
            </div>
            <div class="form-group">
              <label class="form-label">End Time <span class="req">*</span></label>
              <input type="time" class="form-control" id="ms-end" value="17:00" />
            </div>
          </div>
        `,
        footerHtml: `
          <button class="btn btn-outline" id="ms-cancel">Cancel</button>
          <button class="btn btn-accent" id="ms-save">Add Slot</button>
        `
      });
      document.getElementById('ms-cancel')?.addEventListener('click', () => UI.closeModal());
      document.getElementById('ms-save')?.addEventListener('click', () => {
        const res = Store.addAvailabilitySlot(tutorId, {
          date: document.getElementById('ms-date').value,
          startTime: document.getElementById('ms-start').value,
          endTime: document.getElementById('ms-end').value,
          teachingMode: document.getElementById('ms-mode').value
        });
        if (!res.ok) {
          document.getElementById('add-slot-modal-err').innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
        } else {
          UI.closeModal();
          UI.toast(`Availability slot ${res.slot.slotId} added!`);
          OTHS.App.renderCurrentView();
        }
      });
    },

    // ---------- FR-9: Accept or Reject Hiring Request ----------
    renderRequests(user, tutor, container) {
      const { Store, UI } = OTHS;
      const reqs = Store.data.hiringRequests.filter((r) => r.tutorId === tutor.tutorId);

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Incoming Hiring Requests (FR-9)</div>
              <div class="card-subtitle">Accept or Reject pending requests; already-processed requests are locked</div>
            </div>
          </div>
          ${reqs.length === 0 ? '<div class="empty-state"><h4>No Hiring Requests Yet</h4><p>Once approved, student hiring requests will appear here.</p></div>' : `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Student</th>
                    <th>Subject &amp; Schedule</th>
                    <th>Requirements &amp; Message</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${reqs.map((r) => {
                    const stu = Store.getUserById(r.studentId);
                    return `
                      <tr>
                        <td class="mono">${UI.esc(r.requestId)}<div class="text-xs text-muted">${r.createdAt}</div></td>
                        <td><strong>${UI.esc(stu?.name || r.studentId)}</strong><div class="text-xs text-muted">${UI.esc(stu?.educationLevel || '')} • ${UI.esc(r.studentId)}</div></td>
                        <td><strong>${UI.esc(r.subject)}</strong><div class="text-xs text-muted">${UI.esc(r.preferredSchedule)}</div></td>
                        <td style="max-width:270px;">
                          <div class="text-sm">${UI.esc(r.learningRequirements)}</div>
                          <div class="text-xs text-muted mt-1">"${UI.esc(r.message)}"</div>
                          ${r.tutorNote ? `<div class="text-xs mt-1" style="color:var(--primary);"><strong>Your Note:</strong> ${UI.esc(r.tutorNote)}</div>` : ''}
                        </td>
                        <td>${UI.badge(r.status)}</td>
                        <td>
                          ${r.status === 'Pending' ? `
                            <div class="flex-gap">
                              <button class="btn btn-success btn-sm" data-respond-req="${r.requestId}" data-decision="Accepted">Accept</button>
                              <button class="btn btn-danger btn-sm" data-respond-req="${r.requestId}" data-decision="Rejected">Reject</button>
                            </div>
                          ` : '<span class="badge badge-neutral">Locked</span>'}
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;

      container.querySelectorAll('[data-respond-req]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.openRespondModal(btn.dataset.respondReq, btn.dataset.decision, tutor.tutorId);
        });
      });
    },

    openRespondModal(requestId, decision, tutorId) {
      const { Store, UI } = OTHS;
      const isAccept = decision === 'Accepted';
      UI.openModal({
        title: `${isAccept ? 'Accept' : 'Reject'} Hiring Request ${requestId} (FR-9)`,
        bodyHtml: `
          <div class="alert ${isAccept ? 'alert-success' : 'alert-warning'}">
            Confirming <strong>${decision}</strong> will notify the student immediately and lock this request from further edits.
          </div>
          <div class="form-group">
            <label class="form-label">Response Note to Student</label>
            <textarea class="form-control" id="resp-note" placeholder="${isAccept ? 'Accepted! Feel free to book your preferred available slot.' : 'Explain reason or suggest an alternate schedule...'}"></textarea>
          </div>
        `,
        footerHtml: `
          <button class="btn btn-outline" id="resp-cancel">Cancel</button>
          <button class="btn ${isAccept ? 'btn-success' : 'btn-danger'}" id="resp-confirm">Confirm ${decision}</button>
        `
      });
      document.getElementById('resp-cancel')?.addEventListener('click', () => UI.closeModal());
      document.getElementById('resp-confirm')?.addEventListener('click', () => {
        const res = Store.respondToHiringRequest(requestId, tutorId, decision, document.getElementById('resp-note').value);
        UI.closeModal();
        if (res.ok) {
          UI.toast(`Hiring request ${requestId} ${decision.toLowerCase()}. Student notified.`);
          OTHS.App.renderCurrentView();
        } else {
          UI.toast(res.error, 'danger');
        }
      });
    },

    // ---------- FR-12: Manage Bookings (Tutor) ----------
    renderBookings(user, tutor, container) {
      const { Store, UI } = OTHS;
      const upcoming = Store.data.bookings.filter((b) => b.tutorId === tutor.tutorId && b.sessionStatus === 'Scheduled');

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Manage Upcoming Bookings (FR-12)</div>
              <div class="card-subtitle">Reschedule to a conflict-free slot or cancel upcoming bookings (notifies the student)</div>
            </div>
            <button class="btn btn-outline btn-sm" id="tut-goto-sessions">Open Session Tracker (FR-15)</button>
          </div>
          ${upcoming.length === 0 ? '<div class="empty-state"><h4>No Upcoming Scheduled Bookings</h4></div>' : `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Student &amp; Subject</th>
                    <th>Date &amp; Time</th>
                    <th>Fee &amp; Payment</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${upcoming.map((b) => {
                    const stu = Store.getUserById(b.studentId);
                    return `
                      <tr>
                        <td class="mono"><strong>${UI.esc(b.bookingId)}</strong></td>
                        <td><strong>${UI.esc(stu?.name || b.studentId)}</strong><div class="text-xs text-muted">${UI.esc(b.subject)} • ${UI.esc(b.teachingMode)}</div></td>
                        <td>${b.date}<div class="text-xs mono text-muted">${b.startTime}–${b.endTime} (${b.durationHours || 1}h)</div></td>
                        <td><strong>${UI.currency(b.amount)}</strong><div class="mt-1">${UI.badge(b.paymentStatus)}</div></td>
                        <td>
                          <div class="flex-gap">
                            <button class="btn btn-outline btn-sm" data-resched-bk="${b.bookingId}">Reschedule</button>
                            <button class="btn btn-danger btn-sm" data-cancel-bk="${b.bookingId}">Cancel</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;

      document.getElementById('tut-goto-sessions')?.addEventListener('click', () => OTHS.App.navigate('sessions'));
      container.querySelectorAll('[data-resched-bk]').forEach((btn) => {
        btn.addEventListener('click', () => OTHS.StudentView.openRescheduleModal(btn.dataset.reschedBk));
      });
      container.querySelectorAll('[data-cancel-bk]').forEach((btn) => {
        btn.addEventListener('click', () => OTHS.StudentView.openCancelModal(btn.dataset.cancelBk));
      });
    },

    // ---------- FR-15: Sessions Tracker (Tutor) ----------
    renderSessionsTracker(user, tutor, container) {
      const { Store, UI } = OTHS;
      const all = Store.data.bookings.filter((b) => b.tutorId === tutor.tutorId);
      const list = this.sessionFilter === 'All' ? all : all.filter((b) => b.sessionStatus === this.sessionFilter);

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Tutoring Sessions Tracker (FR-15)</div>
              <div class="card-subtitle">View all session statuses and mark finished sessions Completed (unlocks student reviews)</div>
            </div>
            <div class="flex-gap">
              ${['All', 'Scheduled', 'Completed', 'Cancelled'].map((st) => `
                <button class="btn btn-sm ${this.sessionFilter === st ? 'btn-primary' : 'btn-outline'}" data-ts-filter="${st}">${st}</button>
              `).join('')}
            </div>
          </div>

          ${list.length === 0 ? '<div class="empty-state"><h4>No Sessions in This Status</h4></div>' : `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Booking / Session ID</th>
                    <th>Participants</th>
                    <th>Subject</th>
                    <th>Date &amp; Time</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${list.map((b) => {
                    const stu = Store.getUserById(b.studentId);
                    return `
                      <tr>
                        <td class="mono"><strong>${UI.esc(b.bookingId)}</strong></td>
                        <td>
                          <div><strong>Student:</strong> ${UI.esc(stu?.name || b.studentId)}</div>
                          <div class="text-xs text-muted"><strong>Tutor:</strong> ${UI.esc(tutor.name)}</div>
                        </td>
                        <td>${UI.esc(b.subject)}<div class="text-xs text-muted">${UI.esc(b.teachingMode)}</div></td>
                        <td>${b.date}<div class="text-xs mono text-muted">${b.startTime}–${b.endTime}</div></td>
                        <td>${UI.badge(b.sessionStatus)}</td>
                        <td>
                          ${b.sessionStatus === 'Scheduled'
                            ? `<button class="btn btn-success btn-sm" data-complete-bk="${b.bookingId}">Mark Completed</button>`
                            : '<span class="text-xs text-muted">—</span>'}
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;

      container.querySelectorAll('[data-ts-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sessionFilter = btn.dataset.tsFilter;
          this.renderSessionsTracker(user, tutor, container);
        });
      });
      container.querySelectorAll('[data-complete-bk]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = Store.updateSessionStatus(btn.dataset.completeBk, 'Completed', 'Completed by tutor');
          if (res.ok) {
            UI.toast(`Session ${btn.dataset.completeBk} marked Completed! Student notified.`);
            this.renderSessionsTracker(user, tutor, container);
          } else {
            UI.toast(res.error, 'danger');
          }
        });
      });
    },

    // ---------- FR-4 & FR-10: Tutor Profile, Certificates & Availability ----------
    renderProfileAndAvailability(user, tutor, container) {
      const { Store, UI } = OTHS;
      const allLevels = ['Primary', 'Middle School', 'High School', 'Undergraduate', 'Postgraduate', 'Competitive Exams'];

      container.innerHTML = `
        ${this.renderVerificationBanner(tutor)}

        <div class="grid-2">
          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Manage Tutor Profile (FR-4)</div>
                <div class="card-subtitle">Tutor ID: ${UI.esc(tutor.tutorId)} • Editing Qualifications sets status to Pending Verification</div>
              </div>
            </div>
            <div id="tut-prof-msg"></div>
            <form id="tut-profile-form">
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Full Name <span class="req">*</span></label>
                  <input class="form-control" id="tp-name" value="${UI.esc(tutor.name)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Email <span class="req">*</span></label>
                  <input type="email" class="form-control" id="tp-email" value="${UI.esc(tutor.email)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Phone <span class="req">*</span></label>
                  <input class="form-control" id="tp-phone" value="${UI.esc(tutor.phone)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Location</label>
                  <input class="form-control" id="tp-loc" value="${UI.esc(tutor.location || '')}" placeholder="City, Country" />
                </div>
                <div class="form-group full">
                  <label class="form-label">Qualifications <span class="req">*</span></label>
                  <input class="form-control" id="tp-qual" value="${UI.esc(tutor.qualifications || '')}" placeholder="e.g. M.Sc. Physics, B.Ed." />
                  <div class="form-hint">Changing Qualifications automatically sets verification status to Pending Verification.</div>
                </div>
                <div class="form-group">
                  <label class="form-label">Years of Experience <span class="req">*</span></label>
                  <input type="number" class="form-control" id="tp-exp" min="0" max="60" value="${tutor.experienceYears}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Hourly Fee (₹/hr) <span class="req">*</span></label>
                  <input type="number" class="form-control" id="tp-fee" min="0" max="50000" step="10" value="${tutor.hourlyFee}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Teaching Mode</label>
                  <select class="form-control" id="tp-mode">
                    ${['Online', 'In-Person', 'Both'].map((m) => `<option value="${m}" ${tutor.teachingMode === m ? 'selected' : ''}>${m}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Subjects (comma-separated) <span class="req">*</span></label>
                  <input class="form-control" id="tp-subjects" value="${UI.esc((tutor.subjects || []).join(', '))}" placeholder="Mathematics, Calculus" />
                </div>
                <div class="form-group full">
                  <label class="form-label">Education Levels Taught</label>
                  <div class="checkbox-row">
                    ${allLevels.map((lvl) => `
                      <label class="checkbox-pill">
                        <input type="checkbox" name="tp-lvl" value="${lvl}" ${(tutor.educationLevels || []).includes(lvl) ? 'checked' : ''} />
                        ${lvl}
                      </label>
                    `).join('')}
                  </div>
                </div>
                <div class="form-group full">
                  <label class="form-label">Bio / Profile Info</label>
                  <textarea class="form-control" id="tp-bio">${UI.esc(tutor.bio || '')}</textarea>
                </div>
              </div>
              <button type="submit" class="btn btn-primary mt-2">Save Tutor Profile</button>
            </form>
          </div>

          <div style="display:flex;flex-direction:column;gap:18px;">
            <div class="card">
              <div class="card-header">
                <div>
                  <div class="card-title">Manage Tutor Availability (FR-10)</div>
                  <div class="card-subtitle">Add, Edit, or Delete time slots with conflict &amp; End &gt; Start validation</div>
                </div>
              </div>
              <div id="slot-err-msg"></div>
              <form id="add-slot-form">
                <div class="form-grid">
                  <div class="form-group">
                    <label class="form-label">Date <span class="req">*</span></label>
                    <input type="date" class="form-control" id="sl-date" min="${Store.todayStr()}" value="2026-12-08" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Teaching Mode <span class="req">*</span></label>
                    <select class="form-control" id="sl-mode">
                      <option value="Online">Online</option>
                      <option value="In-Person">In-Person</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Start Time <span class="req">*</span></label>
                    <input type="time" class="form-control" id="sl-start" value="14:00" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">End Time <span class="req">*</span></label>
                    <input type="time" class="form-control" id="sl-end" value="16:00" />
                  </div>
                </div>
                <button type="submit" class="btn btn-accent btn-sm mt-2">+ Add Availability Slot</button>
              </form>

              <div class="table-wrap mt-3">
                <table>
                  <thead><tr><th>Slot ID</th><th>Date &amp; Time</th><th>Mode</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    ${tutor.availability.length === 0 ? '<tr><td colspan="5" class="text-muted text-sm">No availability slots configured yet.</td></tr>' : tutor.availability.map((s) => `
                      <tr>
                        <td class="mono">${UI.esc(s.slotId)}</td>
                        <td><strong>${s.date}</strong><div class="text-xs mono text-muted">${s.startTime}–${s.endTime}</div></td>
                        <td>${UI.badge(s.teachingMode)}</td>
                        <td>${s.isBooked ? '<span class="badge badge-warning">Booked</span>' : '<span class="badge badge-success">Available</span>'}</td>
                        <td>
                          <div class="flex-gap">
                            <button class="btn btn-outline btn-sm" data-edit-slot="${s.slotId}" ${s.isBooked ? 'disabled' : ''}>Edit</button>
                            <button class="btn btn-ghost btn-sm" data-del-slot="${s.slotId}" ${s.isBooked ? 'disabled' : ''}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>

            <div class="card">
              <div class="card-header">
                <div>
                  <div class="card-title">Qualification Certificates &amp; Documents (${tutor.documents.length})</div>
                  <div class="card-subtitle">Simulated file upload with preview • Uploading sets status to Pending Verification</div>
                </div>
              </div>
              <form id="add-doc-form">
                <div class="form-grid mb-2">
                  <div class="form-group full">
                    <label class="form-label">Choose Certificate File (PDF / Image)</label>
                    <input type="file" class="form-control" id="doc-file" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Or Enter Document Filename</label>
                    <input class="form-control" id="doc-name" placeholder="e.g. MSc_Degree_Certificate.pdf" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Document Type</label>
                    <select class="form-control" id="doc-type">
                      <option value="Degree Certificate">Degree Certificate</option>
                      <option value="Government ID">Government ID</option>
                      <option value="Teaching License">Teaching License</option>
                      <option value="Credential">Other Credential</option>
                    </select>
                  </div>
                </div>
                <button type="submit" class="btn btn-outline btn-sm mb-2">Upload Certificate Document</button>
              </form>
              ${tutor.documents.length === 0 ? '<div class="alert alert-warning" style="margin-bottom:0;">No certificates uploaded yet. Upload at least one document so Admin can verify your profile.</div>' : `
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${tutor.documents.map((d, i) => `
                    <div class="flex-between" style="padding:9px 11px;border:1px solid var(--border);border-radius:8px;">
                      <div>
                        <strong class="text-sm">📄 ${UI.esc(d.name)}</strong>
                        <div class="text-xs text-muted">${UI.esc(d.type)} • ${UI.esc(d.size || '512 KB')} • ${d.verified ? 'Verified ✓' : 'Pending review'}</div>
                      </div>
                      <div class="flex-gap">
                        <button class="btn btn-outline btn-sm" data-preview-doc="${i}">Preview</button>
                        <button class="btn btn-ghost btn-sm" data-del-doc="${i}">✕</button>
                      </div>
                    </div>
                  `).join('')}
                </div>
              `}
            </div>
          </div>
        </div>
      `;

      document.getElementById('tut-profile-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const levels = Array.from(container.querySelectorAll('input[name="tp-lvl"]:checked')).map((el) => el.value);
        const res = Store.updateTutorProfile(tutor.tutorId, {
          name: document.getElementById('tp-name').value,
          email: document.getElementById('tp-email').value,
          phone: document.getElementById('tp-phone').value,
          location: document.getElementById('tp-loc').value,
          qualifications: document.getElementById('tp-qual').value,
          experienceYears: document.getElementById('tp-exp').value,
          hourlyFee: document.getElementById('tp-fee').value,
          teachingMode: document.getElementById('tp-mode').value,
          subjects: document.getElementById('tp-subjects').value.split(','),
          educationLevels: levels,
          bio: document.getElementById('tp-bio').value
        });
        const box = document.getElementById('tut-prof-msg');
        if (!res.ok) {
          box.innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
        } else {
          if (res.resetToPending) {
            UI.toast('Qualifications updated — status set to Pending Verification for Admin review.', 'warning');
            this.renderProfileAndAvailability(user, Store.getTutorById(tutor.tutorId), container);
          } else {
            box.innerHTML = `<div class="alert alert-success">Tutor profile saved successfully!</div>`;
            UI.toast('Tutor profile saved.');
          }
        }
      });

      document.getElementById('add-slot-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = Store.addAvailabilitySlot(tutor.tutorId, {
          date: document.getElementById('sl-date').value,
          startTime: document.getElementById('sl-start').value,
          endTime: document.getElementById('sl-end').value,
          teachingMode: document.getElementById('sl-mode').value
        });
        if (!res.ok) {
          document.getElementById('slot-err-msg').innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
        } else {
          UI.toast(`Availability slot ${res.slot.slotId} added!`);
          this.renderProfileAndAvailability(user, Store.getTutorById(tutor.tutorId), container);
        }
      });

      container.querySelectorAll('[data-edit-slot]').forEach((btn) => {
        btn.addEventListener('click', () => this.openEditSlotModal(tutor.tutorId, btn.dataset.editSlot));
      });

      container.querySelectorAll('[data-del-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = Store.removeAvailabilitySlot(tutor.tutorId, btn.dataset.delSlot);
          if (!res.ok) UI.toast(res.error, 'danger');
          else {
            UI.toast('Availability slot deleted.');
            this.renderProfileAndAvailability(user, Store.getTutorById(tutor.tutorId), container);
          }
        });
      });

      const fileInput = document.getElementById('doc-file');
      fileInput?.addEventListener('change', () => {
        const f = fileInput.files?.[0];
        if (f) {
          const nameInput = document.getElementById('doc-name');
          if (nameInput) nameInput.value = f.name;
        }
      });

      document.getElementById('add-doc-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const f = fileInput?.files?.[0];
        const docName = document.getElementById('doc-name').value || (f ? f.name : '');
        const docSize = f ? `${Math.max(1, Math.round(f.size / 1024))} KB` : '620 KB';
        const res = Store.addTutorDocument(tutor.tutorId, {
          name: docName,
          type: document.getElementById('doc-type').value,
          size: docSize
        });
        if (!res.ok) UI.toast(res.error, 'danger');
        else {
          UI.toast('Certificate uploaded — status set to Pending Verification for Admin review.', 'warning');
          this.renderProfileAndAvailability(user, Store.getTutorById(tutor.tutorId), container);
        }
      });

      container.querySelectorAll('[data-preview-doc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const doc = tutor.documents[Number(btn.dataset.previewDoc)];
          if (doc) this.openDocumentPreviewModal(doc, tutor.name);
        });
      });

      container.querySelectorAll('[data-del-doc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          Store.removeTutorDocument(tutor.tutorId, Number(btn.dataset.delDoc));
          UI.toast('Document removed.');
          this.renderProfileAndAvailability(user, Store.getTutorById(tutor.tutorId), container);
        });
      });
    },

    openEditSlotModal(tutorId, slotId) {
      const { Store, UI } = OTHS;
      const tutor = Store.getTutorById(tutorId);
      const slot = tutor?.availability.find((s) => s.slotId === slotId);
      if (!slot) return;

      UI.openModal({
        title: `Edit Availability Slot ${slot.slotId} (FR-10)`,
        bodyHtml: `
          <div id="edit-slot-err"></div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Date <span class="req">*</span></label>
              <input type="date" class="form-control" id="es-date" min="${Store.todayStr()}" value="${slot.date}" />
            </div>
            <div class="form-group">
              <label class="form-label">Teaching Mode <span class="req">*</span></label>
              <select class="form-control" id="es-mode">
                <option value="Online" ${slot.teachingMode === 'Online' ? 'selected' : ''}>Online</option>
                <option value="In-Person" ${slot.teachingMode === 'In-Person' ? 'selected' : ''}>In-Person</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Start Time <span class="req">*</span></label>
              <input type="time" class="form-control" id="es-start" value="${slot.startTime}" />
            </div>
            <div class="form-group">
              <label class="form-label">End Time <span class="req">*</span></label>
              <input type="time" class="form-control" id="es-end" value="${slot.endTime}" />
            </div>
          </div>
        `,
        footerHtml: `
          <button class="btn btn-outline" id="es-cancel">Cancel</button>
          <button class="btn btn-primary" id="es-save">Save Slot Changes</button>
        `
      });

      document.getElementById('es-cancel')?.addEventListener('click', () => UI.closeModal());
      document.getElementById('es-save')?.addEventListener('click', () => {
        const res = Store.editAvailabilitySlot(tutorId, slotId, {
          date: document.getElementById('es-date').value,
          startTime: document.getElementById('es-start').value,
          endTime: document.getElementById('es-end').value,
          teachingMode: document.getElementById('es-mode').value
        });
        if (!res.ok) {
          document.getElementById('edit-slot-err').innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
        } else {
          UI.closeModal();
          UI.toast(`Availability slot ${slotId} updated!`);
          OTHS.App.renderCurrentView();
        }
      });
    },

    openDocumentPreviewModal(doc, ownerName) {
      const { UI } = OTHS;
      UI.openModal({
        title: `Document Preview — ${UI.esc(doc.name)}`,
        bodyHtml: `
          <div style="border:2px dashed var(--border-strong);border-radius:12px;padding:24px;background:var(--surface-muted);text-align:center;">
            <div style="font-size:2.4rem;">📄</div>
            <h4 class="mt-1">${UI.esc(doc.name)}</h4>
            <div class="text-xs text-muted mt-1">${UI.esc(doc.type)} • Size: ${UI.esc(doc.size || '512 KB')} • Uploaded: ${UI.esc(doc.uploadedAt || 'Recent')}</div>
            <div class="mt-2">${doc.verified ? UI.badge('Verified') : UI.badge('Pending Verification')}</div>
            <div class="card mt-3" style="text-align:left;padding:14px;">
              <div class="text-xs text-muted" style="font-weight:700;">SIMULATED CERTIFICATE PREVIEW</div>
              <p class="text-sm mt-1"><strong>Holder:</strong> ${UI.esc(ownerName)}</p>
              <p class="text-sm mt-1">${UI.esc(doc.previewSummary || `Uploaded qualification certificate (${doc.name}) ready for Administrator inspection.`)}</p>
            </div>
          </div>
        `,
        footerHtml: '<button class="btn btn-primary" id="doc-prev-close">Close Preview</button>'
      });
      document.getElementById('doc-prev-close')?.addEventListener('click', () => UI.closeModal());
    },

    renderEarnings(user, tutor, container) {
      const { Store, UI } = OTHS;
      const txns = Store.data.payments.filter((p) => p.tutorId === tutor.tutorId);
      const total = txns.filter((p) => p.status === 'Success').reduce((a, p) => a + p.amount, 0);

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Earnings &amp; Student Payments</div>
              <div class="card-subtitle">Total Confirmed Revenue: <strong>${UI.currency(total)}</strong></div>
            </div>
          </div>
          ${txns.length === 0 ? '<div class="empty-state"><h4>No Payment Records Yet</h4></div>' : `
            <div class="table-wrap">
              <table>
                <thead><tr><th>Transaction ID</th><th>Booking</th><th>Student</th><th>Method</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  ${txns.map((p) => {
                    const stu = Store.getUserById(p.studentId);
                    return `<tr>
                      <td class="mono">${UI.esc(p.transactionId)}</td>
                      <td class="mono">${UI.esc(p.bookingId)}</td>
                      <td>${UI.esc(stu?.name || p.studentId)}</td>
                      <td>${UI.esc(p.paymentMethod)}</td>
                      <td>${p.date}</td>
                      <td><strong>${UI.currency(p.amount)}</strong></td>
                      <td>${UI.badge(p.status)}</td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;
    },

    renderReviews(user, tutor, container) {
      const { Store, UI } = OTHS;
      const revs = Store.data.reviews.filter((r) => r.tutorId === tutor.tutorId);
      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">My Ratings &amp; Student Reviews (FR-16)</div>
              <div class="card-subtitle">Average Rating: ${UI.stars(tutor.averageRating, tutor.reviewCount)}</div>
            </div>
          </div>
          ${revs.length === 0 ? '<div class="empty-state"><h4>No Reviews Yet</h4><p>Students can submit a rating once their session is marked Completed.</p></div>' : `
            <div class="table-wrap">
              <table>
                <thead><tr><th>Review ID</th><th>Session ID</th><th>Student</th><th>Rating</th><th>Comment</th><th>Date</th></tr></thead>
                <tbody>
                  ${revs.map((r) => {
                    const stu = Store.getUserById(r.studentId);
                    return `<tr>
                      <td class="mono">${UI.esc(r.reviewId)}</td>
                      <td class="mono">${UI.esc(r.bookingId)}</td>
                      <td><strong>${UI.esc(stu?.name || r.studentId)}</strong></td>
                      <td>${UI.stars(r.rating)}</td>
                      <td>${UI.esc(r.comment)}</td>
                      <td>${r.date}</td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;
    }
  };

  OTHS.TutorView = TutorView;
})(window);
