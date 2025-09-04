"use client";

import { useEffect, useMemo, useState } from "react";

function generateSpecsHtml(groups) {
  const styleBlock = `
<style>
/* General table styling */
.specs-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 1.5rem;
  font-family: Arial, sans-serif;
  font-size: 14px;
}

/* Group headers */
.specs-table .attribute_group_name {
  background: #f5f5f5;
  color: #222;
  text-align: left;
  font-weight: 600;
  padding: 10px;
  border: 1px solid #ddd;
  font-size: 15px;
}

/* Attribute rows */
.specs-table .attribute_name,
.specs-table .attribute_value {
  padding: 10px;
  border: 1px solid #eee;
  vertical-align: top;
}

.specs-table .attribute_name {
  width: 40%;
  font-weight: 600;
  background: #fafafa;
}

.specs-table .attribute_value p {
  margin: 0;
}

/* Zebra striping */
.specs-table tr:nth-child(even) .attribute_name,
.specs-table tr:nth-child(even) .attribute_value {
  background: #fcfcfc;
}

/* Responsive stacking */
@media (max-width: 768px) {
  .specs-table,
  .specs-table tbody,
  .specs-table tr,
  .specs-table td,
  .specs-table th {
    display: block;
    width: 100%;
  }

  .specs-table .attribute_group_name {
    text-align: center;
  }

  .specs-table .attribute_name {
    background: #f0f0f0;
    border-bottom: none;
  }

  .specs-table .attribute_value {
    border-top: none;
    margin-bottom: 10px;
  }
}
</style>`;
  const heading = `
<!-- SPECIFICATIONS Heading -->
<h2 style="margin:15px 0; font-size:18px; font-weight:700; font-family:Arial,sans-serif; color:#222;">
  SPECIFICATIONS
</h2>`;

  const rowsHtml = groups
    .map((group) => {
      const headerRow = `<tr>
  <th colspan="2" class="attribute_group_name">${escapeHtml(
    group.name.trim()
  )}</th>
</tr>`;
      const itemRows = (group.rows || [])
        .filter((r) => r.key.trim() || r.value.trim())
        .map(
          (r) =>
            `<tr>
  <th class="attribute_name">${escapeHtml(r.key.trim())}</th>
  <td class="attribute_value"><p>${escapeHtml(r.value.trim())}</p></td>
</tr>`
        )
        .join("\n");
      return headerRow + (itemRows ? `\n${itemRows}` : "");
    })
    .join("\n\n");

  const table = `
<table class="specs-table">
  <tbody>
${rowsHtml}
  </tbody>
</table>`;

  // Keep a small gap before and after
  return `
<p>\u00A0</p>${heading}
<p>\u00A0</p>${styleBlock}${table}
<p>\u00A0</p>`;
}

function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function removeExistingSpecs(html) {
  if (!html) return { cleaned: "", removed: false };
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    // Remove any existing SPECIFICATIONS table(s)
    const tables = Array.from(doc.querySelectorAll("table.specs-table"));
    const removedAny = tables.length > 0;
    tables.forEach((t) => t.remove());

    // Remove a preceding SPECIFICATIONS heading if present
    const headings = Array.from(doc.querySelectorAll("h1, h2, h3, h4"));
    headings
      .filter((h) => /specifications/i.test(h.textContent || ""))
      .forEach((h) => h.remove());

    // Remove any <style> blocks that define .specs-table to avoid duplicates
    const styleBlocks = Array.from(doc.querySelectorAll("style"));
    styleBlocks
      .filter((s) => /.specs-table/.test(s.textContent || ""))
      .forEach((s) => s.remove());

    // Also remove the comment marker if present
    const walker = doc.createTreeWalker(doc, NodeFilter.SHOW_COMMENT);
    const commentsToRemove = [];
    while (walker.nextNode()) {
      const c = walker.currentNode;
      if (/specifications/i.test(c.nodeValue || "")) commentsToRemove.push(c);
    }
    commentsToRemove.forEach((c) => c.parentNode?.removeChild(c));

    return { cleaned: doc.body.innerHTML, removed: removedAny };
  } catch (e) {
    // Fallback: remove by regex
    const tableRegex = /<table[^>]*class=\"specs-table\"[\s\S]*?<\/table>/gi;
    const headingRegex =
      /<!--[\s\S]*?specifications[\s\S]*?-->|<h[1-6][^>]*>[^<]*specifications[^<]*<\/h[1-6]>/gi;
    const styleRegex = /<style[^>]*>[\s\S]*?\.specs-table[\s\S]*?<\/style>/gi;
    const withoutTable = html.replace(tableRegex, "");
    const withoutHeading = withoutTable.replace(headingRegex, "");
    const withoutStyle = withoutHeading.replace(styleRegex, "");
    return { cleaned: withoutStyle, removed: withoutTable !== html };
  }
}

