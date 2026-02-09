export async function POST(req: Request) {
  try {
    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "API key missing. Please configure GOOGLE_GEMINI_API_KEY in your environment." }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const { imageBase64 } = await req.json();
    if (!imageBase64) {
      return new Response(
        JSON.stringify({ error: "No image data provided. Please upload an image." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const MODEL_NAME = "models/gemini-2.5-flash";

    // Helper: call Gemini API
    async function callGemini(prompt: string, maxTokens = 8000) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1/${MODEL_NAME}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ 
              role: "user", 
              parts: [
                { text: prompt }, 
                { inlineData: { mimeType: "image/jpeg", data: imageBase64 } }
              ] 
            }],
            generationConfig: { 
              maxOutputTokens: maxTokens, 
              temperature: 0.1,
              topP: 0.8,
              topK: 40
            },
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        const errorMsg = data?.error?.message || JSON.stringify(data);
        throw new Error(`Gemini API error: ${errorMsg}`);
      }

      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new Error("Empty response from Gemini. The image might be unclear or contain no logic gates.");
      }

      return text.replace(/```json|```/g, "").trim();
    }

    const prompt = `You are an expert at analyzing hand-drawn logic circuit diagrams. Analyze this image VERY CAREFULLY and identify ALL logic gates and their connections.

GATE IDENTIFICATION GUIDE:
- AND gate: Usually drawn as a D-shaped symbol or rectangle with "&" or "AND" label. Has 2+ inputs, 1 output.
- OR gate: Usually drawn as a curved shape (like a D but curved) with "≥1" or "OR" label. Has 2+ inputs, 1 output.
- NOT gate: Usually drawn as a triangle with a circle at the output, or with "1" or "NOT" label. Has 1 input, 1 output.
- XOR gate: Usually drawn as a curved shape with "=1" or "XOR" label. Has 2 inputs, 1 output.
- NAND gate: AND gate with a circle at output, or "NAND" label. Has 2+ inputs, 1 output.
- NOR gate: OR gate with a circle at output, or "NOR" label. Has 2+ inputs, 1 output.
- XNOR gate: XOR gate with a circle at output, or "XNOR" label. Has 2 inputs, 1 output.
- BUFFER: Usually a triangle or simple line, passes input to output unchanged. Has 1 input, 1 output.

CRITICAL INSTRUCTIONS:
1. Look VERY CAREFULLY at each gate symbol - pay attention to:
   - The shape (D-shape = AND, curved = OR/XOR, triangle = NOT/BUFFER)
   - Labels or text near the gate
   - Number of inputs (wires going INTO the gate)
   - Presence of circles/bubbles (indicates inversion: NOT, NAND, NOR, XNOR)
2. Identify ALL gates in the image with their EXACT types
3. Detect the spatial layout and relative positions of gates
4. Identify ALL connections (wires/edges) between gates - trace each wire carefully
5. **MANDATORY: Create INPUT nodes** - For each wire that enters the circuit from the left/top (has NO source gate), create an INPUT node:
   - gateType: "INPUT"
   - label: "INPUT" or "A", "B", "C", etc.
   - inputCount: 0 (inputs have no inputs themselves)
   - Position it to the LEFT of the gate it connects to
6. **MANDATORY: Create OUTPUT nodes** - For each wire that exits the circuit to the right/bottom (has NO target gate), create an OUTPUT node:
   - gateType: "OUTPUT"
   - label: "OUTPUT" or "Y", "Z", etc.
   - inputCount: 1 (outputs have 1 input)
   - Position it to the RIGHT of the gate it connects from
7. Determine input nodes (nodes with NO incoming wires/edges) - these are the circuit inputs
8. For each gate, estimate its position based on the image layout
9. Support gates with 1 input (NOT, BUFFER) and 2+ inputs (AND, OR, etc.)

OUTPUT FORMAT - Return ONLY valid JSON (no markdown, no explanations):
{
  "nodes": [
    {
      "id": "input1",
      "type": "gateNode",
      "data": {
        "label": "A",
        "gateType": "INPUT",
        "inputCount": 0
      },
      "position": { "x": 50, "y": 150 }
    },
    {
      "id": "input2",
      "type": "gateNode",
      "data": {
        "label": "B",
        "gateType": "INPUT",
        "inputCount": 0
      },
      "position": { "x": 50, "y": 250 }
    },
    {
      "id": "node1",
      "type": "gateNode",
      "data": {
        "label": "AND",
        "gateType": "AND",
        "inputCount": 2
      },
      "position": { "x": 200, "y": 200 }
    },
    {
      "id": "output1",
      "type": "gateNode",
      "data": {
        "label": "Y",
        "gateType": "OUTPUT",
        "inputCount": 1
      },
      "position": { "x": 400, "y": 200 }
    }
  ],
  "edges": [
    {
      "id": "e1-3",
      "source": "input1",
      "target": "node1",
      "sourceHandle": "output",
      "targetHandle": "input-0"
    },
    {
      "id": "e2-3",
      "source": "input2",
      "target": "node1",
      "sourceHandle": "output",
      "targetHandle": "input-1"
    },
    {
      "id": "e3-4",
      "source": "node1",
      "target": "output1",
      "sourceHandle": "output",
      "targetHandle": "input-0"
    }
  ]
}

RULES:
- Use "gateNode" as the type for ALL nodes (gates, inputs, outputs)
- Gate types MUST be EXACTLY one of: AND, OR, NOT, XOR, NAND, NOR, XNOR, BUFFER, INPUT, OUTPUT
- **ALWAYS create INPUT nodes** for wires entering from the left/top with no source
- **ALWAYS create OUTPUT nodes** for wires exiting to the right/bottom with no target
- INPUT nodes: gateType="INPUT", inputCount=0, positioned to the LEFT of connected gates
- OUTPUT nodes: gateType="OUTPUT", inputCount=1, positioned to the RIGHT of connected gates
- Match the gate type to the ACTUAL symbol in the image - do not guess
- Position gates based on their actual location in the image (left to right, top to bottom)
- Connect gates based on visible wire connections - trace each wire from source to target
- If a gate has only 1 input, set inputCount to 1
- Ensure all node IDs are unique (use "input1", "input2", "node1", "output1", etc.)
- Ensure all edge IDs are unique (use "e1-2", "e2-3", etc.)
- Space nodes at least 200px apart horizontally, 150px vertically
- If you see a gate but cannot identify it clearly, describe what you see and make your best guess based on the symbol shape

Return ONLY the JSON object, nothing else.`;

    // Function to safely parse possibly truncated JSON
    async function parseGeminiJson(initialPrompt: string) {
      let fullText = "";
      let attempts = 0;
      let currentPrompt = initialPrompt;

      while (attempts < 3) {
        try {
          const text = await callGemini(currentPrompt);
          fullText += text;

          // Try to extract and parse JSON
          const jsonMatch = fullText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            try {
              const parsed = JSON.parse(jsonMatch[0]);
              // Validate structure
              if (parsed.nodes && Array.isArray(parsed.nodes)) {
                // Ensure all nodes have required fields
                parsed.nodes = parsed.nodes.map((node: any) => ({
                  ...node,
                  type: node.type || 'gateNode',
                  data: {
                    ...node.data,
                    gateType: node.data?.gateType || node.data?.label?.toUpperCase() || 'AND',
                    inputCount: node.data?.inputCount || (node.data?.gateType === 'NOT' || node.data?.gateType === 'BUFFER' ? 1 : 2)
                  }
                }));
                return parsed;
              }
            } catch (parseError) {
              // JSON might be incomplete, try again
            }
          }
        } catch (error) {
          if (attempts === 2) throw error;
        }

        attempts++;
        if (attempts < 3) {
          currentPrompt = "Continue the JSON response from where it left off. Return ONLY valid JSON, no explanations.";
        }
      }

      // Last attempt: try to fix common JSON issues
      try {
        // Remove any text before first {
        const cleaned = fullText.substring(fullText.indexOf('{'));
        // Remove any text after last }
        const lastBrace = cleaned.lastIndexOf('}');
        if (lastBrace > 0) {
          const finalJson = cleaned.substring(0, lastBrace + 1);
          return JSON.parse(finalJson);
        }
      } catch {}

      throw new Error("Could not parse valid JSON from Gemini response. The image might be too complex or unclear.");
    }

    const finalResult = await parseGeminiJson(prompt);

    // Validate and enhance the result
    if (!finalResult.nodes || !Array.isArray(finalResult.nodes)) {
      throw new Error("Invalid response: missing nodes array");
    }

    if (!finalResult.edges) {
      finalResult.edges = [];
    }

    return new Response(JSON.stringify(finalResult), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });

  } catch (error: any) {
    console.error("SERVER ERROR:", error);
    
    // Provide user-friendly error messages
    let errorMessage = "An error occurred while analyzing the image.";
    if (error.message.includes("API key")) {
      errorMessage = "API configuration error. Please check your Gemini API key.";
    } else if (error.message.includes("unclear") || error.message.includes("parse")) {
      errorMessage = "Could not analyze the image. Please ensure the logic gates are clearly drawn and try again.";
    } else if (error.message.includes("quota") || error.message.includes("limit")) {
      errorMessage = "API quota exceeded. Please try again later.";
    } else {
      errorMessage = error.message || errorMessage;
    }

    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

