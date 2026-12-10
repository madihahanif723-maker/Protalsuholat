let appPromise;

async function getApp() {
  if (!appPromise) {
    appPromise = import("../server/src/app.js").then(({ default: app }) => {
      app.set("io", {
        to: () => ({ emit: () => {} }),
        emit: () => {},
      });
      return app;
    });
  }
  return appPromise;
}

module.exports = async function handler(req, res) {
  const missing = ["MONGO_URI", "JWT_SECRET"].filter((name) => !process.env[name]);
  if (missing.length) {
    return res.status(503).json({
      message: `API is not configured. Set ${missing.join(" and ")} in the Vercel project environment.`,
    });
  }

  try {
    const [app, { connectDB }] = await Promise.all([
      getApp(),
      import("../server/src/config/db.js"),
    ]);
    await connectDB();
    return app(req, res);
  } catch (error) {
    console.error("[api] startup or database connection failed", {
      name: error?.name,
      code: error?.code,
    });
    return res.status(503).json({
      message: "API database connection failed. Check MONGO_URI and MongoDB Atlas Network Access.",
    });
  }
};
