import { z } from "zod";
import { pool, withTransaction } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
export async function list(req, res) {
  const [rooms] = await pool.query(
    `SELECT r.id,r.room_no AS no,r.floor,r.capacity,COUNT(a.id) AS occupied FROM hostel_rooms r LEFT JOIN hostel_allocations a ON a.room_id=r.id AND a.released_at IS NULL GROUP BY r.id ORDER BY r.room_no`,
  );
  const [occupants] = await pool.query(
    `SELECT a.room_id,s.roll_no AS id,s.name,s.user_id FROM hostel_allocations a JOIN students s ON s.id=a.student_id WHERE a.released_at IS NULL`,
  );
  let output = rooms.map((r) => ({
    ...r,
    capacity: Number(r.capacity),
    occupied: Number(r.occupied),
    status:
      Number(r.occupied) >= Number(r.capacity)
        ? "Full"
        : Number(r.occupied) === 0
          ? "Empty"
          : "Available",
    occupants: occupants
      .filter((o) => o.room_id === r.id)
      .map(({ room_id, user_id, ...o }) => o),
  }));
  if (req.user.role === "student")
    output = output.filter((room) =>
      occupants.some((o) => o.room_id === room.id && o.user_id === req.user.id),
    );
  else if (req.user.role !== "admin") output = [];
  res.json(output);
}
export async function create(req, res) {
  const i = z
    .object({
      no: z.string().trim().min(1).max(20).regex(/^[A-Za-z0-9-]+$/, "Room number may contain letters, numbers, and dashes only."),
      floor: z.string().trim().min(1).max(40),
      capacity: z.coerce.number().int().min(1).max(1000),
    })
    .passthrough()
    .parse(req.body);
  await pool.execute(
    "INSERT INTO hostel_rooms (room_no,floor,capacity) VALUES (?,?,?)",
    [i.no, i.floor, i.capacity],
  );
  res.status(201).json({ id: i.no });
}
export async function update(req, res) {
  const i = z
    .object({
      capacity: z.coerce.number().int().min(1).max(1000).optional(),
      floor: z.string().max(40).optional(),
      occupants: z
        .array(z.object({ id: z.string(), name: z.string().optional() }))
        .refine((items) => new Set(items.map((item) => item.id)).size === items.length, "A student cannot occupy the same room twice.")
        .optional(),
    })
    .passthrough()
    .parse(req.body);
  await withTransaction(async (c) => {
    const [[room]] = await c.execute(
      "SELECT id,capacity FROM hostel_rooms WHERE room_no=? FOR UPDATE",
      [req.params.no],
    );
    if (!room) throw new AppError(404, "Room not found.");
    if (i.capacity || i.floor)
      await c.execute(
        "UPDATE hostel_rooms SET capacity=COALESCE(?,capacity),floor=COALESCE(?,floor) WHERE id=?",
        [i.capacity || null, i.floor || null, room.id],
      );
    if (i.occupants) {
      if (i.occupants.length > (i.capacity || room.capacity))
        throw new AppError(422, "Room capacity cannot be exceeded.");
      await c.execute(
        "UPDATE hostel_allocations SET released_at=CURDATE() WHERE room_id=? AND released_at IS NULL",
        [room.id],
      );
      for (const occupant of i.occupants) {
        const [[s]] = await c.execute(
          "SELECT id FROM students WHERE roll_no=?",
          [occupant.id],
        );
        if (!s) throw new AppError(422, `Student ${occupant.id} does not exist.`);
        await c.execute(
            `INSERT INTO hostel_allocations (room_id,student_id,allocated_at,released_at) VALUES (?,?,CURDATE(),NULL) ON DUPLICATE KEY UPDATE room_id=VALUES(room_id),allocated_at=CURDATE(),released_at=NULL`,
            [room.id, s.id],
          );
      }
    }
  });
  res.json({ message: "Room updated." });
}
