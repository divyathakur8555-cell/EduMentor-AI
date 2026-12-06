import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import ProtectedRoute from '../components/ProtectedRoute';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import MessageBubble from '../components/MessageBubble';
import TypingIndicator from '../components/TypingIndicator';
import ChatInput from '../components/ChatInput';
import RatingModal from '../components/RatingModal';
import { useAuth } from '../components/AuthContext';
import {
  fetchConversations,
  fetchConversationMessages,
  deleteConversation,
  sendMessageRest,
  rateAiMessage,
} from '../services/chatService';
import { connectSocket } from '../services/socketService';
import { QUICK_STUDY_PROMPTS } from '../utils/constants';

function ChatWorkspace() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [category, setCategory] = useState(user?.preferences?.defaultCategory || 'concept');
  const [subject, setSubject] = useState('General');
  const [isTyping, setIsTyping] = useState(false);
  const [sending, setSending] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [error, setError] = useState('');
  const [ratingTarget, setRatingTarget] = useState(null);

  const bottomRef = useRef(null);
  const socketRef = useRef(null);
  const activeConvRef = useRef(null);

  useEffect(() => {
    activeConvRef.current = activeConversationId;
  }, [activeConversationId]);

  useEffect(() => {
    if (user?.preferences?.defaultCategory) {
      setCategory(user.preferences.defaultCategory);
    }
  }, [user?.preferences?.defaultCategory]);

  useEffect(() => {
    fetchConversations()
      .then((list) => {
        setConversations(list);
        if (list.length > 0 && !activeConvRef.current) {
          handleSelectConversation(list[0]._id);
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    const socket = connectSocket();
    if (!socket) return;
    socketRef.current = socket;

    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);

    const onUserMessage = ({ conversation, message }) => {
      setActiveConversationId(conversation._id);
      upsertConversation(conversation);
      appendUniqueMessage(message);
    };

    const onTyping = ({ isTyping: typingState }) => {
      setIsTyping(Boolean(typingState));
    };

    const onAiMessage = ({ conversation, message }) => {
      setIsTyping(false);
      setSending(false);
      upsertConversation(conversation);
      appendUniqueMessage(message);
    };

    const onChatError = ({ error: msg }) => {
      setIsTyping(false);
      setSending(false);
      setError(msg || 'Tutor response failed.');
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('chat:user_message', onUserMessage);
    socket.on('chat:typing', onTyping);
    socket.on('chat:ai_message', onAiMessage);
    socket.on('chat:error', onChatError);

    if (socket.connected) setSocketConnected(true);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('chat:user_message', onUserMessage);
      socket.off('chat:typing', onTyping);
      socket.off('chat:ai_message', onAiMessage);
      socket.off('chat:error', onChatError);
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const upsertConversation = (conv) => {
    setConversations((prev) => {
      const filtered = prev.filter((c) => c._id !== conv._id);
      return [conv, ...filtered];
    });
  };

  const appendUniqueMessage = (msg) => {
    setMessages((prev) => {
      if (prev.some((m) => m._id === msg._id)) return prev;
      return [...prev, msg];
    });
  };

  const handleSelectConversation = async (id) => {
    setError('');
    setActiveConversationId(id);
    setSidebarOpen(false);
    try {
      const data = await fetchConversationMessages(id);
      setMessages(data.messages || []);
      if (data.conversation?.category) setCategory(data.conversation.category);
      if (data.conversation?.subject) setSubject(data.conversation.subject);
      socketRef.current?.emit('conversation:join', id);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleNewChat = () => {
    setActiveConversationId(null);
    setMessages([]);
    setSubject('General');
    setError('');
    setSidebarOpen(false);
  };

  const handleDeleteConversation = async (id) => {
    try {
      await deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c._id !== id));
      if (activeConversationId === id) {
        handleNewChat();
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSendMessage = async (content, overrideCategory, overrideSubject) => {
    setError('');
    const activeCat = overrideCategory || category;
    const activeSubj = overrideSubject || subject;

    if (overrideCategory) setCategory(overrideCategory);
    if (overrideSubject) setSubject(overrideSubject);

    const socket = socketRef.current;
    if (socket && socket.connected) {
      setSending(true);
      socket.emit('chat:send', {
        conversationId: activeConversationId,
        content,
        category: activeCat,
        subject: activeSubj,
      });
      return;
    }

    // Fallback to REST API when WebSocket is unavailable
    setSending(true);
    setIsTyping(true);
    try {
      const result = await sendMessageRest({
        conversationId: activeConversationId,
        content,
        category: activeCat,
        subject: activeSubj,
      });
      setActiveConversationId(result.conversation._id);
      upsertConversation(result.conversation);
      appendUniqueMessage(result.userMessage);
      appendUniqueMessage(result.aiMessage);
    } catch (err) {
      setError(err.message || 'Failed to send message.');
    } finally {
      setIsTyping(false);
      setSending(false);
    }
  };

  const handleQuickRate = async (messageId, helpful) => {
    try {
      const { message } = await rateAiMessage(messageId, { helpful });
      setMessages((prev) => prev.map((m) => (m._id === message._id ? message : m)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmitDetailedRating = async (messageId, payload) => {
    const { message } = await rateAiMessage(messageId, payload);
    setMessages((prev) => prev.map((m) => (m._id === message._id ? message : m)));
  };

  const tutorName = user?.preferences?.chatbotName || 'EduMentor AI';

  return (
    <div className="h-screen flex flex-col bg-slate-50 dark:bg-slate-950 overflow-hidden">
      <Navbar
        onToggleSidebar={() => setSidebarOpen((o) => !o)}
        socketConnected={socketConnected}
      />

      <div className="flex-1 flex min-h-0">
        <Sidebar
          conversations={conversations}
          activeId={activeConversationId}
          onSelect={handleSelectConversation}
          onNewChat={handleNewChat}
          onDelete={handleDeleteConversation}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          {error && (
            <div className="mx-4 mt-3 px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
              <span>{error}</span>
              <button type="button" onClick={() => setError('')} className="font-semibold ml-3">
                Dismiss
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto chat-scroll p-4 sm:p-6">
            <div className="max-w-4xl mx-auto space-y-5">
              {messages.length === 0 ? (
                <div className="py-10 text-center space-y-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 text-xs font-medium">
                    <Sparkles className="w-3.5 h-3.5" />
                    Level: {user?.preferences?.difficultyLevel || 'intermediate'} · Style:{' '}
                    {user?.preferences?.learningStyle?.replace('_', ' ') || 'step by step'}
                  </div>

                  <div className="space-y-2">
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                      What would you like to learn today?
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
                      Pick a tutoring mode and subject below, or jump right in with one of these
                      study starters:
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 text-left max-w-2xl mx-auto">
                    {QUICK_STUDY_PROMPTS.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => handleSendMessage(item.prompt, item.category, item.subject)}
                        className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 transition shadow-sm space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {item.title}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 font-medium">
                            {item.subject}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {item.prompt}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <MessageBubble
                    key={msg._id}
                    message={msg}
                    tutorName={tutorName}
                    onQuickRate={handleQuickRate}
                    onOpenRateModal={setRatingTarget}
                  />
                ))
              )}

              {isTyping && <TypingIndicator tutorName={tutorName} />}
              <div ref={bottomRef} />
            </div>
          </div>

          <ChatInput
            category={category}
            setCategory={setCategory}
            subject={subject}
            setSubject={setSubject}
            onSend={(text) => handleSendMessage(text)}
            disabled={sending}
          />
        </div>
      </div>

      <RatingModal
        message={ratingTarget}
        onClose={() => setRatingTarget(null)}
        onSubmit={handleSubmitDetailedRating}
      />
    </div>
  );
}

export default function ChatPage() {
  return (
    <ProtectedRoute>
      <ChatWorkspace />
    </ProtectedRoute>
  );
}
