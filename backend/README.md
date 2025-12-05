# AI Vision Pet - Bedrock Backend

Backend proxy server for Amazon Bedrock API calls.

## Setup

1. **Install dependencies:**
```bash
cd backend
npm install
```

2. **Configure AWS credentials:**
```bash
cp .env.example .env
# Edit .env and add your AWS credentials
```

3. **Start the server:**
```bash
npm start
```

The server will run on `http://localhost:3000`

## Endpoints

### Health Check
```
GET /api/bedrock/health
```

### Invoke Model
```
POST /api/bedrock/invoke
Content-Type: application/json

{
  "modelId": "anthropic.claude-3-5-sonnet-20241022-v2:0",
  "image": "base64_encoded_image",
  "prompt": "What do you see in this image?"
}
```

## Supported Models

- **Claude 3.5 Sonnet**: `anthropic.claude-3-5-sonnet-20241022-v2:0` (Best quality)
- **Claude 3 Haiku**: `anthropic.claude-3-haiku-20240307-v1:0` (Fast)
- **Amazon Nova Lite**: `amazon.nova-lite-v1:0` (Fastest)
- **Amazon Nova Pro**: `amazon.nova-pro-v1:0` (Balanced)

## AWS Permissions Required

Your AWS IAM user/role needs:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "bedrock:InvokeModel"
      ],
      "Resource": [
        "arn:aws:bedrock:*::foundation-model/*"
      ]
    }
  ]
}
```

## Development

```bash
npm run dev  # Auto-restart on file changes
```