function parseGroupsFromExisting(html) {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const table = doc.querySelector("table.specs-table");
    if (!table) return [];

    const groups = [];
    let current = null;
    const rows = Array.from(table.querySelectorAll("tbody > tr"));
    rows.forEach((tr) => {
      const headerCell = tr.querySelector(".attribute_group_name");
      if (headerCell) {
        if (current) groups.push(current);
        current = { name: (headerCell.textContent || "").trim(), rows: [] };
        return;
      }
      const keyCell = tr.querySelector(".attribute_name");
      const valCell = tr.querySelector(".attribute_value");
      if (keyCell && valCell) {
        const key = (keyCell.textContent || "").trim();
        const p = valCell.querySelector("p");
        const value = (p ? p.textContent : valCell.textContent || "").trim();
        if (current) current.rows.push({ key, value });
      }
    });
    if (current) groups.push(current);
    return groups.filter((g) => g.name || (g.rows && g.rows.length));
  } catch {
    return [];
  }
}

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

// Quick-start templates (SPECIFICATIONS)
const RAW_TEMPLATES = {
  laptop: [
    {
      name: "Display",
      rows: [
        { key: "Size", value: '15.6"' },
        { key: "Resolution", value: "1920 x 1080 (FHD)" },
        { key: "Panel Type", value: "IPS" },
        { key: "Refresh Rate", value: "60Hz" },
      ],
    },
    {
      name: "Processor",
      rows: [
        { key: "Model", value: "Intel Core i5" },
        { key: "Cores / Threads", value: "6C / 8T" },
      ],
    },
    {
      name: "Memory",
      rows: [
        { key: "Type", value: "DDR4" },
        { key: "Capacity", value: "8GB" },
      ],
    },
    {
      name: "Storage",
      rows: [
        { key: "Type", value: "SSD" },
        { key: "Capacity", value: "512GB" },
      ],
    },
    {
      name: "Graphics",
      rows: [{ key: "Type", value: "Integrated" }],
    },
    {
      name: "Connectivity",
      rows: [
        { key: "Wireless", value: "Wi‑Fi, Bluetooth" },
        { key: "Ports", value: "USB, HDMI, Audio" },
      ],
    },
  ],
  printers: [
    {
      name: "General",
      rows: [
        { key: "Type", value: "Laser" },
        { key: "Function", value: "Print / Scan / Copy" },
      ],
    },
    {
      name: "Performance",
      rows: [
        { key: "Print Speed", value: "20 ppm" },
        { key: "Resolution", value: "1200 x 1200 dpi" },
        { key: "Duty Cycle", value: "10,000 pages/month" },
      ],
    },
    {
      name: "Media & Connectivity",
      rows: [
        { key: "Paper Sizes", value: "A4, Letter" },
        { key: "Duplex", value: "Manual" },
        { key: "Interfaces", value: "USB, Wi‑Fi" },
      ],
    },
  ],
  desktop: [
    {
      name: "Processor",
      rows: [
        { key: "Model", value: "Intel Core i5" },
        { key: "Cores / Threads", value: "6C / 12T" },
      ],
    },
    {
      name: "Memory",
      rows: [
        { key: "Type", value: "DDR4" },
        { key: "Capacity", value: "16GB" },
      ],
    },
    {
      name: "Storage",
      rows: [
        { key: "Primary", value: "512GB SSD" },
        { key: "Secondary", value: "1TB HDD" },
      ],
    },
    {
      name: "Graphics",
      rows: [{ key: "GPU", value: "Integrated" }],
    },
    {
      name: "Connectivity",
      rows: [
        { key: "Networking", value: "Ethernet, Wi‑Fi (optional)" },
        { key: "Ports", value: "USB, HDMI/DP, Audio" },
      ],
    },
  ],
  monitors: [
    {
      name: "Panel",
      rows: [
        { key: "Size", value: '27"' },
        { key: "Resolution", value: "1920 x 1080 (FHD)" },
        { key: "Panel Type", value: "IPS" },
        { key: "Refresh Rate", value: "100Hz" },
        { key: "Response Time", value: "1ms" },
      ],
    },
    {
      name: "Features",
      rows: [
        { key: "Adaptive Sync", value: "Yes" },
        { key: "Brightness", value: "300 nits" },
        { key: "Contrast Ratio", value: "1000:1" },
        { key: "HDR", value: "HDR Ready" },
      ],
    },
    {
      name: "I/O",
      rows: [
        { key: "Video Ports", value: "HDMI, DisplayPort" },
        { key: "Audio", value: "Headphone-out" },
        { key: "VESA", value: "100 x 100 mm" },
      ],
    },
  ],
};

