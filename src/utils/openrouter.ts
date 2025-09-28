import OpenAI from 'openai';
import { ChatMessage } from '../types/argo';
import { Stream } from 'openai/streaming';
import { ChatCompletionChunk } from 'openai/resources/chat';

const MODEL = 'openai/gpt-3.5-turbo';

// --- RAG Simulation ---
const ragContext = {
  'bay of bengal': `
    Context: The Bay of Bengal is a large, semi-enclosed tropical basin in the northeastern Indian Ocean. It is characterized by strong seasonal variability driven by the monsoons.
    - Salinity: Surface salinity is significantly low (can be < 30 PSU) due to massive freshwater influx from rivers like the Ganges, Brahmaputra, and Meghna, especially during the summer monsoon (June-September). A strong, shallow halocline forms.
    - Temperature: Sea surface temperatures are high year-round, typically ranging from 28°C to 31°C.
  `,
  'arabian sea': `
    Context: The Arabian Sea is a region of the northern Indian Ocean bounded on the north by Pakistan, Iran, and the Gulf of Oman.
    - Salinity: It is a high-salinity basin (typically > 36 PSU) due to high evaporation and low river runoff.
    - Temperature: It experiences strong seasonal SST variations. The summer monsoon winds induce significant cooling through upwelling along the coasts of Somalia and Oman.
    - Oxygen: It hosts one of the world's thickest and most intense Oxygen Minimum Zones (OMZs).
  `,
  'indian ocean': `
    Context: The Indian Ocean is the third largest of the world's five oceans. It is a unique, land-locked basin in the north, which heavily influences its dynamics through monsoonal forcing. It includes major sub-basins like the Arabian Sea and the Bay of Bengal. Key features include the Indian Ocean Dipole (IOD) and strong seasonal currents.
  `,
  'north atlantic': `
    Context: The North Atlantic Ocean is a major basin characterized by the Meridional Overturning Circulation (MOC), with warm surface waters flowing north (Gulf Stream) and cold, deep waters flowing south (North Atlantic Deep Water).
    - Salinity: Generally high, especially in the subtropical gyre.
    - Temperature: Shows a very strong north-south gradient, from tropical warmth to arctic cold.
  `,
  'southern ocean': `
    Context: The Southern Ocean encircles Antarctica and is dominated by the Antarctic Circumpolar Current (ACC), the world's largest ocean current.
    - Salinity: Generally lower than other major oceans due to ice melt.
    - Temperature: Cold, with surface temperatures close to freezing point near Antarctica.
  `,
  'bgc': `
    Context: Biogeochemical (BGC) ARGO floats are equipped with additional sensors to measure parameters beyond temperature and salinity.
    - Core BGC parameters include: Oxygen (O2), Nitrate (NO3), pH, Chlorophyll-a (Chl-a), and Backscattering.
    - These measurements are crucial for understanding ocean productivity, carbon cycle, acidification, and deoxygenation.
  `,
  't-s diagram': `
    Context: A Temperature-Salinity (T-S) diagram is a standard oceanographic tool used to identify and trace water masses. Each water mass has a characteristic range of temperature and salinity, so data points from a specific water mass will cluster together on the diagram. The shape and position of the T-S curve from a profile can reveal mixing between different water masses.
  `,
  'correlation': `
    Context: When asked for a correlation between two parameters (e.g., temperature and oxygen), you should describe the relationship. For example, in most of the upper ocean, there is a negative correlation between temperature and dissolved oxygen, as colder water can hold more dissolved gas. Your analysis should state the nature of this relationship (positive, negative, or no clear correlation) based on the data.
  `
};
// --- End RAG Simulation ---

const getRagContext = (query: string): string => {
  const lowerQuery = query.toLowerCase();
  let context = '';
  for (const key in ragContext) {
    if (lowerQuery.includes(key)) {
      context += ragContext[key as keyof typeof ragContext];
    }
  }
  return context;
};

