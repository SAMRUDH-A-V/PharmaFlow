import React from 'react';
import AssistantChat from '../../components/AssistantChat';

function AIChatBot() {
  return (
    <AssistantChat
      title="AI Wholesaler Assistant"
      description="Get live guidance about inventory, expiry risk, retailer orders, and sales."
      welcome="Hello! I can review your live stock, expiry alerts, orders, and sales. What would you like to check?"
      prompts={[
        'Which batches are expiring soon or expired?',
        'Show low-stock medicines to reorder',
        'Summarize pending retailer orders & sales'
      ]}
    />
  );
}

export default AIChatBot;
