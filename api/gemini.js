export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'POST만 허용됩니다.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY가 없습니다.' });
  }

  try {
    const { purpose, mimeType, imageBase64, query } = req.body || {};

    let prompt = '';
    if (purpose === 'inbody') {
      prompt =
        '이 인바디 결과지에서 체중(kg), 골격근량(kg), 체지방률(%)을 읽어서 JSON으로만 답해줘: {"weight":숫자,"smm":숫자,"fat":숫자}';
    } else if (purpose === 'lookup') {
      prompt = `"${query || ''}" 1인분 기준 칼로리(kcal), 탄수화물(g), 단백질(g), 지방(g)을 JSON으로만 답해줘: {"name":"${query || ''}","grams":300,"kcal":숫자,"carb":숫자,"pro":숫자,"fat":숫자}`;
    } else {
      prompt =
        '이 음식 사진의 음식명, 추정 중량(g), 칼로리(kcal), 탄수화물(g), 단백질(g), 지방(g)을 JSON으로만 답해줘: {"name":"문자열","grams":숫자,"kcal":숫자,"carb":숫자,"pro":숫자,"fat":숫자,"reasoning":"한줄근거"}';
    }

    const parts = [{ text: prompt }];
    if (imageBase64) {
      parts.push({
        inline_data: {
          mime_type: mimeType || 'image/jpeg',
          data: imageBase64,
        },
      });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts }] }),
      }
    );

    const text = await response.text();
    res.status(response.status).setHeader('Content-Type', 'application/json').send(text);
  } catch (err) {
    res.status(500).json({ error: err?.message || '중계 서버 오류' });
  }
}