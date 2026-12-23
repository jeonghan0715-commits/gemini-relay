export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const q = (req.query.q || req.body?.q || "").toString().trim();
  if (!q) return res.status(400).json({ error: "q is required" });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "Missing GEMINI_API_KEY" });

  const prompt = `
검색어 "${q}"에 대해 한국 식단 기록 앱에서 쓸 수 있는 영양성분 후보 5개를 JSON 배열로만 답해줘.
형식:
[{"name":"음식명","serving_g":100,"kcal":130,"carbs":28,"protein":2.5,"fat":0.3,"source":"추정/인터넷기준"}]
설명 문장이나 마크다운 코드블록 없이 JSON만 출력해.
`;

  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          tools: [{ google_search: {} }]
        })
      }
    );

    const data = await r.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "[]";
    const cleaned = rawText.replace(/```json|```/g, "").trim();
    const items = JSON.parse(cleaned);

    return res.status(200).json({ query: q, items });
  } catch (err) {
    return res.status(500).json({ error: "Search relay failed", detail: String(err) });
  }
}
