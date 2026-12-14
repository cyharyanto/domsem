// Share buttons: the device's share sheet where the browser offers one (most
// phones), otherwise copy the link; if copying is refused, show the link.
// Buttons start hidden, so pages without JavaScript show no dead control.
for (const button of document.querySelectorAll("[data-share]")) {
  const status = button.parentElement.querySelector("[data-share-status]");
  const data = { title: button.dataset.title, url: button.dataset.url };
  button.hidden = false;
  button.addEventListener("click", async () => {
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        if (error.name === "AbortError") return; // the reader closed the share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(data.url);
      status.textContent = "Link copied";
    } catch {
      status.textContent = data.url;
    }
  });
}
