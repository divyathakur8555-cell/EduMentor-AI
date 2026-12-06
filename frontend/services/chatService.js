import { apiRequest } from './api';

export async function fetchConversations() {
  const data = await apiRequest('/chat/conversations');
  return data.conversations || [];
}

export async function createConversation({ title, subject, category } = {}) {
  const data = await apiRequest('/chat/conversations', {
    method: 'POST',
    body: JSON.stringify({ title, subject, category }),
  });
  return data.conversation;
}

export async function fetchConversationMessages(conversationId) {
  return apiRequest(`/chat/conversations/${conversationId}/messages`);
}

export async function deleteConversation(conversationId) {
  return apiRequest(`/chat/conversations/${conversationId}`, {
    method: 'DELETE',
  });
}

export async function sendMessageRest({ conversationId, content, category, subject }) {
  return apiRequest('/chat/message', {
    method: 'POST',
    body: JSON.stringify({ conversationId, content, category, subject }),
  });
}

export async function rateAiMessage(messageId, { score, helpful, feedback }) {
  return apiRequest(`/chat/messages/${messageId}/rate`, {
    method: 'POST',
    body: JSON.stringify({ score, helpful, feedback }),
  });
}
