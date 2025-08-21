# Chat Messenger (Frontend + Backend)

A tiny messenger-style chat app. The frontend shows left/right bubbles (user vs. assistant) and lets you scroll through older messages. Before chatting, you can set the assistant's *role* (like **caring sister** or **coach**). The backend calls the OpenAI Chat Completions API and sends replies back.

## Quick start

1. **Unzip** the project.
2. Open a terminal and run:

```bash
cd backend
cp .env.example .env   # then open .env and paste your OpenAI API key
npm install
npm start
```

3. Open your browser to **http://localhost:3000**.

> Tip: use `npm run dev` to auto-reload the server with nodemon.

## Files

```
chat-messenger/
├─ backend/
│  ├─ server.js          # Express server + /api/chat endpoint + serves frontend
│  ├─ package.json
│  ├─ .env.example
├─ frontend/
│  ├─ index.html         # Messenger UI
│  ├─ style.css          # Chat bubble styles, modal, etc.
│  ├─ script.js          # Chat logic + localStorage + role modal
└─ README.md
```

## Configuration

Set your key and (optionally) the model in `backend/.env`:

```
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-4o-mini
PORT=3000
```

The frontend stores messages and the chosen role in **localStorage** so you can refresh and keep the chat. Use the **gear** button to change the role and the **trash** button to clear messages.
