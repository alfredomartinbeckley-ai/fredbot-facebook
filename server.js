const express = require("express");
const axios = require("axios");

const app = express();
app.use(express.json());

const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || "fredbot2026";
const PORT = process.env.PORT || 3000;

const RESPONSES = [
  "¡Gracias por comentar! 🙌",
  "¡Gracias por estar acá! 🎬",
  "¡Te leemos! 👀",
  "¡Se viene más contenido así! 🔥"
];

function pickResponse() {
  return RESPONSES[Math.floor(Math.random() * RESPONSES.length)];
}

app.get("/", (req, res) => {
  res.status(200).send("FredBot activo");
});

app.get("/api/webhook/facebook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

app.post("/api/webhook/facebook", async (req, res) => {
  try {
    const body = req.body;

    if (body.object !== "page") {
      return res.sendStatus(404);
    }

    for (const entry of body.entry || []) {
      for (const change of entry.changes || []) {
        if (change.field !== "feed") continue;

        const value = change.value || {};
        const commentId = value.comment_id;
        const message = (value.message || "").trim();

        if (!commentId) continue;
        if (!message) continue;

        await axios.post(
          `https://graph.facebook.com/v19.0/${commentId}/comments`,
          null,
          {
            params: {
              access_token: PAGE_ACCESS_TOKEN,
              message: pickResponse()
            }
          }
        );
      }
    }

    return res.sendStatus(200);
  } catch (error) {
    console.error("Webhook error:", error.response?.data || error.message);
    return res.sendStatus(200);
  }
});

app.listen(PORT, () => {
  console.log(`FredBot corriendo en puerto ${PORT}`);
});
