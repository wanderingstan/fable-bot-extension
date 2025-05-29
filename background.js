// IMPORTANT: API Key Management
// In a real extension, YOUR_GEMINI_API_KEY should NOT be hardcoded here.
// Consider:
// 1. Having the user enter it via an options page (chrome.storage.sync).
// 2. Using a backend proxy service that you control, which securely stores the API key.
// For local development and testing, you might temporarily place it here.
// const GEMINI_API_KEY = "AIzaSyCwIDM9Bp3vV9Y_0pwtN4Q_nmFHPPsCNQQ"; // Replace with your actual key for real API calls
const GEMINI_API_KEY = "YOUR_GEMINI_API_KEY_GOES_HERE"; // Replace with your actual key for real API calls

// curl -X GET "https://generativelanguage.googleapis.com/v1beta/models?key=AIzaSyAYjpsAieR6al8--tT4h8nfs1ndoJF1fVA"

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getLLMResponse") {
    const promptText = request.prompt;
    console.log("Background: Received prompt for LLM:", promptText);

    async function fetchLLMResponse(prompt) {
      if (
        !GEMINI_API_KEY ||
        GEMINI_API_KEY === "YOUR_GEMINI_API_KEY_GOES_HERE"
      ) {
        // Added check for placeholder
        sendResponse({ llmText: "[Response from LLM would go here.]" });
        return true;
      }
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro-latest:generateContent?key=${GEMINI_API_KEY}`;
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
    function: () => {
      // Navigate to the target URL
      // window.location.href = 'https://localhost/#?deviceId=alice%40user.fable.is';
      window.alert("Starting Fable Bot...");

      function clickButton() {
        const buttons = Array.from(document.getElementsByTagName("button"));
        const actionableButton = buttons.find(
          (button) => button.textContent === "Actionable"
        );
        if (actionableButton) {
          actionableButton.click();
        }
      }

      async function getLLMReplacementText(originalText) {
        console.log(
          "Content Script: Sending prompt to background for LLM:",
          originalText
        );
        try {
          const response = await chrome.runtime.sendMessage({
            action: "getLLMResponse",
            prompt: originalText,
          });
          if (chrome.runtime.lastError) {
            console.error(
              "Content Script: Error sending message:",
              chrome.runtime.lastError.message
            );
            return `Error: ${chrome.runtime.lastError.message}`;
          }
          if (response && response.llmText) {
            console.log(
              "Content Script: Received LLM response:",
              response.llmText
            );
            return response.llmText;
          } else {
            console.error(
              "Content Script: Invalid or empty LLM response from background:",
              response
            );
            return `Error: Could not get LLM response for "${originalText}" (Invalid Background Response)`;
          }
        } catch (error) {
          console.error(
            "Content Script: Exception while getting LLM response:",
            error
          );
          if (chrome.runtime.lastError) {
            console.error(
              "Content Script: (Catch Block) Error sending message:",
              chrome.runtime.lastError.message
            );
            return `Error: ${chrome.runtime.lastError.message}`;
          }
          return `Error: LLM communication failed for "${originalText}" (Exception: ${error.message})`;
        }
      }

      async function monitorCheckboxes() {
        // --- Start of new code for robot indicator ---
        const robotId = "fable-glowing-robot-indicator";
        const animationStyleId = "fable-robot-animation-styles";

        // Ensure animation styles are injected into the head if not already present
        if (!document.getElementById(animationStyleId)) {
          const styleElement = document.createElement("style");
          styleElement.id = animationStyleId;
          styleElement.textContent = `
            @keyframes fableBotFloatAnimation {
              0%, 100% {
                transform: translateY(0);
              }
              50% {
                transform: translateY(-10px);
              }
            }
          `;
          document.head.appendChild(styleElement);
        }

        // Ensure the robot element itself is present in the body
        if (!document.getElementById(robotId)) {
          const robotElement = document.createElement("div");
          robotElement.id = robotId;
          robotElement.textContent = "🤖";
          robotElement.style.position = "fixed"; // Use 'fixed' for viewport-relative positioning
          robotElement.style.top = "20px";
          robotElement.style.right = "20px";
          robotElement.style.fontSize = "40px"; // Adjust size as needed
          robotElement.style.zIndex = "2147483647"; // Max 32-bit signed integer for "always on top"
          robotElement.style.textShadow =
            "0 0 5px #0f0, 0 0 10px #0f0, 0 0 15px #0f0, 0 0 20px #0f0"; // Green glow
          robotElement.style.animation =
            "fableBotFloatAnimation 3s ease-in-out infinite";
          robotElement.style.pointerEvents = "none"; // Prevent the robot from interfering with mouse events
          document.body.appendChild(robotElement);
          console.log(
            "Content Script: Floating robot indicator added/ensured."
          );
        }
        // --- End of new code for robot indicator ---

        const checkbox = document.querySelector('input[type="checkbox"]');
        console.log("Looking for task checkbox...");

        if (checkbox) {
          console.log("First checkbox found:", checkbox);
          const parentElement = checkbox.parentElement;
          if (parentElement) {
            const nextSiblingOfParent = parentElement.nextElementSibling;
            if (nextSiblingOfParent) {
              const editableDiv = nextSiblingOfParent.querySelector(
                'div[contenteditable="true"]'
              );
              if (editableDiv) {
                if (editableDiv.textContent.trim() === "Working...") {
                  // console.log("Content Script: Editable div already 'Working...', skipping.", editableDiv);
                  return; // Skip if already being processed
                }
                const originalTextForLLM = editableDiv.textContent; // Capture original text for LLM
                console.log(
                  "Found editable div. Original text for LLM:",
                  originalTextForLLM
                );

                editableDiv.click();
                editableDiv.focus();

                setTimeout(async () => {
                  if (document.activeElement === editableDiv) {
                    try {
                      // --- Stage 1: Set text to "Working..." ---
                      console.log(
                        "Content Script: Setting text to 'Working...'"
                      );
                      editableDiv.focus(); // Ensure focus
                      let selection = window.getSelection();
                      if (!selection) {
                        console.error(
                          'Could not get window selection for "Working..." update.'
                        );
                        return;
                      }
                      let range = document.createRange();
                      range.selectNodeContents(editableDiv);
                      range.collapse(false);
                      selection.removeAllRanges();
                      selection.addRange(range); // Now, the selection is a collapsed cursor at the end

                      const workingTextEvent = new InputEvent("beforeinput", {
                        bubbles: true,
                        cancelable: true,
                        data: "Working...",
                        inputType: "insertText",
                      });
                      editableDiv.dispatchEvent(workingTextEvent);
                      console.log(
                        "Content Script: 'Working...' event dispatched."
                      );
                      // Assuming the Scala backend updates the div content to "Working..."

                      // --- Stage 2: Get LLM response for the *original* text ---
                      console.log(
                        "Content Script: Requesting LLM to process original text:",
                        originalTextForLLM
                      );
                      const llmResponseText = await getLLMReplacementText(
                        originalTextForLLM
                      );
                      console.log(
                        "Content Script: Text to insert from LLM:",
                        llmResponseText
                      );

                      // --- Stage 3: Replace "Working..." with LLM response ---
                      // Ensure the div is still focused and "Working..." is selected
                      editableDiv.focus(); // Re-ensure focus
                      selection = window.getSelection();
                      if (!selection) {
                        console.error(
                          "Could not get window selection for LLM response update."
                        );
                        // Potentially try to recover or just log, as the checkbox click is next
                        // For now, we'll proceed to checkbox click even if this selection fails
                      } else {
                        range = document.createRange();
                        range.selectNodeContents(editableDiv); // Select current content (should be "Working...")
                        selection.removeAllRanges();
                        selection.addRange(range);
                      }

                      const llmInsertEvent = new InputEvent("beforeinput", {
                        bubbles: true,
                        cancelable: true,
                        data: "\n" + llmResponseText,
                        inputType: "insertText",
                      });
                      editableDiv.dispatchEvent(llmInsertEvent);
                      console.log(
                        "Content Script: LLM response event dispatched."
                      );
                      console.log(
                        "Editable div text content (may not be immediately updated by this script):",
                        editableDiv.textContent
                      );

                      if (selection) selection.removeAllRanges(); // Clear selection

                      // --- Click the checkbox ---
                      console.log(
                        "Attempting to click the checkbox:",
                        checkbox
                      );
                      checkbox.click();
                      console.log("Checkbox click event dispatched.");
                    } catch (e) {
                      console.error(
                        "Error during simulated editing or checkbox click:",
                        e
                      );
                    }
                  } else {
                    console.error(
                      "Editable div is not the active element after focus attempt. Skipping operations."
                    );
                  }
                }, 100); // Delay for focus and initial "Working..." update to settle
              } else {
                console.log(
                  'No contenteditable="true" div found in the next sibling of the parent of checkbox:',
                  checkbox
                );
              }
            } else {
              console.log(
                "No next sibling found for the parent of checkbox:",
                checkbox
              );
            }
          } else {
            console.log("No parent element found for checkbox:", checkbox);
          }
        } else {
          console.log("No checkbox found on the page.");

          // Find all spans with the class 'bg-yellow-300'
          const potentialArrows = document.querySelectorAll(
            "span.text-gray-500.cursor-pointer"
          );
          // Filter them to find the one with the specific text content '▸'
          const expandArrow = Array.from(potentialArrows).find(
            (span) => span.textContent.trim() === "▸"
          );

          if (expandArrow) {
            console.log(
              "Found expand arrow with '▸' content, clicking it:",
              expandArrow
            );
            expandArrow.click();
          }
        }
      }

      setTimeout(() => {
        clickButton();
        monitorCheckboxes();
        const observer = new MutationObserver(() => monitorCheckboxes());
        observer.observe(document.body, {
          subtree: true,
          attributes: true,
          childList: true,
          characterData: true,
        });
        console.log("MutationObserver started.");
      }, 2000);
    },
  });
});
