# LogicFlow AI - Hand-drawn Circuit Analyzer

An AI-powered web application that analyzes hand-drawn logic gate circuits using Google's Gemini AI. Upload or capture images of logic circuits and watch them come to life with interactive visualization, simulation, and truth tables.

## 🚀 Features

### Core Functionality
- **AI-Powered Analysis**: Uses Gemini 2.5 Flash to detect and identify logic gates from hand-drawn images
- **Multiple Input Methods**: Upload images or use live webcam capture
- **Real-time Visualization**: Interactive React Flow canvas with custom gate nodes

### Enhanced Gate Visualization
- **Custom Gate Nodes**: Beautiful, color-coded nodes for each gate type
- **Visual Indicators**: Input/output ports with state visualization
- **Gate Types Supported**: AND, OR, XOR, NOT, NAND, NOR, XNOR, BUFFER, INPUT, OUTPUT
- **Symbol Display**: Standard logic symbols for each gate type

### Interactive Circuit Simulation
- **Real-time Simulation**: Toggle input values and see outputs update instantly
- **Visual Feedback**: Animated edges showing signal flow
- **Input Toggling**: Click on input nodes to toggle between 0/1
- **Output Calculation**: Automatic propagation of signals through the circuit

### Enhanced Truth Tables
- **Multi-input Support**: Truth tables for gates with any number of inputs
- **Dynamic Generation**: Automatically generates truth tables based on gate type
- **Circuit Analysis**: View truth tables for individual gates in complex circuits

### Save & Load Functionality
- **Local Storage**: Save circuits to browser localStorage
- **Export/Import**: Export circuits as JSON files
- **Circuit Management**: Load, save, and delete saved circuits
- **Named Circuits**: Organize circuits with custom names

### Image Processing
- **Auto-compression**: Optimizes images before sending to API
- **Quality Enhancement**: Automatic contrast and brightness adjustment
- **Validation**: File type and size validation
- **Preprocessing**: Image optimization for better AI recognition

### Error Handling
- **User-friendly Messages**: Clear error messages for common issues
- **Validation**: Input validation before processing
- **Graceful Degradation**: Handles API errors and edge cases
- **Visual Feedback**: Error notifications with dismiss option

### Performance Optimizations
- **Image Compression**: Reduces API payload size
- **Efficient Rendering**: Optimized React Flow rendering
- **Memoization**: Cached calculations for better performance

## 🛠️ Technology Stack

- **Framework**: Next.js 16 with App Router
- **UI Library**: React 19
- **Flow Visualization**: React Flow (@xyflow/react)
- **AI Integration**: Google Gemini 2.5 Flash API
- **Styling**: Tailwind CSS 4
- **Icons**: Lucide React
- **Webcam**: react-webcam

## 📦 Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd logicflow-ai
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env.local` file in the root directory:
```env
GOOGLE_GEMINI_API_KEY=your_gemini_api_key_here
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## 🎯 Usage

### Analyzing a Circuit

1. **Upload an Image**:
   - Click "Upload" and select an image file
   - Supported formats: JPEG, PNG, WebP
   - Maximum size: 10MB

2. **Live Capture**:
   - Click "Scan" to open webcam
   - Position your hand-drawn circuit in view
   - Click "Capture & Analyze"

3. **View Results**:
   - Gates will appear on the canvas
   - Drag nodes to rearrange
   - View truth tables in the sidebar

### Simulating a Circuit

1. Click the "Simulate" button to enter simulation mode
2. Click on input nodes to toggle their values (0/1)
3. Watch as signals propagate through the circuit
4. Output values update in real-time

### Saving Circuits

1. After analyzing a circuit, click "Save"
2. Enter a name for your circuit
3. Access saved circuits via "Load" button
4. Export circuits as JSON files using "Export"

## 📁 Project Structure

```
logicflow-ai/
├── app/
│   ├── api/
│   │   └── analyze/
│   │       └── route.ts          # Gemini AI API integration
│   ├── page.tsx                   # Main application page
│   ├── layout.tsx                 # Root layout
│   └── globals.css                # Global styles
├── components/
│   └── GateNode.tsx               # Custom gate node component
├── utils/
│   ├── gateLogic.ts               # Gate logic calculations
│   ├── imageProcessing.ts         # Image preprocessing
│   ├── storage.ts                 # Save/load functionality
│   └── helpers.ts                 # Utility functions
└── package.json
```

## 🔧 Configuration

### API Settings
The Gemini API configuration can be adjusted in `app/api/analyze/route.ts`:
- Model: `gemini-2.5-flash`
- Temperature: 0.1 (for consistent results)
- Max Tokens: 8000

### Image Processing
Adjust image compression settings in `utils/imageProcessing.ts`:
- Max width: 1920px
- Quality: 0.85

## 🎨 Customization

### Adding New Gate Types
1. Add gate type to `GateType` in `components/GateNode.tsx`
2. Add configuration in `gateConfig` object
3. Add logic in `utils/gateLogic.ts` `solveGate` function

### Styling
The app uses Tailwind CSS. Customize colors and styles in:
- `app/globals.css` for global styles
- Component files for component-specific styles

## 🐛 Troubleshooting

### API Errors
- Ensure `GOOGLE_GEMINI_API_KEY` is set correctly
- Check API quota limits
- Verify image format and size

### Circuit Not Detected
- Ensure gates are clearly drawn
- Try improving image quality
- Check that gates are standard symbols (AND, OR, etc.)

### Performance Issues
- Reduce image size before upload
- Clear browser cache
- Check network connection

## 📝 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 🙏 Acknowledgments

- Google Gemini AI for circuit recognition
- React Flow for visualization
- Next.js team for the amazing framework
