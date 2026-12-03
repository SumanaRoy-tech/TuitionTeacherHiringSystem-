(function (global) {
  'use strict';

  const OTHS = (global.OTHS = global.OTHS || {});

  const AuthView = {
    loginError: '',
    regError: '',

    render(container) {
      const { UI } = OTHS;
      container.innerHTML = `
        <div class="auth-dual-shell">
          <header class="auth-top-banner">
            <div class="flex-gap">
              <div class="brand-logo">OT</div>
              <div>
                <div class="brand-title" style="font-size:1.2rem;">Online Tutor Hiring System (OTHS)</div>
                <div class="brand-sub" style="color:#cbd5e1;">Verified Tutor Marketplace • Scheduling • Online Payments • Role-Based Portals</div>
              </div>
            </div>
            <div class="flex-gap">
              <button class="btn btn-outline btn-sm" id="auth-open-arch-btn" style="background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.28);">
                ${UI.icon('diagram')} DFD &amp; Data Dictionary
              </button>
              <button class="btn btn-ghost btn-sm" id="auth-reset-db-btn" style="color:#cbd5e1;">
                Reset Demo Data
              </button>
            </div>
          </header>

          <div class="auth-dual-container">
            <div class="auth-dual-grid">
              <!-- FR-2: User Login Panel -->
              <div class="card" style="padding:24px;display:flex;flex-direction:column;">
                <div class="card-header" style="margin-bottom:14px;">
                  <div>
                    <div class="card-title" style="font-size:1.12rem;">User Login (FR-2)</div>
                    <div class="card-subtitle">Sign in as Student, Tutor, or Administrator</div>
                  </div>
                  <span class="badge badge-primary">RBAC Protected</span>
                </div>

                ${this.loginError ? `<div class="alert alert-danger" role="alert"><strong>Login Error:</strong> ${UI.esc(this.loginError)}</div>` : ''}

                <form id="login-form" novalidate style="flex:1;display:flex;flex-direction:column;">
                  <div class="form-group mb-2">
                    <label class="form-label">Account Role</label>
                    <select class="form-control" id="login-role">
                      <option value="Any">Auto-Detect Role (Student / Tutor / Admin)</option>
                      <option value="Student">Student</option>
                      <option value="Tutor">Tutor</option>
                      <option value="Admin">Administrator</option>
                    </select>
                  </div>
                  <div class="form-group mb-2">
                    <label class="form-label">Email, Username, or Phone <span class="req">*</span></label>
                    <input type="text" class="form-control" id="login-identifier" placeholder="e.g. aarav.sharma@student.edu or aarav" autocomplete="username" />
                  </div>
                  <div class="form-group mb-2">
                    <label class="form-label">Password <span class="req">*</span></label>
                    <input type="password" class="form-control" id="login-password" placeholder="Enter your password" autocomplete="current-password" />
                  </div>
                  <button type="submit" class="btn btn-primary" style="width:100%;margin-top:auto;padding:11px;">
                    Sign In to Dashboard
                  </button>
                </form>
              </div>

              <!-- FR-1: New User Registration Panel -->
              <div class="card" style="padding:24px;display:flex;flex-direction:column;">
                <div class="card-header" style="margin-bottom:14px;">
                  <div>
                    <div class="card-title" style="font-size:1.12rem;">New User Registration (FR-1)</div>
                    <div class="card-subtitle">Create a Student or Tutor account with validation</div>
                  </div>
                  <span class="badge badge-info">Student / Tutor</span>
                </div>

                ${this.regError ? `<div class="alert alert-danger" role="alert"><strong>Registration Error:</strong> ${UI.esc(this.regError)}</div>` : ''}

                <form id="register-form" novalidate>
                  <div class="form-grid">
                    <div class="form-group full">
                      <label class="form-label">User Type <span class="req">*</span></label>
                      <select class="form-control" id="reg-role">
                        <option value="Student">Student (Search &amp; hire verified tutors)</option>
                        <option value="Tutor">Tutor (Offer tutoring — verified by Admin)</option>
                      </select>
                    </div>
                    <div class="form-group full">
                      <label class="form-label">Full Name <span class="req">*</span></label>
                      <input type="text" class="form-control" id="reg-name" placeholder="e.g. Riya Sengupta" />
                    </div>
                    <div class="form-group">
                      <label class="form-label">Email Address <span class="req">*</span></label>
                      <input type="email" class="form-control" id="reg-email" placeholder="riya@student.edu" />
                    </div>
                    <div class="form-group">
                      <label class="form-label">Phone Number <span class="req">*</span></label>
                      <input type="tel" class="form-control" id="reg-phone" placeholder="9876543219" />
                    </div>
                    <div class="form-group full">
                      <label class="form-label">Password <span class="req">*</span></label>
                      <input type="password" class="form-control" id="reg-password" placeholder="Min 8 chars, upper, lower, digit &amp; symbol" />
                      <div class="pw-meter"><div class="pw-meter-bar" id="reg-pw-bar"></div></div>
                      <div class="form-hint" id="reg-pw-hint">Must include uppercase, lowercase, number, and special character.</div>
                    </div>
                  </div>
                  <button type="submit" class="btn btn-accent" style="width:100%;margin-top:14px;padding:11px;">
                    Register &amp; Create Account
                  </button>
                </form>
              </div>
            </div>

            <!-- Quick Demo Login Bar -->
            <div class="card mt-3" style="padding:18px 22px;">
              <div class="flex-between">
                <div>
                  <div class="card-title text-sm">Quick Demo Login Bar (1-Click Role Simulation)</div>
                  <div class="text-xs text-muted">Pre-seeded roster: 1 Admin, 3 Verified Tutors, 1 Pending Tutor, 2 Students</div>
                </div>
                <span class="text-xs text-muted">Default Password: <span class="mono">Password@123</span> / Admin: <span class="mono">Admin@123</span></span>
              </div>
              <div class="demo-bar-grid">
                <button type="button" class="demo-btn" data-demo-email="aarav.sharma@student.edu" data-demo-pw="Password@123">
                  <strong>Student: Aarav Sharma</strong>
                  <span>Unpaid booking &amp; review ready</span>
                </button>
                <button type="button" class="demo-btn" data-demo-email="meera.k@student.edu" data-demo-pw="Password@123">
                  <strong>Student: Meera Krishnan</strong>
                  <span>Paid sessions &amp; complaint</span>
                </button>
                <button type="button" class="demo-btn" data-demo-email="priya.nair@tutors.org" data-demo-pw="Password@123">
                  <strong>Tutor (Verified): Dr. Priya</strong>
                  <span>₹450/hr • Slots &amp; pending req</span>
                </button>
                <button type="button" class="demo-btn" data-demo-email="arjun.d@tutors.org" data-demo-pw="Password@123">
                  <strong>Tutor (Verified): Arjun</strong>
                  <span>₹500/hr • Pending REQ-4002</span>
                </button>
                <button type="button" class="demo-btn" data-demo-email="rohan.verma@tutors.org" data-demo-pw="Password@123">
                  <strong>Tutor (Pending): Rohan</strong>
                  <span>Awaiting Admin verification</span>
                </button>
                <button type="button" class="demo-btn" data-demo-email="admin@oths.edu" data-demo-pw="Admin@123" style="border-color:#c7d2fe;">
                  <strong>Administrator</strong>
                  <span>Verify tutors, users &amp; reports</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;

      this.bindEvents(container);
    },

    bindEvents(container) {
      const { Store, UI, App } = OTHS;

      document.getElementById('auth-open-arch-btn')?.addEventListener('click', () => {
        OTHS.ArchitectureView.openModal();
      });

      document.getElementById('auth-reset-db-btn')?.addEventListener('click', () => {
        Store.resetDemoData();
        UI.toast('Demo database reset to initial pre-seeded roster.', 'success');
        this.loginError = '';
        this.regError = '';
        this.render(container);
      });

      const loginForm = document.getElementById('login-form');
      loginForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const identifier = document.getElementById('login-identifier').value;
        const password = document.getElementById('login-password').value;
        const expectedRole = document.getElementById('login-role').value;
        const res = Store.loginUser({ identifier, password, expectedRole });
        if (!res.ok) {
          this.loginError = res.error;
          this.regError = '';
          this.render(container);
          const idEl = document.getElementById('login-identifier');
          if (idEl) idEl.value = identifier;
        } else {
          this.loginError = '';
          this.regError = '';
          UI.toast(`Welcome back, ${res.user.name} (${res.user.role})!`);
          App.onLoginSuccess();
        }
      });

      container.querySelectorAll('[data-demo-email]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const email = btn.dataset.demoEmail;
          const pw = btn.dataset.demoPw;
          const res = Store.loginUser({ identifier: email, password: pw, expectedRole: 'Any' });
          if (!res.ok) {
            this.loginError = res.error;
            this.regError = '';
            this.render(container);
            const idEl = document.getElementById('login-identifier');
            if (idEl) idEl.value = email;
          } else {
            this.loginError = '';
            this.regError = '';
            UI.toast(`Signed in as ${res.user.name} (${res.user.role})`);
            App.onLoginSuccess();
          }
        });
      });

      const pwInput = document.getElementById('reg-password');
      pwInput?.addEventListener('input', () => {
        const chk = Store.validatePassword(pwInput.value);
        const bar = document.getElementById('reg-pw-bar');
        const hint = document.getElementById('reg-pw-hint');
        const pct = (chk.score / 5) * 100;
        const colors = ['#dc2626', '#dc2626', '#ea580c', '#d97706', '#0284c7', '#059669'];
        if (bar) {
          bar.style.width = `${pct}%`;
          bar.style.background = colors[chk.score];
        }
        if (hint) {
          hint.textContent = chk.message;
          hint.style.color = chk.valid ? 'var(--success)' : 'var(--text-muted)';
        }
      });

      const regForm = document.getElementById('register-form');
      regForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = Store.registerUser({
          role: document.getElementById('reg-role').value,
          name: document.getElementById('reg-name').value,
          email: document.getElementById('reg-email').value,
          phone: document.getElementById('reg-phone').value,
          password: document.getElementById('reg-password').value
        });
        if (!res.ok) {
          this.regError = res.error;
          this.loginError = '';
          this.render(container);
        } else {
          this.regError = '';
          this.loginError = '';
          UI.toast(`Account created! Welcome, ${res.user.name} (${res.user.userId}).`);
          App.onLoginSuccess();
        }
      });
    }
  };

  OTHS.AuthView = AuthView;
})(window);
