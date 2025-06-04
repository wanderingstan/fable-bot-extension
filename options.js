document.addEventListener("DOMContentLoaded", function () {
  const runAutoCheckbox = document.getElementById("runAuto");
  const cooldownInput = document.getElementById("cooldown");
  const workingTextInput = document.getElementById("workingText");
  const geminiApiKeyInput = document.getElementById("geminiApiKey");
  const saveButton = document.getElementById("save");

  // Load saved values from Chrome storage
  chrome.storage.sync.get(
    ["runAuto", "cooldown", "workingText", "geminiApiKey"],
    function (data) {
      runAutoCheckbox.checked =
        data.runAuto !== undefined ? data.runAuto : false;
      cooldownInput.value = data.cooldown !== undefined ? data.cooldown : 15;
      workingTextInput.value =
        data.workingText !== undefined ? data.workingText : " Working...";
      geminiApiKeyInput.value =
        data.geminiApiKey !== undefined ? data.geminiApiKey : "";
    }
  );

  // Save values to Chrome storage when the save button is clicked
  saveButton.addEventListener("click", function () {
    const runAuto = runAutoCheckbox.checked;
    const cooldown = parseInt(cooldownInput.value);
    const workingText = workingTextInput.value;
    const geminiApiKey = geminiApiKeyInput.value;

    chrome.storage.sync.set(
      {
        runAuto: runAuto,
        cooldown: cooldown,
        workingText: workingText,
        geminiApiKey: geminiApiKey,
      },
      function () {
        // Optionally, provide user feedback that the options were saved
        alert("Options saved!");
      }
    );
  });
});
