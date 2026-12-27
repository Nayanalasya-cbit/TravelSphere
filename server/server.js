require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const authRoutes = require("./routes/authRoutes");
const tripRoutes = require("./routes/tripRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const userRoutes = require("./routes/userRoutes");
const aiRoutes = require("./routes/aiRoutes");
const photoRoutes = require("./routes/photoRoutes");
const plannerRoutes = require("./routes/plannerRoutes");
const destinationRoutes = require("./routes/destinationRoutes");
const guideRoutes = require("./routes/guideRoutes");
const weatherRoutes = require("./routes/weatherRoutes");
const rateRoutes = require("./routes/rateRoutes");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { logEmailStatus } = require("./services/passwordReset");
const cors = require("cors");

const missingEnv = ["MONGO_URL", "JWT_SECRET"].filter((name) => !process.env[name]);
if (missingEnv.length > 0) {
  console.error(`Missing environment variables: ${missingEnv.join(", ")}`);
  process.exit(1);
}

// Second line of defence behind Zod: neutralises $ operators in query filters.
mongoose.set("sanitizeFilter", true);

const app = express();

// Number of proxies in front of the app, so req.ip is the real visitor.
// Keep 0 locally. See .env.example for hosted environments.
app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS) || 0);

app.use(cors());
app.use(express.json({ limit: "300kb" })); // a long itinerary can pass the 100kb default

app.use("/api/auth", authRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/users", userRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/photos", photoRoutes);
app.use("/api/planner", plannerRoutes);
app.use("/api/destinations", destinationRoutes);
app.use("/api/guides", guideRoutes);
app.use("/api/weather", weatherRoutes);
app.use("/api/rates", rateRoutes);

mongoose.connect(process.env.MONGO_URL)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log(err));

app.get("/", (req, res) => {
  res.send("TravelSphere Server Running");
});

// These must stay last.
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  logEmailStatus();
  console.log(`Server running on port ${PORT}`);
});
