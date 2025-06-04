// Navigate to the target URL
// window.location.href = 'https://localhost/#?deviceId=alice%40user.fable.is';

let lastBotCallTimestamp = 0; // Timestamp of the last successful monitorCheckboxes execution
let runAuto = false;
let BOT_CALL_COOLDOWN_MS = 15 * 1000;
let workingText = " Working...";

chrome.storage.sync.get(
  ["runAuto", "cooldown", "workingText"],
  function (data) {
    runAuto = data.runAuto !== undefined ? data.runAuto : false;
    BOT_CALL_COOLDOWN_MS =
      data.cooldown !== undefined ? data.cooldown * 1000 : 15 * 1000;
    workingText =
      data.workingText !== undefined ? data.workingText : " Working...";

    if (runAuto) {
      // setTimeout(() => {
      var fableBotChecker = setInterval(() => {
        monitorCheckboxes();
        // const observer = new MutationObserver(() => monitorCheckboxes());
        // observer.observe(document.body, {
        //   subtree: true,
        //   attributes: true,
        //   childList: true,
        //   characterData: true,
        // });
        // console.log("MutationObserver started.");
      }, 2000);
    }
  }
);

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
      console.log("Content Script: Received LLM response:", response.llmText);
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
  const now = Date.now();
  if (now - lastBotCallTimestamp < BOT_CALL_COOLDOWN_MS) {
    console.log(
      `Content Script: monitorCheckboxes call skipped due to cooldown. Last call: ${new Date(
        lastBotCallTimestamp
      ).toLocaleTimeString()}, Current time: ${new Date(
        now
      ).toLocaleTimeString()}`
    );
    return;
  }

  // If we proceed, update the timestamp for the current execution attempt that will run its logic.
  // lastBotCallTimestamp will be updated again only if this run is successful (finds a checkbox and processes it).
  // For simplicity, we'll update it here, meaning any call that passes the cooldown will reset the timer.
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
      "0 0 5px #4537EE, 0 0 10px #4537EE, 0 0 15px #4537EE, 0 0 20px #4537EE"; // Green glow
    robotElement.style.animation =
      "fableBotFloatAnimation 3s ease-in-out infinite";
    // robotElement.style.pointerEvents = "none"; // Prevent the robot from interfering with mouse events
    robotElement.onclick = monitorCheckboxes;
    document.body.appendChild(robotElement);
    console.log("Content Script: Floating robot indicator added/ensured.");
  }
  // --- End of new code for robot indicator ---

  const checkbox = document.querySelector(
    'input[type="checkbox"]:not(:checked)'
  );
  console.log("Looking for unchecked task checkbox...");

  if (checkbox) {
    console.log("Just passed debugger call.");
    console.log("First checkbox found:", checkbox);
    const parentElement = checkbox.parentElement;
    if (parentElement) {
      const nextSiblingOfParent = parentElement.nextElementSibling;
      if (nextSiblingOfParent) {
        const editableDiv = nextSiblingOfParent.querySelector(
          'div[contenteditable="true"]'
        );
        if (editableDiv) {
          if (editableDiv.textContent.includes(workingText)) {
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
                // --- Stage 1: Set text to workingText ---
                console.log("Content Script: Setting text to 'Working...'");
                editableDiv.focus(); // Ensure focus
                let selection = window.getSelection();
                if (!selection) {
                  console.error(
                    "Could not get window selection for workingText update."
                  );
                  return;
                }
                let range = document.createRange();
                range.selectNodeContents(editableDiv);
                // range.collapse(false);
                selection.removeAllRanges();
                selection.addRange(range); // Now, the selection is a collapsed cursor at the end

                const workingTextEvent = new InputEvent("beforeinput", {
                  bubbles: true,
                  cancelable: true,
                  data: workingText,
                  inputType: "insertText",
                });
                editableDiv.dispatchEvent(workingTextEvent);
                console.log("Content Script: 'Working...' event dispatched.");
                // Assuming the Scala backend updates the div content to workingText

                // --- Stage 2: Get LLM response for the *original* text ---
                lastBotCallTimestamp = now; // Update timestamp as we are processing a checkbox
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

                // --- Stage 3: Replace workingText with LLM response ---
                // Ensure the div is still focused and workingText is selected
                editableDiv.focus();
                selection = window.getSelection();
                if (!selection) {
                  console.error(
                    "Could not get window selection for LLM response update."
                  );
                  // Potentially try to recover or just log, as the checkbox click is next
                  // For now, we'll proceed to checkbox click even if this selection fails
                } else {
                  range = document.createRange();
                  range.selectNodeContents(editableDiv); // Select current content (should be workingText)
                  range.collapse(true); // true => collapse to the start, false => collapse to the end
                  selection.removeAllRanges();
                  selection.addRange(range);
                }

                contentToPaste = "- " + llmResponseText + "\n";
                console.log(
                  "Content Script: Preparing to insert LLM response text:",
                  contentToPaste
                );

                // Text
                {
                  const llmInsertEvent = new InputEvent("beforeinput", {
                    bubbles: true,
                    cancelable: true,
                    data: "\n  " + contentToPaste,
                    inputType: "insertText",
                  });
                }
                // Paste/Insert
                {
                  const dataTransfer = new DataTransfer();
                  dataTransfer.setData("text/plain", contentToPaste);

                  const llmInsertEvent = new ClipboardEvent("paste", {
                    bubbles: true,
                    cancelable: true, // This is correct; it indicates the event *can* be canceled.
                    clipboardData: dataTransfer, // This is the standard way to provide data.
                  });

                  editableDiv.dispatchEvent(llmInsertEvent);
                  console.log("Content Script: LLM response event dispatched.");
                  console.log(
                    "Editable div text content (may not be immediately updated by this script):",
                    editableDiv.textContent
                  );
                }
                if (selection) selection.removeAllRanges(); // Clear selection

                // --- Click the checkbox ---
                console.log("Attempting to click the checkbox:", checkbox);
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
          }, 100); // Delay for focus and initial workingText update to settle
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

    // We may need to expand a section to find the checkbox.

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
} // End of monitorCheckboxes

// Navitagte to "actionable"
clickButton();
monitorCheckboxes();
