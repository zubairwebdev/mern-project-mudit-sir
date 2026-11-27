import express from "express";
import morgan from "morgan";
import dotenv from "dotenv";
import cors from "cors";
import { connectToDb } from "./src/config/db.js";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";

import { runCode } from "./src/utils/codeRunner.js";

dotenv.config();

import { GoogleGenerativeAI } from "@google/generative-ai";

connectToDb();

const app = express();

app.use(express.json());
app.use(morgan("dev"));
app.use(cors());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (_req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(200).json({
    success: true,
    api: "running",
    database: databaseConnected ? "connected" : "disconnected",
    mode: databaseConnected ? "full" : "limited",
  });
});

// Gemini API Integration
app.post("/api/gemini", async (req, res) => {
  try {
    const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
    if (!prompt) {
      return res.status(400).json({ success: false, error: "Prompt is required" });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ success: false, error: "Chat support is not configured. Set GEMINI_API_KEY in backend/.env." });
    }
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    });
    const result = await model.generateContent(prompt);
    return res.status(200).json({ success: true, response: result.response.text() });
  } catch (error) {
    console.error("Error in Gemini API call:", error.message);
    return res
      .status(502)
      .json({ success: false, error: "Chat support could not get a response. Check the Gemini model and API key." });
  }
});

// 🔹 API to Execute Code

// Updated API endpoint
app.post("/api/execute", async (req, res) => {
  try {
    const { language, code, inputData } = req.body;
    if (!language || !code) {
      return res.status(400).json({ error: "Language and code are required" });
    }

    const output = await runCode(language, code, inputData || "");
    res.json({ output });
  } catch (error) {
    res.status(422).json({ error: error.message });
  }
});

app.post("/api/run-code", async (req, res) => {
  try {
    const { language, code, input } = req.body;
    const output = await runCode(language, code, input || "");
    res.json({ output });
  } catch (error) {
    res.status(422).json({ error: error.message });
  }
});

// Contact us api

app.post("/api/contact", (req, res) => {
  const { name, email, subject, message } = req.body;

  // Basic validation
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ error: "All fields are required" });
  }

  // Here you could add logic to store the message, send an email, etc.
  console.log(`New message from ${name} <${email}>`);
  console.log(`Subject: ${subject}`);
  console.log(`Message: ${message}`);

  res.status(200).json({
    success: true,
    message: "Message received successfully",
  });
});

// Routes
import userRoutes from "./src/routes/user.routes.js";
import dsaProblemRoutes from "./src/routes/dsaproblem.routes.js";
import categoryRoutes from "./src/routes/category.routes.js";
import MockTestRoutes from "./src/routes/MockTest.routes.js";
import MockCategoryRoutes from "./src/routes/MockTestCategory.js";

app.use("/api/user", userRoutes);
app.use("/api/dsa", dsaProblemRoutes);
app.use("/api/category", categoryRoutes);
app.use("/api/mock-test", MockTestRoutes);
app.use("/api/mock-category", MockCategoryRoutes);

app.get("/", (req, res) => {
  res.send("Welcome to Study Platform API!");
});

const port = process.env.PORT || 5000;

app.listen(port, "0.0.0.0", () => {
  console.log(`Server running on port ${port}`);
});
