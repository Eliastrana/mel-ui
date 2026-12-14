import { addons } from "storybook/manager-api";

/** The first page is a full-screen board, so the controls panel is folded away there and brought back elsewhere. */
addons.register("melui/introduction", (api) => {
  // Remembered across reloads, because the links on the board load the whole page again.
  const KEY = "melui-folded";
  api.on("storyRendered", () => {
    const first = api.getUrlState().storyId?.startsWith("introduction");
    if (first && api.getIsPanelShown()) {
      api.togglePanel(false);
      sessionStorage.setItem(KEY, "1");
    } else if (!first && sessionStorage.getItem(KEY)) {
      api.togglePanel(true);
      sessionStorage.removeItem(KEY);
    }
  });
});
