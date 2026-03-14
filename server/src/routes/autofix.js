import express from 'express';
import OpenAI from 'openai';

const router = express.Router();
let openai = null;

router.post('/generate', async (req, res) => {
  try {
    if (!openai && process.env.OPENAI_API_KEY) {
      openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }

    const { alert, websiteId } = req.body;
    
    if (!alert) {
      return res.status(400).json({ error: 'Alert data is required.' });
    }

    if (!openai) {
      // Mocked response for when API key is not present
      const mockFix = `<!-- Mock fix: Add OPENAI_API_KEY to server/.env to enable real AI generation -->
<style>
/* Simulated fix for ${alert.type} on ${alert.elementSelector || 'unknown element'} */
${alert.elementSelector || '.element'} {
  cursor: pointer;
  transition: transform 0.2s;
}
${alert.elementSelector || '.element'}:hover {
  transform: scale(1.02);
}
</style>
<script>
// Make sure this element actually does something when clicked!
document.querySelector('${alert.elementSelector || '.element'}')?.addEventListener('click', (e) => {
  console.log('Interaction handled properly');
});
</script>`;

      return res.json({
        explanation: 'The OpenAI API key is missing from the server environment. This is a simulated fallback response demonstrating how an interactive element could be styled to avoid rage/dead clicks.',
        codeSnippet: mockFix,
      });
    }

    const prompt = `You are an expert Frontend Developer and UX specialist.
A website friction tracking system detected the following issue:
- Type: ${alert.type} (${alert.message})
- Element Selector/Tag: ${alert.elementSelector || 'Unknown'}
- Occurrences: ${alert.count}
- Severity: ${alert.severity}

Analyze why this might be happening (e.g., if it's a dead click, the element looks clickable but isn't; if it's a rage click, the interaction is broken or slow).
Provide a concise explanation, followed by a specific, actionable code snippet (HTML, CSS, or JS) that would likely resolve the issue. If it's a structural HTML issue, rewrite the element properly.

Respond with a JSON object containing exactly two keys:
{
  "explanation": "Your concise explanation of the problem and your solution.",
  "codeSnippet": "The actual code snippet to implement the fix. Format nicely with proper indentation."
}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      response_format: { type: "json_object" }
    });

    const content = completion.choices[0]?.message?.content?.trim() || '{}';
    const parsed = JSON.parse(content);

    res.json({
      explanation: parsed.explanation || 'No explanation generated.',
      codeSnippet: parsed.codeSnippet || '/* No code generated */'
    });
  } catch (err) {
    console.error('AutoFix generation error:', err);
    res.status(500).json({ error: 'Failed to generate fix', explanation: '', codeSnippet: '' });
  }
});

export default router;
