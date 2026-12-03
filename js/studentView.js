(function (global) {
  'use strict';

  const OTHS = (global.OTHS = global.OTHS || {});

  const StudentView = {
    searchFilters: {
      subject: '',
      educationLevel: '',
      minExp: '',
      minFee: '',
      maxFee: '',
      location: '',
      teachingMode: '',
      availabilityDate: '',
      onlyAvailable: false
    },
    searchError: '',
    sessionFilter: 'All',
    selectedTutorId: 'TUT-2001',
    selectedRequestId: null,
    selectedSubject: null,
    detailTab: 'book', // 'book' | 'hire'
    activeReceiptPaymentId: null,

    openTutorPage(tutorId, opts = {}) {
      this.selectedTutorId = tutorId;
      this.selectedRequestId = opts.requestId || null;
      this.selectedSubject = opts.subject || null;
      this.detailTab = opts.tab || 'book';
      OTHS.App.navigate('tutor-detail');
    },

    openReceiptPage(paymentId) {
      this.activeReceiptPaymentId = paymentId;
      OTHS.App.navigate('payment-receipt');
    },

    render(section, container) {
      const user = OTHS.Store.getCurrentUser();
      if (!user || user.role !== 'Student') return;
      switch (section) {
        case 'overview':
          this.renderOverview(user, container);
          break;
        case 'search':
          this.renderSearch(user, container);
          break;
        case 'tutor-detail':
          this.renderTutorProfileAndBooking(user, container);
          break;
        case 'requests':
          this.renderRequests(user, container);
          break;
        case 'bookings':
          this.renderBookings(user, container);
          break;
        case 'sessions':
          this.renderSessionsTracker(user, container);
          break;
        case 'payments':
          this.renderPayments(user, container);
          break;
        case 'payment-receipt':
          this.renderPaymentConfirmation(user, container);
          break;
        case 'reviews':
          this.renderReviews(user, container);
          break;
        case 'profile':
          this.renderProfile(user, container);
          break;
        case 'complaints':
          this.renderUserComplaintsPanel(user, container);
          break;
        default:
          this.renderOverview(user, container);
      }
    },

    // ---------- Fig. 8.1: Student Dashboard Overview ----------
    renderOverview(user, container) {
      const { Store, UI } = OTHS;
      const myReqs = Store.data.hiringRequests.filter((r) => r.studentId === user.userId);
      const myBookings = Store.data.bookings.filter((b) => b.studentId === user.userId);
      const upcoming = myBookings.filter((b) => b.sessionStatus === 'Scheduled');
      const unpaid = myBookings.filter((b) => b.paymentStatus === 'Unpaid' && b.sessionStatus !== 'Cancelled');
      const completedUnreviewed = myBookings.filter(
        (b) => b.sessionStatus === 'Completed' && !Store.data.reviews.some((r) => r.bookingId === b.bookingId)
      );
      const totalSpent = Store.data.payments
        .filter((p) => p.studentId === user.userId && p.status === 'Success')
        .reduce((a, p) => a + p.amount, 0);

      container.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Upcoming Bookings</div>
              <div class="kpi-value">${upcoming.length}</div>
              <div class="kpi-meta">${myBookings.length} total sessions</div>
            </div>
            <div class="kpi-icon indigo">${UI.icon('calendar')}</div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Hiring Requests</div>
              <div class="kpi-value">${myReqs.length}</div>
              <div class="kpi-meta">${myReqs.filter((r) => r.status === 'Accepted').length} accepted • ${myReqs.filter((r) => r.status === 'Pending').length} pending</div>
            </div>
            <div class="kpi-icon teal">${UI.icon('send')}</div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Total Paid</div>
              <div class="kpi-value">${UI.currency(totalSpent)}</div>
              <div class="kpi-meta">${unpaid.length} unpaid booking(s)</div>
            </div>
            <div class="kpi-icon emerald">${UI.icon('credit')}</div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Pending Reviews</div>
              <div class="kpi-value">${completedUnreviewed.length}</div>
              <div class="kpi-meta">Completed sessions to rate</div>
            </div>
            <div class="kpi-icon amber">${UI.icon('star')}</div>
          </div>
        </div>

        ${unpaid.length > 0 ? `
          <div class="alert alert-warning">
            <div style="flex:1">
              <strong>Payment Due:</strong> You have ${unpaid.length} unpaid booking(s) (${unpaid.map((b) => b.bookingId).join(', ')}). Pay via the Payment Gateway to receive your Payment Confirmation Receipt.
            </div>
            <button class="btn btn-warning btn-sm" data-goto="payments">Pay Now</button>
          </div>
        ` : ''}

        <div class="grid-2">
          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Upcoming Scheduled Bookings</div>
                <div class="card-subtitle">Confirmed tutoring sessions &amp; payment status</div>
              </div>
              <button class="btn btn-outline btn-sm" data-goto="bookings">Manage Bookings</button>
            </div>
            ${upcoming.length === 0 ? `
              <div class="empty-state">
                <h4>No Upcoming Bookings</h4>
                <p>Search verified tutors and book a conflict-free slot.</p>
                <button class="btn btn-primary btn-sm mt-2" data-goto="search">Search Tutors</button>
              </div>
            ` : `
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Booking ID</th><th>Tutor &amp; Subject</th><th>Schedule</th><th>Fee &amp; Status</th></tr></thead>
                  <tbody>
                    ${upcoming.map((b) => {
                      const tut = Store.getTutorById(b.tutorId);
                      return `<tr>
                        <td class="mono"><strong>${UI.esc(b.bookingId)}</strong></td>
                        <td><strong>${UI.esc(tut?.name || b.tutorId)}</strong><div class="text-xs text-muted">${UI.esc(b.subject)} • ${UI.esc(b.teachingMode)}</div></td>
                        <td>${UI.esc(b.date)}<div class="text-xs text-muted">${UI.esc(b.startTime)}–${UI.esc(b.endTime)} (${b.durationHours || 1}h)</div></td>
                        <td><strong>${UI.currency(b.amount)}</strong><div class="mt-1">${UI.badge(b.paymentStatus)}</div></td>
                      </tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Recent Hiring Requests &amp; Profile</div>
                <div class="card-subtitle">${UI.esc(user.name)} (${UI.esc(user.userId)}) • ${UI.esc(user.educationLevel || 'Student')}</div>
              </div>
              <div class="flex-gap">
                <button class="btn btn-primary btn-sm" data-goto="search">Find Tutors</button>
                <button class="btn btn-outline btn-sm" data-goto="profile">Profile</button>
              </div>
            </div>
            ${myReqs.length === 0 ? '<p class="text-sm text-muted">No hiring requests sent yet.</p>' : `
              <div class="table-wrap mb-2">
                <table>
                  <thead><tr><th>Request ID</th><th>Tutor &amp; Subject</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    ${myReqs.slice(0, 3).map((r) => {
                      const tut = Store.getTutorById(r.tutorId);
                      return `<tr>
                        <td class="mono">${UI.esc(r.requestId)}</td>
                        <td><strong>${UI.esc(tut?.name || r.tutorId)}</strong><div class="text-xs text-muted">${UI.esc(r.subject)}</div></td>
                        <td>${UI.badge(r.status)}</td>
                        <td>${r.status === 'Accepted'
                          ? `<button class="btn btn-accent btn-sm" data-ov-book="${r.tutorId}" data-req="${r.requestId}" data-sub="${UI.esc(r.subject)}">Book</button>`
                          : '<span class="text-xs text-muted">Awaiting</span>'}</td>
                      </tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            `}
            <div class="text-xs text-muted">
              <strong>Subjects:</strong> ${(user.subjects || []).join(', ') || 'None'} • <strong>Preferred Mode:</strong> ${UI.esc(user.preferredMode || 'Online')}
            </div>
          </div>
        </div>
      `;

      container.querySelectorAll('[data-goto]').forEach((btn) => {
        btn.addEventListener('click', () => OTHS.App.navigate(btn.dataset.goto));
      });
      container.querySelectorAll('[data-ov-book]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.openTutorPage(btn.dataset.ovBook, {
            requestId: btn.dataset.req,
            subject: btn.dataset.sub,
            tab: 'book'
          });
        });
      });
    },

    // ---------- Fig. 6.2: Tutor Search & Results Screen (FR-6) ----------
    renderSearch(user, container) {
      const { Store, UI } = OTHS;
      const f = this.searchFilters;

      let filtered = [];
      let validationError = this.searchError;

      const minF = f.minFee !== '' ? Number(f.minFee) : null;
      const maxF = f.maxFee !== '' ? Number(f.maxFee) : null;
      const minE = f.minExp !== '' ? Number(f.minExp) : null;

      if ((minF !== null && minF < 0) || (maxF !== null && maxF < 0)) {
        validationError = 'Hourly fee range cannot contain negative values.';
      } else if (minF !== null && maxF !== null && minF > maxF) {
        validationError = 'Invalid fee range: Minimum Fee cannot exceed Maximum Fee.';
      } else if (minE !== null && minE < 0) {
        validationError = 'Minimum experience cannot be negative.';
      } else {
        validationError = '';
        filtered = Store.data.tutors.filter((t) => {
          const u = Store.getUserById(t.tutorId);
          if (!u || u.status !== 'Active' || t.verificationStatus !== 'Approved') return false;

          if (f.subject) {
            const q = f.subject.toLowerCase();
            const matchSub = t.subjects.some((s) => s.toLowerCase().includes(q)) || t.name.toLowerCase().includes(q);
            if (!matchSub) return false;
          }
          if (f.educationLevel && !(t.educationLevels || []).includes(f.educationLevel)) return false;
          if (minE !== null && t.experienceYears < minE) return false;
          if (minF !== null && t.hourlyFee < minF) return false;
          if (maxF !== null && t.hourlyFee > maxF) return false;
          if (f.location && !t.location.toLowerCase().includes(f.location.toLowerCase())) return false;
          if (f.teachingMode && t.teachingMode !== f.teachingMode && t.teachingMode !== 'Both') return false;
          if (f.onlyAvailable && !t.availability.some((sl) => !sl.isBooked)) return false;
          if (f.availabilityDate && !t.availability.some((sl) => !sl.isBooked && sl.date === f.availabilityDate)) return false;
          return true;
        });
      }

      const verifiedTotal = Store.data.tutors.filter((t) => {
        const u = Store.getUserById(t.tutorId);
        return u && u.status === 'Active' && t.verificationStatus === 'Approved';
      }).length;

      container.innerHTML = `
        <div class="card mb-2" style="padding:18px 20px;">
          <div class="card-header" style="margin-bottom:12px;">
            <div>
              <div class="card-title">Search Verified Tutors (FR-6)</div>
              <div class="card-subtitle">Showing Admin-approved tutors only (${verifiedTotal} verified active tutors • pending/rejected remain hidden)</div>
            </div>
            <button class="btn btn-outline btn-sm" id="reset-search-btn">Reset Filters</button>
          </div>
          <form id="tutor-search-form">
            <div class="grid-4">
              <div class="form-group">
                <label class="form-label">Subject / Tutor Name</label>
                <input type="text" class="form-control" id="sf-subject" placeholder="e.g. Mathematics, Python" value="${UI.esc(f.subject)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Education Level</label>
                <select class="form-control" id="sf-level">
                  <option value="">All Levels</option>
                  ${['Primary', 'Middle School', 'High School', 'Undergraduate', 'Postgraduate', 'Competitive Exams']
                    .map((lvl) => `<option value="${lvl}" ${f.educationLevel === lvl ? 'selected' : ''}>${lvl}</option>`)
                    .join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Teaching Mode</label>
                <select class="form-control" id="sf-mode">
                  <option value="">Any Mode</option>
                  <option value="Online" ${f.teachingMode === 'Online' ? 'selected' : ''}>Online</option>
                  <option value="In-Person" ${f.teachingMode === 'In-Person' ? 'selected' : ''}>In-Person</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Min Experience (Yrs)</label>
                <input type="number" class="form-control" id="sf-exp" placeholder="e.g. 5" value="${UI.esc(f.minExp)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Fee Range (₹/hr)</label>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                  <input type="number" class="form-control" id="sf-min-fee" placeholder="Min ₹" value="${UI.esc(f.minFee)}" />
                  <input type="number" class="form-control" id="sf-max-fee" placeholder="Max ₹" value="${UI.esc(f.maxFee)}" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Location</label>
                <input type="text" class="form-control" id="sf-location" placeholder="e.g. Kolkata, Mumbai" value="${UI.esc(f.location)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Available Date</label>
                <input type="date" class="form-control" id="sf-date" value="${UI.esc(f.availabilityDate)}" />
              </div>
              <div class="form-group" style="justify-content:flex-end;">
                <label class="checkbox-pill" style="margin-bottom:6px;padding:4px 8px;font-size:0.78rem;">
                  <input type="checkbox" id="sf-avail" ${f.onlyAvailable ? 'checked' : ''} />
                  Open slots only
                </label>
                <button type="submit" class="btn btn-primary btn-sm">${UI.icon('search')} Search Tutors</button>
              </div>
            </div>
          </form>
        </div>

        ${validationError ? `<div class="alert alert-danger"><strong>Invalid Search Criteria:</strong> ${UI.esc(validationError)}</div>` : ''}

        ${!validationError && filtered.length === 0 ? `
          <div class="card empty-state">
            <h4>No Matching Tutor Available</h4>
            <p>No approved tutors matched your selected criteria. Try widening your fee range or resetting filters.</p>
            <button class="btn btn-primary btn-sm mt-2" id="empty-reset-btn">Clear Filters</button>
          </div>
        ` : !validationError ? `
          <div class="flex-between mb-2">
            <span class="text-sm text-muted">Showing <strong>${filtered.length}</strong> matching verified tutor${filtered.length === 1 ? '' : 's'}</span>
          </div>
          <div class="tutor-grid">
            ${filtered.map((t) => {
              const openSlots = t.availability.filter((s) => !s.isBooked);
              return `
                <div class="tutor-card">
                  <div class="tutor-card-top" style="cursor:pointer;" data-open-tutor="${t.tutorId}">
                    <div class="avatar lg">${UI.initials(t.name)}</div>
                    <div style="min-width:0;">
                      <div style="font-weight:700;font-size:1rem;">${UI.esc(t.name)}</div>
                      <div class="mt-1">${UI.badge('Verified')} <span class="text-xs text-muted">${UI.esc(t.location)}</span></div>
                      <div class="mt-1">${UI.stars(t.averageRating, t.reviewCount)}</div>
                    </div>
                    <div class="tutor-fee">
                      <div class="tutor-fee-amt">₹${t.hourlyFee}</div>
                      <div class="tutor-fee-unit">per hour</div>
                    </div>
                  </div>
                  <div class="text-sm text-muted">${UI.esc(t.qualifications)}</div>
                  <div class="tag-list">
                    ${t.subjects.map((s) => `<span class="tag">${UI.esc(s)}</span>`).join('')}
                  </div>
                  <div class="flex-between text-xs text-muted" style="padding-top:6px;border-top:1px solid var(--border);">
                    <span>${t.experienceYears} yrs exp • ${UI.badge(t.teachingMode)}</span>
                    <span><strong>${openSlots.length}</strong> open slot(s)</span>
                  </div>
                  <div class="flex-gap" style="margin-top:auto;">
                    <button class="btn btn-primary btn-sm" style="flex:1;" data-open-tutor="${t.tutorId}">Profile &amp; Book</button>
                    <button class="btn btn-outline btn-sm" data-open-hire="${t.tutorId}">Send Request</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
      `;

      document.getElementById('tutor-search-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        this.searchFilters = {
          subject: document.getElementById('sf-subject').value.trim(),
          educationLevel: document.getElementById('sf-level').value,
          teachingMode: document.getElementById('sf-mode').value,
          minExp: document.getElementById('sf-exp').value,
          minFee: document.getElementById('sf-min-fee').value,
          maxFee: document.getElementById('sf-max-fee').value,
          location: document.getElementById('sf-location').value.trim(),
          availabilityDate: document.getElementById('sf-date').value,
          onlyAvailable: document.getElementById('sf-avail').checked
        };
        this.renderSearch(user, container);
      });

      const resetFn = () => {
        this.searchFilters = {
          subject: '', educationLevel: '', minExp: '', minFee: '', maxFee: '',
          location: '', teachingMode: '', availabilityDate: '', onlyAvailable: false
        };
        this.searchError = '';
        this.renderSearch(user, container);
      };
      document.getElementById('reset-search-btn')?.addEventListener('click', resetFn);
      document.getElementById('empty-reset-btn')?.addEventListener('click', resetFn);

      container.querySelectorAll('[data-open-tutor]').forEach((el) => {
        el.addEventListener('click', () => this.openTutorPage(el.dataset.openTutor, { tab: 'book' }));
      });
      container.querySelectorAll('[data-open-hire]').forEach((btn) => {
        btn.addEventListener('click', () => this.openTutorPage(btn.dataset.openHire, { tab: 'hire' }));
      });
    },

    // ---------- Fig. 8.2: Dedicated Full-Page Tutor Profile & Booking Page (FR-7, FR-8, FR-11) ----------
    renderTutorProfileAndBooking(user, container) {
      const { Store, UI } = OTHS;
      const approvedTutors = Store.data.tutors.filter((t) => {
        const u = Store.getUserById(t.tutorId);
        return u && u.status === 'Active' && t.verificationStatus === 'Approved';
      });
      let t = Store.getTutorById(this.selectedTutorId);
      if (!t || t.verificationStatus !== 'Approved') {
        t = approvedTutors[0] || null;
      }
      if (!t) {
        container.innerHTML = `<div class="card empty-state"><h4>No Approved Tutors Available</h4></div>`;
        return;
      }

      const revs = Store.data.reviews.filter((r) => r.tutorId === t.tutorId);
      const openSlots = t.availability.filter((s) => !s.isBooked);
      const uniqueDates = Array.from(new Set(openSlots.map((s) => s.date))).sort();

      container.innerHTML = `
        <div class="flex-between mb-2">
          <button class="btn btn-outline btn-sm" id="tp-back-search">← Back to Tutor Search</button>
          <div class="flex-gap">
            <span class="text-xs text-muted">Switch Tutor:</span>
            <select class="form-control" id="tp-switch-tutor" style="width:220px;padding:6px 10px;">
              ${approvedTutors.map((at) => `<option value="${at.tutorId}" ${at.tutorId === t.tutorId ? 'selected' : ''}>${UI.esc(at.name)} (₹${at.hourlyFee}/hr)</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="profile-booking-layout">
          <!-- Left Column: Full Tutor Profile (FR-7) -->
          <div style="display:flex;flex-direction:column;gap:16px;">
            <div class="card">
              <div class="flex-between">
                <div class="flex-gap">
                  <div class="avatar lg">${UI.initials(t.name)}</div>
                  <div>
                    <h2 style="font-size:1.28rem;">${UI.esc(t.name)} ${UI.badge('Verified')}</h2>
                    <div class="text-sm text-muted mt-1">${UI.esc(t.tutorId)} • ${UI.esc(t.location)} • ${t.experienceYears} years experience</div>
                    <div class="mt-1">${UI.stars(t.averageRating, t.reviewCount)}</div>
                  </div>
                </div>
                <div style="text-align:right;">
                  <div style="font-size:1.55rem;font-weight:800;color:var(--primary);">₹${t.hourlyFee}<span style="font-size:0.85rem;font-weight:600;color:var(--text-muted);">/hr</span></div>
                  <div class="mt-1">${UI.badge(t.teachingMode)}</div>
                </div>
              </div>

              <div class="mt-3" style="padding-top:14px;border-top:1px solid var(--border);">
                <div class="text-xs text-muted" style="font-weight:700;text-transform:uppercase;">Qualifications &amp; About</div>
                <p class="text-sm mt-1"><strong>${UI.esc(t.qualifications)}</strong></p>
                <p class="text-sm text-muted mt-1">${UI.esc(t.bio)}</p>
              </div>

              <div class="grid-2 mt-3">
                <div>
                  <div class="text-xs text-muted" style="font-weight:700;text-transform:uppercase;">Subjects Taught</div>
                  <div class="tag-list mt-1">${t.subjects.map((s) => `<span class="tag">${UI.esc(s)}</span>`).join('')}</div>
                </div>
                <div>
                  <div class="text-xs text-muted" style="font-weight:700;text-transform:uppercase;">Education Levels</div>
                  <div class="tag-list mt-1">${(t.educationLevels || []).map((l) => `<span class="tag">${UI.esc(l)}</span>`).join('')}</div>
                </div>
              </div>
            </div>

            <div class="card">
              <div class="card-header" style="margin-bottom:10px;">
                <div class="card-title">Published Availability Schedule</div>
                <span class="badge badge-success">${openSlots.length} open slot(s)</span>
              </div>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Slot ID</th><th>Date</th><th>Time Window</th><th>Mode</th><th>Status</th></tr></thead>
                  <tbody>
                    ${t.availability.map((s) => `
                      <tr>
                        <td class="mono">${UI.esc(s.slotId)}</td>
                        <td><strong>${UI.esc(s.date)}</strong></td>
                        <td class="mono">${UI.esc(s.startTime)}–${UI.esc(s.endTime)}</td>
                        <td>${UI.badge(s.teachingMode)}</td>
                        <td>${s.isBooked ? '<span class="badge badge-neutral">Booked</span>' : '<span class="badge badge-success">Available</span>'}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>

            <div class="card">
              <div class="card-header" style="margin-bottom:10px;">
                <div class="card-title">Student Ratings &amp; Reviews (${revs.length})</div>
              </div>
              ${revs.length === 0 ? '<p class="text-sm text-muted">No student reviews yet.</p>' : revs.map((r) => {
                const stu = Store.getUserById(r.studentId);
                return `
                  <div style="padding:10px 0;border-bottom:1px solid var(--border);">
                    <div class="flex-between">
                      <strong>${UI.esc(stu?.name || r.studentId)}</strong>
                      <span class="text-xs text-muted">${UI.esc(r.date)} • Session ${UI.esc(r.bookingId)}</span>
                    </div>
                    <div>${UI.stars(r.rating)}</div>
                    <p class="text-sm text-muted mt-1">${UI.esc(r.comment)}</p>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Right Sticky Column: Book Tutoring Session (FR-11) & Send Hiring Request (FR-8) -->
          <div class="card sticky-panel">
            <div class="tabs" style="margin-bottom:16px;">
              <button class="tab-btn ${this.detailTab === 'book' ? 'active' : ''}" data-dt-tab="book">Book Session (FR-11)</button>
              <button class="tab-btn ${this.detailTab === 'hire' ? 'active' : ''}" data-dt-tab="hire">Hiring Request (FR-8)</button>
            </div>

            <div id="dt-action-err"></div>

            ${this.detailTab === 'book' ? `
              ${openSlots.length === 0 ? `
                <div class="alert alert-warning">No open slots available right now for ${UI.esc(t.name)}.</div>
              ` : `
                <form id="inline-book-form">
                  <div class="form-group mb-2">
                    <label class="form-label">Subject <span class="req">*</span></label>
                    <select class="form-control" id="ib-subject">
                      ${t.subjects.map((s) => `<option value="${UI.esc(s)}" ${s === this.selectedSubject ? 'selected' : ''}>${UI.esc(s)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group mb-2">
                    <label class="form-label">Select Date <span class="req">*</span></label>
                    <select class="form-control" id="ib-date">
                      ${uniqueDates.map((dt) => `<option value="${dt}">${dt}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group mb-2">
                    <label class="form-label">Available Time Slot <span class="req">*</span></label>
                    <select class="form-control" id="ib-slot"></select>
                  </div>
                  <div class="form-group mb-2">
                    <label class="form-label">Session Duration <span class="req">*</span></label>
                    <select class="form-control" id="ib-duration"></select>
                  </div>
                  <div class="form-group mb-2">
                    <label class="form-label">Calculated Total Fee</label>
                    <div id="ib-fee-box" style="padding:11px 14px;border-radius:10px;background:var(--primary-soft);color:var(--primary);font-weight:800;font-size:1.05rem;">
                      ₹0.00
                    </div>
                  </div>
                  <div class="form-group mb-2">
                    <label class="form-label">Session Notes (Optional)</label>
                    <textarea class="form-control" id="ib-notes" placeholder="Topics, chapters, or problems to cover..."></textarea>
                  </div>
                  <button type="submit" class="btn btn-primary" style="width:100%;padding:11px;">
                    Confirm Session Booking
                  </button>
                  <div class="form-hint mt-2">Conflict check runs automatically against tutor availability and existing bookings.</div>
                </form>
              `}
            ` : `
              <form id="inline-hire-form">
                <div class="form-group mb-2">
                  <label class="form-label">Subject <span class="req">*</span></label>
                  <select class="form-control" id="ih-subject">
                    <option value="">Select subject...</option>
                    ${t.subjects.map((s) => `<option value="${UI.esc(s)}">${UI.esc(s)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group mb-2">
                  <label class="form-label">Preferred Schedule <span class="req">*</span></label>
                  <select class="form-control" id="ih-schedule">
                    <option value="">Select an available slot...</option>
                    ${openSlots.map((s) => `<option value="${UI.esc(`${s.date} ${s.startTime} - ${s.endTime} (${s.teachingMode})`)}">${UI.esc(`${s.date} | ${s.startTime}–${s.endTime} (${s.teachingMode})`)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group mb-2">
                  <label class="form-label">Learning Requirements <span class="req">*</span></label>
                  <textarea class="form-control" id="ih-reqs" placeholder="Curriculum, exam goals...">${UI.esc(user.learningRequirements || '')}</textarea>
                </div>
                <div class="form-group mb-2">
                  <label class="form-label">Message to Tutor <span class="req">*</span></label>
                  <textarea class="form-control" id="ih-msg" placeholder="Introduce yourself and share what help you need..."></textarea>
                </div>
                <button type="submit" class="btn btn-accent" style="width:100%;padding:11px;">
                  Send Hiring Request
                </button>
              </form>
            `}
          </div>
        </div>
      `;

      document.getElementById('tp-back-search')?.addEventListener('click', () => OTHS.App.navigate('search'));
      document.getElementById('tp-switch-tutor')?.addEventListener('change', (e) => {
        this.selectedTutorId = e.target.value;
        this.selectedRequestId = null;
        this.selectedSubject = null;
        this.renderTutorProfileAndBooking(user, container);
      });

      container.querySelectorAll('[data-dt-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.detailTab = btn.dataset.dtTab;
          this.renderTutorProfileAndBooking(user, container);
        });
      });

      if (this.detailTab === 'book' && openSlots.length > 0) {
        const populateSlots = () => {
          const dt = document.getElementById('ib-date')?.value;
          const slotEl = document.getElementById('ib-slot');
          if (!slotEl) return;
          const slots = openSlots.filter((s) => s.date === dt);
          slotEl.innerHTML = slots
            .map((s) => {
              const maxH = Store.calcDurationHours(s.startTime, s.endTime);
              return `<option value="${s.slotId}">${s.startTime}–${s.endTime} (${s.teachingMode}, up to ${maxH}h)</option>`;
            })
            .join('');
          populateDurations();
        };

        const populateDurations = () => {
          const slotId = document.getElementById('ib-slot')?.value;
          const durEl = document.getElementById('ib-duration');
          if (!durEl) return;
          const sl = openSlots.find((s) => s.slotId === slotId);
          if (!sl) return;
          const maxH = Store.calcDurationHours(sl.startTime, sl.endTime);
          const candidates = [0.5, 1, 1.5, 2, 2.5, 3].filter((h) => h <= maxH + 0.001);
          if (!candidates.includes(maxH) && maxH >= 0.5) candidates.push(maxH);
          candidates.sort((a, b) => a - b);
          durEl.innerHTML = candidates
            .map((h) => `<option value="${h}" ${h === Math.min(1.5, maxH) ? 'selected' : ''}>${h} hour${h === 1 ? '' : 's'}</option>`)
            .join('');
          updateFee();
        };

        const updateFee = () => {
          const dur = Number(document.getElementById('ib-duration')?.value || 0);
          const total = Math.round(dur * t.hourlyFee * 100) / 100;
          const el = document.getElementById('ib-fee-box');
          if (el) el.textContent = `${UI.currency(total)} (₹${t.hourlyFee} × ${dur} hr)`;
        };

        populateSlots();
        document.getElementById('ib-date')?.addEventListener('change', populateSlots);
        document.getElementById('ib-slot')?.addEventListener('change', populateDurations);
        document.getElementById('ib-duration')?.addEventListener('change', updateFee);

        document.getElementById('inline-book-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const res = Store.createBooking({
            studentId: user.userId,
            tutorId: t.tutorId,
            requestId: this.selectedRequestId,
            slotId: document.getElementById('ib-slot').value,
            subject: document.getElementById('ib-subject').value,
            durationHours: Number(document.getElementById('ib-duration').value),
            notes: document.getElementById('ib-notes').value
          });
          if (!res.ok) {
            document.getElementById('dt-action-err').innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
          } else {
            UI.toast(`Booking ${res.booking.bookingId} confirmed! Total Fee: ${UI.currency(res.booking.amount)}.`);
            OTHS.App.navigate('bookings');
          }
        });
      } else if (this.detailTab === 'hire') {
        document.getElementById('inline-hire-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const res = Store.createHiringRequest({
            studentId: user.userId,
            tutorId: t.tutorId,
            subject: document.getElementById('ih-subject').value,
            preferredSchedule: document.getElementById('ih-schedule').value,
            learningRequirements: document.getElementById('ih-reqs').value,
            message: document.getElementById('ih-msg').value
          });
          if (!res.ok) {
            document.getElementById('dt-action-err').innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
          } else {
            UI.toast(`Hiring request ${res.request.requestId} sent to ${t.name}!`);
            OTHS.App.navigate('requests');
          }
        });
      }
    },

    // ---------- FR-8: My Hiring Requests ----------
    renderRequests(user, container) {
      const { Store, UI } = OTHS;
      const reqs = Store.data.hiringRequests.filter((r) => r.studentId === user.userId);

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">My Hiring Requests (FR-8)</div>
              <div class="card-subtitle">Once a tutor accepts your request, click "Book Session" to open the Tutor Profile &amp; Booking Page</div>
            </div>
            <button class="btn btn-primary btn-sm" id="req-find-tutor-btn">Find Tutors</button>
          </div>
          ${reqs.length === 0 ? `
            <div class="empty-state">
              <h4>No Hiring Requests Yet</h4>
              <p>Search verified tutors and submit a hiring request.</p>
            </div>
          ` : `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Tutor</th>
                    <th>Subject &amp; Schedule</th>
                    <th>Requirements &amp; Reply</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${reqs.map((r) => {
                    const tut = Store.getTutorById(r.tutorId);
                    return `
                      <tr>
                        <td class="mono">${UI.esc(r.requestId)}<div class="text-xs text-muted">${UI.esc(r.createdAt)}</div></td>
                        <td><strong>${UI.esc(tut?.name || r.tutorId)}</strong><div class="text-xs text-muted">${UI.esc(r.tutorId)}</div></td>
                        <td><strong>${UI.esc(r.subject)}</strong><div class="text-xs text-muted">${UI.esc(r.preferredSchedule)}</div></td>
                        <td style="max-width:260px;">
                          <div class="text-sm">${UI.esc(r.learningRequirements)}</div>
                          ${r.tutorNote ? `<div class="text-xs mt-1" style="color:var(--primary);"><strong>Tutor Note:</strong> ${UI.esc(r.tutorNote)}</div>` : ''}
                        </td>
                        <td>${UI.badge(r.status)}</td>
                        <td>
                          ${r.status === 'Accepted'
                            ? `<button class="btn btn-accent btn-sm" data-book-from-req="${r.requestId}" data-tutor="${r.tutorId}" data-subject="${UI.esc(r.subject)}">Book Session</button>`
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

      document.getElementById('req-find-tutor-btn')?.addEventListener('click', () => OTHS.App.navigate('search'));
      container.querySelectorAll('[data-book-from-req]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.openTutorPage(btn.dataset.tutor, {
            requestId: btn.dataset.bookFromReq,
            subject: btn.dataset.subject,
            tab: 'book'
          });
        });
      });
    },

    // ---------- FR-12: Manage Bookings ----------
    renderBookings(user, container) {
      const { Store, UI } = OTHS;
      const upcoming = Store.data.bookings.filter((b) => b.studentId === user.userId && b.sessionStatus === 'Scheduled');

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Manage Upcoming Bookings (FR-12)</div>
              <div class="card-subtitle">View confirmed bookings, pay via Payment Gateway, reschedule (conflict-checked), or cancel</div>
            </div>
            <button class="btn btn-outline btn-sm" id="bk-goto-sessions">Open Sessions Tracker (FR-15)</button>
          </div>

          ${upcoming.length === 0 ? `
            <div class="empty-state">
              <h4>No Upcoming Scheduled Bookings</h4>
              <p>Search verified tutors or check your accepted hiring requests to book a new session.</p>
            </div>
          ` : `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Tutor &amp; Subject</th>
                    <th>Date &amp; Time</th>
                    <th>Duration &amp; Fee</th>
                    <th>Payment</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${upcoming.map((b) => {
                    const tut = Store.getTutorById(b.tutorId);
                    return `
                      <tr>
                        <td class="mono"><strong>${UI.esc(b.bookingId)}</strong>${b.requestId ? `<div class="text-xs text-muted">${UI.esc(b.requestId)}</div>` : ''}</td>
                        <td><strong>${UI.esc(tut?.name || b.tutorId)}</strong><div class="text-xs text-muted">${UI.esc(b.subject)} • ${UI.esc(b.teachingMode)}</div></td>
                        <td>${UI.esc(b.date)}<div class="text-xs mono text-muted">${UI.esc(b.startTime)}–${UI.esc(b.endTime)}</div></td>
                        <td><strong>${UI.currency(b.amount)}</strong><div class="text-xs text-muted">${b.durationHours || Store.calcDurationHours(b.startTime, b.endTime)} hr(s)</div></td>
                        <td>${UI.badge(b.paymentStatus)}</td>
                        <td>
                          <div class="flex-gap">
                            ${b.paymentStatus === 'Unpaid'
                              ? `<button class="btn btn-success btn-sm" data-pay-booking="${b.bookingId}">Pay Now</button>` : ''}
                            <button class="btn btn-outline btn-sm" data-resched-booking="${b.bookingId}">Reschedule</button>
                            <button class="btn btn-danger btn-sm" data-cancel-booking="${b.bookingId}">Cancel</button>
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

      document.getElementById('bk-goto-sessions')?.addEventListener('click', () => OTHS.App.navigate('sessions'));
      container.querySelectorAll('[data-pay-booking]').forEach((btn) => {
        btn.addEventListener('click', () => this.openPaymentModal(btn.dataset.payBooking));
      });
      container.querySelectorAll('[data-resched-booking]').forEach((btn) => {
        btn.addEventListener('click', () => this.openRescheduleModal(btn.dataset.reschedBooking));
      });
      container.querySelectorAll('[data-cancel-booking]').forEach((btn) => {
        btn.addEventListener('click', () => this.openCancelModal(btn.dataset.cancelBooking));
      });
    },

    // ---------- FR-15: Sessions Tracker ----------
    renderSessionsTracker(user, container) {
      const { Store, UI } = OTHS;
      const all = Store.data.bookings.filter((b) => b.studentId === user.userId);
      const list = this.sessionFilter === 'All' ? all : all.filter((b) => b.sessionStatus === this.sessionFilter);

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Tutoring Sessions Tracker (FR-15)</div>
              <div class="card-subtitle">Track Scheduled, Completed &amp; Cancelled sessions. Marking a session Completed unlocks Ratings &amp; Reviews.</div>
            </div>
            <div class="flex-gap">
              ${['All', 'Scheduled', 'Completed', 'Cancelled'].map((st) => `
                <button class="btn btn-sm ${this.sessionFilter === st ? 'btn-primary' : 'btn-outline'}" data-ss-filter="${st}">${st}</button>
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
                    <th>Session Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${list.map((b) => {
                    const tut = Store.getTutorById(b.tutorId);
                    const hasReview = Store.data.reviews.some((r) => r.bookingId === b.bookingId);
                    return `
                      <tr>
                        <td class="mono"><strong>${UI.esc(b.bookingId)}</strong></td>
                        <td>
                          <div><strong>Tutor:</strong> ${UI.esc(tut?.name || b.tutorId)}</div>
                          <div class="text-xs text-muted"><strong>Student:</strong> ${UI.esc(user.name)}</div>
                        </td>
                        <td>${UI.esc(b.subject)}<div class="text-xs text-muted">${UI.esc(b.teachingMode)}</div></td>
                        <td>${UI.esc(b.date)}<div class="text-xs mono text-muted">${UI.esc(b.startTime)}–${UI.esc(b.endTime)}</div></td>
                        <td>${UI.badge(b.sessionStatus)}</td>
                        <td>
                          <div class="flex-gap">
                            ${b.sessionStatus === 'Scheduled'
                              ? `<button class="btn btn-success btn-sm" data-mark-complete="${b.bookingId}">Mark Completed</button>` : ''}
                            ${b.sessionStatus === 'Completed' && !hasReview
                              ? `<button class="btn btn-primary btn-sm" data-review-session="${b.bookingId}">Rate &amp; Review</button>` : ''}
                            ${b.sessionStatus === 'Completed' && hasReview
                              ? `<span class="badge badge-primary">Reviewed ✓</span>` : ''}
                            ${b.sessionStatus === 'Cancelled' ? '<span class="text-xs text-muted">Closed</span>' : ''}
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

      container.querySelectorAll('[data-ss-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sessionFilter = btn.dataset.ssFilter;
          this.renderSessionsTracker(user, container);
        });
      });
      container.querySelectorAll('[data-mark-complete]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = Store.updateSessionStatus(btn.dataset.markComplete, 'Completed', 'Marked completed by student');
          if (res.ok) {
            UI.toast(`Session ${btn.dataset.markComplete} marked Completed! You can now submit a review.`);
            this.renderSessionsTracker(user, container);
          } else {
            UI.toast(res.error, 'danger');
          }
        });
      });
      container.querySelectorAll('[data-review-session]').forEach((btn) => {
        btn.addEventListener('click', () => this.openReviewModal(btn.dataset.reviewSession));
      });
    },

    openRescheduleModal(bookingId) {
      const { Store, UI } = OTHS;
      const b = Store.getBookingById(bookingId);
      const t = b ? Store.getTutorById(b.tutorId) : null;
      if (!b || !t) return;
      const openSlots = t.availability.filter((s) => !s.isBooked);

      UI.openModal({
        title: `Reschedule Booking ${b.bookingId} (FR-12)`,
        bodyHtml: `
          <div id="resched-err"></div>
          <p class="text-sm text-muted mb-2">Current schedule: <strong>${b.date} ${b.startTime}–${b.endTime}</strong> with ${UI.esc(t.name)}.</p>
          <div class="form-group mb-2">
            <label class="form-label">Option A: Pick one of ${UI.esc(t.name)}'s open availability slots</label>
            <select class="form-control" id="rs-slot">
              <option value="">— Use custom date/time below —</option>
              ${openSlots.map((s) => `<option value="${s.slotId}">${s.date} | ${s.startTime}–${s.endTime} (${s.teachingMode})</option>`).join('')}
            </select>
          </div>
          <div class="form-grid">
            <div class="form-group full"><label class="form-label">Option B: Custom Date &amp; Time (conflict-checked)</label></div>
            <div class="form-group">
              <label class="form-label">New Date</label>
              <input type="date" class="form-control" id="rs-date" min="${Store.todayStr()}" value="${b.date}" />
            </div>
            <div class="form-group">
              <label class="form-label">Start &amp; End Time</label>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <input type="time" class="form-control" id="rs-start" value="${b.startTime}" />
                <input type="time" class="form-control" id="rs-end" value="${b.endTime}" />
              </div>
            </div>
          </div>
        `,
        footerHtml: `
          <button class="btn btn-outline" id="rs-cancel">Cancel</button>
          <button class="btn btn-primary" id="rs-save">Confirm Reschedule</button>
        `
      });

      document.getElementById('rs-cancel')?.addEventListener('click', () => UI.closeModal());
      document.getElementById('rs-save')?.addEventListener('click', () => {
        const res = Store.rescheduleBooking(bookingId, {
          newSlotId: document.getElementById('rs-slot').value || null,
          customDate: document.getElementById('rs-date').value,
          customStart: document.getElementById('rs-start').value,
          customEnd: document.getElementById('rs-end').value
        });
        if (!res.ok) {
          document.getElementById('resched-err').innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
        } else {
          UI.closeModal();
          UI.toast(`Booking ${bookingId} rescheduled to ${res.booking.date} ${res.booking.startTime}–${res.booking.endTime}.`);
          OTHS.App.renderCurrentView();
        }
      });
    },

    openCancelModal(bookingId) {
      const { Store, UI } = OTHS;
      UI.openModal({
        title: `Cancel Booking ${bookingId} (FR-12)`,
        bodyHtml: `
          <div class="alert alert-warning">Cancelling releases the tutor's slot and notifies the other participant immediately.</div>
          <div class="form-group">
            <label class="form-label">Reason for Cancellation</label>
            <textarea class="form-control" id="cancel-reason" placeholder="Optional reason..."></textarea>
          </div>
        `,
        footerHtml: `
          <button class="btn btn-outline" id="cn-back">Keep Booking</button>
          <button class="btn btn-danger" id="cn-confirm">Confirm Cancellation</button>
        `
      });
      document.getElementById('cn-back')?.addEventListener('click', () => UI.closeModal());
      document.getElementById('cn-confirm')?.addEventListener('click', () => {
        const res = Store.updateSessionStatus(bookingId, 'Cancelled', document.getElementById('cancel-reason').value);
        UI.closeModal();
        if (res.ok) {
          UI.toast(`Booking ${bookingId} cancelled.`, 'warning');
          OTHS.App.renderCurrentView();
        } else {
          UI.toast(res.error, 'danger');
        }
      });
    },

    // ---------- FR-13 & FR-14: Simulated Payment Gateway + Fig. 8.3 Payment Confirmation Receipt ----------
    openPaymentModal(bookingId) {
      const { Store, UI } = OTHS;
      const user = Store.getCurrentUser();
      const b = Store.getBookingById(bookingId);
      const t = b ? Store.getTutorById(b.tutorId) : null;
      if (!b || !user) return;

      UI.openModal({
        title: `External Payment Gateway (FR-13) — ${b.bookingId}`,
        bodyHtml: `
          <div id="pay-modal-err"></div>
          <div class="card mb-2" style="background:var(--surface-muted);padding:14px;">
            <div class="flex-between">
              <div>
                <div class="text-xs text-muted">BOOKING SUMMARY</div>
                <strong>${UI.esc(b.subject)} with ${UI.esc(t?.name || b.tutorId)}</strong>
                <div class="text-xs text-muted">${b.date} • ${b.startTime}–${b.endTime} (${b.durationHours || 1}h • ${b.teachingMode})</div>
              </div>
              <div style="text-align:right;">
                <div class="text-xs text-muted">TOTAL DUE</div>
                <div style="font-size:1.35rem;font-weight:800;color:var(--primary);">${UI.currency(b.amount)}</div>
              </div>
            </div>
          </div>

          <div class="form-group mb-2">
            <label class="form-label">Payment Method <span class="req">*</span></label>
            <select class="form-control" id="pay-method">
              <option value="Card">Credit / Debit Card</option>
              <option value="UPI">UPI</option>
              <option value="Net Banking">Net Banking</option>
            </select>
          </div>

          <div id="pay-method-fields"></div>

          <div class="form-hint mt-2">
            🔒 <strong>Security Policy:</strong> Raw card numbers and CVV are never stored in the database; only masked gateway references and Transaction IDs are logged.
          </div>

          <div class="mt-2" style="padding:10px 12px;border:1px dashed var(--border-strong);border-radius:8px;background:#fffbeb;">
            <label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;cursor:pointer;">
              <input type="checkbox" id="pay-sim-fail" />
              <span><strong>Test Scenario:</strong> Simulate Payment Failure (Declined by Gateway — booking remains Unpaid)</span>
            </label>
          </div>
        `,
        footerHtml: `
          <button class="btn btn-outline" id="pay-cancel">Cancel</button>
          <button class="btn btn-success" id="pay-submit">Pay ${UI.currency(b.amount)}</button>
        `
      });

      const renderMethodFields = () => {
        const m = document.getElementById('pay-method').value;
        const box = document.getElementById('pay-method-fields');
        if (m === 'Card') {
          box.innerHTML = `
            <div class="form-grid">
              <div class="form-group full">
                <label class="form-label">Card Number (16 digits) <span class="req">*</span></label>
                <input class="form-control mono" id="pf-card" placeholder="4242 4242 4242 4242" value="4242 4242 4242 4242" />
              </div>
              <div class="form-group">
                <label class="form-label">Expiry (MM/YY) <span class="req">*</span></label>
                <input class="form-control mono" id="pf-exp" placeholder="12/28" value="12/28" />
              </div>
              <div class="form-group">
                <label class="form-label">CVV <span class="req">*</span></label>
                <input type="password" class="form-control mono" id="pf-cvv" placeholder="123" value="456" maxlength="4" />
              </div>
            </div>
          `;
        } else if (m === 'UPI') {
          box.innerHTML = `
            <div class="form-group">
              <label class="form-label">UPI ID <span class="req">*</span></label>
              <input class="form-control" id="pf-upi" placeholder="student@okaxis" value="aarav@okaxis" />
            </div>
          `;
        } else {
          box.innerHTML = `
            <div class="form-group">
              <label class="form-label">Select Bank <span class="req">*</span></label>
              <select class="form-control" id="pf-bank">
                <option value="HDFC Bank">HDFC Bank</option>
                <option value="ICICI Bank">ICICI Bank</option>
                <option value="State Bank of India">State Bank of India</option>
                <option value="Axis Bank">Axis Bank</option>
              </select>
            </div>
          `;
        }
      };

      renderMethodFields();
      document.getElementById('pay-method')?.addEventListener('change', renderMethodFields);
      document.getElementById('pay-cancel')?.addEventListener('click', () => UI.closeModal());

      document.getElementById('pay-submit')?.addEventListener('click', () => {
        const paymentMethod = document.getElementById('pay-method').value;
        const res = Store.processPayment({
          bookingId,
          studentId: user.userId,
          paymentMethod,
          simulateFailure: document.getElementById('pay-sim-fail').checked,
          paymentDetails: {
            cardNumber: document.getElementById('pf-card')?.value,
            expiry: document.getElementById('pf-exp')?.value,
            cvv: document.getElementById('pf-cvv')?.value,
            upiId: document.getElementById('pf-upi')?.value,
            bankName: document.getElementById('pf-bank')?.value
          }
        });
        if (!res.ok) {
          document.getElementById('pay-modal-err').innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
          if (res.payment) OTHS.App.renderCurrentView();
        } else {
          UI.closeModal();
          UI.toast(`Payment succeeded! Transaction ID: ${res.payment.transactionId}`);
          this.openReceiptPage(res.payment.paymentId);
        }
      });
    },

    // ---------- Fig. 8.3: Dedicated Payment Confirmation Receipt Page ----------
    renderPaymentConfirmation(user, container) {
      const { Store, UI } = OTHS;
      const mySuccess = Store.data.payments.filter((p) => p.studentId === user.userId && p.status === 'Success');
      let payment = mySuccess.find((p) => p.paymentId === this.activeReceiptPaymentId) || mySuccess[0] || null;

      if (!payment) {
        container.innerHTML = `
          <div class="card empty-state">
            <h4>No Successful Payment Confirmation Yet</h4>
            <p>Complete a booking payment to view your official Payment Confirmation Receipt.</p>
            <button class="btn btn-primary btn-sm mt-2" id="rcpt-back-pay">Go to Payments</button>
          </div>
        `;
        document.getElementById('rcpt-back-pay')?.addEventListener('click', () => OTHS.App.navigate('payments'));
        return;
      }

      const booking = Store.getBookingById(payment.bookingId);
      const tutor = Store.getTutorById(payment.tutorId);

      container.innerHTML = `
        <div class="flex-between mb-2 no-print">
          <button class="btn btn-outline btn-sm" id="rcpt-back-pay">← Back to Payments &amp; History</button>
          <div class="flex-gap">
            <select class="form-control" id="rcpt-switch-pay" style="width:230px;padding:6px 10px;">
              ${mySuccess.map((p) => `<option value="${p.paymentId}" ${p.paymentId === payment.paymentId ? 'selected' : ''}>${p.transactionId} (${p.bookingId} — ${UI.currency(p.amount)})</option>`).join('')}
            </select>
            <button class="btn btn-primary btn-sm" id="rcpt-print">Print Receipt</button>
          </div>
        </div>

        <div class="receipt-card">
          <div class="receipt-banner">
            <div class="receipt-check">✓</div>
            <h2 style="color:#fff;font-size:1.45rem;">Payment Confirmation</h2>
            <p style="color:#d1fae5;margin-top:4px;font-size:0.9rem;">Online Tutor Hiring System (OTHS) — Official Transaction Receipt</p>
          </div>

          <div class="receipt-body">
            <div class="receipt-row">
              <span class="text-muted">Transaction Status</span>
              <span>${UI.badge('Success')} <span class="badge badge-primary">Booking Paid</span></span>
            </div>
            <div class="receipt-row">
              <span class="text-muted">Transaction ID</span>
              <strong class="mono">${UI.esc(payment.transactionId)}</strong>
            </div>
            <div class="receipt-row">
              <span class="text-muted">Payment ID</span>
              <strong class="mono">${UI.esc(payment.paymentId)}</strong>
            </div>
            <div class="receipt-row">
              <span class="text-muted">Booking ID</span>
              <strong class="mono">${UI.esc(payment.bookingId)}</strong>
            </div>
            <div class="receipt-row">
              <span class="text-muted">Student</span>
              <strong>${UI.esc(user.name)} <span class="mono text-xs text-muted">(${UI.esc(user.userId)})</span></strong>
            </div>
            <div class="receipt-row">
              <span class="text-muted">Tutor &amp; Subject</span>
              <strong>${UI.esc(tutor?.name || payment.tutorId)} — ${UI.esc(booking?.subject || 'Tutoring Session')}</strong>
            </div>
            ${booking ? `
              <div class="receipt-row">
                <span class="text-muted">Confirmed Session Schedule</span>
                <strong>${UI.esc(booking.date)} • ${UI.esc(booking.startTime)}–${UI.esc(booking.endTime)} (${booking.durationHours || 1}h • ${UI.esc(booking.teachingMode)})</strong>
              </div>
            ` : ''}
            <div class="receipt-row">
              <span class="text-muted">Payment Method &amp; Reference</span>
              <strong>${UI.esc(payment.paymentMethod)} (${UI.esc(payment.reference)})</strong>
            </div>
            <div class="receipt-row">
              <span class="text-muted">Payment Date</span>
              <strong>${UI.esc(payment.date)}</strong>
            </div>

            <div class="receipt-total">
              <div>
                <div class="text-xs" style="color:#065f46;font-weight:700;text-transform:uppercase;">Total Amount Paid</div>
                <div class="text-xs text-muted">Verified via External Payment Gateway • Zero raw card/CVV stored</div>
              </div>
              <div style="font-size:1.5rem;font-weight:800;color:#047857;">${UI.currency(payment.amount)}</div>
            </div>

            <div class="flex-between mt-3 no-print">
              <button class="btn btn-outline btn-sm" id="rcpt-goto-bookings">View My Bookings</button>
              <button class="btn btn-accent btn-sm" id="rcpt-goto-sessions">Go to Sessions Tracker</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('rcpt-back-pay')?.addEventListener('click', () => OTHS.App.navigate('payments'));
      document.getElementById('rcpt-goto-bookings')?.addEventListener('click', () => OTHS.App.navigate('bookings'));
      document.getElementById('rcpt-goto-sessions')?.addEventListener('click', () => OTHS.App.navigate('sessions'));
      document.getElementById('rcpt-print')?.addEventListener('click', () => window.print());
      document.getElementById('rcpt-switch-pay')?.addEventListener('change', (e) => {
        this.activeReceiptPaymentId = e.target.value;
        this.renderPaymentConfirmation(user, container);
      });
    },

    renderPayments(user, container) {
      const { Store, UI } = OTHS;
      const unpaid = Store.data.bookings.filter(
        (b) => b.studentId === user.userId && b.paymentStatus === 'Unpaid' && b.sessionStatus !== 'Cancelled'
      );
      const txns = Store.data.payments.filter((p) => p.studentId === user.userId);

      container.innerHTML = `
        <div class="card mb-2">
          <div class="card-header">
            <div>
              <div class="card-title">Pending Booking Payments (${unpaid.length})</div>
              <div class="card-subtitle">Complete payment via External Payment Gateway (duplicate payments blocked)</div>
            </div>
          </div>
          ${unpaid.length === 0 ? '<p class="text-sm text-muted">No pending payments remaining.</p>' : `
            <div class="table-wrap">
              <table>
                <thead><tr><th>Booking ID</th><th>Tutor &amp; Subject</th><th>Schedule</th><th>Amount</th><th>Action</th></tr></thead>
                <tbody>
                  ${unpaid.map((b) => {
                    const t = Store.getTutorById(b.tutorId);
                    return `<tr>
                      <td class="mono">${UI.esc(b.bookingId)}</td>
                      <td><strong>${UI.esc(t?.name || b.tutorId)}</strong> — ${UI.esc(b.subject)}</td>
                      <td>${b.date} ${b.startTime}–${b.endTime}</td>
                      <td><strong>${UI.currency(b.amount)}</strong></td>
                      <td><button class="btn btn-success btn-sm" data-pay-btn="${b.bookingId}">Pay via Gateway</button></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">My Payment Records (FR-14)</div>
              <div class="card-subtitle">Click "View Receipt" on any successful transaction to open the Payment Confirmation screen</div>
            </div>
          </div>
          ${txns.length === 0 ? '<div class="empty-state"><h4>No Payment History Yet</h4></div>' : `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Transaction ID</th>
                    <th>Student ID</th>
                    <th>Booking ID</th>
                    <th>Method &amp; Masked Ref</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  ${txns.map((p) => `
                    <tr>
                      <td class="mono"><strong>${UI.esc(p.transactionId)}</strong><div class="text-xs text-muted">${UI.esc(p.paymentId)}</div></td>
                      <td class="mono">${UI.esc(p.studentId)}</td>
                      <td class="mono">${UI.esc(p.bookingId)}</td>
                      <td><strong>${UI.esc(p.paymentMethod)}</strong><div class="text-xs text-muted">${UI.esc(p.reference)}</div></td>
                      <td><strong>${UI.currency(p.amount)}</strong></td>
                      <td>${UI.esc(p.date)}</td>
                      <td>${UI.badge(p.status)}</td>
                      <td>
                        ${p.status === 'Success'
                          ? `<button class="btn btn-outline btn-sm" data-view-rcpt="${p.paymentId}">View Receipt</button>`
                          : '<span class="text-xs text-muted">—</span>'}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;

      container.querySelectorAll('[data-pay-btn]').forEach((btn) => {
        btn.addEventListener('click', () => this.openPaymentModal(btn.dataset.payBtn));
      });
      container.querySelectorAll('[data-view-rcpt]').forEach((btn) => {
        btn.addEventListener('click', () => this.openReceiptPage(btn.dataset.viewRcpt));
      });
    },

    // ---------- FR-16: Ratings & Reviews ----------
    openReviewModal(bookingId) {
      const { Store, UI } = OTHS;
      const user = Store.getCurrentUser();
      const b = Store.getBookingById(bookingId);
      const t = b ? Store.getTutorById(b.tutorId) : null;
      if (!b || !user) return;

      let selectedRating = 5;

      UI.openModal({
        title: `Rate & Review (FR-16) — ${UI.esc(t?.name || b.tutorId)}`,
        bodyHtml: `
          <div id="rev-modal-err"></div>
          <p class="text-sm text-muted mb-2">Completed Session <strong>${b.bookingId}</strong> • ${UI.esc(b.subject)} on ${b.date}</p>
          <div class="form-group mb-2">
            <label class="form-label">Star Rating (1–5) <span class="req">*</span></label>
            <div class="star-picker" id="star-picker">
              ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-pick-btn active" data-star="${n}">★</button>`).join('')}
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Written Review <span class="req">*</span></label>
            <textarea class="form-control" id="rev-comment" placeholder="Share how the tutoring session went..."></textarea>
          </div>
        `,
        footerHtml: `
          <button class="btn btn-outline" id="rev-cancel">Cancel</button>
          <button class="btn btn-primary" id="rev-submit">Submit Review</button>
        `
      });

      const btns = document.querySelectorAll('#star-picker .star-pick-btn');
      btns.forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedRating = Number(btn.dataset.star);
          btns.forEach((b2) => b2.classList.toggle('active', Number(b2.dataset.star) <= selectedRating));
        });
      });

      document.getElementById('rev-cancel')?.addEventListener('click', () => UI.closeModal());
      document.getElementById('rev-submit')?.addEventListener('click', () => {
        const res = Store.submitReview({
          bookingId,
          studentId: user.userId,
          rating: selectedRating,
          comment: document.getElementById('rev-comment').value
        });
        if (!res.ok) {
          document.getElementById('rev-modal-err').innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
        } else {
          UI.closeModal();
          UI.toast(`Review ${res.review.reviewId} submitted! Tutor's average rating has been recalculated.`);
          OTHS.App.renderCurrentView();
        }
      });
    },

    renderReviews(user, container) {
      const { Store, UI } = OTHS;
      const eligible = Store.data.bookings.filter(
        (b) => b.studentId === user.userId && b.sessionStatus === 'Completed' && !Store.data.reviews.some((r) => r.bookingId === b.bookingId)
      );
      const myReviews = Store.data.reviews.filter((r) => r.studentId === user.userId);

      container.innerHTML = `
        <div class="card mb-2">
          <div class="card-header">
            <div>
              <div class="card-title">Completed Sessions Eligible for Review (${eligible.length})</div>
              <div class="card-subtitle">Reviews are unlocked only when Session Status is Completed (1 review per Session ID)</div>
            </div>
          </div>
          ${eligible.length === 0 ? '<p class="text-sm text-muted">No unreviewed completed sessions right now.</p>' : `
            <div class="table-wrap">
              <table>
                <thead><tr><th>Session ID</th><th>Tutor</th><th>Subject</th><th>Date</th><th>Action</th></tr></thead>
                <tbody>
                  ${eligible.map((b) => {
                    const t = Store.getTutorById(b.tutorId);
                    return `<tr>
                      <td class="mono">${UI.esc(b.bookingId)}</td>
                      <td><strong>${UI.esc(t?.name || b.tutorId)}</strong></td>
                      <td>${UI.esc(b.subject)}</td>
                      <td>${b.date}</td>
                      <td><button class="btn btn-primary btn-sm" data-write-rev="${b.bookingId}">Write Review</button></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">My Submitted Reviews (${myReviews.length})</div>
          </div>
          ${myReviews.length === 0 ? '<div class="empty-state"><h4>No Reviews Submitted Yet</h4></div>' : `
            <div class="table-wrap">
              <table>
                <thead><tr><th>Review ID</th><th>Session ID</th><th>Tutor</th><th>Rating</th><th>Comment</th><th>Date</th></tr></thead>
                <tbody>
                  ${myReviews.map((r) => {
                    const t = Store.getTutorById(r.tutorId);
                    return `<tr>
                      <td class="mono">${UI.esc(r.reviewId)}</td>
                      <td class="mono">${UI.esc(r.bookingId)}</td>
                      <td><strong>${UI.esc(t?.name || r.tutorId)}</strong></td>
                      <td>${UI.stars(r.rating)}</td>
                      <td style="max-width:340px;">${UI.esc(r.comment)}</td>
                      <td>${UI.esc(r.date)}</td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;

      container.querySelectorAll('[data-write-rev]').forEach((btn) => {
        btn.addEventListener('click', () => this.openReviewModal(btn.dataset.writeRev));
      });
    },

    // ---------- FR-3: Manage Student Profile ----------
    renderProfile(user, container) {
      const { Store, UI } = OTHS;
      container.innerHTML = `
        <div class="card" style="max-width:840px;">
          <div class="card-header">
            <div>
              <div class="card-title">Manage Student Profile (FR-3)</div>
              <div class="card-subtitle">User ID: ${UI.esc(user.userId)} • Status: ${UI.badge(user.status)}</div>
            </div>
          </div>
          <div id="stu-prof-msg"></div>
          <form id="stu-profile-form">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Full Name <span class="req">*</span></label>
                <input class="form-control" id="sp-name" value="${UI.esc(user.name)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Email Address <span class="req">*</span></label>
                <input type="email" class="form-control" id="sp-email" value="${UI.esc(user.email)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Phone Number <span class="req">*</span></label>
                <input class="form-control" id="sp-phone" value="${UI.esc(user.phone)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Location</label>
                <input class="form-control" id="sp-location" value="${UI.esc(user.location || '')}" placeholder="City, Country" />
              </div>
              <div class="form-group">
                <label class="form-label">Education Level</label>
                <select class="form-control" id="sp-level">
                  ${['Primary', 'Middle School', 'High School', 'Undergraduate', 'Postgraduate', 'Competitive Exams']
                    .map((lvl) => `<option value="${lvl}" ${user.educationLevel === lvl ? 'selected' : ''}>${lvl}</option>`)
                    .join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Preferred Tutoring Mode</label>
                <select class="form-control" id="sp-mode">
                  ${['Online', 'In-Person', 'Both']
                    .map((m) => `<option value="${m}" ${user.preferredMode === m ? 'selected' : ''}>${m}</option>`)
                    .join('')}
                </select>
              </div>
              <div class="form-group full">
                <label class="form-label">Subjects (comma-separated)</label>
                <input class="form-control" id="sp-subjects" value="${UI.esc((user.subjects || []).join(', '))}" placeholder="Mathematics, Physics, Python" />
              </div>
              <div class="form-group full">
                <label class="form-label">Learning Requirements</label>
                <textarea class="form-control" id="sp-reqs" placeholder="Describe your learning goals and syllabus focus...">${UI.esc(user.learningRequirements || '')}</textarea>
              </div>
            </div>
            <div class="mt-3">
              <button type="submit" class="btn btn-primary">Save Student Profile</button>
            </div>
          </form>
        </div>
      `;

      document.getElementById('stu-profile-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = Store.updateStudentProfile(user.userId, {
          name: document.getElementById('sp-name').value,
          email: document.getElementById('sp-email').value,
          phone: document.getElementById('sp-phone').value,
          location: document.getElementById('sp-location').value,
          educationLevel: document.getElementById('sp-level').value,
          preferredMode: document.getElementById('sp-mode').value,
          subjects: document.getElementById('sp-subjects').value.split(','),
          learningRequirements: document.getElementById('sp-reqs').value
        });
        const msgBox = document.getElementById('stu-prof-msg');
        if (!res.ok) {
          msgBox.innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
        } else {
          msgBox.innerHTML = `<div class="alert alert-success">Student profile saved successfully.</div>`;
          UI.toast('Student profile updated!');
        }
      });
    },

    // ---------- FR-18: Complaint Management (Shared by Student & Tutor) ----------
    renderUserComplaintsPanel(user, container) {
      const { Store, UI } = OTHS;
      const myComplaints = Store.data.complaints.filter((c) => c.userId === user.userId);
      const myBookings = Store.data.bookings.filter(
        (b) => b.studentId === user.userId || b.tutorId === user.userId
      );

      container.innerHTML = `
        <div class="grid-2">
          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Submit a Complaint (FR-18)</div>
                <div class="card-subtitle">Generates a unique Complaint ID for Administrator review</div>
              </div>
            </div>
            <div id="cmp-form-msg"></div>
            <form id="user-complaint-form">
              <div class="form-group mb-2">
                <label class="form-label">Complaint Type <span class="req">*</span></label>
                <select class="form-control" id="cmp-type">
                  <option value="">Select type...</option>
                  <option value="Tutoring Service">Tutoring Service</option>
                  <option value="Payment">Payment</option>
                  <option value="Booking">Booking</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div class="form-group mb-2">
                <label class="form-label">Attachment / Reference ID (Optional)</label>
                <input class="form-control" id="cmp-ref" list="cmp-booking-list" placeholder="e.g. BKG-5003, TXN-88441200, or receipt.pdf" />
                <datalist id="cmp-booking-list">
                  ${myBookings.map((b) => `<option value="${b.bookingId}">${b.bookingId} — ${UI.esc(b.subject)} (${b.date})</option>`).join('')}
                </datalist>
              </div>
              <div class="form-group mb-2">
                <label class="form-label">Description <span class="req">*</span></label>
                <textarea class="form-control" id="cmp-desc" placeholder="Describe the issue clearly (minimum 15 characters)..."></textarea>
              </div>
              <button type="submit" class="btn btn-primary">Submit Complaint</button>
            </form>
          </div>

          <div class="card">
            <div class="card-header">
              <div class="card-title">My Submitted Complaints (${myComplaints.length})</div>
            </div>
            ${myComplaints.length === 0 ? '<div class="empty-state"><h4>No Complaints Filed</h4><p>You have not submitted any complaints.</p></div>' : `
              <div style="display:flex;flex-direction:column;gap:12px;">
                ${myComplaints.map((c) => `
                  <div style="border:1px solid var(--border);border-radius:10px;padding:13px;">
                    <div class="flex-between">
                      <div><strong class="mono">${UI.esc(c.complaintId)}</strong> • <strong>${UI.esc(c.complaintType)}</strong></div>
                      ${UI.badge(c.status)}
                    </div>
                    <div class="text-xs text-muted mt-1">Filed: ${UI.esc(c.date)}${c.attachmentRef ? ` • Ref: ${UI.esc(c.attachmentRef)}` : ''}</div>
                    <p class="text-sm mt-1">${UI.esc(c.description)}</p>
                    ${c.resolution ? `<div class="alert alert-info mt-2" style="margin-bottom:0;padding:8px 10px;"><strong>Admin Response:</strong> ${UI.esc(c.resolution)}</div>` : ''}
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      `;

      document.getElementById('user-complaint-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = Store.submitComplaint({
          userId: user.userId,
          complaintType: document.getElementById('cmp-type').value,
          attachmentRef: document.getElementById('cmp-ref').value,
          description: document.getElementById('cmp-desc').value
        });
        if (!res.ok) {
          document.getElementById('cmp-form-msg').innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
        } else {
          UI.toast(`Complaint ${res.complaint.complaintId} submitted to Administrator.`);
          this.renderUserComplaintsPanel(user, container);
        }
      });
    }
  };

  OTHS.StudentView = StudentView;
})(window);
