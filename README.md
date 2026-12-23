# WebAR Spatial Playground

**Pick up 3D objects with your bare hands.** Your webcam shows you with a 3D object floating in front of you. Pinch to grab it, swipe to spin it, and use two hands to make it bigger.

**[Try it live](https://bhavishyasingla1.github.io/WebAR-Spatial-Playground/)** (needs a webcam)

![A person with a 3D Earth floating next to them](docs/screenshots/earth.jpg)

| Basketball | Dragon | Penguin |
|---|---|---|
| ![Basketball](docs/screenshots/basketball.jpg) | ![Dragon](docs/screenshots/dragon.jpg) | ![Penguin](docs/screenshots/penguin.jpg) |

## Controls

| Do this | What happens |
|---|---|
| Pinch thumb and index finger | Grab the object and move it |
| Open hand, swipe sideways | Spin it |
| Pinch with both hands, pull apart | Make it bigger or smaller |
| Menu at the top left | Switch between the four objects |

## Run it on your computer

You need [Node.js](https://nodejs.org/) 18 or newer.

```bash
git clone https://github.com/bhavishyasingla1/WebAR-Spatial-Playground.git
cd WebAR-Spatial-Playground
npm install
npm run dev
```

Open the address shown in the terminal and allow the camera.

## How it works

| File | Job |
|---|---|
| `HandInput.js` | Reads the camera, finds your hands with MediaPipe and spots pinches and swipes |
| `ProjectManager.js` | Loads and switches the 3D objects |
| `projects/` | One file per object: Earth, basketball, dragon, penguin |
| `main.js` | Starts everything and draws the scene with Three.js |

To add your own object, copy a file in `projects/`, build your model there, and register it in `main.js`.

## Privacy

The camera is only used inside your browser. No video is uploaded or saved.

---

Made by [Bhavishya Singla](https://bhavishyasingla.com). I build things with AI and show you how. [GitHub](https://github.com/bhavishyasingla1) · [LinkedIn](https://www.linkedin.com/in/bhavishyasingla1/)
