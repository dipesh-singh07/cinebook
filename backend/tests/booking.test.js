const Booking = require("../models/Booking");
const Show = require("../models/Show");
const {
  startTestDB,
  clearTestDB,
  stopTestDB,
  createAuthenticatedUser,
  createCatalogFixture,
} = require("./setup");

describe("Booking Reliability, Concurrency, Holds & Cancellation", () => {
  beforeAll(async () => {
    await startTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await stopTestDB();
  });

  it("ignores client-tampered pricing and computes authoritative subtotal + fee + GST on server", async () => {
    const { futureShow } = await createCatalogFixture();
    const { agent } = await createAuthenticatedUser({ email: "pricecheck@cinebook.in" });

    // A1 & A2 are Recliner @ 600 each => subtotal = 1200, fee = 50 (2*25), gst = 9 (18% of 50) => 1259
    const res = await agent.post("/api/bookings").send({
      showId: futureShow._id.toString(),
      seats: ["a1", "A2"],
      totalAmount: 1,
      priceBreakdown: { subtotal: 1, convenienceFee: 0, gst: 0 },
      paymentMethod: "Card",
    });

    expect(res.status).toBe(201);
    expect(res.body.booking.priceBreakdown).toEqual({
      subtotal: 1200,
      convenienceFee: 50,
      gst: 9,
    });
    expect(res.body.booking.totalAmount).toBe(1259);
    expect(res.body.booking.paymentMethod).toBe("Card");
    expect(res.body.booking.bookingReference).toMatch(/^CB-\d{8}-[A-F0-9]{8}$/);
  });

  it("prevents double booking under simultaneous concurrent requests (Promise.all)", async () => {
    const { futureShow } = await createCatalogFixture();
    const { agent: userOne } = await createAuthenticatedUser({ email: "race1@cinebook.in" });
    const { agent: userTwo } = await createAuthenticatedUser({ email: "race2@cinebook.in" });

    const [res1, res2] = await Promise.all([
      userOne.post("/api/bookings").send({
        showId: futureShow._id.toString(),
        seats: ["D4", "D5"],
      }),
      userTwo.post("/api/bookings").send({
        showId: futureShow._id.toString(),
        seats: ["D5", "D6"],
      }),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const conflictRes = res1.status === 409 ? res1 : res2;
    expect(conflictRes.body.code).toBe("SEAT_CONFLICT");

    const bookingsCount = await Booking.countDocuments();
    expect(bookingsCount).toBe(1);

    const updatedShow = await Show.findById(futureShow._id).lean();
    const bookedNumbers = updatedShow.seats
      .filter((s) => s.status === "booked")
      .map((s) => s.seatNumber);
    expect(bookedNumbers).toHaveLength(2);
    expect(bookedNumbers).toContain("D5");
  });

  it("supports temporary seat holds, blocks competing users, and recovers expired holds", async () => {
    const { futureShow } = await createCatalogFixture();
    const { agent: userOne } = await createAuthenticatedUser({ email: "hold1@cinebook.in" });
    const { agent: userTwo } = await createAuthenticatedUser({ email: "hold2@cinebook.in" });

    const holdRes = await userOne.post("/api/bookings/hold").send({
      showId: futureShow._id.toString(),
      seats: ["C1", "C2"],
    });
    expect(holdRes.status).toBe(200);
    expect(holdRes.body.hold.totalAmount).toBe(759); // 2*350 + 50 + 9

    // Competing user cannot hold or book C2 while active hold exists
    const blockedRes = await userTwo.post("/api/bookings").send({
      showId: futureShow._id.toString(),
      seats: ["C2"],
    });
    expect(blockedRes.status).toBe(409);
    expect(blockedRes.body.unavailableSeats).toContain("C2");

    // Simulate hold expiration in DB
    await Show.updateOne(
      { _id: futureShow._id },
      { $set: { "seats.$[s].holdExpiresAt": new Date(Date.now() - 60000) } },
      { arrayFilters: [{ "s.seatNumber": { $in: ["C1", "C2"] } }] }
    );

    // User Two can now claim C2 cleanly
    const claimExpiredRes = await userTwo.post("/api/bookings").send({
      showId: futureShow._id.toString(),
      seats: ["C2"],
    });
    expect(claimExpiredRes.status).toBe(201);

    // Show detail endpoint also reports C1 back as available
    const showRes = await userOne.get(`/api/shows/${futureShow._id}`);
    const c1 = showRes.body.show.seats.find((s) => s.seatNumber === "C1");
    expect(c1.status).toBe("available");
  });

  it("rolls back Show seat updates if Booking creation fails mid-transaction", async () => {
    const { futureShow } = await createCatalogFixture();
    const { agent } = await createAuthenticatedUser({ email: "rollback@cinebook.in" });

    const spy = vi.spyOn(Booking, "create").mockRejectedValueOnce(new Error("Simulated DB failure"));

    const res = await agent.post("/api/bookings").send({
      showId: futureShow._id.toString(),
      seats: ["E1", "E2"],
    });

    expect(res.status).toBe(500);
    expect(spy).toHaveBeenCalledTimes(1);

    const showAfter = await Show.findById(futureShow._id).lean();
    const e1 = showAfter.seats.find((s) => s.seatNumber === "E1");
    const e2 = showAfter.seats.find((s) => s.seatNumber === "E2");
    expect(e1.status).toBe("available");
    expect(e2.status).toBe("available");
  });

  it("rejects bookings on past shows and enforces ownership + transactional cancellation", async () => {
    const { futureShow, pastShow } = await createCatalogFixture();
    const { agent: ownerAgent } = await createAuthenticatedUser({ email: "owner@cinebook.in" });
    const { agent: otherAgent } = await createAuthenticatedUser({ email: "other@cinebook.in" });
    const { agent: adminAgent } = await createAuthenticatedUser({
      email: "admin@cinebook.in",
      role: "admin",
    });

    // Past show booking rejected
    const pastRes = await ownerAgent.post("/api/bookings").send({
      showId: pastShow._id.toString(),
      seats: ["A1"],
    });
    expect(pastRes.status).toBe(400);
    expect(pastRes.body.code).toBe("SHOW_EXPIRED");

    // Create valid booking
    const createRes = await ownerAgent.post("/api/bookings").send({
      showId: futureShow._id.toString(),
      seats: ["G1", "G2"],
    });
    expect(createRes.status).toBe(201);
    const bookingId = createRes.body.booking._id;
    const bookingRef = createRes.body.booking.bookingReference;

    // Other user cannot view or cancel
    const otherView = await otherAgent.get(`/api/bookings/${bookingId}`);
    expect(otherView.status).toBe(403);
    const otherCancel = await otherAgent.post(`/api/bookings/${bookingId}/cancel`);
    expect(otherCancel.status).toBe(403);

    // Admin can verify ticket by reference
    const verifyRes = await adminAgent.get(`/api/admin/bookings/verify/${bookingRef}`);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.booking.bookingReference).toBe(bookingRef);

    // Owner cancels booking -> seats released back to available
    const cancelRes = await ownerAgent
      .post(`/api/bookings/${bookingId}/cancel`)
      .send({ reason: "Plans changed" });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.bookingStatus).toBe("cancelled");
    expect(cancelRes.body.booking.paymentStatus).toBe("refunded");

    // Re-cancelling returns 409
    const cancelAgain = await ownerAgent.post(`/api/bookings/${bookingId}/cancel`);
    expect(cancelAgain.status).toBe(409);

    // Released seats can now be booked by another user
    const rebookRes = await otherAgent.post("/api/bookings").send({
      showId: futureShow._id.toString(),
      seats: ["G1", "G2"],
    });
    expect(rebookRes.status).toBe(201);
  });
});
