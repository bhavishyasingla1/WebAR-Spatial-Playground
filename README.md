# WebAR Spatial Playground

A browser-based WebAR application that enables hand-tracking interactions with 3D objects using MediaPipe and Three.js. Manipulate virtual objects in augmented reality using natural hand gestures—no controllers required.

## Features

- **Hand Tracking**: Real-time hand detection and tracking using MediaPipe
- **Gesture Controls**: Intuitive gesture-based interactions
  - 🤏 **Pinch** to grab and drag objects
  - 🖐 **Swipe** with open hand to rotate (Y-axis only)
  - 🤲 **Two-hand pinch** to scale objects
- **Multiple Projects**: Switch between different 3D experiences
  - Basketball
  - Dragon
  - Earth
  - Penguin
- **Stable Manipulation**: Objects remain completely stable during grab/scale operations
- **Y-axis Rotation Only**: Objects rotate vertically (pole-to-pole) for predictable control

## Tech Stack

- **Three.js** (v0.160.0) - 3D rendering
- **MediaPipe Tasks Vision** (v0.10.18) - Hand tracking
- **Vite** (v5.0.0) - Build tool and dev server

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- A modern web browser with webcam access
- HTTPS connection (required for webcam access)

### Installation

```bash
# Install dependencies
npm install
```

### Development

```bash
# Start development server
npm run dev
```

The app will be available at `http://localhost:5173` (or the port shown in terminal).

**Note**: Webcam access requires HTTPS in production. For local development, `localhost` is treated as secure.

### Build for Production

```bash
# Create production build
npm run build

# Preview production build
npm run preview
```

## Usage

1. **Allow Webcam Access**: Grant camera permissions when prompted
2. **Wait for Initialization**: The AR pipeline will load hand tracking models
3. **Show Your Hand**: Position your hand in front of the camera
4. **Interact with Objects**:
   - **Grab**: Pinch (touch thumb and index finger) to grab the object
   - **Move**: While pinching, move your hand to drag the object
   - **Rotate**: Open your hand and swipe horizontally to spin the object
   - **Scale**: Pinch with both hands and move them apart/together
5. **Switch Projects**: Use the dropdown menu in the top-left corner

## Project Structure

```
basketball/
├── index.html              # Main HTML entry point
├── main.js                 # Application initialization
├── style.css               # UI styling
├── HandInput.js            # Hand tracking and gesture recognition
├── ProjectManager.js       # Project switching and management
├── projects/               # Individual 3D projects
│   ├── BasketballProject.js
│   ├── DragonProject.js
│   ├── EarthProject.js
│   └── PenguinProject.js
├── package.json
└── vite.config.js
```

## Hand Gestures

### Pinch (Grab)
- **Trigger**: Thumb tip touches index finger tip
- **Action**: Grab and drag the object in 3D space
- **Note**: Rotation is disabled during pinch

### Open Hand Swipe (Rotate)
- **Trigger**: Hand open with fingers spread
- **Action**: Horizontal hand movement rotates object around Y-axis
- **Note**: Only Y-axis rotation is enabled for stability

### Two-Hand Pinch (Scale)
- **Trigger**: Both hands pinching simultaneously
- **Action**: Move hands apart to scale up, together to scale down
- **Note**: Rotation is disabled during scaling

## Design Principles

### Rotation Constraints
- Objects rotate **only on the Y-axis** (vertical spin)
- No X-axis or Z-axis rotation (no tumbling or rolling)
- Rotation is **completely disabled** during:
  - Grab/drag state (pinch)
  - Two-hand scale state
- Rotation **only occurs** during open-hand swipe gestures

### Stability
- Objects stay completely stable during manipulation
- Only intentional swipes cause rotation
- Predictable, single-axis rotation for better user control

## Adding New Projects

1. Create a new file in `projects/` (e.g., `MyProject.js`)
2. Extend the base project class or follow existing project patterns
3. Implement required methods:
   - `init()` - Initialize 3D objects
   - `update(deltaTime)` - Update logic per frame
   - `dispose()` - Clean up resources
4. Register your project in `ProjectManager.js`

## Browser Compatibility

- Chrome/Edge (recommended)
- Firefox
- Safari (iOS 14.5+)

**Requirements**:
- WebGL support
- Webcam access
- ES6 module support

## Performance Tips

- Use a well-lit environment for better hand tracking
- Keep your hand within the camera frame
- Close other camera-using applications
- Use a device with a decent GPU for smooth rendering

## Troubleshooting

**Camera not working?**
- Check browser permissions
- Ensure you're using HTTPS (or localhost)
- Try refreshing the page

**Hand tracking not detecting?**
- Ensure adequate lighting
- Keep hand clearly visible to camera
- Try adjusting hand distance from camera

**Low FPS?**
- Close other applications
- Try a different browser
- Reduce browser window size

## License

Private project - All rights reserved

## Credits

Built with Three.js and MediaPipe hand tracking technology.
