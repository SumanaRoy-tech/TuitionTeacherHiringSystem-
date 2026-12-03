(function (global) {
  'use strict';

  const OTHS = (global.OTHS = global.OTHS || {});
  const STORAGE_KEY = 'oths_prototype_db_v3';
  const SESSION_KEY = 'oths_active_user_v3';

  const Store = {
    data: null,
    currentUserId: null,
    listeners: [],

    init() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          this.data = JSON.parse(raw);
        } else {
          this.data = OTHS.createSeedData();
          this.save();
        }
      } catch (err) {
        this.data = OTHS.createSeedData();
        this.save();
      }
      this.recomputeAllTutorRatings();
      try {
        const savedUid = localStorage.getItem(SESSION_KEY);
        if (savedUid && this.getUserById(savedUid) && this.getUserById(savedUid).status === 'Active') {
          this.currentUserId = savedUid;
        }
      } catch (e) {
        this.currentUserId = null;
      }
    },

    save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (e) {}
      this.emit();
    },

    resetDemoData() {
      this.data = OTHS.createSeedData();
      this.recomputeAllTutorRatings();
      this.currentUserId = null;
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch (e) {}
      this.save();
    },

    subscribe(fn) {
      this.listeners.push(fn);
    },

    emit() {
      this.listeners.forEach((fn) => {
        try {
          fn();
        } catch (e) {
          console.error('Store listener error:', e);
        }
      });
    },

    setCurrentUser(userId) {
      this.currentUserId = userId;
      try {
        if (userId) localStorage.setItem(SESSION_KEY, userId);
        else localStorage.removeItem(SESSION_KEY);
      } catch (e) {}
      this.emit();
    },

    getCurrentUser() {
      if (!this.currentUserId) return null;
      return this.getUserById(this.currentUserId);
    },

    requireRole(allowedRoles) {
      const user = this.getCurrentUser();
      if (!user || !allowedRoles.includes(user.role)) {
        return { ok: false, error: 'Unauthorized action: Your role does not have permission for this operation.' };
      }
      return { ok: true, user };
    },

    // ---------- ID & Time Helpers ----------
    nextId(prefix, collection, idField, startNum) {
      const nums = collection
        .map((item) => {
          const m = String(item[idField] || '').match(/(\d+)$/);
          return m ? parseInt(m[1], 10) : 0;
        })
        .filter((n) => !isNaN(n));
      const max = nums.length ? Math.max(...nums) : startNum - 1;
      return `${prefix}-${max + 1}`;
    },

    todayStr() {
      const d = new Date();
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    },

    nowTimestamp() {
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, '0');
      const mi = String(d.getMinutes()).padStart(2, '0');
      return `${this.todayStr()} ${hh}:${mi}`;
    },

    timeToMinutes(t) {
      if (!t || !/^\d{2}:\d{2}$/.test(t)) return NaN;
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    },

    minutesToTime(mins) {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    },

    timesOverlap(startA, endA, startB, endB) {
      const sA = this.timeToMinutes(startA);
      const eA = this.timeToMinutes(endA);
      const sB = this.timeToMinutes(startB);
      const eB = this.timeToMinutes(endB);
      return sA < eB && sB < eA;
    },

    calcDurationHours(startTime, endTime) {
      const diff = this.timeToMinutes(endTime) - this.timeToMinutes(startTime);
      return diff > 0 ? Math.round((diff / 60) * 100) / 100 : 0;
    },

    // ---------- Lookups ----------
    getUserById(userId) {
      return this.data.users.find((u) => u.userId === userId) || null;
    },

    getTutorById(tutorId) {
      return this.data.tutors.find((t) => t.tutorId === tutorId) || null;
    },

    getBookingById(bookingId) {
      return this.data.bookings.find((b) => b.bookingId === bookingId) || null;
    },

    getRequestById(requestId) {
      return this.data.hiringRequests.find((r) => r.requestId === requestId) || null;
    },

    // ---------- Validation Helpers ----------
    isValidEmail(email) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
    },

    isValidPhone(phone) {
      return /^[0-9+\-\s()]{8,15}$/.test(String(phone || '').trim());
    },

    validatePassword(password) {
      const p = String(password || '');
      const errors = [];
      if (p.length < 8) errors.push('at least 8 characters');
      if (!/[A-Z]/.test(p)) errors.push('an uppercase letter');
      if (!/[a-z]/.test(p)) errors.push('a lowercase letter');
      if (!/[0-9]/.test(p)) errors.push('a number');
      if (!/[^A-Za-z0-9]/.test(p)) errors.push('a special character');
      return {
        valid: errors.length === 0,
        score: 5 - errors.length,
        message: errors.length ? `Password must include ${errors.join(', ')}.` : 'Strong password'
      };
    },

    // ---------- Notifications (FR-17) ----------
    addNotification(userId, type, title, message) {
      const ntf = {
        notificationId: this.nextId('NTF', this.data.notifications, 'notificationId', 101),
        userId,
        type,
        title,
        message,
        date: this.nowTimestamp(),
        read: false
      };
      this.data.notifications.unshift(ntf);
      return ntf;
    },

    getUserNotifications(userId) {
      return this.data.notifications.filter((n) => n.userId === userId);
    },

    getUnreadCount(userId) {
      return this.data.notifications.filter((n) => n.userId === userId && !n.read).length;
    },

    markNotificationRead(notificationId) {
      const n = this.data.notifications.find((x) => x.notificationId === notificationId);
      if (n) {
        n.read = true;
        this.save();
      }
    },

    markAllNotificationsRead(userId) {
      this.data.notifications.forEach((n) => {
        if (n.userId === userId) n.read = true;
      });
      this.save();
    },

    // ---------- FR-1: User Registration ----------
    registerUser({ name, email, phone, password, role }) {
      const cleanName = String(name || '').trim();
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cleanPhone = String(phone || '').trim();

      if (!cleanName || !cleanEmail || !cleanPhone || !password || !role) {
        return { ok: false, error: 'All fields (Name, Email, Phone, Password, User Type) are required.' };
      }
      if (!['Student', 'Tutor'].includes(role)) {
        return { ok: false, error: 'Invalid user type. Please register as a Student or Tutor.' };
      }
      if (!this.isValidEmail(cleanEmail)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (!this.isValidPhone(cleanPhone)) {
        return { ok: false, error: 'Please enter a valid phone number (8–15 digits).' };
      }
      const pwCheck = this.validatePassword(password);
      if (!pwCheck.valid) {
        return { ok: false, error: pwCheck.message };
      }
      if (this.data.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'Duplicate email: An account with this email address already exists.' };
      }
      const normalizedPhone = cleanPhone.replace(/\D/g, '');
      if (this.data.users.some((u) => u.phone.replace(/\D/g, '') === normalizedPhone)) {
        return { ok: false, error: 'Duplicate phone: An account with this phone number already exists.' };
      }

      const prefix = role === 'Student' ? 'STU' : 'TUT';
      const startNum = role === 'Student' ? 1001 : 2001;
      const userId = this.nextId(
        prefix,
        this.data.users.filter((u) => u.role === role),
        'userId',
        startNum
      );

      const newUser = {
        userId,
        username: cleanEmail.split('@')[0],
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password,
        role,
        status: 'Active',
        createdAt: this.todayStr(),
        location: ''
      };

      if (role === 'Student') {
        newUser.educationLevel = 'High School';
        newUser.subjects = [];
        newUser.learningRequirements = '';
        newUser.preferredMode = 'Online';
      }

      this.data.users.push(newUser);

      if (role === 'Tutor') {
        this.data.tutors.push({
          tutorId: userId,
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          location: '',
          qualifications: '',
          experienceYears: 0,
          subjects: [],
          educationLevels: ['High School'],
          teachingMode: 'Online',
          hourlyFee: 0,
          bio: '',
          documents: [],
          verificationStatus: 'Pending Verification',
          verificationRemarks: 'Newly registered — complete profile & upload qualification certificates for Admin approval.',
          verifiedAt: null,
          averageRating: 0,
          reviewCount: 0,
          availability: []
        });
        this.data.users
          .filter((u) => u.role === 'Admin')
          .forEach((adm) => {
            this.addNotification(
              adm.userId,
              'verification',
              'New Tutor Registered',
              `${cleanName} (${userId}) registered and is pending qualification verification.`
            );
          });
      }

      this.addNotification(
        userId,
        'system',
        'Welcome to OTHS!',
        role === 'Tutor'
          ? 'Your tutor account is active. Complete your qualifications, upload certificates, and add availability slots for Administrator approval.'
          : 'Your student account is ready. Complete your profile and discover verified tutors.'
      );

      this.setCurrentUser(userId);
      this.save();
      return { ok: true, user: newUser };
    },

    // ---------- FR-2: User Login & Authentication ----------
    loginUser({ identifier, password, expectedRole }) {
      const id = String(identifier || '').trim().toLowerCase();
      if (!id || !password) {
        return { ok: false, error: 'Please enter both Email/Username and Password.' };
      }
      const digits = id.replace(/\D/g, '');
      const user = this.data.users.find(
        (u) =>
          u.email.toLowerCase() === id ||
          (u.username && u.username.toLowerCase() === id) ||
          u.userId.toLowerCase() === id ||
          (digits.length >= 8 && u.phone.replace(/\D/g, '') === digits)
      );
      if (!user) {
        return { ok: false, error: 'Invalid credentials: No account matches that Email/Username.' };
      }
      if (user.password !== password) {
        return { ok: false, error: 'Invalid credentials: Incorrect password.' };
      }
      if (expectedRole && expectedRole !== 'Any' && user.role !== expectedRole) {
        return { ok: false, error: `Role mismatch: This account is registered as a ${user.role}, not a ${expectedRole}.` };
      }
      if (user.status !== 'Active') {
        return {
          ok: false,
          error: `Account Blocked: Your account is currently ${user.status}. Please contact the Administrator.`
        };
      }
      this.setCurrentUser(user.userId);
      return { ok: true, user };
    },

    // ---------- FR-3: Manage Student Profile ----------
    updateStudentProfile(userId, payload) {
      const auth = this.requireRole(['Student']);
      if (!auth.ok || auth.user.userId !== userId) {
        return { ok: false, error: 'Unauthorized: You can only update your own Student profile.' };
      }
      const user = this.getUserById(userId);
      if (!user || user.role !== 'Student') return { ok: false, error: 'Student account not found.' };

      const name = String(payload.name || '').trim();
      const email = String(payload.email || '').trim().toLowerCase();
      const phone = String(payload.phone || '').trim();
      if (!name || !email || !phone) {
        return { ok: false, error: 'Name, Email, and Phone are required.' };
      }
      if (!this.isValidEmail(email)) return { ok: false, error: 'Please enter a valid email address.' };
      if (!this.isValidPhone(phone)) return { ok: false, error: 'Please enter a valid phone number.' };
      if (this.data.users.some((u) => u.userId !== userId && u.email.toLowerCase() === email)) {
        return { ok: false, error: 'Email address is already used by another account.' };
      }

      user.name = name;
      user.email = email;
      user.phone = phone;
      user.location = String(payload.location || '').trim();
      user.educationLevel = payload.educationLevel || 'High School';
      user.subjects = Array.isArray(payload.subjects)
        ? payload.subjects.map((s) => s.trim()).filter(Boolean)
        : [];
      user.learningRequirements = String(payload.learningRequirements || '').trim();
      user.preferredMode = ['Online', 'In-Person', 'Both'].includes(payload.preferredMode)
        ? payload.preferredMode
        : 'Online';

      this.save();
      return { ok: true, user };
    },

    // ---------- FR-4: Manage Tutor Profile ----------
    updateTutorProfile(tutorId, payload) {
      const auth = this.requireRole(['Tutor']);
      if (!auth.ok || auth.user.userId !== tutorId) {
        return { ok: false, error: 'Unauthorized: You can only update your own Tutor profile.' };
      }
      const user = this.getUserById(tutorId);
      const tutor = this.getTutorById(tutorId);
      if (!user || !tutor) return { ok: false, error: 'Tutor profile not found.' };

      const name = String(payload.name || '').trim();
      const email = String(payload.email || '').trim().toLowerCase();
      const phone = String(payload.phone || '').trim();
      const fee = Number(payload.hourlyFee);
      const exp = Number(payload.experienceYears);
      const newQual = String(payload.qualifications || '').trim();

      if (!name || !email || !phone) {
        return { ok: false, error: 'Name, Email, and Phone are required.' };
      }
      if (!this.isValidEmail(email)) return { ok: false, error: 'Please enter a valid email address.' };
      if (!this.isValidPhone(phone)) return { ok: false, error: 'Please enter a valid phone number.' };
      if (isNaN(fee) || fee < 0 || fee > 50000) {
        return { ok: false, error: 'Hourly fee must be a valid non-negative amount (₹0 – ₹50,000).' };
      }
      if (isNaN(exp) || exp < 0 || exp > 60) {
        return { ok: false, error: 'Experience must be between 0 and 60 years.' };
      }
      if (this.data.users.some((u) => u.userId !== tutorId && u.email.toLowerCase() === email)) {
        return { ok: false, error: 'Email is already in use by another account.' };
      }

      const qualificationsChanged = newQual !== (tutor.qualifications || '');

      user.name = name;
      user.email = email;
      user.phone = phone;
      user.location = String(payload.location || '').trim();

      tutor.name = name;
      tutor.email = email;
      tutor.phone = phone;
      tutor.location = String(payload.location || '').trim();
      tutor.qualifications = newQual;
      tutor.experienceYears = exp;
      tutor.subjects = Array.isArray(payload.subjects)
        ? payload.subjects.map((s) => s.trim()).filter(Boolean)
        : [];
      tutor.educationLevels = Array.isArray(payload.educationLevels)
        ? payload.educationLevels.filter(Boolean)
        : [];
      tutor.teachingMode = ['Online', 'In-Person', 'Both'].includes(payload.teachingMode)
        ? payload.teachingMode
        : 'Online';
      tutor.hourlyFee = fee;
      tutor.bio = String(payload.bio || '').trim();

      let resetToPending = false;
      // FR-4 rule: New or updated qualification submissions set status to Pending Verification
      if (qualificationsChanged && newQual) {
        tutor.verificationStatus = 'Pending Verification';
        tutor.verificationRemarks = 'Qualifications updated — re-submitted for Administrator verification.';
        tutor.verifiedAt = null;
        resetToPending = true;
        this.data.users
          .filter((u) => u.role === 'Admin')
          .forEach((adm) => {
            this.addNotification(
              adm.userId,
              'verification',
              'Tutor Qualifications Updated',
              `${tutor.name} (${tutor.tutorId}) updated qualifications and requires re-verification.`
            );
          });
      }

      this.save();
      return { ok: true, tutor, resetToPending };
    },

    addTutorDocument(tutorId, { name, type, size, previewSummary }) {
      const auth = this.requireRole(['Tutor']);
      if (!auth.ok || auth.user.userId !== tutorId) {
        return { ok: false, error: 'Unauthorized action.' };
      }
      const tutor = this.getTutorById(tutorId);
      if (!tutor) return { ok: false, error: 'Tutor not found.' };
      const cleanName = String(name || '').trim();
      if (!cleanName) return { ok: false, error: 'Please select a file or enter a document filename.' };

      tutor.documents.push({
        name: cleanName,
        type: type || 'Degree Certificate',
        uploadedAt: this.todayStr(),
        size: size || '640 KB',
        previewSummary: previewSummary || `Uploaded ${type || 'Certificate'}: ${cleanName} for ${tutor.name}`,
        verified: false
      });

      // FR-4 rule: Uploading new qualification documents sets status to Pending Verification
      tutor.verificationStatus = 'Pending Verification';
      tutor.verificationRemarks = `New qualification document (${cleanName}) submitted for Administrator review.`;
      tutor.verifiedAt = null;

      this.data.users
        .filter((u) => u.role === 'Admin')
        .forEach((adm) => {
          this.addNotification(
            adm.userId,
            'verification',
            'Tutor Certificate Uploaded',
            `${tutor.name} (${tutor.tutorId}) uploaded "${cleanName}" — status set to Pending Verification.`
          );
        });

      this.save();
      return { ok: true };
    },

    removeTutorDocument(tutorId, idx) {
      const auth = this.requireRole(['Tutor']);
      if (!auth.ok || auth.user.userId !== tutorId) {
        return { ok: false, error: 'Unauthorized action.' };
      }
      const tutor = this.getTutorById(tutorId);
      if (!tutor) return { ok: false, error: 'Tutor not found.' };
      tutor.documents.splice(idx, 1);
      this.save();
      return { ok: true };
    },

    // ---------- FR-10: Manage Tutor Availability (Add, Edit, Delete) ----------
    validateSlotConflict(tutorId, { date, startTime, endTime, ignoreSlotId }) {
      const tutor = this.getTutorById(tutorId);
      if (!tutor) return 'Tutor not found.';
      if (!date || !startTime || !endTime) return 'Date, Start Time, and End Time are required.';
      if (date < this.todayStr()) return 'Availability date cannot be in the past.';
      const sMin = this.timeToMinutes(startTime);
      const eMin = this.timeToMinutes(endTime);
      if (isNaN(sMin) || isNaN(eMin) || eMin <= sMin) {
        return 'Validation error: End Time must be strictly later than Start Time.';
      }
      if (eMin - sMin < 30) {
        return 'Availability slot must be at least 30 minutes long.';
      }

      const slotConflict = tutor.availability.find(
        (sl) =>
          sl.slotId !== ignoreSlotId &&
          sl.date === date &&
          this.timesOverlap(startTime, endTime, sl.startTime, sl.endTime)
      );
      if (slotConflict) {
        return `Slot conflict: Overlaps with existing availability slot ${slotConflict.slotId} (${slotConflict.startTime}–${slotConflict.endTime}).`;
      }

      const bookingConflict = this.data.bookings.find(
        (b) =>
          b.tutorId === tutorId &&
          b.sessionStatus === 'Scheduled' &&
          b.slotId !== ignoreSlotId &&
          b.date === date &&
          this.timesOverlap(startTime, endTime, b.startTime, b.endTime)
      );
      if (bookingConflict) {
        return `Booking conflict: Overlaps with scheduled booking ${bookingConflict.bookingId} (${bookingConflict.startTime}–${bookingConflict.endTime}).`;
      }
      return null;
    },

    addAvailabilitySlot(tutorId, { date, startTime, endTime, teachingMode }) {
      const auth = this.requireRole(['Tutor']);
      if (!auth.ok || auth.user.userId !== tutorId) return { ok: false, error: 'Unauthorized action.' };
      if (!teachingMode) return { ok: false, error: 'Please select a Teaching Mode.' };

      const err = this.validateSlotConflict(tutorId, { date, startTime, endTime });
      if (err) return { ok: false, error: err };

      const tutor = this.getTutorById(tutorId);
      const allSlots = this.data.tutors.flatMap((t) => t.availability);
      const slot = {
        slotId: this.nextId('SLT', allSlots, 'slotId', 301),
        date,
        startTime,
        endTime,
        teachingMode,
        isBooked: false
      };
      tutor.availability.push(slot);
      tutor.availability.sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
      this.save();
      return { ok: true, slot };
    },

    editAvailabilitySlot(tutorId, slotId, { date, startTime, endTime, teachingMode }) {
      const auth = this.requireRole(['Tutor']);
      if (!auth.ok || auth.user.userId !== tutorId) return { ok: false, error: 'Unauthorized action.' };
      const tutor = this.getTutorById(tutorId);
      if (!tutor) return { ok: false, error: 'Tutor not found.' };
      const slot = tutor.availability.find((s) => s.slotId === slotId);
      if (!slot) return { ok: false, error: 'Availability slot not found.' };

      const activeBooking = this.data.bookings.find(
        (b) => b.slotId === slotId && b.sessionStatus === 'Scheduled'
      );
      if (slot.isBooked || activeBooking) {
        return { ok: false, error: 'Cannot edit a slot that has an active scheduled booking. Reschedule the booking first.' };
      }

      const err = this.validateSlotConflict(tutorId, { date, startTime, endTime, ignoreSlotId: slotId });
      if (err) return { ok: false, error: err };

      slot.date = date;
      slot.startTime = startTime;
      slot.endTime = endTime;
      slot.teachingMode = teachingMode || slot.teachingMode;
      tutor.availability.sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
      this.save();
      return { ok: true, slot };
    },

    removeAvailabilitySlot(tutorId, slotId) {
      const auth = this.requireRole(['Tutor']);
      if (!auth.ok || auth.user.userId !== tutorId) return { ok: false, error: 'Unauthorized action.' };
      const tutor = this.getTutorById(tutorId);
      if (!tutor) return { ok: false, error: 'Tutor not found.' };
      const slot = tutor.availability.find((s) => s.slotId === slotId);
      if (!slot) return { ok: false, error: 'Slot not found.' };
      const activeBooking = this.data.bookings.find(
        (b) => b.slotId === slotId && b.sessionStatus === 'Scheduled'
      );
      if (slot.isBooked || activeBooking) {
        return { ok: false, error: 'Cannot delete a slot attached to an active scheduled booking.' };
      }
      tutor.availability = tutor.availability.filter((s) => s.slotId !== slotId);
      this.save();
      return { ok: true };
    },

    // ---------- FR-5: Tutor Verification (Admin) ----------
    verifyTutor(tutorId, status, remarks) {
      const auth = this.requireRole(['Admin']);
      if (!auth.ok) return auth;
      const tutor = this.getTutorById(tutorId);
      if (!tutor) return { ok: false, error: 'Tutor record not found.' };

      const allowed = ['Approved', 'Rejected', 'Further Verification Required'];
      if (!allowed.includes(status)) {
        return { ok: false, error: 'Invalid verification decision.' };
      }

      // FR-5: Block verification action if qualification documents are missing
      if (!tutor.documents || tutor.documents.length === 0) {
        return {
          ok: false,
          error: `Action blocked for ${tutor.tutorId}: Qualification certificates/documents are missing. The tutor must upload documents before verification.`
        };
      }

      const cleanRemarks = String(remarks || '').trim();

      if (status === 'Approved') {
        const missing = [];
        if (!tutor.qualifications) missing.push('Qualifications');
        if (!tutor.subjects || tutor.subjects.length === 0) missing.push('Subjects');
        if (!tutor.hourlyFee || tutor.hourlyFee <= 0) missing.push('Hourly Fee (> ₹0)');
        if (missing.length > 0) {
          return {
            ok: false,
            error: `Cannot approve ${tutor.tutorId}: Incomplete tutor profile (${missing.join(', ')}).`
          };
        }
        tutor.documents.forEach((d) => (d.verified = true));
        tutor.verifiedAt = this.todayStr();
      } else {
        if (!cleanRemarks) {
          return {
            ok: false,
            error: `Please enter administrator notes explaining why the status is set to "${status}".`
          };
        }
      }

      tutor.verificationStatus = status;
      tutor.verificationRemarks = cleanRemarks || 'All qualification documents verified and approved.';

      this.addNotification(
        tutor.tutorId,
        'verification',
        `Verification Decision: ${status}`,
        `Administrator updated your verification status to "${status}". Notes: ${tutor.verificationRemarks}`
      );
      this.save();
      return { ok: true, tutor };
    },

    // ---------- FR-8 & FR-9: Hiring Requests ----------
    createHiringRequest({ studentId, tutorId, subject, learningRequirements, preferredSchedule, message }) {
      const auth = this.requireRole(['Student']);
      if (!auth.ok || auth.user.userId !== studentId) {
        return { ok: false, error: 'Unauthorized: Only the signed-in student can send hiring requests.' };
      }
      const student = this.getUserById(studentId);
      const tutor = this.getTutorById(tutorId);
      const tutorUser = this.getUserById(tutorId);

      if (!student || !tutor || !tutorUser) return { ok: false, error: 'Invalid student or tutor.' };
      if (tutorUser.status !== 'Active') {
        return { ok: false, error: 'Unavailable tutor: This tutor account is currently suspended.' };
      }
      if (tutor.verificationStatus !== 'Approved') {
        return { ok: false, error: 'Visibility rule: Hiring requests can only be sent to Admin-approved tutors.' };
      }
      const openSlots = tutor.availability.filter((s) => !s.isBooked);
      if (openSlots.length === 0) {
        return { ok: false, error: 'Unavailable tutor: This tutor currently has no open availability slots.' };
      }
      if (!subject || !String(learningRequirements || '').trim() || !String(preferredSchedule || '').trim() || !String(message || '').trim()) {
        return { ok: false, error: 'Incomplete submission: Subject, Learning Requirements, Preferred Schedule, and Message are all required.' };
      }

      const dup = this.data.hiringRequests.find(
        (r) =>
          r.studentId === studentId &&
          r.tutorId === tutorId &&
          r.subject.toLowerCase() === subject.toLowerCase() &&
          r.status === 'Pending'
      );
      if (dup) {
        return {
          ok: false,
          error: `Duplicate request blocked: You already have a Pending hiring request (${dup.requestId}) with ${tutor.name} for ${subject}.`
        };
      }

      const req = {
        requestId: this.nextId('REQ', this.data.hiringRequests, 'requestId', 4001),
        studentId,
        tutorId,
        subject,
        learningRequirements: String(learningRequirements).trim(),
        preferredSchedule: String(preferredSchedule).trim(),
        message: String(message).trim(),
        status: 'Pending',
        tutorNote: '',
        createdAt: this.todayStr(),
        updatedAt: this.todayStr()
      };

      this.data.hiringRequests.unshift(req);
      this.addNotification(
        tutorId,
        'hiring',
        'New Hiring Request',
        `${student.name} sent a hiring request (${req.requestId}) for ${subject}.`
      );
      this.save();
      return { ok: true, request: req };
    },

    respondToHiringRequest(requestId, tutorId, decision, tutorNote) {
      const auth = this.requireRole(['Tutor']);
      if (!auth.ok || auth.user.userId !== tutorId) return { ok: false, error: 'Unauthorized action.' };
      const req = this.getRequestById(requestId);
      if (!req) return { ok: false, error: 'Hiring request not found.' };
      if (req.tutorId !== tutorId) return { ok: false, error: 'Unauthorized: Request belongs to another tutor.' };
      if (req.status !== 'Pending') {
        return { ok: false, error: `Already processed: Request ${requestId} is already ${req.status} and cannot be modified.` };
      }
      if (!['Accepted', 'Rejected'].includes(decision)) return { ok: false, error: 'Invalid decision.' };

      const tutor = this.getTutorById(tutorId);
      req.status = decision;
      req.tutorNote = String(tutorNote || '').trim();
      req.updatedAt = this.todayStr();

      this.addNotification(
        req.studentId,
        'hiring',
        `Hiring Request ${decision}`,
        `${tutor ? tutor.name : tutorId} ${decision.toLowerCase()} your hiring request (${req.requestId}) for ${req.subject}.${
          req.tutorNote ? ' Note: ' + req.tutorNote : ''
        }`
      );
      this.save();
      return { ok: true, request: req };
    },

    // ---------- FR-11, FR-12, FR-15: Bookings & Sessions ----------
    checkBookingConflicts({ tutorId, studentId, date, startTime, endTime, ignoreBookingId }) {
      const activeBookings = this.data.bookings.filter(
        (b) => b.sessionStatus === 'Scheduled' && b.date === date && b.bookingId !== ignoreBookingId
      );
      const tutorConflict = activeBookings.find(
        (b) => b.tutorId === tutorId && this.timesOverlap(startTime, endTime, b.startTime, b.endTime)
      );
      if (tutorConflict) {
        return `Double-booking conflict: Tutor already has scheduled session ${tutorConflict.bookingId} (${tutorConflict.startTime}–${tutorConflict.endTime}) on ${date}.`;
      }
      const studentConflict = activeBookings.find(
        (b) => b.studentId === studentId && this.timesOverlap(startTime, endTime, b.startTime, b.endTime)
      );
      if (studentConflict) {
        return `Schedule conflict: Student already has scheduled session ${studentConflict.bookingId} (${studentConflict.startTime}–${studentConflict.endTime}) on ${date}.`;
      }
      return null;
    },

    createBooking({ studentId, tutorId, requestId, slotId, subject, durationHours, notes }) {
      const auth = this.requireRole(['Student']);
      if (!auth.ok || auth.user.userId !== studentId) return { ok: false, error: 'Unauthorized action.' };

      const student = this.getUserById(studentId);
      const tutor = this.getTutorById(tutorId);
      const tutorUser = this.getUserById(tutorId);

      if (!student || !tutor || !tutorUser) return { ok: false, error: 'Invalid student or tutor.' };
      if (tutorUser.status !== 'Active' || tutor.verificationStatus !== 'Approved') {
        return { ok: false, error: 'Only Approved and Active tutors can be booked.' };
      }
      if (!slotId || !subject) {
        return { ok: false, error: 'Please select a Subject, Date, and Available Time Slot.' };
      }

      const slot = tutor.availability.find((s) => s.slotId === slotId);
      if (!slot) return { ok: false, error: 'Selected availability slot not found.' };
      if (slot.isBooked) return { ok: false, error: 'This time slot has already been booked.' };

      const maxSlotHours = this.calcDurationHours(slot.startTime, slot.endTime);
      const reqDuration = durationHours ? Number(durationHours) : maxSlotHours;
      if (isNaN(reqDuration) || reqDuration < 0.5) {
        return { ok: false, error: 'Session duration must be at least 0.5 hours (30 minutes).' };
      }
      if (reqDuration > maxSlotHours + 0.001) {
        return {
          ok: false,
          error: `Selected duration (${reqDuration}h) exceeds this time slot's capacity (${maxSlotHours}h: ${slot.startTime}–${slot.endTime}).`
        };
      }

      const startMins = this.timeToMinutes(slot.startTime);
      const computedEndTime = this.minutesToTime(Math.round(startMins + reqDuration * 60));

      const conflictMsg = this.checkBookingConflicts({
        tutorId,
        studentId,
        date: slot.date,
        startTime: slot.startTime,
        endTime: computedEndTime
      });
      if (conflictMsg) return { ok: false, error: conflictMsg };

      const amount = Math.round(reqDuration * tutor.hourlyFee * 100) / 100;

      const booking = {
        bookingId: this.nextId('BKG', this.data.bookings, 'bookingId', 5001),
        requestId: requestId || null,
        studentId,
        tutorId,
        slotId: slot.slotId,
        subject,
        date: slot.date,
        startTime: slot.startTime,
        endTime: computedEndTime,
        durationHours: reqDuration,
        teachingMode: slot.teachingMode,
        amount,
        paymentStatus: 'Unpaid',
        sessionStatus: 'Scheduled',
        notes: String(notes || '').trim(),
        createdAt: this.todayStr()
      };

      slot.isBooked = true;
      this.data.bookings.unshift(booking);

      this.addNotification(
        studentId,
        'booking',
        'Booking Confirmed',
        `Session ${booking.bookingId} with ${tutor.name} (${subject}, ${reqDuration}h) confirmed for ${booking.date} ${booking.startTime}–${booking.endTime}. Total Fee: ₹${amount.toFixed(2)}.`
      );
      this.addNotification(
        tutorId,
        'booking',
        'New Session Booked',
        `${student.name} booked session ${booking.bookingId} (${subject}, ${reqDuration}h) for ${booking.date} ${booking.startTime}–${booking.endTime}.`
      );

      this.save();
      return { ok: true, booking };
    },

    rescheduleBooking(bookingId, { newSlotId, customDate, customStart, customEnd }) {
      const auth = this.requireRole(['Student', 'Tutor', 'Admin']);
      if (!auth.ok) return auth;
      const booking = this.getBookingById(bookingId);
      if (!booking) return { ok: false, error: 'Booking not found.' };
      if (
        auth.user.role !== 'Admin' &&
        booking.studentId !== auth.user.userId &&
        booking.tutorId !== auth.user.userId
      ) {
        return { ok: false, error: 'Unauthorized: You are not a participant in this booking.' };
      }
      if (booking.sessionStatus !== 'Scheduled') {
        return { ok: false, error: 'Only Scheduled bookings can be rescheduled.' };
      }
      const tutor = this.getTutorById(booking.tutorId);
      if (!tutor) return { ok: false, error: 'Tutor not found.' };

      let targetDate, targetStart, targetEnd, targetMode, targetSlot = null;

      if (newSlotId) {
        targetSlot = tutor.availability.find((s) => s.slotId === newSlotId);
        if (!targetSlot) return { ok: false, error: 'Selected availability slot does not exist.' };
        if (targetSlot.isBooked) return { ok: false, error: 'Selected availability slot is already booked.' };
        targetDate = targetSlot.date;
        targetStart = targetSlot.startTime;
        targetEnd = targetSlot.endTime;
        targetMode = targetSlot.teachingMode;
      } else {
        if (!customDate || !customStart || !customEnd) {
          return { ok: false, error: 'Pick an open slot or specify a valid Date, Start Time, and End Time.' };
        }
        if (customDate < this.todayStr()) {
          return { ok: false, error: 'Rescheduled date cannot be in the past.' };
        }
        const sMin = this.timeToMinutes(customStart);
        const eMin = this.timeToMinutes(customEnd);
        if (isNaN(sMin) || isNaN(eMin) || eMin - sMin < 30) {
          return { ok: false, error: 'End Time must be at least 30 minutes after Start Time.' };
        }
        targetDate = customDate;
        targetStart = customStart;
        targetEnd = customEnd;
        targetMode = booking.teachingMode;
      }

      const conflictMsg = this.checkBookingConflicts({
        tutorId: booking.tutorId,
        studentId: booking.studentId,
        date: targetDate,
        startTime: targetStart,
        endTime: targetEnd,
        ignoreBookingId: booking.bookingId
      });
      if (conflictMsg) return { ok: false, error: conflictMsg };

      if (booking.slotId) {
        const oldSlot = tutor.availability.find((s) => s.slotId === booking.slotId);
        if (oldSlot) oldSlot.isBooked = false;
      }
      if (targetSlot) {
        targetSlot.isBooked = true;
        booking.slotId = targetSlot.slotId;
      } else {
        booking.slotId = null;
      }

      const oldSchedule = `${booking.date} ${booking.startTime}–${booking.endTime}`;
      const newDuration = this.calcDurationHours(targetStart, targetEnd);
      booking.date = targetDate;
      booking.startTime = targetStart;
      booking.endTime = targetEnd;
      booking.durationHours = newDuration;
      booking.teachingMode = targetMode;

      if (booking.paymentStatus !== 'Paid') {
        booking.amount = Math.round(newDuration * tutor.hourlyFee * 100) / 100;
      }

      const msg = `Booking ${booking.bookingId} (${booking.subject}) rescheduled by ${auth.user.name} from ${oldSchedule} to ${targetDate} ${targetStart}–${targetEnd}.`;
      this.addNotification(booking.studentId, 'booking', 'Booking Rescheduled', msg);
      this.addNotification(booking.tutorId, 'booking', 'Booking Rescheduled', msg);

      this.save();
      return { ok: true, booking };
    },

    updateSessionStatus(bookingId, newStatus, reason) {
      const auth = this.requireRole(['Student', 'Tutor', 'Admin']);
      if (!auth.ok) return auth;
      const booking = this.getBookingById(bookingId);
      if (!booking) return { ok: false, error: 'Booking not found.' };
      if (
        auth.user.role !== 'Admin' &&
        booking.studentId !== auth.user.userId &&
        booking.tutorId !== auth.user.userId
      ) {
        return { ok: false, error: 'Unauthorized: You are not a participant in this session.' };
      }
      if (!['Scheduled', 'Completed', 'Cancelled'].includes(newStatus)) {
        return { ok: false, error: 'Invalid session status.' };
      }
      if (booking.sessionStatus === newStatus) {
        return { ok: false, error: `Session is already marked as ${newStatus}.` };
      }
      if (booking.sessionStatus === 'Completed') {
        return { ok: false, error: 'Completed sessions cannot be changed.' };
      }
      if (booking.sessionStatus === 'Cancelled') {
        return { ok: false, error: 'Cancelled sessions cannot be changed.' };
      }

      const tutor = this.getTutorById(booking.tutorId);
      if (newStatus === 'Cancelled' && booking.slotId && tutor) {
        const sl = tutor.availability.find((s) => s.slotId === booking.slotId);
        if (sl) sl.isBooked = false;
      }

      booking.sessionStatus = newStatus;
      if (reason) {
        booking.notes = (booking.notes ? booking.notes + ' | ' : '') + `${newStatus}: ${reason}`;
      }

      if (newStatus === 'Cancelled') {
        const msg = `Booking ${booking.bookingId} (${booking.subject} on ${booking.date}) was cancelled by ${auth.user.name}.${reason ? ' Reason: ' + reason : ''}`;
        this.addNotification(booking.studentId, 'cancellation', 'Booking Cancelled', msg);
        this.addNotification(booking.tutorId, 'cancellation', 'Booking Cancelled', msg);
      } else if (newStatus === 'Completed') {
        this.addNotification(
          booking.studentId,
          'review',
          'Session Completed — Rate Your Tutor',
          `Session ${booking.bookingId} (${booking.subject}) with ${tutor ? tutor.name : booking.tutorId} is now Completed. You may submit your 1–5 star rating & review.`
        );
        this.addNotification(
          booking.tutorId,
          'booking',
          'Session Completed',
          `Session ${booking.bookingId} (${booking.subject}) was marked Completed by ${auth.user.name}.`
        );
      }

      this.save();
      return { ok: true, booking };
    },

    // ---------- FR-13 & FR-14: Simulated External Payment Gateway ----------
    processPayment({ bookingId, studentId, paymentMethod, paymentDetails, simulateFailure }) {
      const auth = this.requireRole(['Student']);
      if (!auth.ok || auth.user.userId !== studentId) return { ok: false, error: 'Unauthorized action.' };

      const booking = this.getBookingById(bookingId);
      if (!booking) return { ok: false, error: 'Booking not found.' };
      if (booking.studentId !== studentId) return { ok: false, error: 'Unauthorized: Booking belongs to another student.' };
      if (booking.sessionStatus === 'Cancelled') return { ok: false, error: 'Cannot pay for a cancelled booking.' };
      if (booking.paymentStatus === 'Paid') {
        return { ok: false, error: `Duplicate payment blocked: Booking ${bookingId} is already Paid.` };
      }
      if (!['Card', 'UPI', 'Net Banking'].includes(paymentMethod)) {
        return { ok: false, error: 'Please select a valid payment method (Card, UPI, or Net Banking).' };
      }

      // Validate payment details without ever storing raw card numbers or CVV
      let maskedRef = '';
      if (paymentMethod === 'Card') {
        const rawDigits = String(paymentDetails.cardNumber || '').replace(/\s+/g, '');
        const expiry = String(paymentDetails.expiry || '').trim();
        const cvv = String(paymentDetails.cvv || '').trim();
        if (!/^\d{16}$/.test(rawDigits)) {
          return { ok: false, error: 'Card number must be exactly 16 digits.' };
        }
        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
          return { ok: false, error: 'Card expiry must follow MM/YY format.' };
        }
        if (!/^\d{3,4}$/.test(cvv)) {
          return { ok: false, error: 'CVV must be 3 or 4 digits.' };
        }
        // Only store last 4 digits — NEVER store raw card number or CVV
        maskedRef = `Masked Card **** ${rawDigits.slice(-4)}`;
      } else if (paymentMethod === 'UPI') {
        const upi = String(paymentDetails.upiId || '').trim();
        if (!/^[\w.-]+@[\w.-]+$/.test(upi)) {
          return { ok: false, error: 'Enter a valid UPI ID (e.g., student@okbank).' };
        }
        maskedRef = upi;
      } else if (paymentMethod === 'Net Banking') {
        const bank = String(paymentDetails.bankName || '').trim();
        if (!bank) return { ok: false, error: 'Please select your bank for Net Banking.' };
        maskedRef = `${bank} NetBanking`;
      }

      const status = simulateFailure ? 'Failed' : 'Success';
      const txnNum = Math.floor(10000000 + Math.random() * 89999999);
      const payment = {
        paymentId: this.nextId('PAY', this.data.payments, 'paymentId', 7001),
        transactionId: `TXN-${txnNum}`,
        bookingId: booking.bookingId,
        studentId: booking.studentId,
        tutorId: booking.tutorId,
        amount: booking.amount,
        paymentMethod,
        date: this.todayStr(),
        status,
        reference: simulateFailure ? `${maskedRef} (Gateway Declined)` : maskedRef
      };

      this.data.payments.unshift(payment);

      if (status === 'Success') {
        booking.paymentStatus = 'Paid';
        this.addNotification(
          booking.studentId,
          'payment',
          'Payment Confirmed',
          `Payment of ₹${payment.amount.toFixed(2)} for ${booking.bookingId} succeeded (Transaction ID: ${payment.transactionId}).`
        );
        this.addNotification(
          booking.tutorId,
          'payment',
          'Payment Received',
          `Student paid ₹${payment.amount.toFixed(2)} for booking ${booking.bookingId} (${payment.transactionId}).`
        );
      } else {
        this.addNotification(
          booking.studentId,
          'payment',
          'Payment Failed',
          `Payment attempt (${payment.transactionId}) for booking ${booking.bookingId} failed. Booking remains Unpaid — please retry.`
        );
      }

      this.save();
      return {
        ok: status === 'Success',
        payment,
        error:
          status === 'Failed'
            ? `Payment Failed (${payment.transactionId}): Transaction declined by simulated External Payment Gateway. Booking remains Unpaid.`
            : null
      };
    },

    // ---------- FR-16: Rating & Review ----------
    submitReview({ bookingId, studentId, rating, comment }) {
      const auth = this.requireRole(['Student']);
      if (!auth.ok || auth.user.userId !== studentId) return { ok: false, error: 'Unauthorized action.' };

      const booking = this.getBookingById(bookingId);
      if (!booking) return { ok: false, error: 'Session / Booking not found.' };
      if (booking.studentId !== studentId) return { ok: false, error: 'You can only review your own completed sessions.' };
      if (booking.sessionStatus !== 'Completed') {
        return { ok: false, error: 'Reviews are allowed only after the tutoring session status is Completed.' };
      }
      const existing = this.data.reviews.find((r) => r.bookingId === bookingId);
      if (existing) {
        return { ok: false, error: `Duplicate review blocked: Session ${bookingId} was already reviewed (${existing.reviewId}).` };
      }
      const numRating = Number(rating);
      if (isNaN(numRating) || numRating < 1 || numRating > 5) {
        return { ok: false, error: 'Please select a star rating from 1 to 5.' };
      }
      const cleanComment = String(comment || '').trim();
      if (cleanComment.length < 10) {
        return { ok: false, error: 'Please write a review comment of at least 10 characters.' };
      }

      const review = {
        reviewId: this.nextId('REV', this.data.reviews, 'reviewId', 8001),
        bookingId,
        studentId,
        tutorId: booking.tutorId,
        rating: numRating,
        comment: cleanComment,
        date: this.todayStr()
      };

      this.data.reviews.unshift(review);
      this.recomputeTutorRating(booking.tutorId);

      const student = this.getUserById(studentId);
      this.addNotification(
        booking.tutorId,
        'review',
        'New Student Review',
        `${student ? student.name : studentId} rated session ${bookingId} (${booking.subject}) ${numRating}/5 stars.`
      );

      this.save();
      return { ok: true, review };
    },

    recomputeTutorRating(tutorId) {
      const tutor = this.getTutorById(tutorId);
      if (!tutor) return;
      const revs = this.data.reviews.filter((r) => r.tutorId === tutorId);
      tutor.reviewCount = revs.length;
      if (revs.length === 0) {
        tutor.averageRating = 0;
      } else {
        const sum = revs.reduce((acc, r) => acc + Number(r.rating), 0);
        tutor.averageRating = Math.round((sum / revs.length) * 10) / 10;
      }
    },

    recomputeAllTutorRatings() {
      this.data.tutors.forEach((t) => this.recomputeTutorRating(t.tutorId));
    },

    // ---------- FR-18: Complaint Management ----------
    submitComplaint({ userId, complaintType, attachmentRef, description }) {
      const auth = this.requireRole(['Student', 'Tutor']);
      if (!auth.ok || auth.user.userId !== userId) return { ok: false, error: 'Unauthorized action.' };

      const user = this.getUserById(userId);
      if (!user) return { ok: false, error: 'User not found.' };
      const allowedTypes = ['Tutoring Service', 'Payment', 'Booking', 'Other'];
      if (!allowedTypes.includes(complaintType)) {
        return { ok: false, error: 'Please select a valid Complaint Type.' };
      }
      const cleanDesc = String(description || '').trim();
      if (cleanDesc.length < 15) {
        return { ok: false, error: 'Please describe your complaint in at least 15 characters.' };
      }

      const complaint = {
        complaintId: this.nextId('CMP', this.data.complaints, 'complaintId', 9001),
        userId,
        userRole: user.role,
        complaintType,
        attachmentRef: String(attachmentRef || '').trim(),
        description: cleanDesc,
        date: this.todayStr(),
        status: 'Open',
        resolution: ''
      };

      this.data.complaints.unshift(complaint);
      this.data.users
        .filter((u) => u.role === 'Admin')
        .forEach((adm) => {
          this.addNotification(
            adm.userId,
            'complaint',
            `New Complaint (${complaint.complaintId})`,
            `${user.name} (${user.role}) submitted a ${complaintType} complaint.`
          );
        });

      this.save();
      return { ok: true, complaint };
    },

    updateComplaintStatus(complaintId, status, resolution) {
      const auth = this.requireRole(['Admin']);
      if (!auth.ok) return auth;
      const cmp = this.data.complaints.find((c) => c.complaintId === complaintId);
      if (!cmp) return { ok: false, error: 'Complaint not found.' };
      if (!['Open', 'In Progress', 'Resolved'].includes(status)) {
        return { ok: false, error: 'Invalid status. Allowed values: Open, In Progress, Resolved.' };
      }
      const cleanRes = String(resolution || '').trim();
      if (status === 'Resolved' && !cleanRes) {
        return { ok: false, error: 'Please enter a response/resolution note before marking a complaint as Resolved.' };
      }

      cmp.status = status;
      cmp.resolution = cleanRes;

      this.addNotification(
        cmp.userId,
        'complaint',
        `Complaint ${cmp.complaintId} — ${status}`,
        `Admin updated complaint ${cmp.complaintId} to "${status}".${cleanRes ? ' Response: ' + cleanRes : ''}`
      );
      this.save();
      return { ok: true, complaint: cmp };
    },

    // ---------- FR-19: Manage Users by Administrator ----------
    adminUpdateUser(userId, { name, email, phone, status }) {
      const auth = this.requireRole(['Admin']);
      if (!auth.ok) return auth;
      const user = this.getUserById(userId);
      if (!user) return { ok: false, error: 'User not found.' };
      const cleanName = String(name || '').trim();
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cleanPhone = String(phone || '').trim();
      if (!cleanName || !cleanEmail || !cleanPhone) {
        return { ok: false, error: 'Name, Email, and Phone are required.' };
      }
      if (!this.isValidEmail(cleanEmail)) return { ok: false, error: 'Invalid email format.' };
      if (!this.isValidPhone(cleanPhone)) return { ok: false, error: 'Invalid phone number.' };
      if (this.data.users.some((u) => u.userId !== userId && u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'Email is already used by another account.' };
      }
      if (userId === this.currentUserId && status !== 'Active') {
        return { ok: false, error: 'Cannot suspend your own active Administrator account.' };
      }

      user.name = cleanName;
      user.email = cleanEmail;
      user.phone = cleanPhone;
      if (status) user.status = status;

      if (user.role === 'Tutor') {
        const tutor = this.getTutorById(userId);
        if (tutor) {
          tutor.name = cleanName;
          tutor.email = cleanEmail;
          tutor.phone = cleanPhone;
        }
      }
      this.save();
      return { ok: true, user };
    },

    adminToggleUserStatus(userId) {
      const auth = this.requireRole(['Admin']);
      if (!auth.ok) return auth;
      const user = this.getUserById(userId);
      if (!user) return { ok: false, error: 'User not found.' };
      if (userId === this.currentUserId) {
        return { ok: false, error: 'Cannot suspend your own active Administrator session.' };
      }
      user.status = user.status === 'Active' ? 'Suspended' : 'Active';
      this.save();
      return { ok: true, user };
    },

    adminDeleteUser(userId) {
      const auth = this.requireRole(['Admin']);
      if (!auth.ok) return auth;
      const user = this.getUserById(userId);
      if (!user) return { ok: false, error: 'User not found.' };
      if (userId === this.currentUserId) {
        return { ok: false, error: 'Cannot remove the currently logged-in Administrator account.' };
      }
      this.data.users = this.data.users.filter((u) => u.userId !== userId);
      if (user.role === 'Tutor') {
        this.data.tutors = this.data.tutors.filter((t) => t.tutorId !== userId);
      }
      this.save();
      return { ok: true };
    }
  };

  OTHS.Store = Store;
})(window);
