(function (global) {
  'use strict';

  const OTHS = (global.OTHS = global.OTHS || {});

  const REPORT_STATUS_OPTIONS = {
    'Registered Users': ['All', 'Active', 'Suspended'],
    Tutors: ['All', 'Approved', 'Pending Verification', 'Further Verification Required', 'Rejected'],
    Bookings: ['All', 'Scheduled', 'Completed', 'Cancelled'],
    Payments: ['All', 'Success', 'Failed'],
    Reviews: ['All', '5 Stars', '4+ Stars', 'Below 4 Stars'],
    Complaints: ['All', 'Open', 'In Progress', 'Resolved']
  };

  const AdminView = {
    verifyFilter: 'All',
    userSearch: '',
    userRoleFilter: 'All',
    quickReportType: 'Bookings',
    reportConfig: {
      type: 'Bookings',
      startDate: '2026-08-01',
      endDate: '2026-12-31',
      status: 'All'
    },

    render(section, container) {
      const user = OTHS.Store.getCurrentUser();
      if (!user || user.role !== 'Admin') return;

      switch (section) {
        case 'overview':
          this.renderOverview(container);
          break;
        case 'verification':
          this.renderVerification(container);
          break;
        case 'users':
          this.renderUsers(container);
          break;
        case 'bookings':
          this.renderBookingsAndPayments(container);
          break;
        case 'complaints':
          this.renderComplaints(container);
          break;
        case 'reports':
          this.renderReports(container);
          break;
        default:
          this.renderOverview(container);
      }
    },

    // ---------- Fig. 8.4: Administrator Dashboard – Tutor Verification and Reports ----------
    renderOverview(container) {
      const { Store, UI } = OTHS;
      const d = Store.data;
      const pendingTutors = d.tutors.filter(
        (t) => t.verificationStatus === 'Pending Verification' || t.verificationStatus === 'Further Verification Required'
      );
      const openComplaints = d.complaints.filter((c) => c.status === 'Open' || c.status === 'In Progress');
      const revenue = d.payments.filter((p) => p.status === 'Success').reduce((a, p) => a + p.amount, 0);

      // Build Quick Report Breakdown for right-hand card
      const qr = this.buildQuickReportSummary(this.quickReportType);
      const maxBar = Math.max(1, ...Object.values(qr.groups));

      container.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Registered Users (D1)</div>
              <div class="kpi-value">${d.users.length}</div>
              <div class="kpi-meta">${d.users.filter((u) => u.status === 'Active').length} active • ${d.users.filter((u) => u.status === 'Suspended').length} suspended</div>
            </div>
            <div class="kpi-icon indigo">${UI.icon('users')}</div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Pending Verifications</div>
              <div class="kpi-value">${pendingTutors.length}</div>
              <div class="kpi-meta">${d.tutors.filter((t) => t.verificationStatus === 'Approved').length} approved of ${d.tutors.length} tutors</div>
            </div>
            <div class="kpi-icon amber">${UI.icon('shield')}</div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Confirmed Revenue (D4)</div>
              <div class="kpi-value">${UI.currency(revenue)}</div>
              <div class="kpi-meta">${d.bookings.length} total bookings</div>
            </div>
            <div class="kpi-icon emerald">${UI.icon('credit')}</div>
          </div>
          <div class="kpi-card">
            <div>
              <div class="kpi-label">Active Complaints (D5)</div>
              <div class="kpi-value">${openComplaints.length}</div>
              <div class="kpi-meta">${d.reviews.length} student reviews logged</div>
            </div>
            <div class="kpi-icon rose">${UI.icon('alert')}</div>
          </div>
        </div>

        <div class="grid-2">
          <!-- Left Panel: Tutor Verification Queue (FR-5) -->
          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Tutor Verification Queue (FR-5)</div>
                <div class="card-subtitle">Inspect certificates &amp; approve/reject tutor applications</div>
              </div>
              <button class="btn btn-outline btn-sm" data-goto="verification">Full Queue</button>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Tutor</th><th>Qualifications &amp; Docs</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  ${d.tutors.map((t) => `
                    <tr>
                      <td>
                        <strong>${UI.esc(t.name)}</strong>
                        <div class="text-xs mono text-muted">${UI.esc(t.tutorId)} • ₹${t.hourlyFee}/hr</div>
                      </td>
                      <td>
                        <div class="text-xs">${UI.esc(t.qualifications || '⚠ Missing')}</div>
                        <div class="text-xs text-muted">📄 ${t.documents.length} certificate(s)</div>
                      </td>
                      <td>${UI.badge(t.verificationStatus)}</td>
                      <td><button class="btn btn-primary btn-sm" data-ov-verify="${t.tutorId}">Verify</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Right Panel: System Reports & Analytics Summary (FR-20) -->
          <div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">System Reports &amp; Analytics (FR-20)</div>
                <div class="card-subtitle">${UI.esc(qr.subtitle)}</div>
              </div>
              <div class="flex-gap">
                <select class="form-control" id="ov-report-type" style="width:155px;padding:6px 9px;">
                  ${Object.keys(REPORT_STATUS_OPTIONS).map((rt) => `<option value="${rt}" ${this.quickReportType === rt ? 'selected' : ''}>${rt}</option>`).join('')}
                </select>
                <button class="btn btn-primary btn-sm" data-goto="reports">Full Reports &amp; CSV</button>
              </div>
            </div>

            <div class="bar-chart mt-1">
              ${Object.entries(qr.groups).map(([label, count]) => `
                <div class="bar-row">
                  <strong>${UI.esc(label)}</strong>
                  <div class="bar-track"><div class="bar-fill" style="width:${Math.round((count / maxBar) * 100)}%;"></div></div>
                  <span class="mono">${count}</span>
                </div>
              `).join('')}
            </div>

            <div class="flex-between mt-3" style="padding-top:12px;border-top:1px solid var(--border);">
              <span class="text-xs text-muted">Active Complaints: <strong>${openComplaints.length}</strong> • Verified Tutors: <strong>${d.tutors.filter((t) => t.verificationStatus === 'Approved').length}</strong></span>
              <button class="btn btn-outline btn-sm" data-goto="complaints">Complaints Center</button>
            </div>
          </div>
        </div>
      `;

      container.querySelectorAll('[data-goto]').forEach((btn) => {
        btn.addEventListener('click', () => OTHS.App.navigate(btn.dataset.goto));
      });
      container.querySelectorAll('[data-ov-verify]').forEach((btn) => {
        btn.addEventListener('click', () => this.openVerifyModal(btn.dataset.ovVerify));
      });
      document.getElementById('ov-report-type')?.addEventListener('change', (e) => {
        this.quickReportType = e.target.value;
        this.renderOverview(container);
      });
    },

    buildQuickReportSummary(type) {
      const d = OTHS.Store.data;
      const groups = {};
      let subtitle = '';
      if (type === 'Registered Users') {
        d.users.forEach((u) => { groups[u.role] = (groups[u.role] || 0) + 1; });
        subtitle = `${d.users.length} total accounts across Student, Tutor & Admin roles`;
      } else if (type === 'Tutors') {
        d.tutors.forEach((t) => { groups[t.verificationStatus] = (groups[t.verificationStatus] || 0) + 1; });
        subtitle = `${d.tutors.length} tutors by verification status`;
      } else if (type === 'Bookings') {
        d.bookings.forEach((b) => { groups[b.sessionStatus] = (groups[b.sessionStatus] || 0) + 1; });
        subtitle = `${d.bookings.length} sessions by booking lifecycle status`;
      } else if (type === 'Payments') {
        d.payments.forEach((p) => { groups[`${p.paymentMethod} (${p.status})`] = (groups[`${p.paymentMethod} (${p.status})`] || 0) + 1; });
        subtitle = `${d.payments.length} gateway transactions recorded`;
      } else if (type === 'Reviews') {
        d.reviews.forEach((r) => { const k = `${Math.floor(r.rating)} Star(s)`; groups[k] = (groups[k] || 0) + 1; });
        subtitle = `${d.reviews.length} verified post-session student reviews`;
      } else if (type === 'Complaints') {
        d.complaints.forEach((c) => { groups[c.status] = (groups[c.status] || 0) + 1; });
        subtitle = `${d.complaints.length} user complaints by resolution status`;
      }
      return { groups, subtitle };
    },

    // ---------- FR-5: Tutor Verification ----------
    renderVerification(container) {
      const { Store, UI } = OTHS;
      const tutors = this.verifyFilter === 'All'
        ? Store.data.tutors
        : Store.data.tutors.filter((t) => t.verificationStatus === this.verifyFilter);

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Tutor Credential Verification (FR-5)</div>
              <div class="card-subtitle">Approve, Reject, or mark Further Verification Required (verification action is blocked if documents are missing)</div>
            </div>
            <div class="flex-gap">
              ${['All', 'Pending Verification', 'Further Verification Required', 'Approved', 'Rejected'].map((st) => `
                <button class="btn btn-sm ${this.verifyFilter === st ? 'btn-primary' : 'btn-outline'}" data-vf-filter="${st}">${st}</button>
              `).join('')}
            </div>
          </div>

          ${tutors.length === 0 ? '<div class="empty-state"><h4>No Tutors in This Filter</h4></div>' : `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Tutor ID</th>
                    <th>Tutor &amp; Qualifications</th>
                    <th>Subjects &amp; Rate</th>
                    <th>Uploaded Certificates</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${tutors.map((t) => `
                    <tr>
                      <td class="mono"><strong>${UI.esc(t.tutorId)}</strong></td>
                      <td style="max-width:250px;">
                        <strong>${UI.esc(t.name)}</strong>
                        <div class="text-xs text-muted">${UI.esc(t.qualifications || '⚠ Missing Qualifications')}</div>
                      </td>
                      <td>
                        <div class="text-sm">${UI.esc(t.subjects.join(', ') || '⚠ None')}</div>
                        <div class="text-xs text-muted">${t.experienceYears} yrs • ₹${t.hourlyFee}/hr • ${UI.esc(t.teachingMode)}</div>
                      </td>
                      <td>
                        ${t.documents.length === 0
                          ? '<span class="badge badge-danger">Missing Documents</span>'
                          : t.documents.map((d) => `<div class="text-xs">📄 ${UI.esc(d.name)}</div>`).join('')}
                      </td>
                      <td>
                        ${UI.badge(t.verificationStatus)}
                        <div class="text-xs text-muted mt-1" style="max-width:190px;">${UI.esc(t.verificationRemarks || '')}</div>
                      </td>
                      <td>
                        <button class="btn btn-primary btn-sm" data-inspect-tutor="${t.tutorId}">Review &amp; Verify</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;

      container.querySelectorAll('[data-vf-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.verifyFilter = btn.dataset.vfFilter;
          this.renderVerification(container);
        });
      });

      container.querySelectorAll('[data-inspect-tutor]').forEach((btn) => {
        btn.addEventListener('click', () => this.openVerifyModal(btn.dataset.inspectTutor));
      });
    },

    openVerifyModal(tutorId) {
      const { Store, UI } = OTHS;
      const t = Store.getTutorById(tutorId);
      if (!t) return;

      const missingDocs = !t.documents || t.documents.length === 0;

      UI.openModal({
        title: `Verify Tutor (FR-5) — ${UI.esc(t.name)} (${t.tutorId})`,
        size: 'wide',
        bodyHtml: `
          <div id="verify-modal-err"></div>
          ${missingDocs ? `
            <div class="alert alert-danger">
              <strong>Missing Certificates:</strong> This tutor has uploaded 0 qualification documents. Verification decisions are blocked until certificates are uploaded.
            </div>
          ` : ''}
          <div class="grid-2 mb-2">
            <div class="card" style="padding:14px;">
              <div class="text-xs text-muted">TUTOR PROFILE</div>
              <p class="text-sm mt-1"><strong>Name:</strong> ${UI.esc(t.name)}</p>
              <p class="text-sm mt-1"><strong>Contact:</strong> ${UI.esc(t.email)} • ${UI.esc(t.phone)}</p>
              <p class="text-sm mt-1"><strong>Qualifications:</strong> ${UI.esc(t.qualifications || '— Not provided —')}</p>
              <p class="text-sm mt-1"><strong>Experience / Fee:</strong> ${t.experienceYears} yrs • ₹${t.hourlyFee}/hr (${t.teachingMode})</p>
              <p class="text-sm mt-1"><strong>Subjects:</strong> ${UI.esc(t.subjects.join(', ') || 'None')}</p>
            </div>
            <div class="card" style="padding:14px;">
              <div class="text-xs text-muted">UPLOADED QUALIFICATION CERTIFICATES</div>
              ${missingDocs ? '<p class="text-sm text-muted mt-1">No certificates uploaded.</p>' : t.documents.map((d, idx) => `
                <div class="flex-between" style="padding:7px 9px;border:1px solid var(--border);border-radius:7px;margin-top:8px;">
                  <div>
                    <strong class="text-sm">📄 ${UI.esc(d.name)}</strong>
                    <div class="text-xs text-muted">${UI.esc(d.type)} • ${UI.esc(d.size || '512 KB')}</div>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" data-adm-prev-doc="${idx}">Preview</button>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Verification Decision <span class="req">*</span></label>
              <select class="form-control" id="vf-status">
                <option value="Approved" ${t.verificationStatus === 'Approved' ? 'selected' : ''}>Approved</option>
                <option value="Further Verification Required" ${t.verificationStatus === 'Further Verification Required' ? 'selected' : ''}>Further Verification Required</option>
                <option value="Rejected" ${t.verificationStatus === 'Rejected' ? 'selected' : ''}>Rejected</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Current Status</label>
              <div style="padding-top:7px;">${UI.badge(t.verificationStatus)}</div>
            </div>
            <div class="form-group full">
              <label class="form-label">Administrator Verification Notes (Required for Reject / Further Verification Required)</label>
              <textarea class="form-control" id="vf-remarks" placeholder="Enter review notes...">${UI.esc(t.verificationRemarks || '')}</textarea>
            </div>
          </div>
        `,
        footerHtml: `
          <button class="btn btn-outline" id="vf-cancel">Cancel</button>
          <button class="btn btn-primary" id="vf-save">Submit Verification Decision</button>
        `
      });

      document.querySelectorAll('[data-adm-prev-doc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const doc = t.documents[Number(btn.dataset.admPrevDoc)];
          if (!doc) return;
          const errHost = document.getElementById('verify-modal-err');
          if (errHost) {
            errHost.innerHTML = `
              <div class="alert alert-info">
                <div>
                  <strong>Certificate Preview — ${UI.esc(doc.name)} (${UI.esc(doc.type)}):</strong>
                  <div class="text-sm mt-1">${UI.esc(doc.previewSummary || `Uploaded document for ${t.name}`)}</div>
                </div>
              </div>
            `;
          }
        });
      });

      document.getElementById('vf-cancel')?.addEventListener('click', () => UI.closeModal());
      document.getElementById('vf-save')?.addEventListener('click', () => {
        const res = Store.verifyTutor(
          tutorId,
          document.getElementById('vf-status').value,
          document.getElementById('vf-remarks').value
        );
        if (!res.ok) {
          document.getElementById('verify-modal-err').innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
        } else {
          UI.closeModal();
          UI.toast(`Tutor ${tutorId} marked as "${res.tutor.verificationStatus}".`);
          OTHS.App.renderCurrentView();
        }
      });
    },

    // ---------- FR-19: Manage Users by Administrator ----------
    renderUsers(container) {
      const { Store, UI } = OTHS;
      const q = this.userSearch.toLowerCase();
      const users = Store.data.users.filter((u) => {
        if (this.userRoleFilter !== 'All' && u.role !== this.userRoleFilter) return false;
        if (q && !(u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.userId.toLowerCase().includes(q))) {
          return false;
        }
        return true;
      });

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Manage Users (FR-19)</div>
              <div class="card-subtitle">Inspect profiles, update details, Suspend/Activate accounts (blocks login immediately), or Remove accounts</div>
            </div>
            <div class="flex-gap">
              <input class="form-control" id="adm-user-search" placeholder="Search name, email, ID..." value="${UI.esc(this.userSearch)}" style="width:220px;" />
              <select class="form-control" id="adm-user-role" style="width:140px;">
                ${['All', 'Student', 'Tutor', 'Admin'].map((r) => `<option value="${r}" ${this.userRoleFilter === r ? 'selected' : ''}>${r}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User ID</th>
                  <th>Name &amp; Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${users.map((u) => `
                  <tr>
                    <td class="mono"><strong>${UI.esc(u.userId)}</strong></td>
                    <td><strong>${UI.esc(u.name)}</strong><div class="text-xs text-muted">${UI.esc(u.email)}</div></td>
                    <td>${UI.esc(u.phone)}</td>
                    <td><span class="badge badge-primary">${UI.esc(u.role)}</span></td>
                    <td>${UI.esc(u.createdAt)}</td>
                    <td>${UI.badge(u.status)}</td>
                    <td>
                      <div class="flex-gap">
                        <button class="btn btn-outline btn-sm" data-inspect-user="${u.userId}">Inspect</button>
                        <button class="btn btn-outline btn-sm" data-edit-user="${u.userId}">Edit</button>
                        <button class="btn btn-sm ${u.status === 'Active' ? 'btn-warning' : 'btn-success'}" data-toggle-user="${u.userId}">
                          ${u.status === 'Active' ? 'Suspend' : 'Activate'}
                        </button>
                        <button class="btn btn-danger btn-sm" data-del-user="${u.userId}">Remove</button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById('adm-user-search')?.addEventListener('input', (e) => {
        this.userSearch = e.target.value;
        this.renderUsers(container);
      });
      document.getElementById('adm-user-role')?.addEventListener('change', (e) => {
        this.userRoleFilter = e.target.value;
        this.renderUsers(container);
      });
      container.querySelectorAll('[data-inspect-user]').forEach((btn) => {
        btn.addEventListener('click', () => this.openInspectUserModal(btn.dataset.inspectUser));
      });
      container.querySelectorAll('[data-edit-user]').forEach((btn) => {
        btn.addEventListener('click', () => this.openEditUserModal(btn.dataset.editUser));
      });
      container.querySelectorAll('[data-toggle-user]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = Store.adminToggleUserStatus(btn.dataset.toggleUser);
          if (!res.ok) UI.toast(res.error, 'danger');
          else {
            UI.toast(`Account ${res.user.userId} is now ${res.user.status}.`);
            this.renderUsers(container);
          }
        });
      });
      container.querySelectorAll('[data-del-user]').forEach((btn) => {
        btn.addEventListener('click', () => this.openDeleteUserModal(btn.dataset.delUser));
      });
    },

    openInspectUserModal(userId) {
      const { Store, UI } = OTHS;
      const u = Store.getUserById(userId);
      if (!u) return;
      const t = u.role === 'Tutor' ? Store.getTutorById(userId) : null;
      const userBookings = Store.data.bookings.filter((b) => b.studentId === userId || b.tutorId === userId);

      UI.openModal({
        title: `Inspect User Profile — ${UI.esc(u.name)} (${u.userId})`,
        bodyHtml: `
          <div class="flex-between mb-2">
            <div>
              <strong>${UI.esc(u.name)}</strong> <span class="badge badge-primary">${u.role}</span> ${UI.badge(u.status)}
              <div class="text-xs text-muted mt-1">${UI.esc(u.email)} • ${UI.esc(u.phone)} • ${UI.esc(u.location || 'No location')}</div>
            </div>
            <div class="text-xs text-muted">Joined ${u.createdAt}</div>
          </div>
          ${u.role === 'Student' ? `
            <div class="card" style="padding:14px;">
              <p class="text-sm"><strong>Education Level:</strong> ${UI.esc(u.educationLevel || '—')}</p>
              <p class="text-sm mt-1"><strong>Preferred Mode:</strong> ${UI.esc(u.preferredMode || '—')}</p>
              <p class="text-sm mt-1"><strong>Subjects:</strong> ${UI.esc((u.subjects || []).join(', ') || '—')}</p>
              <p class="text-sm mt-1"><strong>Learning Requirements:</strong> ${UI.esc(u.learningRequirements || '—')}</p>
            </div>
          ` : ''}
          ${t ? `
            <div class="card" style="padding:14px;">
              <p class="text-sm"><strong>Verification Status:</strong> ${UI.badge(t.verificationStatus)}</p>
              <p class="text-sm mt-1"><strong>Qualifications:</strong> ${UI.esc(t.qualifications || '—')}</p>
              <p class="text-sm mt-1"><strong>Experience &amp; Fee:</strong> ${t.experienceYears} yrs • ₹${t.hourlyFee}/hr (${t.teachingMode})</p>
              <p class="text-sm mt-1"><strong>Subjects:</strong> ${UI.esc(t.subjects.join(', ') || '—')}</p>
              <p class="text-sm mt-1"><strong>Rating:</strong> ${UI.stars(t.averageRating, t.reviewCount)}</p>
              <p class="text-sm mt-1"><strong>Documents:</strong> ${t.documents.length} uploaded</p>
            </div>
          ` : ''}
          <p class="text-xs text-muted mt-2">Total linked bookings/sessions: <strong>${userBookings.length}</strong></p>
        `,
        footerHtml: '<button class="btn btn-primary" id="ins-close">Close</button>'
      });
      document.getElementById('ins-close')?.addEventListener('click', () => UI.closeModal());
    },

    openEditUserModal(userId) {
      const { Store, UI } = OTHS;
      const u = Store.getUserById(userId);
      if (!u) return;
      UI.openModal({
        title: `Edit User — ${u.userId}`,
        bodyHtml: `
          <div id="edit-u-err"></div>
          <div class="form-grid">
            <div class="form-group full">
              <label class="form-label">Full Name <span class="req">*</span></label>
              <input class="form-control" id="eu-name" value="${UI.esc(u.name)}" />
            </div>
            <div class="form-group">
              <label class="form-label">Email <span class="req">*</span></label>
              <input class="form-control" id="eu-email" value="${UI.esc(u.email)}" />
            </div>
            <div class="form-group">
              <label class="form-label">Phone <span class="req">*</span></label>
              <input class="form-control" id="eu-phone" value="${UI.esc(u.phone)}" />
            </div>
            <div class="form-group full">
              <label class="form-label">Account Status</label>
              <select class="form-control" id="eu-status">
                <option value="Active" ${u.status === 'Active' ? 'selected' : ''}>Active</option>
                <option value="Suspended" ${u.status === 'Suspended' ? 'selected' : ''}>Suspended</option>
              </select>
            </div>
          </div>
        `,
        footerHtml: `
          <button class="btn btn-outline" id="eu-cancel">Cancel</button>
          <button class="btn btn-primary" id="eu-save">Save Changes</button>
        `
      });
      document.getElementById('eu-cancel')?.addEventListener('click', () => UI.closeModal());
      document.getElementById('eu-save')?.addEventListener('click', () => {
        const res = Store.adminUpdateUser(userId, {
          name: document.getElementById('eu-name').value,
          email: document.getElementById('eu-email').value,
          phone: document.getElementById('eu-phone').value,
          status: document.getElementById('eu-status').value
        });
        if (!res.ok) {
          document.getElementById('edit-u-err').innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
        } else {
          UI.closeModal();
          UI.toast(`User ${userId} updated.`);
          OTHS.App.renderCurrentView();
        }
      });
    },

    openDeleteUserModal(userId) {
      const { Store, UI } = OTHS;
      const u = Store.getUserById(userId);
      if (!u) return;
      UI.openModal({
        title: `Remove Account — ${u.userId}`,
        bodyHtml: `<div class="alert alert-danger">Permanently remove <strong>${UI.esc(u.name)}</strong> (${UI.esc(u.role)}) from the platform?</div>`,
        footerHtml: `
          <button class="btn btn-outline" id="du-cancel">Cancel</button>
          <button class="btn btn-danger" id="du-confirm">Remove Account</button>
        `
      });
      document.getElementById('du-cancel')?.addEventListener('click', () => UI.closeModal());
      document.getElementById('du-confirm')?.addEventListener('click', () => {
        const res = Store.adminDeleteUser(userId);
        UI.closeModal();
        if (!res.ok) UI.toast(res.error, 'danger');
        else {
          UI.toast(`Account ${userId} removed.`, 'warning');
          OTHS.App.renderCurrentView();
        }
      });
    },

    // ---------- FR-14: All Platform Bookings & Payment Records ----------
    renderBookingsAndPayments(container) {
      const { Store, UI } = OTHS;
      container.innerHTML = `
        <div class="card mb-2">
          <div class="card-header">
            <div>
              <div class="card-title">All Platform Bookings &amp; Sessions (${Store.data.bookings.length})</div>
              <div class="card-subtitle">Data Store D3: Hiring / Booking Database</div>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Booking ID</th><th>Student</th><th>Tutor</th><th>Subject &amp; Schedule</th><th>Amount &amp; Pay</th><th>Session</th><th>Admin Action</th></tr></thead>
              <tbody>
                ${Store.data.bookings.map((b) => {
                  const stu = Store.getUserById(b.studentId);
                  const tut = Store.getTutorById(b.tutorId);
                  return `<tr>
                    <td class="mono">${UI.esc(b.bookingId)}</td>
                    <td>${UI.esc(stu?.name || b.studentId)}</td>
                    <td>${UI.esc(tut?.name || b.tutorId)}</td>
                    <td><strong>${UI.esc(b.subject)}</strong><div class="text-xs text-muted">${b.date} ${b.startTime}–${b.endTime} (${b.durationHours || 1}h)</div></td>
                    <td>${UI.currency(b.amount)} ${UI.badge(b.paymentStatus)}</td>
                    <td>${UI.badge(b.sessionStatus)}</td>
                    <td>
                      ${b.sessionStatus === 'Scheduled' ? `
                        <button class="btn btn-success btn-sm" data-adm-complete="${b.bookingId}">Complete</button>
                        <button class="btn btn-danger btn-sm" data-adm-cancel="${b.bookingId}">Cancel</button>
                      ` : '<span class="text-xs text-muted">—</span>'}
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Platform Payment Records (FR-14) — ${Store.data.payments.length} Transactions</div>
              <div class="card-subtitle">Transaction ID, Student ID, Booking ID, Amount, Date &amp; Status (raw card numbers/CVV are never stored)</div>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Transaction ID</th><th>Student ID</th><th>Booking ID</th><th>Method &amp; Masked Ref</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>
                ${Store.data.payments.map((p) => {
                  const stu = Store.getUserById(p.studentId);
                  return `<tr>
                    <td class="mono"><strong>${UI.esc(p.transactionId)}</strong><div class="text-xs text-muted">${UI.esc(p.paymentId)}</div></td>
                    <td class="mono">${UI.esc(p.studentId)}<div class="text-xs text-muted">${UI.esc(stu?.name || '')}</div></td>
                    <td class="mono">${UI.esc(p.bookingId)}</td>
                    <td><strong>${UI.esc(p.paymentMethod)}</strong><div class="text-xs text-muted">${UI.esc(p.reference)}</div></td>
                    <td><strong>${UI.currency(p.amount)}</strong></td>
                    <td>${p.date}</td>
                    <td>${UI.badge(p.status)}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelectorAll('[data-adm-complete]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = Store.updateSessionStatus(btn.dataset.admComplete, 'Completed', 'Marked completed by Admin');
          if (res.ok) {
            UI.toast(`Booking ${btn.dataset.admComplete} marked Completed.`);
            this.renderBookingsAndPayments(container);
          }
        });
      });
      container.querySelectorAll('[data-adm-cancel]').forEach((btn) => {
        btn.addEventListener('click', () => OTHS.StudentView.openCancelModal(btn.dataset.admCancel));
      });
    },

    // ---------- FR-18: Complaint Resolution ----------
    renderComplaints(container) {
      const { Store, UI } = OTHS;
      const list = Store.data.complaints;

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Complaint Management (FR-18) — ${list.length} Total</div>
              <div class="card-subtitle">View complaints, update status (Open / In Progress / Resolved), and respond</div>
            </div>
          </div>
          ${list.length === 0 ? '<div class="empty-state"><h4>No Complaints Recorded</h4></div>' : `
            <div class="table-wrap">
              <table>
                <thead><tr><th>Complaint ID</th><th>Submitted By</th><th>Type &amp; Ref</th><th>Description &amp; Admin Response</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  ${list.map((c) => {
                    const u = Store.getUserById(c.userId);
                    return `<tr>
                      <td class="mono"><strong>${UI.esc(c.complaintId)}</strong></td>
                      <td><strong>${UI.esc(u?.name || c.userId)}</strong><div class="text-xs text-muted">${UI.esc(c.userRole)} • ${UI.esc(c.userId)}</div></td>
                      <td><strong>${UI.esc(c.complaintType)}</strong><div class="text-xs mono text-muted">${UI.esc(c.attachmentRef || 'None')}</div></td>
                      <td style="max-width:300px;">
                        <div class="text-sm">${UI.esc(c.description)}</div>
                        ${c.resolution ? `<div class="text-xs mt-1" style="color:var(--success);"><strong>Response:</strong> ${UI.esc(c.resolution)}</div>` : ''}
                      </td>
                      <td>${c.date}</td>
                      <td>${UI.badge(c.status)}</td>
                      <td><button class="btn btn-primary btn-sm" data-resolve-cmp="${c.complaintId}">Respond</button></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;

      container.querySelectorAll('[data-resolve-cmp]').forEach((btn) => {
        btn.addEventListener('click', () => this.openComplaintModal(btn.dataset.resolveCmp));
      });
    },

    openComplaintModal(complaintId) {
      const { Store, UI } = OTHS;
      const c = Store.data.complaints.find((x) => x.complaintId === complaintId);
      if (!c) return;
      UI.openModal({
        title: `Update Complaint ${c.complaintId} (FR-18)`,
        bodyHtml: `
          <div id="cmp-adm-err"></div>
          <p class="text-sm mb-2"><strong>${UI.esc(c.complaintType)}:</strong> ${UI.esc(c.description)}</p>
          ${c.attachmentRef ? `<p class="text-xs text-muted mb-2">Reference / Attachment: <span class="mono">${UI.esc(c.attachmentRef)}</span></p>` : ''}
          <div class="form-group mb-2">
            <label class="form-label">Status <span class="req">*</span></label>
            <select class="form-control" id="ac-status">
              ${['Open', 'In Progress', 'Resolved'].map((s) => `<option value="${s}" ${c.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Administrator Response / Resolution (Required when Resolved)</label>
            <textarea class="form-control" id="ac-res" placeholder="Enter investigation response and resolution...">${UI.esc(c.resolution || '')}</textarea>
          </div>
        `,
        footerHtml: `
          <button class="btn btn-outline" id="ac-cancel">Cancel</button>
          <button class="btn btn-primary" id="ac-save">Save Update</button>
        `
      });
      document.getElementById('ac-cancel')?.addEventListener('click', () => UI.closeModal());
      document.getElementById('ac-save')?.addEventListener('click', () => {
        const res = Store.updateComplaintStatus(
          complaintId,
          document.getElementById('ac-status').value,
          document.getElementById('ac-res').value
        );
        if (!res.ok) {
          document.getElementById('cmp-adm-err').innerHTML = `<div class="alert alert-danger">${UI.esc(res.error)}</div>`;
        } else {
          UI.closeModal();
          UI.toast(`Complaint ${complaintId} updated to "${res.complaint.status}".`);
          OTHS.App.renderCurrentView();
        }
      });
    },

    // ---------- FR-20: Generate Reports ----------
    renderReports(container) {
      const { Store, UI } = OTHS;
      const cfg = this.reportConfig;
      const statusOptions = REPORT_STATUS_OPTIONS[cfg.type] || ['All'];
      if (!statusOptions.includes(cfg.status)) cfg.status = 'All';

      let errMsg = '';
      if (cfg.startDate && cfg.endDate && cfg.startDate > cfg.endDate) {
        errMsg = 'Invalid Date Range: Start Date cannot be later than End Date.';
      }

      const inRange = (dt) => {
        if (!dt) return true;
        if (cfg.startDate && dt < cfg.startDate) return false;
        if (cfg.endDate && dt > cfg.endDate) return false;
        return true;
      };

      let headers = [];
      let rows = [];
      let summaryMetrics = [];
      let chartGroups = {};

      if (!errMsg) {
        const d = Store.data;
        if (cfg.type === 'Registered Users') {
          let list = d.users.filter((u) => inRange(u.createdAt));
          if (cfg.status !== 'All') list = list.filter((u) => u.status === cfg.status);
          headers = ['User ID', 'Name', 'Email', 'Role', 'Status', 'Created Date'];
          rows = list.map((u) => [u.userId, u.name, u.email, u.role, u.status, u.createdAt]);
          summaryMetrics = [
            { label: 'Matched Users', value: list.length },
            { label: 'Students', value: list.filter((u) => u.role === 'Student').length },
            { label: 'Tutors', value: list.filter((u) => u.role === 'Tutor').length },
            { label: 'Active Accounts', value: list.filter((u) => u.status === 'Active').length }
          ];
          list.forEach((u) => { chartGroups[u.role] = (chartGroups[u.role] || 0) + 1; });
        } else if (cfg.type === 'Tutors') {
          let list = d.tutors.filter((t) => {
            const u = Store.getUserById(t.tutorId);
            return inRange(u?.createdAt);
          });
          if (cfg.status !== 'All') list = list.filter((t) => t.verificationStatus === cfg.status);
          headers = ['Tutor ID', 'Name', 'Subjects', 'Exp (Yrs)', 'Fee (₹/hr)', 'Rating', 'Verification Status'];
          rows = list.map((t) => [t.tutorId, t.name, t.subjects.join('; '), t.experienceYears, t.hourlyFee, t.averageRating, t.verificationStatus]);
          summaryMetrics = [
            { label: 'Matched Tutors', value: list.length },
            { label: 'Approved', value: list.filter((t) => t.verificationStatus === 'Approved').length },
            { label: 'Pending / Review', value: list.filter((t) => t.verificationStatus === 'Pending Verification' || t.verificationStatus === 'Further Verification Required').length },
            { label: 'Avg Hourly Fee', value: list.length ? UI.currency(list.reduce((a, t) => a + t.hourlyFee, 0) / list.length) : '₹0.00' }
          ];
          list.forEach((t) => { chartGroups[t.verificationStatus] = (chartGroups[t.verificationStatus] || 0) + 1; });
        } else if (cfg.type === 'Bookings') {
          let list = d.bookings.filter((b) => inRange(b.date));
          if (cfg.status !== 'All') list = list.filter((b) => b.sessionStatus === cfg.status);
          headers = ['Booking ID', 'Student ID', 'Tutor ID', 'Subject', 'Date', 'Duration (h)', 'Mode', 'Amount (₹)', 'Payment', 'Session Status'];
          rows = list.map((b) => [b.bookingId, b.studentId, b.tutorId, b.subject, b.date, b.durationHours || 1, b.teachingMode, b.amount.toFixed(2), b.paymentStatus, b.sessionStatus]);
          summaryMetrics = [
            { label: 'Matched Bookings', value: list.length },
            { label: 'Scheduled', value: list.filter((b) => b.sessionStatus === 'Scheduled').length },
            { label: 'Completed', value: list.filter((b) => b.sessionStatus === 'Completed').length },
            { label: 'Total Value', value: UI.currency(list.reduce((a, b) => a + b.amount, 0)) }
          ];
          list.forEach((b) => { chartGroups[b.sessionStatus] = (chartGroups[b.sessionStatus] || 0) + 1; });
        } else if (cfg.type === 'Payments') {
          let list = d.payments.filter((p) => inRange(p.date));
          if (cfg.status !== 'All') list = list.filter((p) => p.status === cfg.status);
          headers = ['Transaction ID', 'Student ID', 'Booking ID', 'Method', 'Date', 'Amount (₹)', 'Status'];
          rows = list.map((p) => [p.transactionId, p.studentId, p.bookingId, p.paymentMethod, p.date, p.amount.toFixed(2), p.status]);
          const okSum = list.filter((p) => p.status === 'Success').reduce((a, p) => a + p.amount, 0);
          summaryMetrics = [
            { label: 'Transactions', value: list.length },
            { label: 'Successful', value: list.filter((p) => p.status === 'Success').length },
            { label: 'Failed', value: list.filter((p) => p.status === 'Failed').length },
            { label: 'Collected Revenue', value: UI.currency(okSum) }
          ];
          list.forEach((p) => { chartGroups[p.paymentMethod] = (chartGroups[p.paymentMethod] || 0) + 1; });
        } else if (cfg.type === 'Reviews') {
          let list = d.reviews.filter((r) => inRange(r.date));
          if (cfg.status === '5 Stars') list = list.filter((r) => r.rating >= 5);
          else if (cfg.status === '4+ Stars') list = list.filter((r) => r.rating >= 4);
          else if (cfg.status === 'Below 4 Stars') list = list.filter((r) => r.rating < 4);
          headers = ['Review ID', 'Session ID', 'Student ID', 'Tutor ID', 'Rating', 'Date', 'Comment'];
          rows = list.map((r) => [r.reviewId, r.bookingId, r.studentId, r.tutorId, r.rating, r.date, r.comment]);
          const avg = list.length ? (list.reduce((a, r) => a + r.rating, 0) / list.length).toFixed(2) : '0.00';
          summaryMetrics = [
            { label: 'Matched Reviews', value: list.length },
            { label: 'Average Rating', value: `${avg} / 5` },
            { label: '5-Star Reviews', value: list.filter((r) => r.rating >= 5).length },
            { label: 'Tutors Rated', value: new Set(list.map((r) => r.tutorId)).size }
          ];
          list.forEach((r) => {
            const k = `${Math.floor(r.rating)} Star(s)`;
            chartGroups[k] = (chartGroups[k] || 0) + 1;
          });
        } else if (cfg.type === 'Complaints') {
          let list = d.complaints.filter((c) => inRange(c.date));
          if (cfg.status !== 'All') list = list.filter((c) => c.status === cfg.status);
          headers = ['Complaint ID', 'User ID', 'Role', 'Type', 'Ref', 'Date', 'Status', 'Response'];
          rows = list.map((c) => [c.complaintId, c.userId, c.userRole, c.complaintType, c.attachmentRef || '—', c.date, c.status, c.resolution || '—']);
          summaryMetrics = [
            { label: 'Matched Complaints', value: list.length },
            { label: 'Open', value: list.filter((c) => c.status === 'Open').length },
            { label: 'In Progress', value: list.filter((c) => c.status === 'In Progress').length },
            { label: 'Resolved', value: list.filter((c) => c.status === 'Resolved').length }
          ];
          list.forEach((c) => { chartGroups[c.status] = (chartGroups[c.status] || 0) + 1; });
        }
      }

      const maxBar = Math.max(1, ...Object.values(chartGroups));

      container.innerHTML = `
        <div class="card mb-2 no-print">
          <div class="card-header">
            <div>
              <div class="card-title">Generate System Reports (FR-20)</div>
              <div class="card-subtitle">Filter by Report Type, Date Range, and Status — view tables or export CSV</div>
            </div>
            <div class="flex-gap">
              <button class="btn btn-outline btn-sm" id="rep-export-csv" ${errMsg || rows.length === 0 ? 'disabled' : ''}>Export CSV</button>
              <button class="btn btn-outline btn-sm" id="rep-print" ${errMsg || rows.length === 0 ? 'disabled' : ''}>Print Report</button>
            </div>
          </div>

          <form id="report-filter-form" class="form-grid">
            <div class="form-group">
              <label class="form-label">Report Type <span class="req">*</span></label>
              <select class="form-control" id="rep-type">
                ${Object.keys(REPORT_STATUS_OPTIONS)
                  .map((t) => `<option value="${t}" ${cfg.type === t ? 'selected' : ''}>${t}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Status Filter</label>
              <select class="form-control" id="rep-status">
                ${statusOptions.map((st) => `<option value="${st}" ${cfg.status === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Start Date</label>
              <input type="date" class="form-control" id="rep-start" value="${cfg.startDate}" />
            </div>
            <div class="form-group">
              <label class="form-label">End Date</label>
              <div class="flex-gap">
                <input type="date" class="form-control" id="rep-end" value="${cfg.endDate}" style="flex:1;" />
                <button type="submit" class="btn btn-primary">Generate</button>
              </div>
            </div>
          </form>
        </div>

        ${errMsg ? `<div class="alert alert-danger"><strong>Filter Error:</strong> ${UI.esc(errMsg)}</div>` : rows.length === 0 ? `
          <div class="alert alert-danger" role="alert">
            <strong>No Relevant Data Available:</strong> No <strong>${UI.esc(cfg.type)}</strong> records match Status "<strong>${UI.esc(cfg.status)}</strong>" between ${UI.esc(cfg.startDate || 'start')} and ${UI.esc(cfg.endDate || 'end')}.
          </div>
        ` : `
          <div class="kpi-grid">
            ${summaryMetrics.map((m) => `
              <div class="kpi-card">
                <div>
                  <div class="kpi-label">${UI.esc(m.label)}</div>
                  <div class="kpi-value">${UI.esc(m.value)}</div>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="card mb-2">
            <div class="card-header">
              <div class="card-title">${UI.esc(cfg.type)} Breakdown (${cfg.status} • ${cfg.startDate} to ${cfg.endDate})</div>
            </div>
            <div class="bar-chart">
              ${Object.entries(chartGroups).map(([label, count]) => `
                <div class="bar-row">
                  <strong>${UI.esc(label)}</strong>
                  <div class="bar-track"><div class="bar-fill" style="width:${Math.round((count / maxBar) * 100)}%;"></div></div>
                  <span class="mono">${count}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div class="card-title">${UI.esc(cfg.type)} Report Table (${rows.length} record${rows.length === 1 ? '' : 's'})</div>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr>${headers.map((h) => `<th>${UI.esc(h)}</th>`).join('')}</tr></thead>
                <tbody>
                  ${rows.map((r) => `<tr>${r.map((c) => `<td>${UI.esc(c)}</td>`).join('')}</tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `}
      `;

      document.getElementById('rep-type')?.addEventListener('change', (e) => {
        this.reportConfig.type = e.target.value;
        this.reportConfig.status = 'All';
        this.renderReports(container);
      });

      document.getElementById('report-filter-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        this.reportConfig = {
          type: document.getElementById('rep-type').value,
          status: document.getElementById('rep-status').value,
          startDate: document.getElementById('rep-start').value,
          endDate: document.getElementById('rep-end').value
        };
        this.renderReports(container);
      });

      document.getElementById('rep-export-csv')?.addEventListener('click', () => {
        UI.downloadCSV(`oths_${cfg.type.toLowerCase().replace(/\s+/g, '_')}_report_${cfg.startDate}_to_${cfg.endDate}.csv`, headers, rows);
        UI.toast(`${cfg.type} report exported to CSV.`);
      });

      document.getElementById('rep-print')?.addEventListener('click', () => window.print());
    }
  };

  OTHS.AdminView = AdminView;
})(window);