function withIds(raw) {
  return (raw || []).map((g) => ({
    id: uid(),
    name: g.name || "",
    rows: (g.rows || []).map((r) => ({
      id: uid(),
      key: r.key || "",
      value: r.value || "",
    })),
  }));
}

function findInsertionPoint(html, mode) {
  if (mode === "top") return { type: "index", index: 0 };
  const regex = /<h[1-6][^>]*>\s*description\s*<\/h[1-6]>/i;
  const match = regex.exec(html);
  if (!match) return { type: "index", index: 0 };
  if (mode === "before-description")
    return { type: "index", index: match.index };
  // after-description: place after the matched heading
  const afterIndex = match.index + match[0].length;
  return { type: "index", index: afterIndex };
}

function insertAt(html, point, snippet) {
  if (!html) return snippet;
  if (!point || point.type !== "index") return snippet + html;
  return html.slice(0, point.index) + snippet + html.slice(point.index);
}

function getTitleFromHtml(html) {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html || "", "text/html");
    const h = doc.querySelector("h1,h2,h3");
    const txt = (h?.textContent || doc.body.textContent || "").trim();
    return txt.slice(0, 80) || "Untitled";
  } catch {
    return "Untitled";
  }
}

const STORAGE_KEY = "scm_history_v1";

export default function Home() {
  const [step, setStep] = useState("dashboard");
  const [historyItems, setHistoryItems] = useState([]);
  const [finalHtml, setFinalHtml] = useState("");

  const [inputHtml, setInputHtml] = useState("");
  const [baseHtml, setBaseHtml] = useState("");
  const [groups, setGroups] = useState([
    { id: uid(), name: "", rows: [{ id: uid(), key: "", value: "" }] },
  ]);
  const [insertion, setInsertion] = useState("top");
  const [statusMsg, setStatusMsg] = useState("");

  // Load history on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      setHistoryItems(Array.isArray(parsed) ? parsed : []);
    } catch {
      setHistoryItems([]);
    }
  }, []);

  const snippetHtml = useMemo(() => generateSpecsHtml(groups), [groups]);

  const mergedHtml = useMemo(() => {
    // Merge snippet into baseHtml according to the chosen rule
    const targetHtml = inputHtml || baseHtml || "";
    const { cleaned } = removeExistingSpecs(targetHtml);
    const insertionPoint = findInsertionPoint(cleaned, insertion);
    return insertAt(cleaned, insertionPoint, snippetHtml);
  }, [baseHtml, inputHtml, snippetHtml, insertion]);

  function onParseFromInput() {
    const existing = inputHtml.trim();
    if (!existing) {
      setStatusMsg("Paste current HTML first.");
      return false;
    }
    const parsedGroups = parseGroupsFromExisting(existing);
    const normalizedGroups = (
      parsedGroups.length
        ? parsedGroups
        : [{ name: "", rows: [{ key: "", value: "" }] }]
    ).map((g) => ({
      id: uid(),
      name: g.name || "",
      rows: (g.rows || [{ key: "", value: "" }]).map((r) => ({
        id: uid(),
        key: r.key || "",
        value: r.value || "",
      })),
    }));
    setGroups(normalizedGroups);
    const { cleaned } = removeExistingSpecs(existing);
    setBaseHtml(cleaned);
    setInputHtml(cleaned);
    setStatusMsg(
      "Parsed existing SPECIFICATIONS (if any) and removed from base."
    );
    return true;
  }

  function addGroup() {
    setGroups((prev) => [
      ...prev,
      { id: uid(), name: "", rows: [{ id: uid(), key: "", value: "" }] },
    ]);
  }

  function removeGroup(groupId) {
    setGroups((prev) => prev.filter((g) => g.id !== groupId));
  }

  function updateGroupName(groupId, name) {
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, name } : g))
    );
  }

  function addRow(groupId) {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? { ...g, rows: [...g.rows, { id: uid(), key: "", value: "" }] }
          : g
      )
    );
  }

  function updateRow(groupId, rowId, field, value) {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? {
              ...g,
              rows: g.rows.map((r) =>
                r.id === rowId ? { ...r, [field]: value } : r
              ),
            }
          : g
      )
    );
  }

  function removeRow(groupId, rowId) {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? { ...g, rows: g.rows.filter((r) => r.id !== rowId) }
          : g
      )
    );
  }

  function applyTemplate(key) {
    const raw = RAW_TEMPLATES[key] || [];
    setGroups(withIds(raw));
    setStatusMsg(`Applied ${key} template.`);
  }

  function startNew() {
    setInputHtml("");
    setBaseHtml("");
    setGroups([
      { id: uid(), name: "", rows: [{ id: uid(), key: "", value: "" }] },
    ]);
    setInsertion("top");
    setFinalHtml("");
    setStatusMsg("");
    setStep("enter");
  }

  function continueFromEnter() {
    const ok = onParseFromInput();
    if (ok) setStep("build");
  }

  function persistHistory(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {}
  }

  function saveToHistory() {
    const item = {
      id: uid(),
      title: getTitleFromHtml(inputHtml),
      createdAt: new Date().toISOString(),
      input: inputHtml,
      output: mergedHtml,
      insertion,
      groups: groups.map((g) => ({
        name: g.name,
        rows: g.rows.map((r) => ({ key: r.key, value: r.value })),
      })),
    };
    const next = [item, ...historyItems].slice(0, 100);
    setHistoryItems(next);
    persistHistory(next);
    return item;
  }

  function deleteHistory(id) {
    const next = historyItems.filter((h) => h.id !== id);
    setHistoryItems(next);
    persistHistory(next);
  }

  function openHistory(item) {
    setInputHtml(item.input || "");
    setBaseHtml(item.input || "");
    setGroups(withIds(item.groups || []));
    setInsertion(item.insertion || "top");
    setFinalHtml(item.output || "");
    setStep("finish");
    setStatusMsg("");
  }

  function onFinish() {
    const out = mergedHtml;
    setFinalHtml(out);
    const item = saveToHistory();
    setStatusMsg(`Saved to history: ${item.title}`);
    setStep("finish");
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      setStatusMsg("Copied to clipboard.");
    } catch {
      setStatusMsg("Copy failed. Select and copy manually.");
    }
  }

  // Views
  const Dashboard = (
    <div className="min-h-screen w-full bg-gray-50 p-6 md:p-10">
      <div className="max-w-[1100px] mx-auto w-full">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              SPECIFICATIONS Builder
            </h1>
            <p className="text-gray-600">
              Create professional product specification tables
            </p>
          </div>
          <button
            className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-sm hover:shadow-md transition-all duration-200"
            onClick={startNew}
          >
            New conversion
          </button>
        </div>

        <div className="card">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Recent Conversions</h2>
            <p className="text-sm text-gray-500 mt-1">
              Your conversion history is saved locally
            </p>
          </div>
          {historyItems.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                <svg
                  className="w-8 h-8 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No conversions yet
              </h3>
              <p className="text-gray-500 mb-4">
                Start by clicking &ldquo;New conversion&rdquo; to create your
                first specification table
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {historyItems.map((h) => (
                <div
                  key={h.id}
                  className="p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900 mb-1">
                      {h.title}
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(h.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium transition-colors"
                      onClick={() => openHistory(h)}
                    >
                      Open
                    </button>
                    <button
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
                      onClick={() => copyToClipboard(h.output)}
                    >
                      Copy output
                    </button>
                    <button
                      className="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition-colors"
                      onClick={() => deleteHistory(h.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {statusMsg ? (
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="text-sm text-green-800">{statusMsg}</div>
          </div>
        ) : null}
      </div>
    </div>
  );

  const Enter = (
    <div className="min-h-screen w-full bg-gray-50 p-6 md:p-10">
      <div className="max-w-[1100px] mx-auto w-full">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Enter HTML
            </h1>
            <p className="text-gray-600">
              Paste your existing product description HTML
            </p>
          </div>
          <div className="flex gap-3">
            <button
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
              onClick={() => setStep("dashboard")}
            >
              Back to dashboard
            </button>
            <button
              className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-sm hover:shadow-md transition-all duration-200"
              onClick={continueFromEnter}
            >
              Continue
            </button>
          </div>
        </div>

        <div className="card">
          <div className="p-6">
            <label className="text-sm font-semibold text-gray-900 mb-3 block">
              Product Description HTML
            </label>
            <textarea
              className="w-full h-[400px] text-sm font-mono resize-y"
              placeholder="Paste your existing product description HTML here..."
              value={inputHtml}
              onChange={(e) => setInputHtml(e.target.value)}
            />
            <div className="mt-3 text-xs text-gray-500">
              Tip: This HTML will be analyzed and any existing SPECIFICATIONS
              will be removed and rebuilt
            </div>
          </div>
        </div>

        {statusMsg ? (
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="text-sm text-green-800">{statusMsg}</div>
          </div>
        ) : null}
      </div>
    </div>
  );

  const Build = (
    <div className="min-h-screen w-full bg-gray-50 p-6 md:p-10">
      <div className="max-w-[1200px] mx-auto w-full">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Build SPECIFICATIONS
            </h1>
            <p className="text-gray-600">
              Create and customize your specification groups
            </p>
          </div>
          <div className="flex gap-3">
            <button
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
              onClick={() => setStep("enter")}
            >
              Back
            </button>
            <button
              className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-sm hover:shadow-md transition-all duration-200"
              onClick={onFinish}
            >
              Finish
            </button>
          </div>
        </div>

        <div className="card mb-6">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">
              Quick Start Templates
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              Choose a template to get started with common specifications
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 hover:from-blue-100 hover:to-indigo-100 text-blue-700 text-sm font-medium transition-all duration-200"
                onClick={() => applyTemplate("laptop")}
              >
                💻 Laptop
              </button>
              <button
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 hover:from-green-100 hover:to-emerald-100 text-green-700 text-sm font-medium transition-all duration-200"
                onClick={() => applyTemplate("printers")}
              >
                🖨️ Printers
              </button>
              <button
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-50 to-violet-50 border border-purple-200 hover:from-purple-100 hover:to-violet-100 text-purple-700 text-sm font-medium transition-all duration-200"
                onClick={() => applyTemplate("desktop")}
              >
                🖥️ Desktop
              </button>
              <button
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 hover:from-orange-100 hover:to-amber-100 text-orange-700 text-sm font-medium transition-all duration-200"
                onClick={() => applyTemplate("monitors")}
              >
                📺 Monitors
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="flex flex-col">
            <div className="card">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">
                  Groups & Rows
                </h2>
                <button
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium transition-colors"
                  onClick={addGroup}
                >
                  Add group
                </button>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {groups.map((g) => (
                    <div
                      key={g.id}
                      className="border border-gray-200 rounded-lg p-4 bg-gray-50"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <input
                          className="flex-1 text-sm font-medium"
                          placeholder="Group header (e.g., Display)"
                          value={g.name}
                          onChange={(e) =>
                            updateGroupName(g.id, e.target.value)
                          }
                        />
                        <button
                          className="px-3 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-medium transition-colors"
                          onClick={() => removeGroup(g.id)}
                        >
                          Remove
                        </button>
                      </div>
                      <div className="space-y-3">
                        {g.rows.map((r) => (
                          <div
                            key={r.id}
                            className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3"
                          >
                            <input
                              className="text-sm"
                              placeholder="Key (e.g., Resolution)"
                              value={r.key}
                              onChange={(e) =>
                                updateRow(g.id, r.id, "key", e.target.value)
                              }
                            />
                            <input
                              className="text-sm"
                              placeholder="Value (e.g., 1920 x 1080)"
                              value={r.value}
                              onChange={(e) =>
                                updateRow(g.id, r.id, "value", e.target.value)
                              }
                            />
                            <div className="flex items-center justify-end">
                              <button
                                className="px-3 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-medium transition-colors"
                                onClick={() => removeRow(g.id, r.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                        <div className="pt-3">
                          <button
                            className="px-4 py-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
                            onClick={() => addRow(g.id)}
                          >
                            Add row
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card mt-6">
              <div className="p-6">
                <label className="text-sm font-semibold text-gray-900 mb-3 block">
                  Insertion Position
                </label>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors">
                    <input
                      type="radio"
                      name="insertion"
                      checked={insertion === "before-description"}
                      onChange={() => setInsertion("before-description")}
                      className="text-blue-600"
                    />
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        Before &ldquo;Description&rdquo; heading
                      </div>
                      <div className="text-xs text-gray-500">
                        Insert above description if found
                      </div>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors">
                    <input
                      type="radio"
                      name="insertion"
                      checked={insertion === "after-description"}
                      onChange={() => setInsertion("after-description")}
                      className="text-blue-600"
                    />
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        After &ldquo;Description&rdquo; heading
                      </div>
                      <div className="text-xs text-gray-500">
                        Insert below description if found
                      </div>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors">
                    <input
                      type="radio"
                      name="insertion"
                      checked={insertion === "top"}
                      onChange={() => setInsertion("top")}
                      className="text-blue-600"
                    />
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        Top of content
                      </div>
                      <div className="text-xs text-gray-500">
                        Insert at the very beginning
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="card">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">
                  Preview & Copy
                </h2>
                <div className="flex gap-3">
                  <button
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
                    onClick={() => copyToClipboard(snippetHtml)}
                  >
                    Copy SPECIFICATIONS
                  </button>
                  <button
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
                    onClick={() => copyToClipboard(mergedHtml)}
                  >
                    Copy Full HTML
                  </button>
                </div>
              </div>
              <div className="p-6 space-y-6">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-2">
                    SPECIFICATIONS Code
                  </h3>
                  <textarea
                    className="w-full min-h-[160px] text-xs font-mono resize-y"
                    readOnly
                    value={snippetHtml}
                  />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-2">
                    SPECIFICATIONS Preview
                  </h3>
                  <div className="border border-gray-200 rounded-lg p-4 bg-white">
                    <div
                      className="prose max-w-none"
                      dangerouslySetInnerHTML={{ __html: snippetHtml }}
                    />
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-2">
                    Full HTML Preview
                  </h3>
                  <div className="border border-gray-200 rounded-lg p-4 bg-white max-h-[400px] overflow-y-auto">
                    <div
                      className="prose max-w-none"
                      dangerouslySetInnerHTML={{ __html: mergedHtml }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {statusMsg ? (
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="text-sm text-green-800">{statusMsg}</div>
          </div>
        ) : null}
      </div>
    </div>
  );

  const Finish = (
    <div className="min-h-screen w-full bg-gray-50 p-6 md:p-10">
      <div className="max-w-[1100px] mx-auto w-full">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Final HTML
            </h1>
            <p className="text-gray-600">
              Your completed specification table is ready
            </p>
          </div>
          <div className="flex gap-3">
            <button
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
              onClick={() => setStep("dashboard")}
            >
              Back to dashboard
            </button>
            <button
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
              onClick={() => setStep("build")}
            >
              Edit again
            </button>
            <button
              className="px-6 py-3 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium shadow-sm hover:shadow-md transition-all duration-200"
              onClick={() => copyToClipboard(finalHtml)}
            >
              ✓ Copy Final HTML
            </button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">
                Generated HTML Code
              </h2>
            </div>
            <div className="p-6">
              <textarea
                className="w-full min-h-[300px] text-xs font-mono resize-y"
                readOnly
                value={finalHtml}
              />
            </div>
          </div>

          <div className="card">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Preview</h2>
            </div>
            <div className="p-6">
              <div className="border border-gray-200 rounded-lg p-4 bg-white max-h-[500px] overflow-y-auto">
                <div
                  className="prose max-w-none"
                  dangerouslySetInnerHTML={{ __html: finalHtml }}
                />
              </div>
            </div>
          </div>
        </div>

        {statusMsg ? (
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="text-sm text-green-800">{statusMsg}</div>
          </div>
        ) : null}
      </div>
    </div>
  );

  let view = Dashboard;
  if (step === "enter") view = Enter;
  if (step === "build") view = Build;
  if (step === "finish") view = Finish;

  return view;
}
