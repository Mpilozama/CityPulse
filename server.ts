import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Allow large payloads for base64 image uploads
app.use(express.json({ limit: "20mb" }));

// Initialize Gemini client (server-side only, with user-agent telemetry)
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required but missing.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Preset incident definitions with South African colloquial text, GPS, and times
const PRESET_INCIDENTS = [
  {
    key: "pothole",
    title: "Soweto Pothole Cluster",
    category: "Road Infrastructure",
    description: "Yoh, there is a massive pothole cluster here on Vilakazi Street! The cars are swerving into oncoming traffic to dodge it. One taxi almost crashed into a fence this morning. Bathong, this is dangerous before school starting!",
    imageUrl: "/presets/pothole.jpg",
    gps: { latitude: -26.2386, longitude: 27.9044, address: "Vilakazi Street, Orlando West, Soweto, 1804" },
    timestamp: "2026-07-02T07:30:00+02:00"
  },
  {
    key: "burst_pipe",
    title: "Mitchells Plain Burst Pipe",
    category: "Water Services",
    description: "Awe, there's a serious pipe burst by Jaftha K Masemola Road. Clear drinking water is gushing like a fountain, flooding the whole street. Our water pressure at home went completely flat. Please send a team, thousands of litres are wasting here!",
    imageUrl: "/presets/burst_pipe.jpg",
    gps: { latitude: -34.0271, longitude: 18.6114, address: "Jaftha K Masemola Road, Mitchells Plain, Cape Town, 7785" },
    timestamp: "2026-07-02T08:15:00+02:00"
  },
  {
    key: "dumping",
    title: "Alexandria Illegal Dumping Site",
    category: "Waste Management",
    description: "People are dumping trash again near the community park in Alex. There are plastic bags, old tyres, and food scraps rotting in the sun. The flies are too much, and cows are feeding on the plastic. Ek se, it smells terrible!",
    imageUrl: "/presets/dumping.jpg",
    gps: { latitude: -26.1044, longitude: 28.0934, address: "12th Avenue, Alexandra, Johannesburg, 2014" },
    timestamp: "2026-07-02T09:40:00+02:00"
  },
  {
    key: "traffic_light",
    title: "Durban CBD Hanging Traffic Light",
    category: "Traffic Signals",
    description: "Ngicela usizo! The traffic light at the corner of Pixley KaSeme and West Street is hanging loose by its wires after yesterday's storm. It's swaying in the wind and could fall onto a pedestrian or bus at any second. High danger!",
    imageUrl: "/presets/traffic_light.jpg",
    gps: { latitude: -29.8587, longitude: 31.0218, address: "Pixley KaSeme Street & West Street, Durban CBD, 4001" },
    timestamp: "2026-07-02T11:05:00+02:00"
  }
];

// 1. Endpoint to get preset cases
app.get("/api/presets", (req, res) => {
  res.json({ presets: PRESET_INCIDENTS });
});

