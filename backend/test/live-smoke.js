import assert from "node:assert/strict";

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
const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
await request("/attendance", {
  token: tokens.teacher,
  method: "POST",
  expected: 422,
  body: {
    class: `Past-date smoke class ${Date.now()}`,
    date: yesterday,
    records: [{ id: teacherStudents[0].id, status: "present" }],
  },
});
await request("/attendance", {
  token: tokens.teacher,
  method: "POST",
  expected: 201,
  body: {
    class: teacherStudents[0].class,
    date: new Date().toISOString().slice(0, 10),
    records: [{ id: teacherStudents[0].id, status: "present" }],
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
assignmentForm.append("subject", "Computer Studies");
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

console.log("Live MySQL/API smoke test passed for admin, teacher, parent, student and donor.");
