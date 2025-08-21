// Simple Express server that serves the frontend and proxies chat to OpenAI
const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const OpenAI = require('openai');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Serve the frontend as static files
app.use(express.static(path.join(__dirname, '../frontend')));

// Health check
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Chat route
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, role } = req.body || {};

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: 'Server missing OPENAI_API_KEY' });
    }
    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: 'messages must be an array' });
    }

    const system = role && String(role).trim()
      ? `You are role‑playing as: ${String(role).trim()}. Always stay in this role. Be warm, clear, and helpful. Keep replies in natural, simple language.`
      : 'You are a helpful, friendly assistant. Reply with clear, natural language.';

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    const completion = await client.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: system },
        // Normalize incoming messages to OpenAI format
        ...messages.map(m => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: String(m.content || '')
        })),
      ],
      temperature: 0.7,
    });

    const reply = (completion.choices?.[0]?.message?.content || '').trim();
    return res.json({ reply });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || 'Unknown server error' });
  }
});

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => {
  console.log(`Server running → http://localhost:${PORT}`);
});
