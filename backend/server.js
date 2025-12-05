/**
 * Backend proxy server for Amazon Bedrock API calls
 * Handles AWS credentials and proxies requests from the browser
 */

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { BEDROCK_CONFIG, getModelConfig, getAllModels } from './config.js';
import { loadAWSCredentials } from './load-credentials.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// 🎯 SERVE FRONTEND FILES (replaces Python server!)
app.use(express.static(path.join(__dirname, '..')));

// Load credentials using our custom loader (handles both uppercase and lowercase)
let credentials;
try {
  credentials = loadAWSCredentials('default');
} catch (error) {
  console.error('❌ Failed to load credentials:', error.message);
  process.exit(1);
}

// Initialize Bedrock client
const bedrockClient = new BedrockRuntimeClient({
  region: BEDROCK_CONFIG.region,
  credentials: {
    accessKeyId: credentials.accessKeyId,
    secretAccessKey: credentials.secretAccessKey,
    sessionToken: credentials.sessionToken
  }
});

console.log('✅ Bedrock client initialized');

// Health check endpoint
app.get('/api/bedrock/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Bedrock proxy server is running',
    region: BEDROCK_CONFIG.region,
    defaultModel: BEDROCK_CONFIG.defaultModel
  });
});

// Get available models endpoint
app.get('/api/bedrock/models', (req, res) => {
  res.json({
    models: getAllModels(),
    defaultModel: BEDROCK_CONFIG.defaultModel
  });
});

// Invoke Bedrock model endpoint
app.post('/api/bedrock/invoke', async (req, res) => {
  try {
    const { modelKey, modelId, image, prompt } = req.body;

    if (!image || !prompt) {
      return res.status(400).json({ error: 'Missing required fields: image, prompt' });
    }

    // Get model config from key or use direct modelId
    let actualModelId = modelId;
    let modelType = 'anthropic';
    
    if (modelKey) {
      const config = getModelConfig(modelKey);
      actualModelId = config.id;
      modelType = config.type;
      console.log(`Using model: ${config.name} (${actualModelId})`);
    } else {
      console.log(`Using direct modelId: ${actualModelId}`);
      // Detect type from modelId
      if (actualModelId.includes('nova')) {
        modelType = 'nova';
      }
    }

    // Prepare request based on model type
    let requestBody;
    
    if (modelType === 'anthropic') {
      // Claude format
      requestBody = {
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: 100,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: 'image/jpeg',
                  data: image
                }
              },
              {
                type: 'text',
                text: prompt
              }
            ]
          }
        ]
      };
    } else if (modelType === 'nova') {
      // Nova format
      requestBody = {
        messages: [
          {
            role: 'user',
            content: [
              {
                image: {
                  format: 'jpeg',
                  source: {
                    bytes: image
                  }
                }
              },
              {
                text: prompt
              }
            ]
          }
        ],
        inferenceConfig: {
          max_new_tokens: 100
        }
      };
    } else {
      return res.status(400).json({ error: 'Unsupported model type' });
    }

    // Invoke Bedrock
    const command = new InvokeModelCommand({
      modelId: actualModelId,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify(requestBody)
    });

    const response = await bedrockClient.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));

    // Extract response text based on model type
    let responseText;
    if (modelType === 'anthropic') {
      responseText = responseBody.content[0].text;
    } else if (modelType === 'nova') {
      responseText = responseBody.output.message.content[0].text;
    }

    console.log('Bedrock response:', responseText);

    res.json({
      response: responseText,
      modelId: actualModelId,
      modelKey: modelKey
    });

  } catch (error) {
    console.error('❌ Bedrock invocation error:', error.name, error.message);
    
    let errorMessage = error.message;
    let statusCode = 500;
    
    if (error.name === 'ValidationException') {
      errorMessage = 'Invalid request format or model not available';
      statusCode = 400;
    } else if (error.name === 'AccessDeniedException') {
      errorMessage = 'Access denied - check IAM permissions';
      statusCode = 403;
    } else if (error.name === 'ResourceNotFoundException') {
      errorMessage = 'Model not found - may not be enabled in your region';
      statusCode = 404;
    } else if (error.name === 'ThrottlingException') {
      errorMessage = 'Rate limit exceeded - too many requests';
      statusCode = 429;
    }
    
    res.status(statusCode).json({
      error: 'Failed to invoke Bedrock model',
      message: errorMessage,
      details: error.message,
      errorType: error.name
    });
  }
});

// Test AWS credentials on startup
async function testCredentials() {
  try {
    console.log('🔍 Testing AWS credentials...');
    console.log(`📍 Region: ${BEDROCK_CONFIG.region}`);
    
    // Check if credentials file exists
    const fs = await import('fs');
    const os = await import('os');
    const path = await import('path');
    
    const credPath = path.join(os.homedir(), '.aws', 'credentials');
    if (fs.existsSync(credPath)) {
      console.log('✓ Found ~/.aws/credentials file');
      const credContent = fs.readFileSync(credPath, 'utf8').toLowerCase();
      const hasAccessKey = credContent.includes('aws_access_key_id');
      const hasSecretKey = credContent.includes('aws_secret_access_key');
      const hasSessionToken = credContent.includes('aws_session_token');
      
      console.log(`  - Has access key: ${hasAccessKey ? '✓' : '✗'}`);
      console.log(`  - Has secret key: ${hasSecretKey ? '✓' : '✗'}`);
      console.log(`  - Has session token: ${hasSessionToken ? '✓' : '✗'} ${hasSessionToken ? '(mwinit)' : ''}`);
      
      if (!hasAccessKey || !hasSecretKey) {
        console.log('⚠️  Note: This is just a file check. Credentials may still work if keys are present with different casing.');
      }
    } else {
      console.log('✗ ~/.aws/credentials file not found');
    }
    
    console.log('\n🧪 Testing Bedrock API call...');
    
    // Try to invoke a model (lightweight test)
    const testCommand = new InvokeModelCommand({
      modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: 10,
        messages: [{
          role: 'user',
          content: [{ type: 'text', text: 'test' }]
        }]
      })
    });
    
    await bedrockClient.send(testCommand);
    console.log('✅ AWS credentials VALID!');
    console.log('✅ Bedrock access CONFIRMED!');
    console.log('');
    return true;
  } catch (error) {
    console.error('\n❌ AWS credential test FAILED:');
    console.error(`Error type: ${error.name}`);
    console.error(`Error message: ${error.message}`);
    
    if (error.name === 'CredentialsProviderError' || error.message.includes('Could not load credentials')) {
      console.error('\n🔑 Credentials found but INVALID or EXPIRED');
      console.error('If using mwinit: Run "mwinit" again to refresh session');
      console.error('If using static keys: Check ~/.aws/credentials format');
    } else if (error.name === 'AccessDeniedException') {
      console.error('\n🚫 Credentials valid but ACCESS DENIED!');
      console.error('Your IAM user/role needs bedrock:InvokeModel permission');
    } else if (error.name === 'ValidationException') {
      console.error('\n⚠️  Credentials valid but model not available');
      console.error('Check if Claude Haiku is enabled in your AWS region');
    } else if (error.message.includes('Could not resolve')) {
      console.error('\n🌐 Network error - check your internet connection');
    }
    
    console.error('\n💡 Quick fix: Create backend/.env with valid credentials');
    console.error('');
    return false;
  }
}

// Start server
app.listen(PORT, async () => {
  console.log(`🚀 Bedrock proxy server running on http://localhost:${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/api/bedrock/health`);
  console.log(`📍 Models list: http://localhost:${PORT}/api/bedrock/models`);
  console.log('');
  
  await testCredentials();
});
