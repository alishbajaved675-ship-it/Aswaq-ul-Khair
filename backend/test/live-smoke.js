import assert from "node:assert/strict";
import { todayIso } from "../src/utils/validation.js";

const base = process.env.API_URL || "http://127.0.0.1:5000/api";
const accounts = {
  admin: ["admin@aswaq.edu", "adminpassword"],
  teacher: ["ahmadraza@aswaq.edu", "teacherpassword"],
  parent: ["abdulrahman@aswaq.edu", "parentpassword"],
  student: ["muhammadahmad@aswaq.edu", "studentpassword"],
  donor: ["donor@aswaq.edu", "donorpassword"],
};

async function request(
  path,
  { token, method = "GET", body, expected = 200, raw = false } = {},
) {
  const isFormData = body instanceof FormData;
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body && !isFormData ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });
  assert.equal(response.status, expected, `${method} ${path} returned ${response.status}`);
  if (raw) return response;
  return response.status === 204 ? null : response.json();
}

const tokens = {};
for (const [role, [email, password]] of Object.entries(accounts)) {
  const session = await request("/auth/login", { method: "POST", body: { email, password } });
  assert.equal(session.user.role, role);
  assert.ok(session.token);
  tokens[role] = session.token;
}

await request("/auth/register", {
  method: "POST",
  expected: 422,
  body: {
    name: "Weak Password Test",
    email: `weak-${Date.now()}@example.invalid`,
    password: "password",
    role: "donor",
  },
});

const adminStudents = await request("/students", { token: tokens.admin });
const adminUsers = await request("/users", { token: tokens.admin });
const courses = await request("/courses", { token: tokens.admin });
assert.ok(adminStudents.length >= 1 && adminUsers.length >= 5 && courses.length >= 1);

const teacherStudents = await request("/students", { token: tokens.teacher });
assert.ok(teacherStudents.length >= 1);
const studentRows = await request("/students", { token: tokens.student });
const testStudent = studentRows[0];
assert.ok(testStudent && teacherStudents.some((student) => student.id === testStudent.id));
const assignedCourses = await request("/courses", { token: tokens.teacher });
const assignedCourse = assignedCourses.find((course) => course.name === testStudent.class);
assert.ok(assignedCourse?.subjects.length, "Demo teacher must teach the demo student's class");
const subject = assignedCourse.subjects[0];
const today = todayIso();
const yesterday = new Date(new Date(`${today}T12:00:00Z`).getTime() - 86400000).toISOString().slice(0, 10);
await request("/attendance", {
  token: tokens.teacher,
  method: "POST",
  expected: 422,
  body: {
    class: `Past-date smoke class ${Date.now()}`,
    subject,
    date: yesterday,
    records: [{ id: teacherStudents[0].id, status: "present" }],
  },
});
await request("/attendance", {
  token: tokens.teacher,
  method: "POST",
  expected: 201,
  body: {
    class: assignedCourse.name,
    subject,
    date: today,
    records: [{ id: testStudent.id, status: "present" }],
  },
});
const note = await request("/notes", {
  token: tokens.teacher,
  method: "POST",
  expected: 201,
  body: {
    studentId: teacherStudents[0].id,
    title: "Smoke-test note",
    note: "Temporary note used to verify the teacher/student notes workflow.",
  },
});
const teacherNotes = await request("/notes", { token: tokens.teacher });
assert.ok(teacherNotes.some((item) => item.id === note.id));
await request(`/notes/${note.id}`, {
  token: tokens.teacher,
  method: "DELETE",
  expected: 204,
});

const classNoteTitle = `Class smoke note ${Date.now()}`;
const classNote = await request("/notes", {
  token: tokens.teacher,
  method: "POST",
  expected: 201,
  body: {
    className: teacherStudents[0].class,
    title: classNoteTitle,
    note: "Temporary class note used to verify class-based distribution.",
  },
});
assert.ok(classNote.recipientCount >= 1);
const distributedNotes = (await request("/notes", { token: tokens.teacher })).filter(
  (item) => item.title === classNoteTitle,
);
assert.equal(distributedNotes.length, classNote.recipientCount);
for (const distributedNote of distributedNotes)
  await request(`/notes/${distributedNote.id}`, {
    token: tokens.teacher,
    method: "DELETE",
    expected: 204,
  });

const parentStudents = await request("/students", { token: tokens.parent });
const parentAttendance = await request("/attendance", { token: tokens.parent });
assert.ok(parentStudents.length >= 1 && parentAttendance.length >= 1);
const studentNotices = await request("/announcements", { token: tokens.student });
const parentNotices = await request("/announcements", { token: tokens.parent });
assert.ok(studentNotices.some((item) => item.targetRole === "student"));
assert.ok(parentNotices.some((item) => item.targetRole === "parent"));
assert.ok(studentNotices.every((item) => item.targetRole !== "parent"));
assert.ok(parentNotices.every((item) => item.targetRole !== "student"));

