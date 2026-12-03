const request = require("supertest");
const {
  app,
  startTestDB,
  clearTestDB,
  stopTestDB,
  createAuthenticatedUser,
  createCatalogFixture,
} = require("./setup");

describe("Catalog, Showtimes & Admin Validation API", () => {
  beforeAll(async () => {
    await startTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await stopTestDB();
  });

  it("filters movies by city based on upcoming shows and resists NoSQL operator injection", async () => {
    const { movieA, movieB } = await createCatalogFixture();

    const delhiRes = await request(app).get("/api/movies?city=Delhi-NCR");
    expect(delhiRes.status).toBe(200);
    expect(delhiRes.body.movies).toHaveLength(1);
    expect(delhiRes.body.movies[0]._id).toBe(movieA._id.toString());

    const mumbaiRes = await request(app).get("/api/movies?city=Mumbai");
    expect(mumbaiRes.status).toBe(200);
    expect(mumbaiRes.body.movies).toHaveLength(1);
    expect(mumbaiRes.body.movies[0]._id).toBe(movieB._id.toString());

    // Attempt NoSQL operator injection (?genre[$ne]=Drama)
    const injectionRes = await request(app).get("/api/movies?genre[$ne]=Drama");
    expect(injectionRes.status).toBe(200);
    expect(injectionRes.body.movies).toHaveLength(2);
  });

  it("excludes past shows by default in GET /api/shows and returns 400 on invalid IDs", async () => {
    const { futureShow, pastShow } = await createCatalogFixture();

    const res = await request(app).get("/api/shows?city=Delhi-NCR");
    expect(res.status).toBe(200);
    const ids = res.body.shows.map((s) => s._id);
    expect(ids).toContain(futureShow._id.toString());
    expect(ids).not.toContain(pastShow._id.toString());

    const badId = await request(app).get("/api/shows/not-a-valid-id");
    expect(badId.status).toBe(400);
  });

  it("validates admin movie/show updates and blocks rescheduling shows with active bookings", async () => {
    const { futureShow } = await createCatalogFixture();
    const { agent: adminAgent } = await createAuthenticatedUser({
      email: "admin@cinebook.in",
      role: "admin",
    });

    // Invalid pricing on show update must be rejected
    const badPriceRes = await adminAgent
      .put(`/api/admin/shows/${futureShow._id}`)
      .send({ pricing: { Recliner: -100 } });
    expect(badPriceRes.status).toBe(400);

    // Book a seat on futureShow
    const { agent: userAgent } = await createAuthenticatedUser({
      email: "buyer@cinebook.in",
      role: "user",
    });
    const bookRes = await userAgent.post("/api/bookings").send({
      showId: futureShow._id.toString(),
      seats: ["A1"],
    });
    expect(bookRes.status).toBe(201);

    // Admin cannot change startTime or delete show once confirmed bookings exist
    const rescheduleRes = await adminAgent
      .put(`/api/admin/shows/${futureShow._id}`)
      .send({ startTime: "21:15" });
    expect(rescheduleRes.status).toBe(409);

    const deleteRes = await adminAgent.delete(`/api/admin/shows/${futureShow._id}`);
    expect(deleteRes.status).toBe(409);

    // Admin bookings list & health endpoint
    const bookingsList = await adminAgent.get("/api/admin/bookings?status=confirmed");
    expect(bookingsList.status).toBe(200);
    expect(bookingsList.body.bookings).toHaveLength(1);

    const healthRes = await request(app).get("/api/health");
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.db).toBe("connected");
  });
});
