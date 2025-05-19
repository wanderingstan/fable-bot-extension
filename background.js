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
                console.log('Found editable div text content:', editableDiv.textContent);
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
