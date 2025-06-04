// background.js

// IMPORTANT: API Key Management
// In a real extension, YOUR_GEMINI_API_KEY should NOT be hardcoded here.
// Consider:
// 1. Having the user enter it via an options page (chrome.storage.sync).
// 2. Using a backend proxy service that you control, which securely stores the API key.
// For local development and testing, you might temporarily place it here.
// const GEMINI_API_KEY = "AIzaSyCwIDM9Bp3vV9Y_0pwtN4Q_nmFHPPsCNQQ"; // Replace with your actual key for real API calls
// const GEMINI_API_KEY = "YOUR_GEMINI_API_KEY_GOES_HERE"; // Replace with your actual key for real API calls

let GEMINI_API_KEY = "";

chrome.storage.sync.get(["geminiApiKey"], function (data) {
  GEMINI_API_KEY = data.geminiApiKey || "";
  console.log("Background: Gemini API Key loaded:", GEMINI_API_KEY);
});

// List available models:
// curl -X GET "https://generativelanguage.googleapis.com/v1beta/models?key=AIzaSyAYjpsAieR6al8--tT4h8nfs1ndoJF1fVA"

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getLLMResponse") {
    const promptText = request.prompt;
    console.log("Background: Received prompt for LLM:", promptText);

    async function fetchLLMResponse(prompt) {
      if (!GEMINI_API_KEY) {
        // Added check for placeholder
        sendResponse({
          llmText:
            "[Response from LLM would go here.]\n* Possibly with LLM bullets\n* and more!",
        });
        return true;
      }
      // const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro-latest:generateContent?key=${GEMINI_API_KEY}`;
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${GEMINI_API_KEY}`;
      try {
        const response = await fetch(apiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            // Add safetySettings and generationConfig as needed
          }),
        });
        if (!response.ok) {
          const errorData = await response.text();
          console.error(
            "Background: Gemini API Error:",
            response.status,
            errorData
          );
          // Try to parse errorData if it's JSON
          try {
            const parsedError = JSON.parse(errorData);
            if (parsedError && parsedError.error && parsedError.error.message) {
              return `Error from LLM API: ${response.status} - ${parsedError.error.message}`;
            }
          } catch (e) {
            /* Ignore parsing error, use raw text */
          }
          return `Error from LLM API: ${
            response.status
          } - ${errorData.substring(0, 200)}`; // Truncate long errors
        }
        const data = await response.json();
        if (
          data.candidates &&
          data.candidates.length > 0 &&
          data.candidates[0].content &&
          data.candidates[0].content.parts &&
          data.candidates[0].content.parts.length > 0
        ) {
          return data.candidates[0].content.parts[0].text;
        } else {
          console.error(
            "Background: Unexpected LLM API response format:",
            data
          );
          return "Error: Could not parse LLM response.";
        }
      } catch (error) {
        console.error("Background: Error fetching LLM response:", error);
        return `Error: Network or other issue fetching LLM response. ${error.message}`;
      }
    }

    fetchLLMResponse(promptText).then((llmText) => {
      sendResponse({ llmText: llmText });
    });

    return true; // Indicates that the response will be sent asynchronously
  }
});

chrome.action.onClicked.addListener((tab) => {
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["content_script.js"],
  });
});
