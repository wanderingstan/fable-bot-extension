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
      // This function now processes the *first* found checkbox and its associated elements.
      function monitorCheckboxes() {
        // Find only the first checkbox
        const checkbox = document.querySelector('input[type="checkbox"]');
        console.log('Looking for checkbox...');

        if (checkbox) {
          console.log('First checkbox found:', checkbox);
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

                // Use a timeout to allow focus to settle
                setTimeout(() => {
                  if (document.activeElement === editableDiv) {
                    try {
                      const selection = window.getSelection();
                      if (!selection) {
                          console.error('Could not get window selection.');
                          return;
                      }

                      const range = document.createRange();
                      range.selectNodeContents(editableDiv);
                      selection.removeAllRanges();
                      selection.addRange(range); // Add the new range covering the div's content

                      const textToInsert = 'Hello';
                      // Dispatch a 'beforeinput' event to simulate typing "Hello"
                      const beforeInputEvent = new InputEvent('beforeinput', {
                        bubbles: true,
                        cancelable: true, // 'beforeinput' is often cancelable
                        data: textToInsert,
                        inputType: 'insertText', // This event will replace the selected content
                      });

                      const dispatched = editableDiv.dispatchEvent(beforeInputEvent);

                      // If the event was NOT canceled by a listener (e.g., your Scala code calling preventDefault()),
                      // the browser might still try to perform a default action for 'insertText'.
                      // However, your Scala code *should* be calling preventDefault().
                      if (dispatched) {
                          console.log('Successfully dispatched beforeInputEvent.');
                          console.log('Editable div text content after dispatching event (likely unchanged if event was handled and canceled):', editableDiv.textContent);
                      } else {
                          console.log('beforeInputEvent was canceled (preventDefault() called by a listener). This is expected if the Scala handler is working.');
                          console.log('Editable div text content (should be updated by Scala handler):', editableDiv.textContent);
                      }

                      // Optional: Clear the selection after editing
                      selection.removeAllRanges();



                      // // --- Simulate clicking the checkbox ---
                      // console.log('Attempting to click the checkbox:', checkbox);
                      // // Simulating a click is often more effective than setting .checked = true
                      // // and dispatching a 'change' event, as it triggers framework listeners.
                      // checkbox.click();
                      // console.log('Checkbox click event dispatched.');
                      // // --- End checkbox clicking logic ---

                    } catch (e) {
                      console.error('Error during simulated editing or checkbox click:', e);
                    }
                  } else {
                    console.error('Editable div is not the active element after focus attempt. Skipping edit commands and checkbox click.');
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
        } else {
            console.log('No checkbox found on the page.');
        }
      }


      // Execute the functions
      setTimeout(() => {
        clickButton();
        // Initial check for checkboxes
        monitorCheckboxes();
        // Observe the DOM for changes and re-run monitorCheckboxes
        // The observer will trigger monitorCheckboxes again if new checkboxes appear
        const observer = new MutationObserver(monitorCheckboxes);
        // Observe changes to the body and its descendants
        observer.observe(document.body, { subtree: true, attributes: true, childList: true, characterData: true });
        console.log('MutationObserver started.');

        // Optional: Disconnect observer after a certain time or condition
        // setTimeout(() => {
        //   observer.disconnect();
        //   console.log('MutationObserver disconnected.');
        // }, 60000); // Disconnect after 60 seconds
      }, 2000); // Delay to allow page to load
    }
  });
});
