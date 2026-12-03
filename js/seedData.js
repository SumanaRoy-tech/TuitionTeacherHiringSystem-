(function (global) {
  'use strict';

  const OTHS = (global.OTHS = global.OTHS || {});

  function createSeedData() {
    // Seed roster: 1 Admin, 3 Verified Tutors, 1 Pending Tutor, 2 Students
    // Currency: INR (₹) aligned with OTHS SRS & Test Case TC6 (Mathematics fee range 300–500)
    return {
      meta: {
        version: '3.0.0',
        lastSeededAt: '2026-12-01T10:00:00Z'
      },
      // D1: User Database
      users: [
        {
          userId: 'STU-1001',
          username: 'aarav',
          name: 'Aarav Sharma',
          email: 'aarav.sharma@student.edu',
          phone: '9876543210',
          password: 'Password@123',
          role: 'Student',
          status: 'Active',
          createdAt: '2026-10-02',
          location: 'Kolkata, India',
          educationLevel: 'High School',
          subjects: ['Mathematics', 'Physics', 'Computer Science'],
          learningRequirements: 'Need structured calculus and mechanics exam preparation with weekly problem-solving drills.',
          preferredMode: 'Online'
        },
        {
          userId: 'STU-1002',
          username: 'meera',
          name: 'Meera Krishnan',
          email: 'meera.k@student.edu',
          phone: '9876501122',
          password: 'Password@123',
          role: 'Student',
          status: 'Active',
          createdAt: '2026-10-12',
          location: 'Mumbai, India',
          educationLevel: 'Undergraduate',
          subjects: ['Data Structures', 'Python Programming', 'Statistics'],
          learningRequirements: 'Looking for hands-on coding mentorship and algorithm exam preparation.',
          preferredMode: 'Both'
        },
        {
          userId: 'TUT-2001',
          username: 'priya',
          name: 'Dr. Priya Nair',
          email: 'priya.nair@tutors.org',
          phone: '9845012345',
          password: 'Password@123',
          role: 'Tutor',
          status: 'Active',
          createdAt: '2026-09-05',
          location: 'Kolkata, India'
        },
        {
          userId: 'TUT-2002',
          username: 'arjun',
          name: 'Arjun Deshmukh',
          email: 'arjun.d@tutors.org',
          phone: '9820198765',
          password: 'Password@123',
          role: 'Tutor',
          status: 'Active',
          createdAt: '2026-09-14',
          location: 'Mumbai, India'
        },
        {
          userId: 'TUT-2003',
          username: 'ananya',
          name: 'Prof. Ananya Chatterjee',
          email: 'ananya.c@tutors.org',
          phone: '9830054321',
          password: 'Password@123',
          role: 'Tutor',
          status: 'Active',
          createdAt: '2026-10-01',
          location: 'Kolkata, India'
        },
        {
          userId: 'TUT-2004',
          username: 'rohan',
          name: 'Rohan Verma',
          email: 'rohan.verma@tutors.org',
          phone: '9910077889',
          password: 'Password@123',
          role: 'Tutor',
          status: 'Active',
          createdAt: '2026-11-22',
          location: 'Delhi, India'
        },
        {
          userId: 'ADM-0001',
          username: 'admin',
          name: 'System Administrator',
          email: 'admin@oths.edu',
          phone: '9000000001',
          password: 'Admin@123',
          role: 'Admin',
          status: 'Active',
          createdAt: '2026-08-01',
          location: 'Salt Lake, Kolkata'
        }
      ],

      // D2: Tutor Database (3 Approved + 1 Pending Verification)
      tutors: [
        {
          tutorId: 'TUT-2001',
          name: 'Dr. Priya Nair',
          email: 'priya.nair@tutors.org',
          phone: '9845012345',
          location: 'Kolkata, India',
          qualifications: 'Ph.D. in Applied Mathematics, IISc; M.Sc. Mathematics',
          experienceYears: 9,
          subjects: ['Mathematics', 'Physics', 'Calculus'],
          educationLevels: ['High School', 'Undergraduate', 'Competitive Exams'],
          teachingMode: 'Online',
          hourlyFee: 450,
          bio: 'Experienced educator with 9+ years coaching students in Mathematics, Calculus, Linear Algebra, and Physics using structured worksheets.',
          documents: [
            { name: 'PhD_Degree_IISc.pdf', type: 'Degree Certificate', uploadedAt: '2026-09-05', size: '1.4 MB', previewSummary: 'Doctor of Philosophy in Applied Mathematics — IISc (Reg #IISC-2017-4412)', verified: true },
            { name: 'National_ID_Proof.pdf', type: 'Government ID', uploadedAt: '2026-09-05', size: '420 KB', previewSummary: 'Verified Government Identity Document — Dr. Priya Nair', verified: true }
          ],
          verificationStatus: 'Approved',
          verificationRemarks: 'All academic credentials and identity documents verified.',
          verifiedAt: '2026-09-07',
          averageRating: 5.0,
          reviewCount: 1,
          availability: [
            { slotId: 'SLT-301', date: '2026-12-03', startTime: '10:00', endTime: '12:00', teachingMode: 'Online', isBooked: true },
            { slotId: 'SLT-302', date: '2026-12-04', startTime: '16:00', endTime: '18:00', teachingMode: 'Online', isBooked: false },
            { slotId: 'SLT-303', date: '2026-12-05', startTime: '18:00', endTime: '20:00', teachingMode: 'Online', isBooked: false },
            { slotId: 'SLT-304', date: '2026-12-07', startTime: '10:00', endTime: '12:00', teachingMode: 'Online', isBooked: false }
          ]
        },
        {
          tutorId: 'TUT-2002',
          name: 'Arjun Deshmukh',
          email: 'arjun.d@tutors.org',
          phone: '9820198765',
          location: 'Mumbai, India',
          qualifications: 'M.Tech in Computer Science, IIT Bombay',
          experienceYears: 6,
          subjects: ['Computer Science', 'Python Programming', 'Data Structures', 'Algorithms'],
          educationLevels: ['High School', 'Undergraduate', 'Postgraduate'],
          teachingMode: 'Both',
          hourlyFee: 500,
          bio: 'Computer Science mentor specializing in Python, Data Structures, Algorithms, and university engineering coursework.',
          documents: [
            { name: 'MTech_IITB_Transcript.pdf', type: 'Degree Certificate', uploadedAt: '2026-09-14', size: '1.1 MB', previewSummary: 'Master of Technology (CSE) — IIT Bombay, CGPA 9.2/10', verified: true },
            { name: 'Passport_ID.pdf', type: 'Government ID', uploadedAt: '2026-09-14', size: '380 KB', previewSummary: 'Verified Identity Document — Arjun Deshmukh', verified: true }
          ],
          verificationStatus: 'Approved',
          verificationRemarks: 'Verified IIT Bombay degree and teaching background.',
          verifiedAt: '2026-09-16',
          averageRating: 4.5,
          reviewCount: 1,
          availability: [
            { slotId: 'SLT-305', date: '2026-12-03', startTime: '14:00', endTime: '16:00', teachingMode: 'Online', isBooked: false },
            { slotId: 'SLT-306', date: '2026-12-04', startTime: '11:00', endTime: '13:00', teachingMode: 'In-Person', isBooked: true },
            { slotId: 'SLT-307', date: '2026-12-06', startTime: '17:00', endTime: '19:00', teachingMode: 'Online', isBooked: false }
          ]
        },
        {
          tutorId: 'TUT-2003',
          name: 'Prof. Ananya Chatterjee',
          email: 'ananya.c@tutors.org',
          phone: '9830054321',
          location: 'Kolkata, India',
          qualifications: 'M.Sc. in Applied Science, Jadavpur University; B.Ed.',
          experienceYears: 12,
          subjects: ['Mathematics', 'Chemistry', 'Statistics'],
          educationLevels: ['Middle School', 'High School', 'Undergraduate'],
          teachingMode: 'In-Person',
          hourlyFee: 350,
          bio: 'Dedicated Mathematics, Chemistry, and Statistics lecturer in Salt Lake, Kolkata with 12 years of one-on-one mentoring experience.',
          documents: [
            { name: 'MSc_Jadavpur_Certificate.pdf', type: 'Degree Certificate', uploadedAt: '2026-10-01', size: '980 KB', previewSummary: 'Master of Science — Jadavpur University (First Class with Distinction)', verified: true },
            { name: 'BEd_License.pdf', type: 'Teaching License', uploadedAt: '2026-10-01', size: '510 KB', previewSummary: 'Bachelor of Education License — State Academic Council', verified: true }
          ],
          verificationStatus: 'Approved',
          verificationRemarks: 'Credentials verified.',
          verifiedAt: '2026-10-03',
          averageRating: 5.0,
          reviewCount: 1,
          availability: [
            { slotId: 'SLT-308', date: '2026-12-04', startTime: '09:00', endTime: '11:00', teachingMode: 'In-Person', isBooked: false },
            { slotId: 'SLT-309', date: '2026-12-06', startTime: '15:00', endTime: '17:00', teachingMode: 'In-Person', isBooked: false }
          ]
        },
        {
          tutorId: 'TUT-2004',
          name: 'Rohan Verma',
          email: 'rohan.verma@tutors.org',
          phone: '9910077889',
          location: 'Delhi, India',
          qualifications: 'B.Tech Mechanical Engineering, DTU; Certified Physics Coach',
          experienceYears: 4,
          subjects: ['Physics', 'Mathematics'],
          educationLevels: ['High School', 'Competitive Exams'],
          teachingMode: 'Online',
          hourlyFee: 320,
          bio: 'Problem-solving coach focusing on mechanics, electromagnetism, and conceptual mastery for high school students.',
          documents: [
            { name: 'BTech_Degree_DTU.pdf', type: 'Degree Certificate', uploadedAt: '2026-11-22', size: '1.2 MB', previewSummary: 'Bachelor of Technology — Delhi Technological University (2022)', verified: false },
            { name: 'Government_ID_Rohan.pdf', type: 'Government ID', uploadedAt: '2026-11-22', size: '340 KB', previewSummary: 'Identity Verification Card — Rohan Verma', verified: false }
          ],
          verificationStatus: 'Pending Verification',
          verificationRemarks: 'Awaiting administrator credential review.',
          verifiedAt: null,
          averageRating: 0,
          reviewCount: 0,
          availability: [
            { slotId: 'SLT-310', date: '2026-12-05', startTime: '17:00', endTime: '19:00', teachingMode: 'Online', isBooked: false }
          ]
        }
      ],

      // D3a: Hiring Requests
      hiringRequests: [
        {
          requestId: 'REQ-4001',
          studentId: 'STU-1001',
          tutorId: 'TUT-2001',
          subject: 'Mathematics',
          learningRequirements: 'Calculus integration techniques and differential equations for upcoming semester exam.',
          preferredSchedule: '2026-12-03 10:00 - 11:30 (Online)',
          message: 'Hi Dr. Nair, I would like to schedule weekly sessions focusing on integral calculus.',
          status: 'Accepted',
          tutorNote: 'Accepted! Please go ahead and confirm your preferred time slot.',
          createdAt: '2026-11-10',
          updatedAt: '2026-11-11'
        },
        {
          requestId: 'REQ-4002',
          studentId: 'STU-1001',
          tutorId: 'TUT-2002',
          subject: 'Computer Science',
          learningRequirements: 'Recursion, trees, and dynamic programming basics in Python.',
          preferredSchedule: '2026-12-03 14:00 - 15:00 (Online)',
          message: 'Looking for structured coursework guidance and data structures practice.',
          status: 'Pending',
          tutorNote: '',
          createdAt: '2026-11-28',
          updatedAt: '2026-11-28'
        },
        {
          requestId: 'REQ-4003',
          studentId: 'STU-1002',
          tutorId: 'TUT-2002',
          subject: 'Data Structures',
          learningRequirements: 'Graph algorithms and problem-solving review sessions.',
          preferredSchedule: '2026-12-04 11:00 - 12:30 (In-Person)',
          message: 'Need focused DSA coaching over the next 4 weeks.',
          status: 'Accepted',
          tutorNote: 'Accepted! Let us start with graph traversals.',
          createdAt: '2026-11-15',
          updatedAt: '2026-11-16'
        },
        {
          requestId: 'REQ-4004',
          studentId: 'STU-1002',
          tutorId: 'TUT-2001',
          subject: 'Calculus',
          learningRequirements: 'Multivariable calculus and vector integration fundamentals.',
          preferredSchedule: '2026-12-04 16:00 - 17:00 (Online)',
          message: 'Would appreciate help preparing for my university calculus midterm.',
          status: 'Pending',
          tutorNote: '',
          createdAt: '2026-11-30',
          updatedAt: '2026-11-30'
        }
      ],

      // D3b: Bookings & Sessions
      bookings: [
        {
          bookingId: 'BKG-5001',
          requestId: 'REQ-4001',
          studentId: 'STU-1001',
          tutorId: 'TUT-2001',
          slotId: null,
          subject: 'Mathematics',
          date: '2026-11-15',
          startTime: '10:00',
          endTime: '11:30',
          durationHours: 1.5,
          teachingMode: 'Online',
          amount: 675,
          paymentStatus: 'Paid',
          sessionStatus: 'Completed',
          notes: 'Covered definite integrals and substitution method.',
          createdAt: '2026-11-12'
        },
        {
          bookingId: 'BKG-5002',
          requestId: 'REQ-4001',
          studentId: 'STU-1001',
          tutorId: 'TUT-2001',
          slotId: null,
          subject: 'Physics',
          date: '2026-11-22',
          startTime: '16:00',
          endTime: '17:00',
          durationHours: 1,
          teachingMode: 'Online',
          amount: 450,
          paymentStatus: 'Paid',
          sessionStatus: 'Completed',
          notes: 'Electrostatics numerical workshop (completed — ready for student review).',
          createdAt: '2026-11-19'
        },
        {
          bookingId: 'BKG-5003',
          requestId: 'REQ-4001',
          studentId: 'STU-1001',
          tutorId: 'TUT-2001',
          slotId: 'SLT-301',
          subject: 'Mathematics',
          date: '2026-12-03',
          startTime: '10:00',
          endTime: '11:30',
          durationHours: 1.5,
          teachingMode: 'Online',
          amount: 675,
          paymentStatus: 'Unpaid',
          sessionStatus: 'Scheduled',
          notes: 'Upcoming differential equations session.',
          createdAt: '2026-11-29'
        },
        {
          bookingId: 'BKG-5004',
          requestId: 'REQ-4003',
          studentId: 'STU-1002',
          tutorId: 'TUT-2002',
          slotId: null,
          subject: 'Data Structures',
          date: '2026-11-19',
          startTime: '11:00',
          endTime: '12:00',
          durationHours: 1,
          teachingMode: 'Online',
          amount: 500,
          paymentStatus: 'Paid',
          sessionStatus: 'Completed',
          notes: 'Trees and BST balancing.',
          createdAt: '2026-11-16'
        },
        {
          bookingId: 'BKG-5005',
          requestId: 'REQ-4003',
          studentId: 'STU-1002',
          tutorId: 'TUT-2002',
          slotId: 'SLT-306',
          subject: 'Data Structures',
          date: '2026-12-04',
          startTime: '11:00',
          endTime: '12:30',
          durationHours: 1.5,
          teachingMode: 'In-Person',
          amount: 750,
          paymentStatus: 'Paid',
          sessionStatus: 'Scheduled',
          notes: 'Shortest path algorithms.',
          createdAt: '2026-11-27'
        },
        {
          bookingId: 'BKG-5006',
          requestId: null,
          studentId: 'STU-1002',
          tutorId: 'TUT-2003',
          slotId: null,
          subject: 'Statistics',
          date: '2026-11-14',
          startTime: '09:00',
          endTime: '10:00',
          durationHours: 1,
          teachingMode: 'In-Person',
          amount: 350,
          paymentStatus: 'Paid',
          sessionStatus: 'Completed',
          notes: 'Probability distributions.',
          createdAt: '2026-11-11'
        }
      ],

      // D4: Payment Database (Never stores raw card numbers or CVV)
      payments: [
        {
          paymentId: 'PAY-7001',
          transactionId: 'TXN-88419201',
          bookingId: 'BKG-5001',
          studentId: 'STU-1001',
          tutorId: 'TUT-2001',
          amount: 675,
          paymentMethod: 'Card',
          date: '2026-11-12',
          status: 'Success',
          reference: 'Masked Card **** 4242'
        },
        {
          paymentId: 'PAY-7002',
          transactionId: 'TXN-88425510',
          bookingId: 'BKG-5002',
          studentId: 'STU-1001',
          tutorId: 'TUT-2001',
          amount: 450,
          paymentMethod: 'UPI',
          date: '2026-11-19',
          status: 'Success',
          reference: 'aarav@okaxis'
        },
        {
          paymentId: 'PAY-7003',
          transactionId: 'TXN-88431094',
          bookingId: 'BKG-5004',
          studentId: 'STU-1002',
          tutorId: 'TUT-2002',
          amount: 500,
          paymentMethod: 'Net Banking',
          date: '2026-11-16',
          status: 'Success',
          reference: 'HDFC NetBanking'
        },
        {
          paymentId: 'PAY-7004',
          transactionId: 'TXN-88441200',
          bookingId: 'BKG-5005',
          studentId: 'STU-1002',
          tutorId: 'TUT-2002',
          amount: 750,
          paymentMethod: 'UPI',
          date: '2026-11-27',
          status: 'Failed',
          reference: 'Gateway declined (Timeout — retried via Card)'
        },
        {
          paymentId: 'PAY-7005',
          transactionId: 'TXN-88441289',
          bookingId: 'BKG-5005',
          studentId: 'STU-1002',
          tutorId: 'TUT-2002',
          amount: 750,
          paymentMethod: 'Card',
          date: '2026-11-27',
          status: 'Success',
          reference: 'Masked Card **** 8819'
        },
        {
          paymentId: 'PAY-7006',
          transactionId: 'TXN-88411005',
          bookingId: 'BKG-5006',
          studentId: 'STU-1002',
          tutorId: 'TUT-2003',
          amount: 350,
          paymentMethod: 'UPI',
          date: '2026-11-11',
          status: 'Success',
          reference: 'meera@okicici'
        }
      ],

      // D5a: Reviews
      reviews: [
        {
          reviewId: 'REV-8001',
          bookingId: 'BKG-5001',
          studentId: 'STU-1001',
          tutorId: 'TUT-2001',
          rating: 5,
          comment: 'Dr. Priya explains complex calculus proofs clearly and provided helpful practice worksheets.',
          date: '2026-11-16'
        },
        {
          reviewId: 'REV-8002',
          bookingId: 'BKG-5004',
          studentId: 'STU-1002',
          tutorId: 'TUT-2002',
          rating: 4.5,
          comment: 'Great real-world coding examples and structured problem walkthroughs during the session.',
          date: '2026-11-20'
        },
        {
          reviewId: 'REV-8003',
          bookingId: 'BKG-5006',
          studentId: 'STU-1002',
          tutorId: 'TUT-2003',
          rating: 5,
          comment: 'Extremely patient and structured. Made probability distributions easy to grasp.',
          date: '2026-11-15'
        }
      ],

      // D5b: Complaints
      complaints: [
        {
          complaintId: 'CMP-9001',
          userId: 'STU-1002',
          userRole: 'Student',
          complaintType: 'Payment',
          attachmentRef: 'TXN-88441200 / BKG-5005',
          description: 'My initial UPI payment failed with a gateway timeout before I paid by card. Please confirm no duplicate charge occurred.',
          date: '2026-11-28',
          status: 'In Progress',
          resolution: 'Verified gateway log TXN-88441200 was auto-voided; confirming settlement report.'
        },
        {
          complaintId: 'CMP-9002',
          userId: 'TUT-2001',
          userRole: 'Tutor',
          complaintType: 'Booking',
          attachmentRef: 'BKG-5002',
          description: 'Student requested a last-minute schedule adjustment; confirming policy on reschedule cutoff window.',
          date: '2026-11-23',
          status: 'Resolved',
          resolution: 'Clarified 12-hour rescheduling policy with both tutor and student.'
        }
      ],

      // Notifications
      notifications: [
        {
          notificationId: 'NTF-101',
          userId: 'STU-1001',
          type: 'reminder',
          title: 'Upcoming Session Reminder',
          message: 'Your Mathematics session (BKG-5003) with Dr. Priya Nair is scheduled for 2026-12-03 at 10:00. Payment of ₹675.00 is pending.',
          date: '2026-12-01 09:00',
          read: false
        },
        {
          notificationId: 'NTF-102',
          userId: 'STU-1001',
          type: 'review',
          title: 'Session Completed — Leave a Review',
          message: 'Your Physics session (BKG-5002) with Dr. Priya Nair is marked Completed. Share your rating & review!',
          date: '2026-11-22 17:15',
          read: false
        },
        {
          notificationId: 'NTF-103',
          userId: 'TUT-2001',
          type: 'hiring',
          title: 'New Hiring Request Received',
          message: 'Meera Krishnan sent a hiring request (REQ-4004) for Calculus.',
          date: '2026-11-30 15:10',
          read: false
        },
        {
          notificationId: 'NTF-104',
          userId: 'TUT-2002',
          type: 'hiring',
          title: 'New Hiring Request Received',
          message: 'Aarav Sharma sent a hiring request (REQ-4002) for Computer Science.',
          date: '2026-11-28 14:20',
          read: false
        },
        {
          notificationId: 'NTF-105',
          userId: 'ADM-0001',
          type: 'verification',
          title: 'Tutor Awaiting Verification',
          message: 'Rohan Verma (TUT-2004) has submitted qualification certificates and is pending verification.',
          date: '2026-11-29 10:00',
          read: false
        },
        {
          notificationId: 'NTF-106',
          userId: 'ADM-0001',
          type: 'complaint',
          title: 'Active Payment Complaint',
          message: 'Meera Krishnan submitted complaint CMP-9001 regarding payment TXN-88441200.',
          date: '2026-11-28 16:40',
          read: false
        }
      ]
    };
  }

  OTHS.createSeedData = createSeedData;
})(window);
