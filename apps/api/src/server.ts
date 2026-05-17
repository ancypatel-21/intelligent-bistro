import express from "express";
import cors from "cors";
import { z } from "zod";

const app = express();

app.use(cors());
app.use(express.json());

const parseBodySchema = z.object({
  message: z.string(),
});

function parseOrder(message: string) {
  const text = message.toLowerCase();

  if (text.includes("spicy")) {
    return {
      intent: "mood_ordering",
      actions: [],
      suggestions: ["Spicy Chicken Burger", "Cajun Fries"],
      memoryHint: "",
      nutritionNote: "",
      comboNote: "",
      assistantMessage:
        "You want something bold and spicy. I’d suggest the Spicy Chicken Burger.",
    };
  }

  if (text.includes("light")) {
    return {
      intent: "mood_ordering",
      actions: [],
      suggestions: ["Sparkling Lime Water", "Side Salad"],
      memoryHint: "",
      nutritionNote: "",
      comboNote: "",
      assistantMessage:
        "You want something light and fresh. I’d suggest Sparkling Lime Water and a lighter meal.",
    };
  }

  if (text.includes("comfort")) {
    return {
      intent: "mood_ordering",
      actions: [],
      suggestions: ["Spicy Chicken Burger", "Cajun Fries"],
      memoryHint: "",
      nutritionNote: "",
      comboNote: "",
      assistantMessage:
        "You want something cozy and comforting. I’d suggest a burger and fries combo.",
    };
  }

  return {
    intent: "unknown",
    actions: [],
    suggestions: [],
    memoryHint: "",
    nutritionNote: "",
    comboNote: "",
    assistantMessage: "I could not understand that order yet.",
  };
}

app.post("/parse-order", (req, res) => {
  const result = parseBodySchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: "Invalid body",
    });
  }

  const parsed = parseOrder(result.data.message);
  return res.json(parsed);
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.listen(3001, () => {
  console.log("API running on http://localhost:3001");
});