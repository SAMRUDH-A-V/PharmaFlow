import React from 'react';
import AssistantChat from '../../components/AssistantChat';

function AIRetailerChat() {
  return (
    <AssistantChat
      title="AI Retailer Assistant"
      description="Check available medicines, understand your order statuses, and plan restocking."
      welcome="Hello! I can check the live medicine catalog and your active orders. What would you like help with?"
      prompts={[
        'Check stock availability for popular medicines',
        'What is the status of my recent orders?',
        'Suggest fast-moving items to restock'
      ]}
    />
  );
}

export default AIRetailerChat;
