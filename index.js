import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const JOBTECH_API_KEY = process.env.JOBTECH_API_KEY;

if (!JOBTECH_API_KEY) {
  console.error("Missing JOBTECH_API_KEY in .env");
  process.exit(1);
}

// Enkel helper för att bygga querystring
function toQuery(params) {
  const usp = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== "") {
      usp.append(key, val);
    }
  });
  return usp.toString();
}

// Din “connector”-endpoint
app.get("/api/jobs", async (req, res) => {
  try {
    const { query, limit, location } = req.query;

    if (!query) {
      return res.status(400).json({ error: "query is required" });
    }

    // Mappa dina query-parametrar till JobSearch-parametrar
    const qs = toQuery({
      q: query,
      limit: limit || 20,
      "city": location, // beroende på exakt hur JobSearch vill ha det
    });

    const url = `https://jobsearch.api.jobtechdev.se/search?${qs}`;

    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "api-key": JOBTECH_API_KEY,
      },
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("JobSearch error:", response.status, text);
      return res.status(502).json({
        error: "JobSearch API error",
        status: response.status,
        details: text,
      });
    }

    const data = await response.json();

    // Här kan du “normalisera” svaret om du vill
    // Exempel: plocka ut bara det viktigaste till frontend
    const normalized = {
      total: data.total || 0,
      hits: (data.hits || []).map((hit) => ({
        id: hit.id,
        headline: hit.headline,
        employer: hit.employer?.name,
        workplace: hit.workplace_addresses?.[0]?.municipality,
        published: hit.publication_date,
        source_url: hit.webpage_url,
        // lägg till fler fält vid behov
      })),
    };

    res.json(normalized);
  } catch (err) {
    console.error("Connector error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

app.listen(PORT, () => {
  console.log(`Jobtech connector running on http://localhost:${PORT}`);
});
