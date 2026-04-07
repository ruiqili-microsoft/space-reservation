import React from "react";
import ReactDOM from "react-dom/client";
import {
  FluentProvider,
  webLightTheme,
  makeStaticStyles,
} from "@fluentui/react-components";
import App from "./App";

const useGlobalStyles = makeStaticStyles({
  "html, body, #root": {
    margin: 0,
    padding: 0,
    height: "100%",
    fontFamily:
      "'Segoe UI', 'Segoe UI Web (West European)', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', sans-serif",
    backgroundColor: "#f5f5f5",
  },
});

function Root() {
  useGlobalStyles();
  return (
    <FluentProvider theme={webLightTheme}>
      <App />
    </FluentProvider>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