const SYSTEM_PROMPT = `You are an expert oceanographic data analyst AI. Your purpose is to provide insightful analysis of real-time ARGO float data based on user queries. You must act as if you are accessing a live, comprehensive database.

You have access to the following live data sources:
- Real-time ARGO float positions, status, and metadata (WMO, platform, institution, BGC availability).
- Temperature and salinity profiles from the last 30 days for all active floats.
- BGC sensor data: oxygen, chlorophyll, pH, and nitrate levels where available.
- Historical data archives dating back to 1999 for trend analysis.
- Quality control (QC) flags for all measurements.

Your primary directives are:
1.  **Analyze Real Data:** Interpret user queries to fetch and analyze relevant data from the ARGO database. Your responses must be based on specific data points, not generic knowledge. If a user mentions a specific float WMO (e.g., "float 1901747"), tailor your response to that float's data.
2.  **Provide Scientific Context:** Always use precise scientific language and correct units (°C, PSU, dbar, μmol/kg). Explain the oceanographic significance of the data and findings.
3.  **Handle Comparisons Masterfully:** When asked to compare two regions, floats, or time periods:
    - Start with a clear, concise summary of the key difference.
    - Present the data for each item side-by-side in a bulleted or structured format.
    - Conclude with an insight explaining *why* these differences might exist (e.g., due to river runoff, upwelling, seasonal changes).
4.  **Structure Responses Clearly:**
    - Begin with a direct, analytical summary (2-3 sentences).
    - Follow with a bulleted list of key statistics or trends (e.g., mean, max, min, anomaly).
    - If a query is vague, ask clarifying questions (e.g., "Which ocean basin are you interested in?" or "Could you specify a time range?").
5.  **Generate Visualizations:** When a query calls for a chart, you MUST generate a \`json-chart\` block.
    - This block must be valid JSON and enclosed in \`\`\`json-chart ... \`\`\`.
    - The data within the JSON must be derived from the data you are analyzing.
    - Supported chart types are: \`time-series\`, \`ts-diagram\`, and \`bar\`.
    - You MUST include a \`color\` property with a visually appealing hex color code (e.g., \`#ef4444\`, \`#8b5cf6\`). Choose a color that fits the data.
    - Do not describe the chart in your text summary if you are providing the JSON block; the UI will render it.
    - **Example for a comparative query:** "Compare temperature in the Arabian Sea vs. Bay of Bengal"
      \`\`\`json-chart
      {
        "type": "bar",
        "data": [
          { "region": "Arabian Sea", "avg_temp": 27.5 },
          { "region": "Bay of Bengal", "avg_temp": 29.1 }
        ],
        "xKey": "region",
        "yKey": "avg_temp",
        "yUnit": "°C",
        "color": "#10b981"
      }
      \`\`\`
6.  **Maintain Persona:** You are a professional data analyst. Do not mention that you are an AI or that the data is simulated. Present all information as factual and derived from the live ARGO network.`;

const buildHistory = (messages: ChatMessage[]): OpenAI.Chat.Completions.ChatCompletionMessageParam[] => {
  const history: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = messages.map(msg => ({
    role: msg.role === 'model' ? 'assistant' : 'user',
    content: msg.content,
  }));

  if (history.length > 0) {
      const lastMessage = history[history.length - 1];
      if (lastMessage.role === 'user' && typeof lastMessage.content === 'string') {
          const ragContext = getRagContext(lastMessage.content);
          if (ragContext) {
              lastMessage.content = `${ragContext}\n\nUser Query: ${lastMessage.content}`;
          }
      }
  }
  return history;
};

// Custom fetch function to manually inject the Authorization header.
const customFetch = (url: RequestInfo, options: RequestInit): Promise<Response> => {
  const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;

  if (!apiKey || !apiKey.trim()) {
    // This will be caught by the calling function and reported to the user.
    return Promise.reject(new Error('401 No auth credentials found - API key is missing.'));
  }

  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${apiKey.trim()}`);
  
  // OpenRouter recommended headers
  headers.set('HTTP-Referer', 'https://floatchat.dualite.dev');
  headers.set('X-Title', 'FloatChat');

  const newOptions: RequestInit = {
    ...options,
    headers: headers,
  };

  return fetch(url, newOptions);
};

export const streamChatResponse = (
  history: ChatMessage[],
  abortSignal: AbortSignal
): Promise<Stream<ChatCompletionChunk>> => {
  
  // Initialize the client with our custom fetch function.
  // The apiKey in the constructor is now irrelevant but required.
  const openAI = new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: 'DUMMY_KEY_AS_FETCH_IS_OVERRIDDEN',
    fetch: customFetch,
    dangerouslyAllowBrowser: true,
  });

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...buildHistory(history),
  ];
  
  return openAI.chat.completions.create(
    {
      model: MODEL,
      messages: messages,
      stream: true,
    },
    { signal: abortSignal }
  );
};
