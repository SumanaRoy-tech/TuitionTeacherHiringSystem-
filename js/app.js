(function (global) {
  'use strict';

  const OTHS = (global.OTHS = global.OTHS || {});

  const NAV_BY_ROLE = {
    Student: [
      { id: 'overview', label: 'Student Dashboard', icon: 'home' },
      { id: 'search', label: 'Search Tutors', icon: 'search' },
      { id: 'tutor-detail', label: 'Tutor Profile & Booking', icon: 'user' },
      { id: 'requests', label: 'Hiring Requests', icon: 'send' },
      { id: 'bookings', label: 'Manage Bookings', icon: 'calendar' },
      { id: 'sessions', label: 'Sessions Tracker', icon: 'clock' },
      { id: 'payments', label: 'Payments & History', icon: 'credit' },
      { id: 'payment-receipt', label: 'Payment Confirmation', icon: 'shield' },
      { id: 'reviews', label: 'Ratings & Reviews', icon: 'star' },
      { id: 'profile', label: 'My Profile', icon: 'user' },
      { id: 'complaints', label: 'Complaints', icon: 'alert' }
    ],
    Tutor: [
      { id: 'overview', label: 'Tutor Dashboard', icon: 'home', topTitle: 'Tutor Dashboard — Availability & Requests' },
      { id: 'requests', label: 'Hiring Requests', icon: 'send' },
      { id: 'bookings', label: 'Manage Bookings', icon: 'calendar' },
      { id: 'sessions', label: 'Sessions Tracker', icon: 'clock' },
      { id: 'profile', label: 'Profile & Availability', icon: 'user' },
      { id: 'earnings', label: 'Earnings & Payments', icon: 'credit' },
      { id: 'reviews', label: 'Ratings & Reviews', icon: 'star' },
      { id: 'complaints', label: 'Complaints', icon: 'alert' }
    ],
    Admin: [
      { id: 'overview', label: 'Admin Dashboard', icon: 'home', topTitle: 'Administrator Dashboard — Verification & Reports' },
      { id: 'verification', label: 'Tutor Verification', icon: 'shield' },
      { id: 'users', label: 'Manage Users', icon: 'users' },
      { id: 'bookings', label: 'Bookings & Payments', icon: 'calendar' },
      { id: 'complaints', label: 'Complaints Center', icon: 'alert' },
      { id: 'reports', label: 'System Reports', icon: 'chart' }
    ]
  };

  const App = {
    currentSection: 'overview',
    notifOpen: false,
    mobileSidebarOpen: false,

    init() {
      OTHS.Store.init();
      this.render();
    },

    onLoginSuccess() {
      this.currentSection = 'overview';
      this.notifOpen = false;
      this.render();
    },

    isSectionAllowed(role, sectionId) {
      if (sectionId === 'architecture') return true;
      const list = NAV_BY_ROLE[role] || [];
      return list.some((item) => item.id === sectionId);
    },

    navigate(sectionId) {
      const user = OTHS.Store.getCurrentUser();
      if (!user) return;
      if (!this.isSectionAllowed(user.role, sectionId)) {
        OTHS.UI.toast('Access Denied: Your role cannot access that route.', 'danger');
        this.currentSection = 'overview';
      } else {
        this.currentSection = sectionId;
      }
      this.mobileSidebarOpen = false;
      this.notifOpen = false;
      this.render();
    },

    renderCurrentView() {
      this.render();
    },

    getNavBadgeCount(role, sectionId, user) {
      const d = OTHS.Store.data;
      if (role === 'Student') {
        if (sectionId === 'payments') {
          return d.bookings.filter((b) => b.studentId === user.userId && b.paymentStatus === 'Unpaid' && b.sessionStatus !== 'Cancelled').length;
        }
        if (sectionId === 'reviews') {
          return d.bookings.filter((b) => b.studentId === user.userId && b.sessionStatus === 'Completed' && !d.reviews.some((r) => r.bookingId === b.bookingId)).length;
        }
      } else if (role === 'Tutor') {
        if (sectionId === 'requests') {
          return d.hiringRequests.filter((r) => r.tutorId === user.userId && r.status === 'Pending').length;
        }
      } else if (role === 'Admin') {
        if (sectionId === 'verification') {
          return d.tutors.filter((t) => t.verificationStatus === 'Pending Verification' || t.verificationStatus === 'Further Verification Required').length;
        }
        if (sectionId === 'complaints') {
          return d.complaints.filter((c) => c.status === 'Open' || c.status === 'In Progress').length;
        }
      }
      return 0;
    },

    render() {
      const root = document.getElementById('app-root');
      if (!root) return;
      const user = OTHS.Store.getCurrentUser();

      if (!user || user.status !== 'Active') {
        if (user && user.status !== 'Active') {
          OTHS.Store.setCurrentUser(null);
        }
        OTHS.AuthView.render(root);
        return;
      }

      if (!this.isSectionAllowed(user.role, this.currentSection)) {
        this.currentSection = 'overview';
      }

      const { Store, UI } = OTHS;
      const navItems = NAV_BY_ROLE[user.role] || [];
      const unreadCount = Store.getUnreadCount(user.userId);
      const activeUsers = Store.data.users.filter((u) => u.status === 'Active');

      const activeNav =
        this.currentSection === 'architecture'
          ? { label: 'System Architecture (DFD & Data Dictionary)' }
          : navItems.find((n) => n.id === this.currentSection) || navItems[0];

      root.innerHTML = `
        <div class="app-shell">
          <aside class="sidebar ${this.mobileSidebarOpen ? 'open' : ''}" id="app-sidebar">
            <div class="sidebar-brand">
              <div class="brand-logo">OT</div>
              <div>
                <div class="brand-title">OTHS</div>
                <div class="brand-sub">${UI.esc(user.role)} Portal</div>
              </div>
            </div>

            <nav class="sidebar-nav">
              <div class="nav-section-label">${UI.esc(user.role)} Workspace</div>
              ${navItems.map((item) => {
                const cnt = this.getNavBadgeCount(user.role, item.id, user);
                return `
                  <button class="nav-item ${this.currentSection === item.id ? 'active' : ''}" data-nav="${item.id}">
                    ${UI.icon(item.icon)}
                    <span>${UI.esc(item.label)}</span>
                    ${cnt > 0 ? `<span class="nav-badge ${item.id === 'verification' || item.id === 'complaints' ? 'warning' : ''}">${cnt}</span>` : ''}
                  </button>
                `;
              }).join('')}

              <div class="nav-section-label">System Reference</div>
              <button class="nav-item ${this.currentSection === 'architecture' ? 'active' : ''}" data-nav="architecture">
                ${UI.icon('diagram')}
                <span>DFD &amp; Data Dictionary</span>
              </button>
            </nav>

            <div class="sidebar-footer">
              <div class="user-chip">
                <div class="avatar">${UI.initials(user.name)}</div>
                <div style="min-width:0;">
                  <div style="color:#fff;font-size:0.86rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${UI.esc(user.name)}</div>
                  <div style="color:#94a3b8;font-size:0.74rem;" class="mono">${UI.esc(user.userId)} • ${UI.esc(user.role)}</div>
                </div>
              </div>
              <button class="btn btn-outline btn-sm" id="logout-btn" style="width:100%;background:rgba(255,255,255,0.06);color:#e2e8f0;border-color:rgba(255,255,255,0.16);">
                ${UI.icon('logout')} Sign Out
              </button>
            </div>
          </aside>

          <div class="main-area">
            <header class="topbar">
              <div class="topbar-left">
                <button class="mobile-menu-btn" id="mobile-menu-toggle" aria-label="Toggle menu">${UI.icon('menu')}</button>
                <div class="topbar-title">${UI.esc(activeNav?.topTitle || activeNav?.label || 'Dashboard')}</div>
              </div>

              <div class="topbar-actions">
                <div class="role-switcher" title="Quickly switch active demo accounts across roles">
                  <span class="text-xs text-muted" style="padding-left:6px;font-weight:600;">Demo Switch:</span>
                  <select id="quick-user-switcher" aria-label="Switch demo account">
                    ${activeUsers.map((u) => `
                      <option value="${u.userId}" ${u.userId === user.userId ? 'selected' : ''}>
                        [${u.role}] ${UI.esc(u.name)}
                      </option>
                    `).join('')}
                  </select>
                </div>

                <button class="icon-btn" id="notif-bell-btn" aria-label="Notifications" title="Notifications (FR-17)">
                  ${UI.icon('bell')}
                  ${unreadCount > 0 ? `<span class="notif-dot">${unreadCount}</span>` : ''}
                </button>
              </div>
            </header>

            <main class="content-wrap" id="view-content"></main>
          </div>
        </div>

        ${this.notifOpen ? this.renderNotificationDrawer(user) : ''}
      `;

      const contentEl = document.getElementById('view-content');
      if (this.currentSection === 'architecture') {
        OTHS.ArchitectureView.render(contentEl);
      } else if (user.role === 'Student') {
        OTHS.StudentView.render(this.currentSection, contentEl);
      } else if (user.role === 'Tutor') {
        OTHS.TutorView.render(this.currentSection, contentEl);
      } else if (user.role === 'Admin') {
        OTHS.AdminView.render(this.currentSection, contentEl);
      }

      this.bindShellEvents(user);
    },

    renderNotificationDrawer(user) {
      const { Store, UI } = OTHS;
      const list = Store.getUserNotifications(user.userId);
      const unread = list.filter((n) => !n.read).length;

      return `
        <div class="notif-drawer" id="notif-drawer">
          <div class="modal-header" style="padding:14px 16px;">
            <div>
              <strong style="font-size:0.95rem;">Notifications (FR-17) • ${unread} unread</strong>
            </div>
            <div class="flex-gap">
              ${unread > 0 ? '<button class="btn btn-ghost btn-sm" id="mark-all-read-btn">Mark all read</button>' : ''}
              <button class="btn btn-ghost btn-sm" id="close-notif-btn">✕</button>
            </div>
          </div>
          <div style="overflow-y:auto;flex:1;">
            ${list.length === 0 ? '<div class="empty-state"><p>No notifications yet.</p></div>' : list.map((n) => `
              <div class="notif-item ${n.read ? '' : 'unread'}" data-read-ntf="${n.notificationId}">
                <div class="flex-between">
                  <strong class="text-sm">${UI.esc(n.title)}</strong>
                  <span class="text-xs text-muted">${UI.esc(n.date)}</span>
                </div>
                <p class="text-xs text-muted mt-1">${UI.esc(n.message)}</p>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    },

    bindShellEvents(user) {
      const { Store, UI } = OTHS;

      document.querySelectorAll('[data-nav]').forEach((btn) => {
        btn.addEventListener('click', () => this.navigate(btn.dataset.nav));
      });

      document.getElementById('logout-btn')?.addEventListener('click', () => {
        Store.setCurrentUser(null);
        UI.toast('Signed out successfully.', 'success');
        this.render();
      });

      document.getElementById('quick-user-switcher')?.addEventListener('change', (e) => {
        const nextUid = e.target.value;
        const nextUser = Store.getUserById(nextUid);
        if (nextUser) {
          Store.setCurrentUser(nextUid);
          this.currentSection = 'overview';
          this.notifOpen = false;
          UI.toast(`Switched to ${nextUser.name} (${nextUser.role})`);
          this.render();
        }
      });

      document.getElementById('mobile-menu-toggle')?.addEventListener('click', () => {
        this.mobileSidebarOpen = !this.mobileSidebarOpen;
        document.getElementById('app-sidebar')?.classList.toggle('open', this.mobileSidebarOpen);
      });

      document.getElementById('notif-bell-btn')?.addEventListener('click', () => {
        this.notifOpen = !this.notifOpen;
        this.render();
      });

      document.getElementById('close-notif-btn')?.addEventListener('click', () => {
        this.notifOpen = false;
        this.render();
      });

      document.getElementById('mark-all-read-btn')?.addEventListener('click', () => {
        Store.markAllNotificationsRead(user.userId);
        this.render();
      });

      document.querySelectorAll('[data-read-ntf]').forEach((el) => {
        el.addEventListener('click', () => {
          Store.markNotificationRead(el.dataset.readNtf);
          this.render();
        });
      });
    }
  };

  OTHS.App = App;

  document.addEventListener('DOMContentLoaded', () => {
    App.init();
  });
})(window);
