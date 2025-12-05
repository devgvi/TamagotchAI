# AWS Bedrock Integration Setup Guide

This guide will help you set up and use the AWS Bedrock detection mode in the TamagotchAI application.

## Overview

The Bedrock detection mode uses AWS Bedrock's powerful vision models (Claude 3.5 Sonnet, Claude 3.5 Haiku, or Amazon Nova) to analyze webcam images and detect objects, gestures, and expressions with high accuracy.

## Prerequisites

1. **AWS Account** with Bedrock access
2. **AWS IAM credentials** with Bedrock permissions
3. **Node.js** (v14 or higher) installed
4. **npm** package manager

## Step 1: Configure AWS Credentials

### Option A: Using .env file (Recommended)

1. Navigate to the backend directory:
```bash
cd backend
```

2. Copy the example environment file:
```bash
cp .env.example .env
```

3. Edit `.env` and add your AWS credentials:
```bash
AWS_ACCESS_KEY_ID=your_access_key_here
AWS_SECRET_ACCESS_KEY=your_secret_key_here
AWS_REGION=us-east-1
PORT=3000
```

### Option B: Using AWS CLI credentials

If you have AWS CLI configured, the backend will automatically use your default credentials from `~/.aws/credentials`.

## Step 2: Install Backend Dependencies

```bash
cd backend
npm install
```

This will install:
- Express.js (web server)
- AWS SDK v3 (Bedrock client)
- CORS support
- dotenv (environment variables)

## Step 3: Start the Backend Server

```bash
npm start
```

You should see:
```
Backend server running on http://localhost:3000
AWS Region: us-east-1
```

The server will automatically load credentials and be ready to proxy Bedrock API calls.

## Step 4: Use Bedrock Mode in the App

1. Open the main application in your browser (index.html)
2. In the **Detection Mode** dropdown, select **"AWS Bedrock (Cloud AI) ☁️"**
3. Configure the Bedrock settings:
   - **Model**: Choose your preferred model
     - Claude 3.5 Sonnet v2 (Most accurate, slower)
     - Claude 3.5 Haiku (Fast and accurate)
     - Amazon Nova Lite (Fastest)
     - Amazon Nova Micro (Ultra-fast)
   - **Interval**: Set detection interval (2000-5000ms recommended)
4. Refresh the page to apply changes

## Available Models

### Claude 3.5 Sonnet v2
- **Model ID**: `anthropic.claude-3-5-sonnet-20241022-v2:0`
- **Best for**: Highest accuracy, complex scene understanding
- **Speed**: Slower (~2-3 seconds per detection)
- **Cost**: Higher

### Claude 3.5 Haiku
- **Model ID**: `anthropic.claude-3-5-haiku-20241022-v1:0`
- **Best for**: Balanced accuracy and speed
- **Speed**: Fast (~1-2 seconds per detection)
- **Cost**: Lower

### Amazon Nova Lite
- **Model ID**: `us.amazon.nova-lite-v1:0`
- **Best for**: Fast detection with good accuracy
- **Speed**: Very fast (~0.5-1 second per detection)
- **Cost**: Lowest

### Amazon Nova Micro
- **Model ID**: `us.amazon.nova-micro-v1:0`
- **Best for**: Ultra-fast detection
- **Speed**: Fastest (~0.3-0.5 seconds per detection)
- **Cost**: Lowest

## AWS Permissions Required

Your AWS IAM user/role needs the following permissions:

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

## Troubleshooting

### Backend server won't start
- Check that Node.js is installed: `node --version`
- Verify dependencies are installed: `npm install`
- Check port 3000 is not in use

### "Failed to connect to backend" error
- Ensure backend server is running on http://localhost:3000
- Check browser console for CORS errors
- Verify firewall isn't blocking localhost connections

### "AWS credentials not found" error
- Verify `.env` file exists in backend directory
- Check credentials are correctly formatted
- Ensure no extra spaces in credential values

### "Access denied" or "Not authorized" errors
- Verify your AWS IAM user has Bedrock permissions
- Check the model is available in your AWS region
- Some models require requesting access in AWS Console

### Detection is slow
- Try a faster model (Nova Lite or Nova Micro)
- Increase detection interval to 3000-5000ms
- Check your internet connection speed

### Detection not working
- Verify backend server is running and accessible
- Check browser console for error messages
- Ensure webcam permissions are granted
- Try refreshing the page

## Performance Tips

1. **Choose the right model**: Nova models are faster but Claude models are more accurate
2. **Adjust interval**: Longer intervals (3000-5000ms) reduce API calls and costs
3. **Monitor costs**: Each detection is an API call - check AWS billing
4. **Use appropriate region**: Choose a region close to you for lower latency

## Cost Considerations

Bedrock charges per API call based on:
- Input tokens (image + prompt)
- Output tokens (response)
- Model type

Approximate costs per 1000 detections:
- Claude 3.5 Sonnet: ~$3-5
- Claude 3.5 Haiku: ~$1-2
- Amazon Nova: ~$0.50-1

**Tip**: Use longer detection intervals to reduce costs while maintaining good interactivity.

## Comparison with Other Modes

| Feature | MediaPipe | Bedrock | SmolVLM |
|---------|-----------|---------|---------|
| Speed | Fast | Medium | Slow |
| Accuracy | Good | Excellent | Good |
| Cost | Free | Paid | Free |
| Internet | No | Yes | No |
| Setup | Easy | Medium | Easy |

## Next Steps

- Experiment with different models to find the best balance
- Adjust detection intervals based on your needs
- Monitor AWS costs in the Bedrock console
- Try different prompts in VisionAnalyzer-Bedrock.js for better detection

## Support

For issues or questions:
1. Check the browser console for error messages
2. Review backend server logs
3. Verify AWS credentials and permissions
4. Check the DETECTION_SUMMARY.md for detection details
