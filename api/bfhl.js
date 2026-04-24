const { processBFHL } = require("../logic");

module.exports = (req, res) => {
  // Enable CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // Handle preflight
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // GET /bfhl — health check
  if (req.method === "GET") {
    return res.status(200).json({ operation_code: 1 });
  }

  // POST /bfhl — process hierarchy
  if (req.method === "POST") {
    try {
      const { data } = req.body;

      if (!data || !Array.isArray(data)) {
        return res.status(400).json({
          error: "Invalid request body. 'data' must be an array of strings.",
        });
      }

      const result = processBFHL(data);
      return res.status(200).json(result);
    } catch (err) {
      console.error("Error processing /bfhl:", err);
      return res.status(500).json({ error: "Internal server error." });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
};
