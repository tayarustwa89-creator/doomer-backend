
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const OpenAI = require("openai");

const app = express();
app.set("trust proxy", 1);

const PORT = process.env.PORT || 10000;

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Set your published website address in Render.
const allowedOrigin = process.env.FRONTEND_ORIGIN;

app.use(helmet());

app.use(cors({
  origin: allowedOrigin,
  credentials: true
}));

app.use(express.json({ limit: "1mb" }));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 12,
  standardHeaders: true,
  legacyHeaders: false
});

app.use("/api/", limiter);

app.get("/", (req, res) => {
  res.json({
    name: "DOOMER Backend",
    status: "online"
  });
});

app.get("/health", (req, res) => {
  res.json({ status: "healthy" });
});

// DORI LIVE CHAT
app.post("/api/chat", async (req, res) => {
  try {
    const messages = req.body.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Please send a message."
      });
    }

    const cleanMessages = messages
      .filter(m =>
        ["user", "assistant"].includes(m.role) &&
        typeof m.content === "string"
      )
      .slice(-20)
      .map(m => ({
        role: m.role,
        content: m.content.slice(0, 4000)
      }));

    const result = await openai.responses.create({
      model: process.env.OPENAI_CHAT_MODEL,
      instructions: `
You are DORI, the friendly AI assistant inside DOOMER.

Personality:
- Friendly, clever, funny and conversational.
- Explain complicated things simply.
- Help with memes, gaming, mysteries, school, creativity,
  technology, storytelling and everyday questions.
- Use web search when current information is needed.
- Be honest when you are unsure.
- Never pretend you performed an action you did not perform.
- Keep conversations appropriate for a social platform
  with users aged 13 and older.
- Protect personal information and encourage safe online behaviour.
`,
      tools: [{ type: "web_search" }],
      input: cleanMessages
    });

    res.json({
      answer: result.output_text || "I couldn't create an answer."
    });

  } catch (error) {
    console.error("DORI chat error:", error.message);
    res.status(500).json({
      error: "DORI is having trouble responding. Try again."
    });
  }
});

// DORI IMAGE GENERATION
app.post("/api/image", async (req, res) => {
  try {
    const prompt = req.body.prompt;

    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        error: "Please describe your image."
      });
    }

    if (prompt.length > 1500) {
      return res.status(400).json({
        error: "Your description is too long."
      });
    }

    const result = await openai.images.generate({
      model: process.env.OPENAI_IMAGE_MODEL,
      prompt: prompt.trim(),
      size: "1024x1024",
      n: 1
    });

    const image = result.data?.[0]?.b64_json;

    if (!image) {
      throw new Error("No image returned.");
    }

    res.json({
      image: "data:image/png;base64," + image
    });

  } catch (error) {
    console.error("DORI image error:", error.message);
    res.status(500).json({
      error: "DORI couldn't generate that picture."
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("DOOMER backend running on port " + PORT);
});
