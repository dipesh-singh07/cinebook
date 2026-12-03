const request = require("supertest");
const {
  app,
  startTestDB,
  clearTestDB,
  stopTestDB,
  createAuthenticatedUser,
} = require("./setup");

describe("Auth & RBAC API", () => {
  beforeAll(async () => {
    await startTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await stopTestDB();
  });

  it("registers a new user, sets HttpOnly cookie, and excludes password from response", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Aarav Sharma",
      email: "Aarav@CineBook.in",
      password: "StrongPassword1",
    });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("aarav@cinebook.in");
    expect(res.body.user.role).toBe("user");
    expect(res.body.user.password).toBeUndefined();

    const setCookie = res.headers["set-cookie"]?.[0] || "";
    expect(setCookie).toContain("token=");
    expect(setCookie.toLowerCase()).toContain("httponly");
  });

  it("rejects duplicate email registration with 409 Conflict", async () => {
    await request(app).post("/api/auth/register").send({
      name: "User One",
      email: "dup@cinebook.in",
      password: "Password123",
    });

    const dupRes = await request(app).post("/api/auth/register").send({
      name: "User Two",
      email: "DUP@cinebook.in",
      password: "Password123",
    });

    expect(dupRes.status).toBe(409);
  });

  it("rejects invalid login credentials with 401 and allows valid session /me + logout", async () => {
    await createAuthenticatedUser({
      email: "member@cinebook.in",
      password: "ValidPassword1",
    });

    const badLogin = await request(app).post("/api/auth/login").send({
      email: "member@cinebook.in",
      password: "WrongPassword",
    });
    expect(badLogin.status).toBe(401);

    const agent = request.agent(app);
    const loginRes = await agent.post("/api/auth/login").send({
      email: "member@cinebook.in",
      password: "ValidPassword1",
    });
    expect(loginRes.status).toBe(200);

    const meRes = await agent.get("/api/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe("member@cinebook.in");

    const logoutRes = await agent.post("/api/auth/logout");
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get("/api/auth/me");
    expect(afterLogout.status).toBe(401);
  });

  it("enforces authentication (401) and admin role authorization (403) on /api/admin/*", async () => {
    const anonRes = await request(app).get("/api/admin/stats");
    expect(anonRes.status).toBe(401);

    const { agent: userAgent } = await createAuthenticatedUser({
      email: "regular@cinebook.in",
      role: "user",
    });
    const forbiddenRes = await userAgent.get("/api/admin/stats");
    expect(forbiddenRes.status).toBe(403);

    const { agent: adminAgent } = await createAuthenticatedUser({
      email: "admin@cinebook.in",
      role: "admin",
    });
    const okRes = await adminAgent.get("/api/admin/stats");
    expect(okRes.status).toBe(200);
    expect(okRes.body.stats).toHaveProperty("moviesCount");
  });
});
