// The shared site script provides t(), localHref() and the current language.
const toolKit = (() => {
  const source = new URLSearchParams(location.search).get("source");
  const trail = document.querySelector("[data-tool-trail]");
  const key = document.querySelector("[data-like-key]").dataset.likeKey;
  const fromPost = (source === "chaghatay-post" && key === "tool-chaghatay-dictionary") ||
    (source === "uyghur-post" && key === "tool-uyghur-vocabulary-trainer");

  if (fromPost) {
    const post = siteData.postTargets.find(item => item.tool === key);
    if (post) {
      const link = document.createElement("a");
      link.href = localHref(post.href);
      link.textContent = getLocalizedPostTitle(post);
      trail.lastElementChild.replaceWith(link);
    }
  }

  function searchField(id, hint) {
    const input = document.getElementById(id);
    input.placeholder = t(hint);
    input.setAttribute("aria-label", input.placeholder);
    return input;
  }

  // Keep the page field mounted so using the keyboard never loses focus.
  function pager(onChange) {
    const nav = document.getElementById("pagination");
    nav.setAttribute("aria-label", t("pages"));
    nav.innerHTML = `
      <button type="button">${t("prev")}</button>
      <span dir="ltr">
        <input type="number" min="1" aria-label="${t("pageNumber")}" inputmode="numeric" />
        / <span></span>
      </span>
      <button type="button">${t("next")}</button>`;
    const [prev, next] = nav.querySelectorAll("button");
    const field = nav.querySelector("input");
    const total = nav.querySelector("span span");
    let current = 1;
    const jump = () => {
      const page = Math.min(Number(field.max), Math.max(1, Math.floor(field.valueAsNumber) || current));
      field.value = page;
      if (page !== current) onChange(page);
    };
    prev.onclick = () => onChange(current - 1);
    next.onclick = () => onChange(current + 1);
    field.addEventListener("keydown", event => {
      if (event.key === "Enter") jump();
    });
    field.addEventListener("change", jump);

    return (page, count) => {
      current = page;
      nav.hidden = count < 2;
      prev.disabled = page === 1;
      next.disabled = page >= count;
      field.max = count;
      field.value = page;
      total.textContent = count;
    };
  }

  function failed() {
    const message = document.createElement("p");
    message.className = "tool-message";
    message.setAttribute("role", "alert");
    message.textContent = t("loadFailure");
    document.querySelector(".dictionary, .trainer").replaceWith(message);
  }

  return { searchField, pager, failed };
})();
