const form = document.querySelector("#import-form");
const result = document.querySelector("#result");
const submitButton = form.querySelector("button");
const modal = document.querySelector("#import-modal");
const openButton = document.querySelector("#new-document");
const closeButton = document.querySelector("#close-import");

openButton.addEventListener("click", () => {
  modal.hidden = false;
  document.querySelector("#document-url").focus();
});

closeButton.addEventListener("click", () => {
  modal.hidden = true;
});

modal.addEventListener("click", (event) => {
  if (event.target === modal) {
    modal.hidden = true;
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submitButton.disabled = true;
  submitButton.textContent = "Adding...";
  result.hidden = false;
  result.className = "result processing";
  result.innerHTML = '<span class="processing-spinner" aria-hidden="true"></span><span class="processing-text">Fetching your document...</span>';

  const url = document.querySelector("#document-url").value;
  const controller = new AbortController();
  const requestTimeout = window.setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch("/api/fetch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
      signal: controller.signal,
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to fetch this document.");
    }

    result.className = "result success";
    result.textContent = `Imported ${data.document.name} successfully. Refreshing documents...`;
    window.setTimeout(() => window.location.reload(), 900);
  } catch (error) {
    result.className = "result error";
    result.textContent = error.name === "AbortError"
      ? "The document took too long to respond. Please try another link."
      : error.message || "Unable to fetch this document.";
  } finally {
    window.clearTimeout(requestTimeout);
    submitButton.disabled = false;
    submitButton.textContent = "Add document";
  }
});