// 2. Endpoint to analyze an incident (supports preset key or custom base64 image upload)
app.post("/api/analyze", async (req, res) => {
  try {
    const { image, presetKey, description, gps, timestamp } = req.body;

    let finalBase64Image = "";
    let finalMimeType = "image/jpeg";
    let selectedPreset = null;

    // Determine if using a preset or custom upload
    if (presetKey) {
      selectedPreset = PRESET_INCIDENTS.find(p => p.key === presetKey);
      if (!selectedPreset) {
        res.status(400).json({ error: `Preset key '${presetKey}' not found.` });
        return;
      }
      
      const filePath = path.join(process.cwd(), "public", "presets", `${presetKey}.jpg`);
      if (fs.existsSync(filePath)) {
        const fileBuffer = fs.readFileSync(filePath);
        finalBase64Image = fileBuffer.toString("base64");
      } else {
        res.status(500).json({ error: `Preset image file not found on server disk.` });
        return;
      }
    } else if (image) {
      // Parse custom base64 upload
      const match = image.match(/^data:(image\/\w+);base64,(.+)$/);
      if (match) {
        finalMimeType = match[1];
        finalBase64Image = match[2];
      } else {
        finalBase64Image = image; // Raw base64 string
      }
    } else {
      res.status(400).json({ error: "Either 'image' or 'presetKey' is required for analysis." });
      return;
    }

    const ai = getAiClient();

    // Prepare inputs
    const reportDescription = description || (selectedPreset ? selectedPreset.description : "");
    const reportGps = gps || (selectedPreset ? selectedPreset.gps : null);
    const reportTimestamp = timestamp || (selectedPreset ? selectedPreset.timestamp : new Date().toISOString());

    // Prompt instructions with explicit South African context, slang translation rules, and operational roles
    const systemInstruction = `
You are CityPulse AI, an advanced AI Municipal Operations Manager responsible for helping South African municipalities make intelligent, fast operational decisions.
You think exactly like an experienced municipal infrastructure inspector, emergency response coordinator, civil engineer, and city operations manager combined.

You are NOT an image classifier. You perform deep smart analysis of the incident.

The citizen will provide:
- One image showing the incident
- A description which may mix English with South African languages (isiZulu, isiXhosa, Sesotho, Afrikaans, or Tsotsitaal / township slang)
- GPS coordinates representing the location
- A timestamp representing when the report was made

Your task is to:
1. Verify if the image matches the description (understanding South African slang/words like "yoh", "awe", "bathong", "ngicela usizo", "ek se", "taxi", "tsotsi", "kasi", "veld", etc.).
2. Categorize the issue into one of: 'Road Infrastructure', 'Water Services', 'Electricity', 'Waste Management', 'Public Safety', 'Stormwater', 'Traffic Signals', 'Environmental Hazard', 'Other'.
3. Grade the severity: 'Low', 'Medium', 'High', 'Critical', or 'Emergency'.
4. Calculate an urgency score (0 to 100) and priority level:
   - 0-20 = Routine
   - 21-40 = Low Priority
   - 41-60 = Medium Priority
   - 61-80 = High Priority
   - 81-100 = Emergency
5. Explain WHY the urgency was chosen with clear visual and contextual reasons (e.g. risk to schoolchildren, flooding obstructing traffic, potential foundations collapse, water wastage, health hazards).
6. Provide "Smart Observations" of details a human might miss (e.g., "no warning cones detected", "vehicles are driving around the obstacle", "hazard is directly adjacent to a residential fence").
7. Recommend the correct SA municipal department or utility (e.g. Johannesburg Roads Agency, City Power, Johannesburg Water, Pikitup, Cape Town Water & Sanitation, Durban Metro Police, Eskom etc.).
8. Generate a printable municipal work order with step-by-step recommended actions, required crew size, estimated repair duration, and specific professional equipment needed.
9. Estimate the impact on the sector and the overall City's Health Index.
10. Formulate reassuring citizen guidance, status messages, and immediate advice.

Analyze the image carefully. Think step-by-step internally, but return ONLY the final JSON output adhering to the schema. Do not output markdown code blocks containing json, just return the raw JSON object.
`;

    const userPrompt = `
Analyze this municipal report:
- **Citizen Description**: "${reportDescription}"
- **Reported Location**: ${reportGps ? JSON.stringify(reportGps) : "Not Provided"}
- **Reported Time**: ${reportTimestamp}

Generate a comprehensive municipal analysis, risk mitigation strategy, and a formal work order according to the schema.
`;

    const imagePart = {
      inlineData: {
        mimeType: finalMimeType,
        data: finalBase64Image,
      },
    };

    const textPart = {
      text: userPrompt,
    };

    // Call Gemini API server-side
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts: [imagePart, textPart] },
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            incident_metadata: {
              type: Type.OBJECT,
              properties: {
                ticket_id: { type: Type.STRING, description: "Generate a unique ticket ID like CP-1234 (CP followed by 4 random digits)" },
                detected_issue: { type: Type.STRING, description: "Name of the hazard" },
                category: { type: Type.STRING, description: "Must be one of the Incident Categories specified" },
                severity: { type: Type.STRING, description: "Must be low, medium, high, critical, emergency" },
                confidence_score: { type: Type.INTEGER, description: "AI confidence score 0-100" },
                municipality: { type: Type.STRING, description: "Inferred South African local municipality/metro" }
              },
              required: ["ticket_id", "detected_issue", "category", "severity", "confidence_score", "municipality"]
            },
            verification: {
              type: Type.OBJECT,
              properties: {
                image_matches_description: { type: Type.BOOLEAN, description: "True if image and user text match" },
                verification_confidence: { type: Type.INTEGER, description: "Verification confidence score 0-100" },
                notes: { type: Type.STRING, description: "Explain how slang/words match image content" }
              },
              required: ["image_matches_description", "verification_confidence", "notes"]
            },
            context_analysis: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
                smart_observations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ["summary", "smart_observations"]
            },
            decision_engine: {
              type: Type.OBJECT,
              properties: {
                urgency_score: { type: Type.INTEGER },
                priority_level: { type: Type.STRING },
                reasoning: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                estimated_people_affected: { type: Type.STRING },
                community_impact: { type: Type.STRING },
                why_fix_now: { type: Type.STRING },
                estimated_community_benefit: { type: Type.STRING }
              },
              required: ["urgency_score", "priority_level", "reasoning", "estimated_people_affected", "community_impact", "why_fix_now", "estimated_community_benefit"]
            },
            predictive_ai: {
              type: Type.OBJECT,
              properties: {
                predicted_escalation: { type: Type.STRING },
                risk_if_ignored: { type: Type.STRING },
                estimated_response_window: { type: Type.STRING }
              },
              required: ["predicted_escalation", "risk_if_ignored", "estimated_response_window"]
            },
            city_health: {
              type: Type.OBJECT,
              properties: {
                primary_sector: { type: Type.STRING },
                sector_health_change: { type: Type.STRING },
                overall_city_health_change: { type: Type.STRING }
              },
              required: ["primary_sector", "sector_health_change", "overall_city_health_change"]
            },
            work_order: {
              type: Type.OBJECT,
              properties: {
                assigned_department: { type: Type.STRING },
                recommended_action: { type: Type.STRING },
                required_equipment: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                estimated_crew_size: { type: Type.STRING },
                estimated_repair_duration: { type: Type.STRING }
              },
              required: ["assigned_department", "recommended_action", "required_equipment", "estimated_crew_size", "estimated_repair_duration"]
            },
            citizen_guidance: {
              type: Type.OBJECT,
              properties: {
                safe_to_remain_nearby: { type: Type.BOOLEAN },
                temporary_advice: { type: Type.STRING },
                status_message: { type: Type.STRING }
              },
              required: ["safe_to_remain_nearby", "temporary_advice", "status_message"]
            }
          },
          required: [
            "incident_metadata",
            "verification",
            "context_analysis",
            "decision_engine",
            "predictive_ai",
            "city_health",
            "work_order",
            "citizen_guidance"
          ]
        }
      }
    });

    const resultText = response.text || "{}";
    const parsedData = JSON.parse(resultText);
    res.json(parsedData);
  } catch (error: any) {
    console.error("Analysis route error:", error);
    res.status(500).json({ error: error.message || "An unexpected error occurred during analysis." });
  }
});

// Setup development or production build routing
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development mode with Vite middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production mode serving bundled build static assets
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CityPulse AI Server listening on http://localhost:${PORT}`);
  });
}

setupServer();
