export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  if (req.method === "OPTIONS") return res.status(200).end();

  const q = String(req.query.q || "").trim();
  if (!q) return res.status(200).json({ items: [] });

  const targetUrl = `https://www.dietshin.com/calorie/calorie_search.asp?query=${encodeURIComponent(q)}`;

  try {
    const resp = await fetch(targetUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Referer": "https://www.dietshin.com/calorie/calorie_main.asp",
        "Accept-Language": "ko-KR,ko;q=0.9"
      }
    });

    if (!resp.ok) {
      return res.status(200).json({ items: [], source: "dietshin", blocked: true, status: resp.status });
    }

    const buf = await resp.arrayBuffer();
    let html = "";
    try {
      html = new TextDecoder("euc-kr").decode(buf);
    } catch {
      html = new TextDecoder("utf-8", { fatal: false }).decode(buf);
    }

    const items = [];
    // 검색 결과 행/링크에서 음식명과 칼로리 추출 (다이어트신 마크업 변동 대비)
    const rowMatches = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>|<li[^>]*class="[^"]*list[^"]*"[^>]*>([\s\S]*?)<\/li>/gi)];

    for (const m of rowMatches) {
      const rawBlock = m[1] || m[2] || "";
      const text = rawBlock.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      const kcalMatch = text.match(/(\d{1,4}(?:\.\d+)?)\s*kcal/i);
      if (!kcalMatch) continue;

      const linkMatch = rawBlock.match(/<a[^>]*>([\s\S]*?)<\/a>/i);
      const name = (linkMatch ? linkMatch[1] : text.split(/kcal/i)[0])
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!name || name.length > 60) continue;

      const servingMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:g|ml|인분)/i);
      items.push({
        name,
        serving_g: servingMatch ? Number(servingMatch[1]) : 100,
        kcal: Number(kcalMatch[1]),
        carbs: 0,
        protein: 0,
        fat: 0,
        source: "DietShin"
      });
      if (items.length >= 15) break;
    }

    return res.status(200).json({ items, source: "dietshin" });
  } catch (err) {
    return res.status(200).json({ items: [], source: "dietshin", error: String(err.message || err) });
  }
}
