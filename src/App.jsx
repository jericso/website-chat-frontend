import { lazy, Suspense, useState } from 'react';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';

// Loaded on demand so the Markdown libraries aren't in the initial bundle
const Markdown = lazy(() => import('./Markdown.jsx'));

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const canSend = input.trim() !== '' && !loading;
  const sendMessage = async () => {
    const newMessages = [...messages, { role: 'user', content: input }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);
    const res = await fetch('https://dev.prolegoma.com/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: newMessages }),
    });
    const data = await res.json();
    setMessages([...newMessages, { role: 'assistant', content: data.message }]);
    setLoading(false);
    if (import.meta.env.DEV) console.log('Response from API:', data);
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
        {messages.map((m, i) => (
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
        ))}
        {loading && <p>Typing...</p>}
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