const assignmentSuffix = Date.now();
const pastAssignmentForm = new FormData();
pastAssignmentForm.append("title", `Past assignment ${assignmentSuffix}`);
pastAssignmentForm.append("subject", "Validation Test");
pastAssignmentForm.append("courseId", assignedCourse.id);
pastAssignmentForm.append("description", "This past due date must be rejected.");
pastAssignmentForm.append("dueDate", yesterday);
await request("/assignments", {
  token: tokens.teacher,
  method: "POST",
  expected: 422,
  body: pastAssignmentForm,
});
const assignmentForm = new FormData();
assignmentForm.append("title", `File upload smoke test ${assignmentSuffix}`);
assignmentForm.append("subject", subject);
assignmentForm.append("courseId", assignedCourse.id);
assignmentForm.append("description", "Temporary assignment used to verify file uploads.");
assignmentForm.append(
  "dueDate",
  new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
);
assignmentForm.append(
  "file",
  new Blob(["Smoke-test teacher document"], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  }),
  "teacher-assignment.docx",
);
const createdAssignment = await request("/assignments", {
  token: tokens.teacher,
  method: "POST",
  expected: 201,
  body: assignmentForm,
});
const teacherAttachment = await request(
  `/assignments/${createdAssignment.id}/attachment`,
  { token: tokens.student, raw: true },
);
assert.equal(await teacherAttachment.text(), "Smoke-test teacher document");

const submissionForm = new FormData();
submissionForm.append(
  "file",
  new Blob(["%PDF-1.4\nAswaq smoke test\n"], { type: "application/pdf" }),
  "aswaq-smoke-test.pdf",
);
await request(`/assignments/${createdAssignment.id}/submissions`, {
  token: tokens.student,
  method: "POST",
  expected: 201,
  body: submissionForm,
});
const submittedAssignments = await request("/assignments", { token: tokens.student });
const submittedAssignment = submittedAssignments.find(
  (assignment) => assignment.id === createdAssignment.id,
);
assert.equal(submittedAssignment.submissions[0].fileName, "aswaq-smoke-test.pdf");
const submittedFile = await request(
  submittedAssignment.submissions[0].downloadUrl,
  { token: tokens.student, raw: true },
);
assert.match(await submittedFile.text(), /Aswaq smoke test/);
await request(`/assignments/${createdAssignment.id}`, {
  token: tokens.teacher,
  method: "DELETE",
  expected: 204,
});

const needs = await request("/donations/needs", { token: tokens.donor });
assert.ok(needs.length >= 1);
const donation = await request("/donations", {
  token: tokens.donor,
  method: "POST",
  expected: 201,
  body: { needId: needs[0].id, amount: 100, donationKind: "Sadaqah", status: "Pledged" },
});
const donorLedger = await request("/donations", { token: tokens.donor });
assert.ok(donorLedger.some((item) => item.id === donation.id && item.donationKind === "Sadaqah"));
await request(`/donations/${donation.id}/status`, {
  token: tokens.admin,
  method: "PUT",
  body: { status: "Received" },
});
const confirmedLedger = await request("/donations", { token: tokens.donor });
assert.ok(confirmedLedger.some((item) => item.id === donation.id && item.status === "Received"));
await request(`/donations/${donation.id}`, { token: tokens.admin, method: "DELETE", expected: 204 });

const zakatYear = new Date().getFullYear();
const savedZakat = await request("/donations/zakat-profile", {
  token: tokens.donor,
  method: "PUT",
  body: {
    zakatYear,
    goldValue: 500000,
    silverValue: 0,
    cashSavings: 300000,
    investments: 0,
    businessAssets: 0,
    receivables: 0,
    liabilities: 100000,
    nisabThreshold: 200000,
  },
});
assert.equal(savedZakat.calculatedDue, 17500);
const loadedZakat = await request(`/donations/zakat-profile?year=${zakatYear}`, { token: tokens.donor });
assert.equal(loadedZakat.calculatedDue, 17500);

const pickupDate = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
const goodsDonation = await request("/donations/in-kind", {
  token: tokens.donor,
  method: "POST",
  expected: 201,
  body: {
    category: "Ration",
    phone: "03001234567",
    pickupAddress: "Aswaq live smoke test collection address",
    preferredDate: pickupDate,
    notes: "Temporary live-test pledge",
    items: [
      { name: "Cooking Oil", quantity: 5, unit: "Litre", itemCondition: "Sealed" },
      { name: "Flour", quantity: 3, unit: "Bag", itemCondition: "Sealed" },
    ],
  },
});
const goodsLedger = await request("/donations/in-kind", { token: tokens.donor });
assert.ok(goodsLedger.some((item) => item.id === goodsDonation.id && item.items.length === 2));
await request(`/donations/in-kind/${goodsDonation.id}/status`, {
  token: tokens.admin,
  method: "PUT",
  body: { status: "Scheduled" },
});
await request(`/donations/in-kind/${goodsDonation.id}`, {
  token: tokens.admin,
  method: "DELETE",
  expected: 204,
});

