import React, { useEffect, useRef, useState } from 'react';
import { Alert, Badge, Button, Card, Form, Spinner } from 'react-bootstrap';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import { useRole } from '../contexts/RoleContext';
import { apiRequest } from '../services/api';
import { clearAIChatStorage, getAIChatStorageKey } from '../services/aiChatStorage';

function loadMessages(storageKey, welcome) {
  const welcomeMessage = [{ role: 'assistant', content: welcome }];
  if (!storageKey) return welcomeMessage;

  try {
    const savedMessages = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
    if (
      Array.isArray(savedMessages) &&
      savedMessages.length > 0 &&
      savedMessages.every(item =>
        item &&
        ['user', 'assistant'].includes(item.role) &&
        typeof item.content === 'string'
      )
    ) {
      return savedMessages;
    }
  } catch (error) {
    console.warn('Unable to restore the saved PharmaFlow assistant chat.', error);
  }
  return welcomeMessage;
}

function AssistantChat({ title, description, welcome, prompts }) {
  const { user } = useRole();
  const storageKey = getAIChatStorageKey(user);
  return (
    <AssistantChatSession
      key={storageKey || 'pharmaflow-ai-chat-anonymous'}
      storageKey={storageKey}
      title={title}
      description={description}
      welcome={welcome}
      prompts={prompts}
    />
  );
}

function AssistantChatSession({ storageKey, title, description, welcome, prompts }) {
  const { token } = useRole();
  const [messages, setMessages] = useState(() => loadMessages(storageKey, welcome));
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [source, setSource] = useState('');
  const endOfMessagesRef = useRef(null);

  useEffect(() => {
    if (!storageKey) return;
    const isWelcomeOnly = messages.length === 1 &&
      messages[0].role === 'assistant' &&
      messages[0].content === welcome;

    try {
      if (isWelcomeOnly) {
        sessionStorage.removeItem(storageKey);
      } else {
        sessionStorage.setItem(storageKey, JSON.stringify(messages));
      }
    } catch (storageError) {
      console.warn('Unable to save the PharmaFlow assistant chat for this session.', storageError);
    }
  }, [messages, storageKey, welcome]);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const clearChat = () => {
    clearAIChatStorage(storageKey);
    setMessages([{ role: 'assistant', content: welcome }]);
    setInput('');
    setError('');
    setSource('');
  };

  const sendMessage = async value => {
    const message = value.trim();
    if (!message || loading) return;
    if (!token) {
      setError('Your login session is missing. Sign in again to use the assistant.');
      return;
    }

    const history = messages.slice(-12).map(({ role, content }) => ({ role, content }));
    setMessages(previous => [...previous, { role: 'user', content: message }]);
    setInput('');
    setError('');
    setSource('');
    setLoading(true);

    try {
      const result = await apiRequest('ai/chat', {
        method: 'POST',
        token,
        body: { message, history }
      });
      if (!result || typeof result.response !== 'string' || !result.response.trim()) {
        throw new Error('The assistant returned an empty response.');
      }
      setMessages(previous => [...previous, { role: 'assistant', content: result.response }]);
      setSource(result.source || '');
    } catch (requestError) {
      setError(requestError.message || 'The assistant request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = event => {
    event.preventDefault();
    sendMessage(input);
  };

  return (
    <div>
      <div className="pf-page-title">{title}</div>
      <div className="pf-page-sub">{description}</div>

      <Card className="shadow-sm mt-3">
        <Card.Header className="d-flex justify-content-between align-items-center bg-white py-3">
          <div className="d-flex align-items-center gap-2">
            <span className="d-inline-flex align-items-center justify-content-center rounded-circle" style={{ width: 38, height: 38, background: '#e3f2fd', color: '#1976d2' }}>
              <Sparkles size={19} />
            </span>
            <div>
              <div className="fw-semibold" style={{ color: '#0d3b66' }}>PharmaFlow Assistant</div>
              <small className="text-muted">Live account context when connected</small>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2">
            {source && (
              <Badge bg={source === 'mongodb' ? 'success' : 'primary'}>
                {source === 'mongodb' ? 'Live data' : `${source} AI`}
              </Badge>
            )}
            <Button type="button" variant="outline-secondary" size="sm" disabled={loading} onClick={clearChat}>
              Clear Chat
            </Button>
          </div>
        </Card.Header>

        <Card.Body className="d-flex flex-column p-3 p-md-4">
          <div
            aria-live="polite"
            aria-label="Conversation"
            style={{ minHeight: 280, maxHeight: '48vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14, padding: '4px 2px 16px' }}
          >
            {messages.map((item, index) => {
              const isAssistant = item.role === 'assistant';
              return (
                <div key={`${item.role}-${index}`} className={`d-flex align-items-start gap-2 ${isAssistant ? '' : 'flex-row-reverse'}`}>
                  <span
                    className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                    aria-hidden="true"
                    style={{ width: 32, height: 32, background: isAssistant ? '#e3f2fd' : '#e8f5e9', color: isAssistant ? '#1976d2' : '#2e7d32' }}
                  >
                    {isAssistant ? <Bot size={17} /> : <User size={17} />}
                  </span>
                  <div
                    className="rounded-3 px-3 py-2"
                    style={{
                      maxWidth: 'min(84%, 760px)',
                      background: isAssistant ? '#f4f7fb' : '#eaf3ff',
                      color: '#263238',
                      whiteSpace: 'pre-wrap',
                      overflowWrap: 'anywhere',
                      lineHeight: 1.5
                    }}
                  >
                    {item.content}
                  </div>
                </div>
              );
            })}
            {loading && (
              <div className="d-flex align-items-center gap-2 text-muted" role="status">
                <Spinner animation="border" size="sm" />
                <span>Checking live PharmaFlow data…</span>
              </div>
            )}
            <div ref={endOfMessagesRef} />
          </div>

          {error && <Alert variant="danger" className="py-2 mb-3" role="alert">{error}</Alert>}

          <div className="mb-3">
            <div className="small text-muted fw-semibold mb-2">Quick prompts</div>
            <div className="d-flex flex-wrap gap-2">
              {prompts.map(prompt => (
                <Button
                  key={prompt}
                  type="button"
                  variant="outline-primary"
                  size="sm"
                  disabled={loading}
                  onClick={() => sendMessage(prompt)}
                >
                  {prompt}
                </Button>
              ))}
            </div>
          </div>

          <Form onSubmit={handleSubmit}>
            <div className="d-flex align-items-end gap-2">
              <Form.Control
                as="textarea"
                rows={2}
                value={input}
                maxLength={2000}
                disabled={loading}
                aria-label="Message to PharmaFlow Assistant"
                placeholder="Ask about stock, batches, orders, or sales…"
                onChange={event => setInput(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    handleSubmit(event);
                  }
                }}
              />
              <Button type="submit" disabled={loading || !input.trim()} aria-label="Send message">
                {loading ? <Spinner animation="border" size="sm" /> : <Send size={17} />}
              </Button>
            </div>
            <div className="text-end small text-muted mt-1">{input.length}/2000</div>
          </Form>
        </Card.Body>
      </Card>
    </div>
  );
}

export default AssistantChat;
