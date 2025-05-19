chrome.action.onClicked.addListener((tab) => {
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    function: () => {
      // Navigate to the target URL
      // window.location.href = 'https://localhost/';
      window.location.href = 'https://localhost/#?deviceId=alice%40user.fable.is';

      // Function to click the button
      function clickButton() {
        const buttons = Array.from(document.getElementsByTagName('button'));
        const actionableButton = buttons.find(button => button.textContent === 'Actionable');
        if (actionableButton) {
          actionableButton.click();
        }
      }

      // Function to monitor DOM for checkboxes
      function monitorCheckboxes() {
        const checkboxes = document.querySelectorAll('input[type="checkbox"]');
        console.log('Checkboxes found:', checkboxes.length); // Log the count for clarity

        checkboxes.forEach(checkbox => {
          const parentElement = checkbox.parentElement; // Get the parent element
          if (parentElement) {
            const nextSiblingOfParent = parentElement.nextElementSibling; // Get the next sibling of the parent
            if (nextSiblingOfParent) {
              const editableDiv = nextSiblingOfParent.querySelector('div[contenteditable="true"]');
              if (editableDiv) {
                console.log('Found editable div. Original text content:', editableDiv.textContent);

                // Simulate editing the content
                editableDiv.click(); // Simulate a click to interact
                editableDiv.focus(); // Ensure the element has focus

                // Use a timeout to allow focus to settle, similar to the execCommand approach
                setTimeout(() => {
                  if (document.activeElement === editableDiv) {
                    try {
                      // 1. Get the current selection
                      const selection = window.getSelection();
                      if (!selection) {
                          console.error('Could not get window selection.');
                          return;
                      }

                      // 2. Select all content within the editable div
                      const range = document.createRange();
                      range.selectNodeContents(editableDiv);
                      selection.removeAllRanges(); // Clear any existing selections
                      selection.addRange(range); // Add the new range covering the div's content

                      // 3. Dispatch an InputEvent to simulate typing "Hello"
                      // This event will replace the selected content
                      // Dispatch a 'beforeinput' event
                      const textToInsert = 'Hello';
                      const beforeInputEvent = new InputEvent('beforeinput', { // Changed from 'input'
                        bubbles: true,
                        cancelable: true, // 'beforeinput' is often cancelable
                        data: textToInsert,
                        inputType: 'insertText',
                        // You might need to add more properties depending on the specific editor implementation
                        // isComposing: false, // Often true for complex input, false for simple insertion
                      });

                      const dispatched = editableDiv.dispatchEvent(beforeInputEvent);

                      if (dispatched) {
                         // If the event was NOT canceled by a listener (e.g., your Scala code calling preventDefault()),
                         // the browser might still try to perform a default action for 'insertText'.
                         // However, your Scala code *should* be calling preventDefault().
                         console.log('Successfully dispatched beforeInputEvent.');
                         // The textContent will likely NOT be updated by the browser if preventDefault() was called.
                         // Your Scala code is responsible for updating the view.
                         console.log('Editable div text content after dispatching event (likely unchanged if event was handled and canceled):', editableDiv.textContent);
                      } else {
                         // This 'else' block means event.preventDefault() was called by a listener.
                         console.log('beforeInputEvent was canceled (preventDefault() called by a listener). This is expected if the Scala handler is working.');
                         console.log('Editable div text content (should be updated by Scala handler):', editableDiv.textContent);
                      }

                      // Optional: Clear the selection after editing
                      selection.removeAllRanges();

                    } catch (e) {
                      console.error('Error during simulated editing:', e);
                    }
                  } else {
                    console.error('Editable div is not the active element after focus attempt. Skipping edit commands.');
                  }
                }, 100); // 100ms delay, adjust if needed

              } else {
                console.log('No contenteditable="true" div found in the next sibling of the parent of checkbox:', checkbox);
              }
            } else {
              console.log('No next sibling found for the parent of checkbox:', checkbox);
            }
          } else {
            console.log('No parent element found for checkbox:', checkbox);
          }
        });
      }

      // Execute the functions
      setTimeout(() => {
        clickButton();
        monitorCheckboxes();
        // Observe the DOM for changes and re-run monitorCheckboxes
        const observer = new MutationObserver(monitorCheckboxes);
        observer.observe(document.body, { subtree: true, attributes: true, childList: true, characterData: true });
      }, 2000); // Delay to allow page to load
    }
  });
});
