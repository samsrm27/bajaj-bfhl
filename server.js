const express = require("express");
const cors = require("cors");
const path = require("path");
const { processBFHL } = require("./logic");

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for all origins
app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, "public")));

// POST /bfhl endpoint
app.post("/bfhl", (req, res) => {
  try {
    const { data } = req.body;

    if (!data || !Array.isArray(data)) {
      return res.status(400).json({
        error: "Invalid request body. 'data' must be an array of strings.",
      });
    }

    const result = processBFHL(data);
    return res.json(result);
  } catch (err) {
    console.error("Error processing /bfhl:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
});

// GET /bfhl - simple health check
app.get("/bfhl", (req, res) => {
  res.json({ operation_code: 1 });
});

// Fallback: serve index.html for any other route
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`🚀 BFHL server running on http://localhost:${PORT}`);
});
