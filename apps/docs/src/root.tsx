import { type ReactNode } from "react";
import { Links, Meta, Outlet } from "react-router";
import { DocsScrollRestoration } from "./components/shell/DocsScrollRestoration.js";
import { DocsShell } from "./components/shell/DocsShell.js";
import { docsNavigation, exampleEntries } from "./content/navigation.js";
import stylesheet from "./styles.css?url";

export function links() {
  return [{ rel: "stylesheet", href: stylesheet }];
}

// The router uses these headers for Flight navigation and sets text/html when it renders HTML.
export function headers() {
  return { "Content-Type": "text/x-component" };
}

export function meta() {
  return [
    { title: "comp0 docs · Headless React, explained" },
    {
      name: "description",
      content: "Step-by-step guides for building accessible headless React components with comp0.",
    },
  ];
}

export function ServerLayout({ children }: { children: ReactNode }) {
  return (
    <html className="antialiased" lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta content="width=device-width, initial-scale=1" name="viewport" />
        <meta content="#e3e7e4" media="(prefers-color-scheme: light)" name="theme-color" />
        <meta content="#15181a" media="(prefers-color-scheme: dark)" name="theme-color" />
        <link href="/favicon.svg" rel="icon" type="image/svg+xml" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <DocsScrollRestoration />
        {import.meta.env.DEV ? <script src="https://ui.sh/ui-picker.js" /> : null}
      </body>
    </html>
  );
}

export function ServerComponent() {
  return (
    <DocsShell navigation={docsNavigation} exampleEntries={exampleEntries}>
      <Outlet />
    </DocsShell>
  );
}
