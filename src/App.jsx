import { lazy, Suspense, useState } from 'react';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';

// Loaded on demand so the Markdown libraries aren't in the initial bundle
const Markdown = lazy(() => import('./Markdown.jsx'));

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const canSend = input.trim() !== '' && !loading;

  // TODO: Add automated tests (Vitest + React Testing Library) with a mocked
  // fetch, covering: a successful reply, a 429 rate-limit message, a 500 that
  // shows the generic message (not server details), a network failure, error
  // notices not being sent to the API, and the typing dots while waiting.
  const sendMessage = async () => {
    const newMessages = [...messages, { role: 'user', content: input }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);
    try {
      // TODO: Read the API address from an environment variable (e.g.
      // VITE_API_URL) so local dev can point at a local backend.
      const res = await fetch('https://dev.prolegoma.com/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Error notices are shown on the page only, never sent to the AI
        body: JSON.stringify({
          messages: newMessages.filter((m) => m.role !== 'error'),
        }),
      });
      const data = await res.json().catch(() => null);
      if (import.meta.env.DEV) console.log('Response from API:', data);

      if (!res.ok || typeof data?.message !== 'string') {
        // The rate limiter's message is written for users; other errors may
        // contain server details, so show a generic message instead
        const content =
          res.status === 429 && typeof data?.error === 'string'
            ? data.error
            : 'Sorry, something went wrong. Please try again.';
        setMessages([...newMessages, { role: 'error', content }]);
        return;
      }

      setMessages([...newMessages, { role: 'assistant', content: data.message }]);
    } catch (err) {
      if (import.meta.env.DEV) console.error('Request failed:', err);
      setMessages([
        ...newMessages,
        {
          role: 'error',
          content:
            'Could not reach the chat service. Check your connection and try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const copyright = (
    <footer className="copyright-footer">
      &copy; Copyright {new Date().getFullYear()} Prolegoma.com
    </footer>
  );

  return (
    <div style={{ padding: 20 }}>
      <h2>Prolegoma Chat</h2>
      <div className="chat-text" style={{ marginBottom: 20 }}>
        {messages.map((m, i) =>
          m.role === 'error' ? (
            <Alert key={i} variant="danger" className="my-2 py-2">
              {m.content}
            </Alert>
          ) : (
            <div key={i} style={{ margin: '10px 0' }}>
              <strong>{m.role === 'user' ? 'You' : 'AI'}:</strong>
              {m.role === 'assistant' ? (
                <Suspense
                  fallback={
                    <div style={{ whiteSpace: 'pre-wrap' }}>{m.content}</div>
                  }
                >
                  <Markdown>{m.content}</Markdown>
                </Suspense>
              ) : (
                <div style={{ whiteSpace: 'pre-wrap' }}>{m.content}</div>
              )}
            </div>
          ),
        )}
        {loading && (
          <div style={{ margin: '10px 0' }}>
            <strong>AI:</strong>
            <div className="typing-indicator" role="status" aria-label="AI is typing">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
      </div>
      <Form
        onSubmit={(e) => {
          e.preventDefault();
          if (canSend) sendMessage();
        }}
        style={{ width: 600, maxWidth: '100%' }}
      >
        <Form.Group className="mb-2" controlId="chatMessage">
          <Form.Control
            as="textarea"
            rows={3}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              // Enter sends; Shift+Enter adds a new line
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (canSend) sendMessage();
              }
            }}
            className="chat-text"
            placeholder="Type a message..."
            disabled={loading}
          />
        </Form.Group>
        <Button variant="dark" type="submit" disabled={!canSend}>
          {loading ? 'Sending…' : 'Send'}
        </Button>
      </Form>
      {copyright}
    </div>
  );
}
export default App;