const suffix = Date.now().toString().slice(-8);
const course = await request("/courses", {
  token: tokens.admin,
  method: "POST",
  expected: 201,
  body: { name: `Smoke Course ${suffix}`, description: "Temporary live-test course" },
});
await request(`/courses/${course.id}`, {
  token: tokens.admin,
  method: "PUT",
  body: { name: `Smoke Course ${suffix}`, description: "Updated temporary live-test course" },
});
await request(`/courses/${course.id}`, { token: tokens.admin, method: "DELETE", expected: 204 });

await request("/users", { token: tokens.donor, expected: 403 });


// Fresh-install coverage: every dataset used by each portal must load.
const commonReads = ["/students", "/courses", "/attendance", "/results", "/assignments",
  "/timetables", "/hostel-rooms", "/announcements", "/notes", "/donations/needs"];
for (const role of Object.keys(tokens)) {
  for (const path of commonReads) await request(path, { token: tokens[role] });
}
for (const role of ["admin", "teacher", "student", "parent"])
  for (const path of ["/course-content", "/course-progress"])
    await request(path, { token: tokens[role] });
for (const role of ["admin", "student", "parent"])
  for (const path of ["/fees", "/fees/vouchers"])
    await request(path, { token: tokens[role] });
for (const path of ["/academic-sessions", "/academic-sessions/progressions",
  "/academic-sessions/promotions", "/academic-sessions/graduates", "/settings"])
  await request(path, { token: tokens.admin });
for (const path of ["/student-services/date-sheet", "/student-services/scholarships",
  "/student-services/scholarship-programs", "/students/me/siblings"])
  await request(path, { token: tokens.student });

// Check that teacher attendance reaches exactly the linked student and parent.
for (const role of ["student", "parent"]) {
  const records = await request("/attendance", { token: tokens[role] });
  assert.ok(records.some((item) => item.date === today && item.class === assignedCourse.name &&
    item.subject === subject && item.records.some((record) => record.id === testStudent.id &&
      record.status === "present")), role + " must see the saved attendance");
}
const studentTimetable = await request("/timetables", { token: tokens.student });
const teacherTimetable = await request("/timetables", { token: tokens.teacher });
for (const item of studentTimetable.filter((row) => row.subject === subject))
  assert.ok(teacherTimetable.some((row) => row.id === item.id && row.time === item.time &&
    row.room === item.room), "Teacher and student must share timetable entries");

// Generated demo files must exist in a fresh clone; no private uploads are needed.
const materials = await request("/course-content", { token: tokens.student });
assert.ok(materials.length);
for (const material of materials) {
  const file = await request(material.downloadUrl, { token: tokens.student, raw: true });
  assert.ok((await file.arrayBuffer()).byteLength > 0);
}
const demoAssignments = await request("/assignments", { token: tokens.student });
for (const assignment of demoAssignments) {
  if (assignment.attachmentUrl)
    await request(assignment.attachmentUrl, { token: tokens.student, raw: true });
  for (const submission of assignment.submissions)
    await request(submission.downloadUrl, { token: tokens.student, raw: true });
}
const vouchers = await request("/fees/vouchers", { token: tokens.admin });
for (const voucher of vouchers.filter((item) => item.proofAvailable))
  await request(`/fees/vouchers/${voucher.id}/payment-proof`, { token: tokens.admin, raw: true });

// Verify the actual parent-uploaded bytes survive review and approval.
const payable = (await request("/fees/vouchers", { token: tokens.parent }))
  .find((item) => ["Unpaid", "Overdue", "Rejected"].includes(item.status));
assert.ok(payable, "The demo parent needs an unpaid voucher for the fee workflow");
const proofText = "%PDF-1.4\nLocal evaluation payment proof\n%%EOF";
const submitProof = async () => {
  const form = new FormData();
  form.append("paymentMethod", "Bank Transfer");
  form.append("transactionReference", `TEST-${Date.now()}`);
  form.append("proof", new Blob([proofText], { type: "application/pdf" }), "test-proof.pdf");
  return request(`/fees/vouchers/${payable.id}/submit-payment`,
    { token: tokens.parent, method: "POST", body: form, expected: 201 });
};
await submitProof();
const proof = await request(`/fees/vouchers/${payable.id}/payment-proof`,
  { token: tokens.admin, raw: true });
assert.equal(await proof.text(), proofText);
await request(`/fees/vouchers/${payable.id}/payment-proof`,
  { token: tokens.donor, expected: 403 });
await request(`/fees/vouchers/${payable.id}/review`, {
  token: tokens.admin, method: "PUT",
  body: { decision: "Rejected", reviewNote: "Test rejection: please attach a clearer receipt." },
});
const feeNotices = await request("/announcements", { token: tokens.parent });
assert.ok(feeNotices.some((item) => JSON.stringify(item).includes("Test rejection")));
await submitProof();
await request(`/fees/vouchers/${payable.id}/review`, {
  token: tokens.admin, method: "PUT", body: { decision: "Verified" },
});
const paidVouchers = await request("/fees/vouchers", { token: tokens.parent });
assert.equal(paidVouchers.find((item) => item.id === payable.id).status, "Paid");

console.log("Live MySQL/API smoke test passed for all five roles, portal datasets, linked attendance, timetable, demo files and fee receipt review.");
