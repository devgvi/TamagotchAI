# 👻 TamagotchAI

An interactive AI-powered virtual pet game that uses AI vision to detect real-world objects and gestures through your webcam. Take care of your ghost pet by feeding it, cleaning it, playing with it, and keeping it entertained!

![TamagotchAI](https://img.shields.io/badge/TamagotchAI-AI%20Pet-purple?style=for-the-badge)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow?style=for-the-badge)
![AWS Bedrock](https://img.shields.io/badge/AWS-Bedrock-orange?style=for-the-badge)

![TamagotchAI](./TamagotchAI.png)

## ✨ Features

### 🎮 Interactive Gameplay
- **Real-time AI Vision Detection**: Show objects to your webcam to interact with your pet
- **Multiple Detection Methods**: AWS Bedrock (Claude/Nova), MediaPipe, or manual mode
- **Dynamic Pet Behavior**: Your ghost moves around, does activities, and has realistic needs
- **Evolution System**: Watch your pet grow from baby to adult (3 stages)

### 📊 Pet Stats
- **Hunger** 🍔 - Feed your pet with food items
- **Happiness** 😊 - Play and interact to keep it happy
- **Cleanliness** 🧼 - Clean up after your pet
- **Health** ❤️ - Maintain overall wellbeing
- **Boredom** 🎮 - Entertain with toys and activities

### 🎭 Moods & Behaviors
- **9 Different Moods**: Happy, sad, sick, hungry, dirty, sleepy, bored, playful, neutral
- **Autonomous Activities**: Reading 📖, gaming 🎮, running 🏃, music 🎵, dreaming 💭
- **Sleep System**: Pet falls asleep when tired, gets angry if woken up
- **Poop System**: Visual indicator when cleanliness is low 💩
- **Anger States**: Shows # symbol when critically unhappy

### 🎪 Personality & Humor Features

#### 💬 Communication System
- **Battery Jokes**: Hilarious low battery warnings when hungry 🔋
  - "Low battery: 5% remaining"
  - "Battery critically low - Send food!"
  - "Power saving mode activated"
  
- **Stat-Specific Sarcastic Comments**: Targeted complaints about neglect 😏
  - **20+ unique messages** across 4 categories
  - 🍽️ Hunger: "Oh good, you remembered I need food to exist"
  - 💊 Health: "Finally noticed I'm sick? How observant 🙄"
  - 🧼 Cleanliness: "Oh great, you noticed the smell"
  - 🎮 Boredom: "Finally something to do besides counting pixels"
  - Triggers after 1 minute of neglect when stats are critical
  
- **Fun Facts**: Educational trivia when happy 🤓
  - **20+ safe, interesting facts** about animals, space, science
  - "🐙 Octopuses have three hearts and blue blood!"
  - "🌙 A day on Venus is longer than its year!"
  - "🐝 Honey never spoils - 3000-year-old honey is still edible!"
  - Only appears when pet is in good mood (happiness > 60)
  - 2-minute cooldown between facts

#### 👋 Gesture Recognition & Emotional Reactions

**MediaPipe Integration** (Optional - Enable in settings):
- **95%+ accurate** hand gesture detection
- Detects: thumbs up, thumbs down, peace sign, wave, fist bump
- More reliable than AI vision models
- Works alongside Bedrock for best results

**Emotional Reactions** - Pet has real feelings! 😊😢😠

**Nice Gestures** → 😊 **Blushes Pink**:
- 👍 Thumbs Up: "Thanks! You're awesome too! 😊"
- ✌️ Peace Sign: "Peace out, dude! 🌼"
- 👋 Wave: "Hey there! Nice to see you! 😊"
- 👊 Fist Bump: "Fist bump! Yeah! 😎"
- Effect: Turns pink, gentle swaying, +15 happiness

**Mean Gestures** → 😢 **Cries Blue**:
- 👎 Thumbs Down: Shows masked insults
  - "😢 ########! That hurt..."
  - "😭 #### you too! *sniff*"
  - "😢 Well ####! That's mean!"
- Effect: Turns blue, shaking/crying, -15 happiness

**Rude Gestures** → 😠 **Gets Angry Red**:
- 😛 Tongue Out: Shows angry responses
  - "😠 ####! Don't mock me!"
  - "😡 ########! That's rude!"
- Effect: Turns red, erratic movement, -5 happiness

#### 🏆 Achievement System
Unlock 10 funny achievements tracking your pet care style:
- 🚁 **Helicopter Parent** - Check on pet 100 times in 1 hour
- 💪 **Gym Bro** - Make it run 50 times
- 🦉 **Night Owl** - Play at 3 AM
- ☕ **Coffee Addict** - Feed coffee 10 times
- 🍬 **Sugar Rush** - Feed candy 15 times
- ✨ **Clean Freak** - Clean proactively 20 times
- 🎉 **Party Animal** - Keep happy for 24 hours
- ⚡ **Speedrunner** - Reach adult stage in 12 hours
- And more!

#### ✨ Visual Effects
Cool animations for different states:
- Hyperactive vibrating (coffee), sugar rush bouncing (candy)
- Brain freeze (ice cream), spicy shaking (hot food)
- Hiccups (drinks), bandana when exercising
- Smooth color transitions and glowing effects

**Experimental Features** (AI model dependent):
- Special food reactions (chocolate, candy, vegetables) - detection varies by model
- Complex hand gestures - AI models struggle with fine distinctions
- Note: These features are fully implemented but limited by current AI vision capabilities

### 🤖 AI Detection
Show these items to your webcam:
- **Food** 🍎 - Any food item (apple, banana, sandwich, etc.)
  - Reduces hunger, increases happiness
  - Special reactions implemented but detection varies by AI model
- **Cleaning** 🧼 - Soap, towel, sponge, toothbrush
  - Increases cleanliness, clears poop
- **Medicine** 💊 - Pills, medicine bottle
  - Restores health when sick
- **Toys** 🧸 - Ball, stuffed animal, toy car, doll
  - Reduces boredom, increases happiness
- **Gestures** 👋 - Wave, hug, petting motion
  - Wave and hug work reliably
  - Increases happiness, reduces boredom
- **Expressions** 😊 - Smile, kiss
  - Increases happiness

## 🚀 Quick Start

### Prerequisites
- **Recommended Browser: Google Chrome** (best compatibility)
  - Chrome: ✅ Full support (recommended)
  - Edge: ✅ Full support
  - Safari: ⚠️ Partial support (some features may not work)
  - Firefox: ⚠️ Limited support (sounds and some features may not work)
- Webcam (required for AI vision features)
- Node.js 18+ (for AWS Bedrock backend)
- AWS Account with Bedrock access

### Setup Instructions

#### Step 1: Clone the Repository
```bash
git clone https://github.com/yourusername/ai-vision-pet.git
cd ai-vision-pet
```

#### Step 2: Set up AWS Credentials
Create `~/.aws/credentials` file:
```ini
[default]
aws_access_key_id = YOUR_ACCESS_KEY
aws_secret_access_key = YOUR_SECRET_KEY
aws_session_token = YOUR_SESSION_TOKEN  # Optional
```

Or set environment variables:
```bash
export AWS_ACCESS_KEY_ID=your_access_key
export AWS_SECRET_ACCESS_KEY=your_secret_key
export AWS_SESSION_TOKEN=your_session_token  # Optional
```

#### Step 3: Start the Server (ONE COMMAND!)
```bash
cd backend
npm install
npm start
```

The server will start on `http://localhost:3000`

#### Step 4: Open the Game
1. **Open your browser to: http://localhost:3000**
2. Select "AWS Bedrock" as detection method
3. Choose your AI model (Nova 2 Lite is default, Claude Sonnet 4.5 for best accuracy)
4. Click "Start Game"
5. Allow webcam access when prompted

**That's it!** No Python server needed - Node.js serves everything! 🎉

## 🎮 How to Play

### Basic Interactions
1. **Feed**: Show food items to the webcam
2. **Clean**: Show cleaning supplies (soap, towel, toothbrush)
3. **Heal**: Show medicine when health is low
4. **Play**: Show toys or make gestures (wave, hug, pet)
5. **Affection**: Smile or make kissing faces

### Game Mechanics
- Stats decay over time (adjustable speed: 0.5x - 10x)
- Pet does autonomous activities when not interacting
- Pet poops when cleanliness is low (clean it up!)
- Pet falls asleep when exhausted
- Waking a sleeping pet makes it angry and hungry
- Pet evolves at 5 hours (Teen) and 10 hours (Adult)

### Tips
- Keep all stats balanced for a happy pet
- High boredom only increases when pet is idle
- Activities reduce boredom naturally
- Health recovers when hunger < 50 and cleanliness > 50
- Use toys and petting to quickly reduce boredom
- Watch for battery jokes when your pet gets hungry! 🔋
- Neglect your pet a bit to see sarcastic comments 😏
- Check achievements to track your pet care style
- Play at 3 AM to unlock the "Night Owl" achievement 🦉
- Wave and hug gestures work reliably for interaction

## ⚙️ Configuration

### 🌐 Browser Compatibility

**Recommended: Google Chrome**

| Browser | Compatibility | Notes |
|---------|--------------|-------|
| **Chrome** | ✅ Excellent | All features work perfectly |
| **Edge** | ✅ Excellent | All features work perfectly |
| **Safari** | ⚠️ Good | Most features work, some limitations |
| **Firefox** | ⚠️ Limited | Sound system and some features may not work |

**Known Issues:**
- **Firefox**: Web Audio API and MediaPipe may have compatibility issues
  - Sounds may not play
  - Fun facts may not display
  - Some visual effects may not work
  - **Solution**: Use Chrome or Edge for best experience

**Why Chrome?**
- Best Web Audio API support
- Full MediaPipe compatibility
- Fastest performance
- Most reliable webcam access

## 🤖 AI Model Selection

The game uses AWS Bedrock for AI vision detection. You can choose from different models based on your needs:

### Available Models

#### Claude Models (Anthropic)
- **Claude Sonnet 4.5** (Recommended for Best Accuracy)
  - Latest and most capable model
  - Best accuracy and understanding
  - Excellent at detecting objects and gestures
  - Model ID: `us.anthropic.claude-sonnet-4-5-20250929-v1:0`
  - Cost: $0.003 per 1K tokens

- **Claude Sonnet 3.5**
  - Previous generation, still excellent
  - Very good accuracy
  - Model ID: `anthropic.claude-3-5-sonnet-20241022-v2:0`
  - Cost: $0.003 per 1K tokens

- **Claude Haiku**
  - Fast and cost-effective
  - Good accuracy for most interactions
  - Lower latency
  - Model ID: `anthropic.claude-3-haiku-20240307-v1:0`
  - Cost: $0.00025 per 1K tokens

#### Amazon Nova Models
- **Nova 2 Lite** (Default - Latest)
  - Fastest response time
  - Most cost-effective option
  - Good for basic object detection
  - Model ID: `us.amazon.nova-2-lite-v1:0`
  - Cost: $0.00006 per 1K tokens

- **Nova Lite v1**
  - Previous generation Nova
  - Still very fast and cheap
  - Model ID: `amazon.nova-lite-v1:0`
  - Cost: $0.00006 per 1K tokens

- **Nova Pro**
  - Balanced performance and cost
  - Better accuracy than Lite versions
  - Model ID: `amazon.nova-pro-v1:0`
  - Cost: $0.0008 per 1K tokens

### Model Comparison

| Model | Speed | Accuracy | Cost/1K Tokens | Best For |
|-------|-------|----------|----------------|----------|
| Claude Sonnet 4.5 | Medium | Excellent | $0.003 | Best experience |
| Claude Sonnet 3.5 | Medium | Excellent | $0.003 | Alternative to 4.5 |
| Claude Haiku | Fast | Very Good | $0.00025 | Balanced gameplay |
| Nova 2 Lite | Fastest | Good | $0.00006 | Budget-friendly |
| Nova Lite v1 | Fastest | Good | $0.00006 | Budget-friendly |
| Nova Pro | Fast | Very Good | $0.0008 | Good alternative |

### Choosing a Model

Select your model in the game's configuration panel:
1. Open the game in your browser
2. Click the settings/configuration section
3. Choose "AWS Bedrock" as detection method
4. Select your preferred model from the dropdown
5. Adjust check interval (1-10 seconds)

**Recommendation**: The default **Nova 2 Lite** provides excellent performance at the lowest cost. Upgrade to **Claude Sonnet 4.5** if you need the highest accuracy.

## ⚙️ Configuration

### Detection Settings
- **AI Model**: Select Claude Sonnet 4.5, Sonnet 3.5, Haiku, Nova 2 Lite, Nova Lite v1, or Nova Pro
- **Check Interval**: How often AI analyzes the webcam (1-10 seconds)
  - Lower interval = more responsive but higher API costs
  - Higher interval = less responsive but lower costs
  - Recommended: 3-5 seconds for good balance

### Gameplay Settings
- **Stat Decay Speed**: 0.5x to 10x multiplier
- **Auto-save**: Progress saves automatically to localStorage

### Backend Configuration
Edit `backend/config.js`:
```javascript
module.exports = {
  port: 3000,
  corsOrigin: '*',
  aws: {
    region: 'us-east-1',
    models: {
      'sonnet-4.5': 'us.anthropic.claude-3-5-sonnet-20241022-v2:0',
      // ... other models
    }
  }
};
```

## 🏗️ Project Structure

```
ai-vision-pet/
├── index.html              # Main game page
├── styles.css              # Game styling
├── js/
│   ├── main.js            # Application entry point
│   ├── PetSystem.js       # Core game orchestrator
│   ├── StatManager.js     # Stats and mood logic
│   ├── PetRenderer.js     # Visual rendering and animations
│   ├── InteractionHandler.js  # Detection to stat mapping
│   ├── VisionAnalyzer-*.js    # AI detection implementations
│   ├── WebcamManager.js   # Webcam handling
│   ├── PersistenceManager.js  # Save/load system
│   ├── UIFeedback.js      # Visual feedback
│   └── ErrorHandler.js    # Error management
├── backend/
│   ├── server.js          # Express server for AWS Bedrock
│   ├── config.js          # Backend configuration
│   └── load-credentials.js # AWS credential loader
└── README.md
```

## 🔧 Troubleshooting

### Webcam Issues
- **Permission denied**: Allow webcam access in browser settings
- **No video**: Check if another app is using the webcam
- **Poor detection**: Ensure good lighting and clear view of objects

### Backend Issues
- **Connection refused**: Make sure backend server is running (`npm start`)
- **AWS errors**: Verify credentials in `~/.aws/credentials`
- **CORS errors**: Check `corsOrigin` in `backend/config.js`

### Game Issues
- **Stats not changing**: Check decay speed setting
- **Corrupted save**: Clear localStorage and restart
- **Ghost not moving**: Refresh the page

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 🎮 Personality Features

Your pet has genuine personality!

**Highlights:**
- 🔋 Battery jokes appear when hungry (very reliable!)
- 😏 Stat-specific sarcastic comments (20+ messages targeting neglected needs)
- 🤓 Fun facts when happy (educational trivia about animals, space, science)
- 🏆 10 achievements tracking your care style
- ✨ Visual effects and animations
- 💬 Speech bubbles with context-aware messages

**Note on AI Detection:** Some features (specific food types, complex gestures) depend on AI vision model accuracy. Current models (Nova/Claude) work well for basic detection but struggle with fine-grained distinctions. The code is ready for better models!

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- AWS Bedrock for AI vision capabilities
- MediaPipe for hand gesture detection
- Inspired by classic virtual pet games (Tamagotchi, Neopets)

## 📧 Contact

Project Link: [https://github.com/devgvi/TamagotchAI](https://github.com/devgvi/TamagotchAI)

---

Made with 👻 and ❤️
