/**
 * Bedrock Model Configuration
 */

export const BEDROCK_CONFIG = {
  // Default AWS region
  region: process.env.AWS_REGION || 'us-east-1',
  
  // Available models
  models: {
    'sonnet-4.5': {
      id: 'us.anthropic.claude-sonnet-4-5-20250929-v1:0',
      name: 'Claude Sonnet 4.5',
      description: 'Latest and most capable model',
      type: 'anthropic',
      costPer1kTokens: 0.003
    },
    'sonnet-3.5': {
      id: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
      name: 'Claude Sonnet 3.5',
      description: 'Previous generation, still excellent',
      type: 'anthropic',
      costPer1kTokens: 0.003
    },
    'haiku': {
      id: 'anthropic.claude-3-haiku-20240307-v1:0',
      name: 'Claude Haiku',
      description: 'Fast and cost-effective',
      type: 'anthropic',
      costPer1kTokens: 0.00025
    },
    'nova2-lite': {
      id: 'us.amazon.nova-2-lite-v1:0',
      name: 'Amazon Nova 2 Lite',
      description: 'Fastest, lowest cost',
      type: 'nova',
      costPer1kTokens: 0.00006
    },
    'nova-lite': {
      id: 'amazon.nova-lite-v1:0',
      name: 'Amazon Nova Lite (v1)',
      description: 'Previous generation Nova',
      type: 'nova',
      costPer1kTokens: 0.00006
    },
    'nova-pro': {
      id: 'amazon.nova-pro-v1:0',
      name: 'Amazon Nova Pro',
      description: 'Balanced performance',
      type: 'nova',
      costPer1kTokens: 0.0008
    }
  },
  
  // Default model
  defaultModel: 'nova2-lite'
};

/**
 * Get model configuration by key
 */
export function getModelConfig(modelKey) {
  return BEDROCK_CONFIG.models[modelKey] || BEDROCK_CONFIG.models[BEDROCK_CONFIG.defaultModel];
}

/**
 * Get all available models
 */
export function getAllModels() {
  return Object.entries(BEDROCK_CONFIG.models).map(([key, config]) => ({
    key,
    ...config
  }));
}
