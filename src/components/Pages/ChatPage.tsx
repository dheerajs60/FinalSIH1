import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Conversation } from '../../types/argo';
import { ChatHistory } from '../Chat/ChatHistory';
import { ChatConversation } from '../Chat/ChatConversation';

export const ChatPage: React.FC = () => {
  const navigate = useNavigate();
  const { conversationId } = useParams();
  
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    try {
      const saved = localStorage.getItem('chatConversations');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error("Failed to parse conversations from localStorage", error);
      return [];
    }
  });
  
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('chatConversations', JSON.stringify(conversations));
    } catch (error) {
      console.error("Failed to save conversations to localStorage", error);
    }
  }, [conversations]);

  useEffect(() => {
    if (conversationId) {
      // Ensure the conversation ID from the URL exists
      if (conversations.some(c => c.id === conversationId)) {
        setActiveConversationId(conversationId);
      } else {
        // If not, redirect to a valid or new chat
        navigate('/chat', { replace: true });
      }
    } else if (conversations.length > 0) {
      // If no ID in URL, redirect to the most recent chat
      navigate(`/chat/${conversations[0].id}`, { replace: true });
    } else {
      // No chats exist yet, handle new chat creation
      setActiveConversationId(null);
    }
  }, [conversationId, conversations, navigate]);

  const handleNewChat = () => {
    const newConversation: Conversation = {
      id: `convo-${Date.now()}`,
      title: 'New Conversation',
      messages: [],
      createdAt: new Date(),
    };
    const updatedConversations = [newConversation, ...conversations];
    setConversations(updatedConversations);
    navigate(`/chat/${newConversation.id}`);
  };

  const handleDeleteConversation = (idToDelete: string) => {
    const updatedConversations = conversations.filter(c => c.id !== idToDelete);
    setConversations(updatedConversations);

    if (activeConversationId === idToDelete) {
      if (updatedConversations.length > 0) {
        // Navigate to the newest remaining conversation
        navigate(`/chat/${updatedConversations[0].id}`, { replace: true });
      } else {
        // No conversations left, navigate to base chat page to show "New Chat" screen
        navigate('/chat', { replace: true });
      }
    }
  };

  const handleUpdateConversation = useCallback((updater: (prev: Conversation) => Conversation) => {
    setConversations(prevConvos => {
      const newConversations = prevConvos.map(c => 
        c.id === activeConversationId ? updater(c) : c
      );
      // Sort by creation date to keep the list ordered
      newConversations.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return newConversations;
    });
  }, [activeConversationId]);

  const activeConversation = conversations.find(c => c.id === activeConversationId);

  return (
    <div className="flex h-full bg-white rounded-lg shadow-sm border border-gray-200">
      <ChatHistory
        conversations={conversations}
        activeConversationId={activeConversationId}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
      />
      <div className="flex-1 flex flex-col">
        {activeConversation ? (
          <ChatConversation
            key={activeConversation.id}
            conversation={activeConversation}
            onConversationUpdate={handleUpdateConversation}
          />
        ) : (
           <div className="flex-1 flex items-center justify-center p-4">
             <div className="text-center">
                <h2 className="text-xl font-semibold text-gray-700">No active chats</h2>
                <p className="text-gray-500 mt-2">Start a new conversation to begin analyzing ARGO data.</p>
                <button
                    onClick={handleNewChat}
                    className="mt-4 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                >
                    Start a New Chat
                </button>
             </div>
           </div>
        )}
      </div>
    </div>
  );
};
