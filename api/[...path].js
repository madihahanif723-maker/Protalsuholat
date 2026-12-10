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
  const [app, { connectDB }] = await Promise.all([
    getApp(),
    import("../server/src/config/db.js"),
  ]);
  await connectDB();
  return app(req, res);
};
