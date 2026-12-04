# PAW Dark Mode — IBM Planning Analytics Workspace Dark Theme

An eye-friendly **Manifest V3** Chrome / Microsoft Edge dark theme extension (**v1.1.0**) for **IBM Planning Analytics Workspace (PAW)** across IBM Cloud, SaaS (`*.planning-analytics.cloud.ibm.com`, `*.planninganalytics.cloud.ibm.com`, `*.planninganalytics.saas.ibm.com`, `*.planning-analytics.saas.ibm.com`, `*.saas.ibm.com`), and custom on-premises or enterprise hostnames.

---

## Features

- **Zero Flash on Load (Anti-FOUC):** Applies your last known enabled/disabled state synchronously at `document_start` across both the main frame and nested `iframe` views, preventing both white flashes when enabled and dark flashes when paused.
- **IBM Carbon G100 Palette:** Built on soft Carbon dark surfaces (`#161616` background, `#1c1c1c`–`#262626` layers, `#e8e8e8` primary text) aligned with IBM Planning Analytics Workspace's native design system while preserving the original layout geometry.
- **Smart Dark Theme + Native Carbon G100 & HTML5 `<canvas>` Engine:**
  - Activates PAW's native `.carbon-theme-g100` design tokens (`--cds-*` / `--bx-*`).
  - Natively re-renders Cube Viewer and Dimension Editor HTML5 `<canvas>` grids with clear contrast for consolidated (C-level), writable (N-level), read-only, selected, and conditional cells.
  - Themes CodeMirror 6 editors (TI Process & Cube Rules, `Ctrl+F` search/replace panels, fold placeholders, bracket matching, and diagnostics), Monaco/Ace fallbacks, Flatpickr date pickers, Set Editor panes, Home tiles, Administration screens, and dynamically appended stylesheets.
- **Eye Comfort Settings:** Live sliders for **Brightness** (`70%–110%`), **Contrast** (`80%–120%`), and **Blue Light Filter (Warmth)** (`0%–40%`). Double-click any metric label or value to reset that individual setting to default.
- **Instant Keyboard Shortcut & Badge Indicator:** Press **`Alt+Shift+D`** anywhere to toggle Dark Mode across open PAW tabs. The toolbar icon displays an **`OFF`** badge while paused.
- **Custom Domain Management:** View the active tab's protection status (`Built-in`, `Custom Site`, `Active (Tab)`, `Not Enabled`, or `Unavailable`) directly in the popup, persist custom on-premises hostnames with **Apply to Current Tab**, and unregister them cleanly with **Remove**.

---

## Installation (Google Chrome & Microsoft Edge)

1. Open the browser extensions page:
   - **Google Chrome:** Navigate to `chrome://extensions`
   - **Microsoft Edge:** Navigate to `edge://extensions`
2. Enable **Developer mode** (top-right in Chrome, bottom-left in Edge).
3. Click **Load unpacked**.
4. Select this folder (`PAW Dark Mode`).
5. Open or reload your **IBM Planning Analytics Workspace** tab (`https://<your-tenant>.planning-analytics.cloud.ibm.com/`) — the dark theme activates automatically.

---

## Keyboard Shortcut & Usage Tips

- **Quick Toggle:** Press **`Alt+Shift+D`** (customize anytime at `chrome://extensions/shortcuts` or `edge://extensions/shortcuts`).
- **Fine-Tuning:** Click the **PAW Dark Mode** toolbar icon to adjust Brightness, Contrast, and Blue Light Filter live without reloading. Setting **Warmth** to `15%–25%` helps during extended modeling sessions.
- **Custom Hostnames:** On internal or on-premises PAW servers, open the popup and click **Apply to Current Tab** to enable and save the domain across reloads. Click **Remove** next to the hostname in the popup if you want to remove a saved custom site.

---

## Troubleshooting

- **On-premises or custom URL is still light:** Open the extension popup on that tab and click **Apply to Current Tab**, then accept the per-origin permission prompt so it persists after page reloads (`F5`).
- **A Cube Viewer grid did not update immediately after toggling:** Wait a brief frame for the automatic resize redraw or scroll slightly inside the grid to repaint the `<canvas>`.
- **Browser internal pages (`chrome://`, `edge://`, extension stores):** Browser security policies prevent extensions from styling internal browser pages; the popup status card will show `Unavailable`.

---

## Optional: Built-in PAW Administrator Shell Theme

If you have **Administrator** permissions in Planning Analytics Workspace, you can optionally upload `paw-admin-theme/paw-dark-theme.zip` to apply dark shell colors server-side as well:

1. Go to **Administration > Customization > Themes** (or **Excel and Customizations > Themes**) in PAW.
2. Upload `paw-admin-theme/paw-dark-theme.zip` and set it as the active theme.
